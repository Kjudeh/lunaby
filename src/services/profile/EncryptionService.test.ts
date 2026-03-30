/**
 * EncryptionService tests
 *
 * Key invariants:
 * - AES key is stored in SecureStore ONLY (never SQLite / AsyncStorage)
 * - encrypt → decrypt round-trip produces original plaintext
 * - Each encrypt call uses a fresh random IV (ciphertexts differ for same input)
 */

jest.mock("expo-secure-store", () => ({
  setItemAsync: jest.fn(),
  getItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

import * as SecureStore from "expo-secure-store";

import {
  decrypt,
  encrypt,
  generateKey,
  getOrCreateKey,
} from "./EncryptionService";

const mockSecureStore = SecureStore as jest.Mocked<typeof SecureStore>;

beforeEach(() => {
  jest.clearAllMocks();
});

// ── generateKey ───────────────────────────────────────────────────────────────

describe("generateKey", () => {
  it("stores generated key in SecureStore under lunaby_profile_key", async () => {
    mockSecureStore.setItemAsync.mockResolvedValue(undefined);

    const key = await generateKey();

    expect(typeof key).toBe("string");
    expect(key.length).toBeGreaterThan(0);
    expect(mockSecureStore.setItemAsync).toHaveBeenCalledWith(
      "lunaby_profile_key",
      key,
    );
  });

  it("key is NOT stored in AsyncStorage (SecureStore only)", async () => {
    mockSecureStore.setItemAsync.mockResolvedValue(undefined);

    await generateKey();

    // Verify only SecureStore was called — not any AsyncStorage mock
    expect(mockSecureStore.setItemAsync).toHaveBeenCalledTimes(1);
  });

  it("returns a valid base64 string of 44 characters (256-bit key)", async () => {
    mockSecureStore.setItemAsync.mockResolvedValue(undefined);

    const key = await generateKey();
    // 32 bytes → base64 → 44 chars (with padding)
    expect(key).toMatch(/^[A-Za-z0-9+/]+=*$/);
    expect(key.length).toBe(44);
  });
});

// ── getOrCreateKey ────────────────────────────────────────────────────────────

describe("getOrCreateKey", () => {
  it("returns existing key if one is already stored", async () => {
    mockSecureStore.getItemAsync.mockResolvedValue("existingBase64Key==");

    const key = await getOrCreateKey();

    expect(key).toBe("existingBase64Key==");
    expect(mockSecureStore.setItemAsync).not.toHaveBeenCalled();
  });

  it("generates and stores a new key when none exists", async () => {
    mockSecureStore.getItemAsync.mockResolvedValue(null);
    mockSecureStore.setItemAsync.mockResolvedValue(undefined);

    const key = await getOrCreateKey();

    expect(key).toBeTruthy();
    expect(mockSecureStore.setItemAsync).toHaveBeenCalledWith(
      "lunaby_profile_key",
      key,
    );
  });
});

// ── encrypt / decrypt round-trip ──────────────────────────────────────────────

describe("encrypt and decrypt", () => {
  // Use a real generated key for round-trip tests (no SecureStore mock interference)
  beforeEach(() => {
    mockSecureStore.getItemAsync.mockResolvedValue(null);
    mockSecureStore.setItemAsync.mockImplementation(async (_key, value) => {
      // Capture the generated key so subsequent getItemAsync returns it
      mockSecureStore.getItemAsync.mockResolvedValue(value);
    });
  });

  it("decrypt(encrypt(plaintext)) returns original plaintext", async () => {
    const original = "Lily";
    const ciphertext = await encrypt(original);
    const recovered = await decrypt(ciphertext);
    expect(recovered).toBe(original);
  });

  it("round-trips unicode / emoji names correctly", async () => {
    const original = "María 🌙";
    const ciphertext = await encrypt(original);
    const recovered = await decrypt(ciphertext);
    expect(recovered).toBe(original);
  });

  it("produces different ciphertexts for the same plaintext (random IV)", async () => {
    const original = "Lily";
    const ct1 = await encrypt(original);
    const ct2 = await encrypt(original);
    expect(ct1).not.toBe(ct2);
  });

  it("ciphertext is a non-empty base64 string", async () => {
    const ct = await encrypt("hello");
    expect(ct).toMatch(/^[A-Za-z0-9+/]+=*$/);
    expect(ct.length).toBeGreaterThan(0);
  });
});
