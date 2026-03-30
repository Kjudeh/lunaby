import * as Crypto from "expo-crypto";

/**
 * Returns a SHA-256 hex digest of the given ID string.
 * Used for COPPA-safe analytics — never log raw child IDs.
 */
export async function hashId(id: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, id);
}
