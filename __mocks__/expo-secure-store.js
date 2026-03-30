/**
 * Manual Jest mock for expo-secure-store.
 * Provides a simple in-memory store so SecureStore reads/writes work in tests
 * without hitting the native secure enclave (which crashes via expo-modules-core).
 */
const _store = new Map();

module.exports = {
  getItemAsync: jest.fn((key) => Promise.resolve(_store.get(key) ?? null)),
  setItemAsync: jest.fn((key, value) => {
    _store.set(key, value);
    return Promise.resolve();
  }),
  deleteItemAsync: jest.fn((key) => {
    _store.delete(key);
    return Promise.resolve();
  }),
  // Clear helper for test setup
  __resetStore: () => _store.clear(),
};
