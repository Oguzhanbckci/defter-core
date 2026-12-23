import { describe, expect, it } from 'vitest';
import {
  LocalStorageAdapter,
  MemoryStorageAdapter,
  ScopedStorage,
  StorageReadError,
  StorageWriteError,
} from '../src/storage';

describe('Storage Katmanı', () => {
  it('MemoryStorageAdapter temel okuma, yazma, silme ve prefix listeleme yapar', () => {
    const adapter = new MemoryStorageAdapter();
    adapter.setItem('defter:a', '1');
    adapter.setItem('defter:b', '2');
    adapter.setItem('baska:c', '3');

    expect(adapter.getItem('defter:a')).toBe('1');
    expect(adapter.listKeys('defter:')).toEqual(['defter:a', 'defter:b']);

    adapter.removeItem('defter:a');
    expect(adapter.getItem('defter:a')).toBeNull();
  });

  it('yazma hatasında StorageWriteError fırlatır', () => {
    const adapter = new MemoryStorageAdapter();
    adapter.failOnWrite = true;

    expect(() => adapter.setItem('defter:test', 'veri')).toThrow(StorageWriteError);
  });

  it('ScopedStorage eklenti ad alanlarını izole eder ve bozuk JSON için StorageReadError üretir', () => {
    const adapter = new MemoryStorageAdapter();
    const tagStore = new ScopedStorage(adapter, 'tag-plugin');
    const priorityStore = new ScopedStorage(adapter, 'priority-deadline-plugin');

    tagStore.set('task-1', ['okul', 'rapor']);
    priorityStore.set('task-1', { priority: 'high' });

    expect(tagStore.get<string[]>('task-1', [])).toEqual(['okul', 'rapor']);
    expect(priorityStore.get<{ priority: string }>('task-1', { priority: 'low' })).toEqual({
      priority: 'high',
    });
    expect(tagStore.keys()).toEqual(['task-1']);

    adapter.setItem('defter:ns:tag-plugin:corrupt', '{bozuk-json');
    expect(() => tagStore.get('corrupt', [])).toThrow(StorageReadError);
  });

  it('LocalStorageAdapter tarayıcı depolamasını sarmalar ve kota hatasını çevirir', () => {
    const backing = new Map<string, string>();
    const fakeStorage: Storage = {
      get length() {
        return backing.size;
      },
      clear: () => backing.clear(),
      getItem: (key: string) => backing.get(key) ?? null,
      key: (index: number) => Array.from(backing.keys())[index] ?? null,
      removeItem: (key: string) => {
        backing.delete(key);
      },
      setItem: (key: string, value: string) => {
        backing.set(key, value);
      },
    };

    const adapter = new LocalStorageAdapter(fakeStorage);
    adapter.setItem('defter:local:1', 'merhaba');
    expect(adapter.getItem('defter:local:1')).toBe('merhaba');
    expect(adapter.listKeys('defter:local:')).toEqual(['defter:local:1']);
    adapter.removeItem('defter:local:1');
    expect(adapter.getItem('defter:local:1')).toBeNull();

    const fullStorage: Storage = {
      ...fakeStorage,
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    const fullAdapter = new LocalStorageAdapter(fullStorage);
    expect(() => fullAdapter.setItem('defter:x', 'y')).toThrow(StorageWriteError);
  });
});
