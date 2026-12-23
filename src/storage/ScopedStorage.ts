import { StorageAdapter, StorageReadError } from './StorageAdapter';

/**
 * Her eklentiye kendi ad alanını (`defter:ns:<namespace>:`) tahsis eden izole depo.
 * Eklenti devre dışı bırakıldığında bu alandaki veriler korunur.
 */
export class ScopedStorage {
  private readonly prefix: string;
  private readonly adapter: StorageAdapter;

  constructor(adapter: StorageAdapter, namespace: string) {
    this.adapter = adapter;
    this.prefix = `defter:ns:${namespace}:`;
  }

  private fullKey(key: string): string {
    return `${this.prefix}${key}`;
  }

  get<T>(key: string, fallback: T): T {
    const raw = this.adapter.getItem(this.fullKey(key));
    if (raw === null) {
      return fallback;
    }
    try {
      return JSON.parse(raw) as T;
    } catch {
      throw new StorageReadError(`"${this.fullKey(key)}" anahtarındaki veri okunamadı.`);
    }
  }

  set<T>(key: string, value: T): void {
    this.adapter.setItem(this.fullKey(key), JSON.stringify(value));
  }

  remove(key: string): void {
    this.adapter.removeItem(this.fullKey(key));
  }

  keys(): string[] {
    return this.adapter
      .listKeys(this.prefix)
      .map((full) => full.slice(this.prefix.length));
  }
}
