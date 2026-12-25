import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '../src/App';
import { WorkspaceStore } from '../src/core';
import { PluginManager, PluginRegistry } from '../src/plugin-manager';
import { MemoryStorageAdapter } from '../src/storage';

function renderWithFreshStore(seedOnEmpty = false) {
  const adapter = new MemoryStorageAdapter();
  const store = new WorkspaceStore(adapter, { seedOnEmpty });
  const registry = new PluginRegistry();
  const pluginManager = new PluginManager(registry, store, adapter);
  pluginManager.initialize();
  render(<App store={store} pluginManager={pluginManager} />);
  return store;
}

describe('DefterCore Çalışma Alanı Arayüzü', () => {
  it('görev ekler, tamamlandı olarak işaretler ve boş başlıkta hata uyarısı gösterir', async () => {
    const user = userEvent.setup();
    renderWithFreshStore(false);

    const input = screen.getByLabelText('Yeni görev başlığı');
    await user.click(screen.getByRole('button', { name: 'Ekle' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Başlık boş bırakılamaz.');

    await user.type(input, 'Eklenti testlerini çalıştır{Enter}');
    expect(screen.getByText('Eklenti testlerini çalıştır')).toBeInTheDocument();

    const checkbox = screen.getByRole('checkbox', {
      name: 'Eklenti testlerini çalıştır görevini tamamlandı olarak işaretle',
    });
    await user.click(checkbox);
    expect(screen.getByText('Bugün için bekleyen görev kalmadı.')).toBeInTheDocument();
  });

  it('Notlar ekranında not oluşturur, düzenler ve siler', async () => {
    const user = userEvent.setup();
    renderWithFreshStore(false);

    await user.click(screen.getByRole('button', { name: /^Notlar/ }));
    await user.click(screen.getByRole('button', { name: 'Yeni not' }));

    const titleInput = screen.getByLabelText('Not başlığı');
    await user.clear(titleInput);
    await user.type(titleInput, 'Mimari Özet');
    await user.tab();

    const bodyArea = screen.getByLabelText('Not metni');
    await user.type(bodyArea, 'Çekirdek tek renk mürekkeple çizilir.');
    expect(screen.getByDisplayValue('Çekirdek tek renk mürekkeple çizilir.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Notu sil' }));
    expect(screen.getByText('Henüz not oluşturulmadı.')).toBeInTheDocument();
  });

  it('Türkçe aramada İ/i dönüşümünü doğru eşleştirir ve Yuvaları göster anahtarını çalıştırır', async () => {
    const user = userEvent.setup();
    const store = renderWithFreshStore(false);
    act(() => {
      store.createTask({ title: 'İstanbul raporu' });
      store.createTask({ title: 'Alışveriş listesi' });
    });

    const searchInput = screen.getByLabelText('Görev ve notlarda ara');
    await user.type(searchInput, 'istanbul');
    expect(screen.getByText('İstanbul raporu')).toBeInTheDocument();
    expect(screen.queryByText('Alışveriş listesi')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Yuvaları göster' }));
    expect(screen.getByText('task.margin · boş')).toBeInTheDocument();
    expect(screen.getByText('task.meta · boş')).toBeInTheDocument();
    expect(screen.getByText('today.aside · boş')).toBeInTheDocument();
  });

  it('görev ve not başlığı boş bırakıldığında hata gösterir ve eski geçerli başlığa döner (Enter/Escape destekli)', async () => {
    const user = userEvent.setup();
    const store = renderWithFreshStore(false);
    act(() => {
      store.createTask({ title: 'İlk Görev Başlığı' });
      store.createNote({ title: 'İlk Not Başlığı', content: 'Örnek içerik' });
    });

    // Görev başlığı: boş bırak + Enter -> uyarı + eski başlığa dönüş
    await user.click(screen.getByRole('button', { name: /^Görevler/ }));
    await user.click(screen.getByRole('button', { name: 'İlk Görev Başlığı' }));
    const taskTitleInput = screen.getByLabelText('Başlık') as HTMLInputElement;
    await user.clear(taskTitleInput);
    await user.keyboard('{Enter}');

    expect(screen.getByRole('alert')).toHaveTextContent('Başlık boş bırakılamaz.');
    expect(taskTitleInput.value).toBe('İlk Görev Başlığı');

    // Escape taslağı iptal eder
    await user.type(taskTitleInput, ' İptal Edilecek');
    await user.keyboard('{Escape}');
    expect(taskTitleInput.value).toBe('İlk Görev Başlığı');

    // Geçerli yeni başlık + Enter kaydeder ve hatayı temizler
    await user.clear(taskTitleInput);
    await user.type(taskTitleInput, 'Güncel Görev{Enter}');
    expect(taskTitleInput.value).toBe('Güncel Görev');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Güncel Görev' })).toBeInTheDocument();

    // Not başlığı: boş bırak + blur -> uyarı + eski başlığa dönüş
    await user.click(screen.getByRole('button', { name: /^Notlar/ }));
    const noteTitleInput = screen.getByLabelText('Not başlığı') as HTMLInputElement;
    await user.clear(noteTitleInput);
    await user.tab();

    expect(screen.getByRole('alert')).toHaveTextContent('Başlık boş bırakılamaz.');
    expect(noteTitleInput.value).toBe('İlk Not Başlığı');
  });

  it('/ kısayolu yazım alanı dışındayken arama kutusuna odaklanır, input içindeyken normal yazar', async () => {
    const user = userEvent.setup();
    renderWithFreshStore(false);

    const searchInput = screen.getByLabelText('Görev ve notlarda ara');
    const quickTaskInput = screen.getByLabelText('Yeni görev başlığı');

    await user.click(document.body);
    await user.keyboard('/');
    expect(searchInput).toHaveFocus();

    await user.click(quickTaskInput);
    await user.keyboard('a/b');
    expect(quickTaskInput).toHaveValue('a/b');
    expect(quickTaskInput).toHaveFocus();
  });
});
