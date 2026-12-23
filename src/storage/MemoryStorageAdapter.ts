import { StorageAdapter, StorageWriteError } from './StorageAdapter';

/**
 * Otomatik testler ve geçici oturumlar için bellek içi depolama adaptörü.
 */
export class MemoryStorageAdapter implements StorageAdapter {
  private readonly data = new Map<string, string>();
  public failOnWrite = false;

  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    if (this.failOnWrite) {
      throw new StorageWriteError('Değişiklik kaydedilemedi. Depolama alanı dolu olabilir.');
    }
    this.data.set(key, value);
  }

  removeItem(key: string): void {
    this.data.delete(key);
  }

  listKeys(prefix = ''): string[] {
    return Array.from(this.data.keys()).filter((key) => key.startsWith(prefix));
  }
}
