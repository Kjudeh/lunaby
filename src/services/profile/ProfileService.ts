import { supabase } from "@/api/client";
import { getDb } from "@/db";
import type {
  AvatarAnimal,
  ChildProfile,
  CreateChildProfileInput,
} from "@/types/profile";

import { decrypt, encrypt } from "./EncryptionService";

// ── Parent account (Story 2.1) ────────────────────────────────────────────────

/**
 * Creates a parent_accounts row after email verification.
 * Uses upsert to handle duplicate inserts gracefully (e.g. deep-link
 * callback fired more than once).
 */
export async function createParentAccount(
  userId: string,
  email: string,
): Promise<void> {
  const { error } = await supabase.from("parent_accounts").upsert(
    {
      id: userId,
      email,
      subscription_tier: "free",
    },
    { onConflict: "id" },
  );
  if (error)
    throw new Error(`Failed to create parent account: ${error.message}`);
}

// ── 4-profile limit error ─────────────────────────────────────────────────────

export class ProfileLimitError extends Error {
  constructor(
    message = "You can have up to 4 child profiles. Upgrade to add more.",
  ) {
    super(message);
    this.name = "ProfileLimitError";
  }
}

const MAX_PROFILES = 4;

// ── Child profile CRUD ────────────────────────────────────────────────────────

export async function createChildProfile(
  data: CreateChildProfileInput,
): Promise<ChildProfile> {
  const db = getDb();

  // Enforce 4-profile limit
  const countResult = await db.getFirstAsync<{ count: number }>(
    "SELECT COUNT(*) as count FROM child_profiles WHERE parent_id = ?",
    [data.parentId],
  );
  if ((countResult?.count ?? 0) >= MAX_PROFILES) {
    throw new ProfileLimitError();
  }

  const id = globalThis.crypto.randomUUID();
  const now = new Date().toISOString();

  // Encrypt PII fields before SQLite write (NFR7)
  const encryptedName = await encrypt(data.childName);
  const encryptedCompanionName = await encrypt(data.companionName);

  const language = data.language ?? "en";
  const bedtime = data.bedtime ?? "20:00";

  // 1. Write to SQLite first (offline-first)
  await db.runAsync(
    `INSERT INTO child_profiles
      (id, parent_id, child_name, companion_name, avatar_animal, age_band,
       language, bedtime, sync_pending, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
    [
      id,
      data.parentId,
      encryptedName,
      encryptedCompanionName,
      data.avatarAnimal,
      data.ageBand,
      language,
      bedtime,
      now,
      now,
    ],
  );

  // 2. Attempt Supabase sync — leave sync_pending = 1 on network error
  try {
    const { error } = await supabase.from("child_profiles").upsert({
      id,
      parent_id: data.parentId,
      child_name: encryptedName,
      companion_name: encryptedCompanionName,
      avatar_animal: data.avatarAnimal,
      age_band: data.ageBand,
      language,
      bedtime,
      created_at: now,
      updated_at: now,
    });
    if (!error) {
      await db.runAsync(
        "UPDATE child_profiles SET sync_pending = 0 WHERE id = ?",
        [id],
      );
    }
  } catch {
    // Offline — leave sync_pending = 1, will retry via syncPendingProfiles()
  }

  return {
    id,
    parentId: data.parentId,
    name: data.childName,
    companionName: data.companionName,
    avatarAnimal: data.avatarAnimal,
    avatarKey: data.avatarAnimal,
    ageBand: data.ageBand,
    language,
    bedtime,
    syncPending: false,
    createdAt: now,
    updatedAt: now,
  };
}

export async function getChildProfiles(
  parentId: string,
): Promise<ChildProfile[]> {
  const db = getDb();
  const rows = await db.getAllAsync<{
    id: string;
    parent_id: string;
    child_name: string;
    companion_name: string;
    avatar_animal: string;
    age_band: string;
    language: string;
    bedtime: string;
    sync_pending: number;
    created_at: string;
    updated_at: string;
  }>(
    "SELECT * FROM child_profiles WHERE parent_id = ? ORDER BY created_at ASC",
    [parentId],
  );

  return Promise.all(
    rows.map(async (row) => {
      const name = await decrypt(row.child_name);
      const companionName = await decrypt(row.companion_name);
      return {
        id: row.id,
        parentId: row.parent_id,
        name,
        companionName,
        avatarAnimal: row.avatar_animal as AvatarAnimal,
        avatarKey: row.avatar_animal as AvatarAnimal,
        ageBand: row.age_band as ChildProfile["ageBand"],
        language: row.language,
        bedtime: row.bedtime,
        syncPending: row.sync_pending === 1,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      };
    }),
  );
}

export async function getChildProfileById(
  id: string,
): Promise<ChildProfile | null> {
  const db = getDb();
  const row = await db.getFirstAsync<{
    id: string;
    parent_id: string;
    child_name: string;
    companion_name: string;
    avatar_animal: string;
    age_band: string;
    language: string;
    bedtime: string;
    sync_pending: number;
    created_at: string;
    updated_at: string;
  }>("SELECT * FROM child_profiles WHERE id = ?", [id]);

  if (!row) return null;

  try {
    const name = await decrypt(row.child_name);
    const companionName = await decrypt(row.companion_name);
    return {
      id: row.id,
      parentId: row.parent_id,
      name,
      companionName,
      avatarAnimal: row.avatar_animal as AvatarAnimal,
      avatarKey: row.avatar_animal as AvatarAnimal,
      ageBand: row.age_band as ChildProfile["ageBand"],
      language: row.language,
      bedtime: row.bedtime,
      syncPending: row.sync_pending === 1,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  } catch {
    // Decryption failure — return null so caller handles gracefully
    return null;
  }
}

export async function syncPendingProfiles(): Promise<void> {
  const db = getDb();
  const rows = await db.getAllAsync<{
    id: string;
    parent_id: string;
    child_name: string;
    companion_name: string;
    avatar_animal: string;
    age_band: string;
    language: string;
    bedtime: string;
    created_at: string;
    updated_at: string;
  }>("SELECT * FROM child_profiles WHERE sync_pending = 1");

  for (const row of rows) {
    try {
      const { error } = await supabase.from("child_profiles").upsert({
        id: row.id,
        parent_id: row.parent_id,
        child_name: row.child_name,
        companion_name: row.companion_name,
        avatar_animal: row.avatar_animal,
        age_band: row.age_band,
        language: row.language,
        bedtime: row.bedtime,
        created_at: row.created_at,
        updated_at: row.updated_at,
      });
      if (!error) {
        await db.runAsync(
          "UPDATE child_profiles SET sync_pending = 0 WHERE id = ?",
          [row.id],
        );
      }
    } catch {
      // Stay offline, will retry next time
    }
  }
}
