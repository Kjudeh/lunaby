import { MMKV } from "react-native-mmkv";

/** Shared MMKV instance for app-wide key-value storage. Lazily created on first access. */
let _mmkv: MMKV | null = null;
export const mmkv = {
  get instance(): MMKV {
    if (!_mmkv) _mmkv = new MMKV({ id: "lunaby-storage" });
    return _mmkv;
  },
  getString(key: string) { return this.instance.getString(key); },
  set(key: string, value: string | number | boolean) { this.instance.set(key, value); },
  getNumber(key: string) { return this.instance.getNumber(key); },
  getBoolean(key: string) { return this.instance.getBoolean(key); },
  delete(key: string) { this.instance.delete(key); },
};
