/**
 * Web stub for expo-secure-store.
 * Falls back to localStorage — not cryptographically secure, fine for web dev/testing.
 */
export async function getItemAsync(key: string): Promise<string | null> {
  return localStorage.getItem(key);
}

export async function setItemAsync(key: string, value: string): Promise<void> {
  localStorage.setItem(key, value);
}

export async function deleteItemAsync(key: string): Promise<void> {
  localStorage.removeItem(key);
}

// Named re-export used by some callers
export const getValueWithKeyAsync = getItemAsync;
