/**
 * EncryptionService — AES-256-GCM symmetric encryption for child PII fields.
 *
 * Uses the Web Crypto API (`globalThis.crypto.subtle`) which is available in:
 * - React Native / Hermes (RN 0.73+)
 * - Node 18+ (Jest test environment)
 *
 * Key storage: `expo-secure-store` only — NEVER SQLite, MMKV, or AsyncStorage.
 */
import * as SecureStore from "expo-secure-store";

const KEY_STORE_KEY = "lunaby_profile_key";
const IV_BYTES = 12; // 96-bit IV for AES-GCM

// ── Key management ────────────────────────────────────────────────────────────

export async function generateKey(): Promise<string> {
  const key = await globalThis.crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"],
  );
  const rawBuffer = await globalThis.crypto.subtle.exportKey("raw", key);
  const base64 = _bufferToBase64(rawBuffer);
  await SecureStore.setItemAsync(KEY_STORE_KEY, base64);
  return base64;
}

export async function getOrCreateKey(): Promise<string> {
  const existing = await SecureStore.getItemAsync(KEY_STORE_KEY);
  if (existing) return existing;
  return generateKey();
}

// ── Encrypt / decrypt ─────────────────────────────────────────────────────────

export async function encrypt(plaintext: string): Promise<string> {
  const keyBase64 = await getOrCreateKey();
  const cryptoKey = await _importKey(keyBase64);

  const iv = globalThis.crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const encoded = new TextEncoder().encode(plaintext);

  const cipherBuffer = await globalThis.crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    cryptoKey,
    encoded,
  );

  // Prepend the IV so it travels with the ciphertext
  const combined = new Uint8Array(iv.byteLength + cipherBuffer.byteLength);
  combined.set(iv, 0);
  combined.set(new Uint8Array(cipherBuffer), iv.byteLength);
  return _bufferToBase64(combined.buffer);
}

export async function decrypt(ciphertext: string): Promise<string> {
  const keyBase64 = await getOrCreateKey();
  const cryptoKey = await _importKey(keyBase64);

  const combined = _base64ToUint8Array(ciphertext);
  const iv = combined.slice(0, IV_BYTES);
  const data = combined.slice(IV_BYTES);

  const plainBuffer = await globalThis.crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    cryptoKey,
    data,
  );
  return new TextDecoder().decode(plainBuffer);
}

// ── Internal helpers ──────────────────────────────────────────────────────────

async function _importKey(base64Key: string): Promise<CryptoKey> {
  const raw = _base64ToUint8Array(base64Key);
  return globalThis.crypto.subtle.importKey(
    "raw",
    raw.buffer as ArrayBuffer,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

function _bufferToBase64(buffer: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(buffer)));
}

function _base64ToUint8Array(base64: string): Uint8Array {
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
}
