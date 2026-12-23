/**
 * Arayüz ve çekirdek iş mantığını depolama teknolojisinden ayıran sözleşme.
 * Gerekirse LocalStorage yerine IndexedDB veya REST API adaptörü bağlanabilir.
 */
export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  listKeys(prefix?: string): string[];
}

export class StorageReadError extends Error {
  constructor(message = 'Kayıtlı veriler okunamadı. Bozuk veri algılandı.') {
    super(message);
    this.name = 'StorageReadError';
  }
}

export class StorageWriteError extends Error {
  constructor(message = 'Değişiklik kaydedilemedi. Depolama alanı dolu olabilir.') {
    super(message);
    this.name = 'StorageWriteError';
  }
}
