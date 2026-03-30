/**
 * Web stub for react-native-mmkv.
 * Backed by localStorage so values persist across reloads in the browser.
 */
export class MMKV {
  private prefix: string;

  constructor(options?: { id?: string }) {
    this.prefix = options?.id ?? "mmkv";
  }

  private key(k: string) {
    return `${this.prefix}:${k}`;
  }

  getString(key: string): string | undefined {
    return localStorage.getItem(this.key(key)) ?? undefined;
  }

  set(key: string, value: string | number | boolean): void {
    localStorage.setItem(this.key(key), String(value));
  }

  getNumber(key: string): number | undefined {
    const v = localStorage.getItem(this.key(key));
    if (v === null) return undefined;
    const n = Number(v);
    return isNaN(n) ? undefined : n;
  }

  getBoolean(key: string): boolean | undefined {
    const v = localStorage.getItem(this.key(key));
    if (v === null) return undefined;
    return v === "true";
  }

  delete(key: string): void {
    localStorage.removeItem(this.key(key));
  }
}
