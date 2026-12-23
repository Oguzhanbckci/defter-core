import { StorageAdapter, StorageReadError, StorageWriteError } from './StorageAdapter';

/**
 * Tarayıcı localStorage üzerinde çalışan kalıcı depolama adaptörü.
 */
export class LocalStorageAdapter implements StorageAdapter {
  private readonly store: Storage;

  constructor(store?: Storage) {
    this.store = store ?? window.localStorage;
  }

  getItem(key: string): string | null {
    try {
      return this.store.getItem(key);
    } catch {
      throw new StorageReadError('Yerel depolama alanına erişilemedi.');
    }
  }

  setItem(key: string, value: string): void {
    try {
      this.store.setItem(key, value);
    } catch {
      throw new StorageWriteError('Değişiklik kaydedilemedi. Depolama alanı dolu olabilir.');
    }
  }

  removeItem(key: string): void {
    try {
      this.store.removeItem(key);
    } catch {
      throw new StorageWriteError('Kayıt depolama alanından silinemedi.');
    }
  }

  listKeys(prefix = ''): string[] {
    try {
      const keys: string[] = [];
      for (let i = 0; i < this.store.length; i += 1) {
        const key = this.store.key(i);
        if (key !== null && key.startsWith(prefix)) {
          keys.push(key);
        }
      }
      return keys;
    } catch {
      throw new StorageReadError('Depolama anahtarları listelenemedi.');
    }
  }
}
