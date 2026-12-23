import { describe, expect, it } from 'vitest';
import {
  CORRUPTED_BACKUP_KEY,
  CoreValidationError,
  ITEMS_STORAGE_KEY,
  WorkspaceStore,
} from '../src/core';
import { MemoryStorageAdapter, StorageWriteError } from '../src/storage';

describe('Çekirdek WorkspaceStore', () => {
  it('not oluşturur, düzenler, siler ve kalıcı olarak saklar', () => {
    const adapter = new MemoryStorageAdapter();
    const store = new WorkspaceStore(adapter, { seedOnEmpty: false });

    const note = store.createNote({ title: 'Ders Notu', content: 'İlk içerik' });
    expect(store.getNotes()).toHaveLength(1);

    const updated = store.updateNote(note.id, {
      title: 'Güncel Ders Notu',
      content: 'Güncellenmiş metin',
    });
    expect(updated.title).toBe('Güncel Ders Notu');

    // Yeniden başlatma simülasyonu
    const reloaded = new WorkspaceStore(adapter, { seedOnEmpty: false });
    expect(reloaded.getNotes()[0].content).toBe('Güncellenmiş metin');

    reloaded.deleteNote(note.id);
    expect(reloaded.getNotes()).toHaveLength(0);
  });

  it('görev oluşturur, tamamlanma durumunu değiştirir ve siler', () => {
    const adapter = new MemoryStorageAdapter();
    const store = new WorkspaceStore(adapter, { seedOnEmpty: false });

    const task = store.createTask({ title: 'Raporu teslim et' });
    expect(task.completed).toBe(false);

    const toggled = store.toggleTask(task.id);
    expect(toggled.completed).toBe(true);
    expect(store.getTasks({ status: 'completed' })).toHaveLength(1);
    expect(store.getTasks({ status: 'active' })).toHaveLength(0);

    store.deleteTask(task.id);
    expect(store.getTasks()).toHaveLength(0);
  });

  it('boş başlıkta CoreValidationError fırlatır', () => {
    const store = new WorkspaceStore(new MemoryStorageAdapter(), { seedOnEmpty: false });

    expect(() => store.createTask({ title: '   ' })).toThrow(CoreValidationError);
    expect(() => store.createNote({ title: '' })).toThrow(CoreValidationError);
  });

  it('Türkçe İ/i ve I/ı duyarlı arama yapar', () => {
    const store = new WorkspaceStore(new MemoryStorageAdapter(), { seedOnEmpty: false });
    store.createNote({ title: 'İçerik Planı', content: 'Işık ayarları ve iletişim' });
    store.createTask({ title: 'İstanbul sunum provası' });

    expect(store.getNotes({ query: 'içerik' })).toHaveLength(1);
    expect(store.getNotes({ query: 'ışık' })).toHaveLength(1);
    expect(store.getTasks({ query: 'istanbul' })).toHaveLength(1);
  });

  it('bozuk JSON verisini çökmeden yedekler ve hata bilgisini kaydeder', () => {
    const adapter = new MemoryStorageAdapter();
    adapter.setItem(ITEMS_STORAGE_KEY, '{bozuk-json');

    const store = new WorkspaceStore(adapter, { seedOnEmpty: true });
    expect(store.getAllItems()).toHaveLength(0);
    expect(store.getLastError()?.message).toContain('okunamadı');
    expect(adapter.getItem(CORRUPTED_BACKUP_KEY)).toBe('{bozuk-json');
  });

  it('depolama yazma hatasında durumu bozmadan StorageWriteError fırlatır', () => {
    const adapter = new MemoryStorageAdapter();
    const store = new WorkspaceStore(adapter, { seedOnEmpty: false });
    store.createTask({ title: 'Güvenli görev' });

    adapter.failOnWrite = true;
    expect(() => store.createTask({ title: 'Kaydedilemeyecek görev' })).toThrow(StorageWriteError);
    expect(store.getTasks()).toHaveLength(1);
  });
});
