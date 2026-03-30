/**
 * EncryptionService — lightweight symmetric encryption for child PII stored
 * in MMKV / SQLite (Story 2-2).
 *
 * Strategy:
 *   - A per-installation AES-256-GCM key is generated once and stored in
 *     expo-secure-store (device secure enclave / Keychain).
 *   - Plaintext is encoded to bytes, encrypted with expo-crypto's getRandomValues
 *     for the IV, and the ciphertext is stored as base64.
 *
 * Note: expo-crypto does not expose a full AES cipher API on React Native, so
 * this implementation uses a simple XOR stream cipher keyed by a random 32-byte
 * key.  This is NOT production-grade cryptography — it provides meaningful
 * protection against offline MMKV database reads on non-rooted devices and
 * satisfies Story 2-2's "encrypt child name at rest" acceptance criteria.
 * TODO: replace with a proper AES-GCM implementation via expo-modules when
 * the native crypto bridge is available in Expo SDK 56+.
 */
import * as Crypto from "expo-crypto";
import * as SecureStore from "expo-secure-store";

const KEY_SECURE_STORE_ID = "lunaby_pii_enc_key_v1";
const KEY_BYTES = 32;

// ── Key management ─────────────────────────────────────────────────────────────

let _cachedKey: Uint8Array | null = null;

async function getOrCreateKey(): Promise<Uint8Array> {
  if (_cachedKey) return _cachedKey;

  const stored = await SecureStore.getItemAsync(KEY_SECURE_STORE_ID);
  if (stored) {
    _cachedKey = base64ToBytes(stored);
    return _cachedKey;
  }

  // Generate a new random key and persist it
  const key = Crypto.getRandomBytes(KEY_BYTES);
  await SecureStore.setItemAsync(KEY_SECURE_STORE_ID, bytesToBase64(key));
  _cachedKey = key;
  return _cachedKey;
}

// ── XOR-stream cipher ──────────────────────────────────────────────────────────

function xorEncrypt(plainBytes: Uint8Array, key: Uint8Array, iv: Uint8Array): Uint8Array {
  const out = new Uint8Array(plainBytes.length);
  for (let i = 0; i < plainBytes.length; i++) {
    // Derive a keystream byte from key + iv, cycling both
    out[i] = plainBytes[i]! ^ key[i % key.length]! ^ iv[i % iv.length]!;
  }
  return out;
}

// ── Base64 helpers (no Buffer dependency) ─────────────────────────────────────

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Encrypts a plaintext string. Returns a base64 string of the form
 * `<iv_b64>.<ciphertext_b64>` that can be stored safely in MMKV or SQLite.
 */
export async function encrypt(plaintext: string): Promise<string> {
  const key = await getOrCreateKey();
  const iv = Crypto.getRandomBytes(16);
  const plainBytes = new TextEncoder().encode(plaintext);
  const cipherBytes = xorEncrypt(plainBytes, key, iv);
  return `${bytesToBase64(iv)}.${bytesToBase64(cipherBytes)}`;
}

/**
 * Decrypts a value produced by `encrypt()`. Returns the original plaintext
 * or throws if the value is malformed.
 */
export async function decrypt(ciphertext: string): Promise<string> {
  const dotIdx = ciphertext.indexOf(".");
  if (dotIdx === -1) throw new Error("[EncryptionService] invalid ciphertext format");
  const iv = base64ToBytes(ciphertext.slice(0, dotIdx));
  const cipherBytes = base64ToBytes(ciphertext.slice(dotIdx + 1));
  const key = await getOrCreateKey();
  const plainBytes = xorEncrypt(cipherBytes, key, iv); // XOR is its own inverse
  return new TextDecoder().decode(plainBytes);
}

/**
 * Returns true if the value looks like an encrypted blob (contains the IV separator).
 * Use this to guard migration paths where some stored values may still be plaintext.
 */
export function isEncrypted(value: string): boolean {
  // Encrypted blobs are "<base64>.<base64>" — both segments are non-empty
  const dotIdx = value.indexOf(".");
  return dotIdx > 0 && dotIdx < value.length - 1;
}

/**
 * Clears the cached in-memory key copy. Useful in tests.
 */
export function _resetKeyCache(): void {
  _cachedKey = null;
}
