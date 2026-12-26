import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '../src/App';
import { WorkspaceStore } from '../src/core';
import { PluginManager, PluginRegistry } from '../src/plugin-manager';
import { BUILTIN_PLUGINS } from '../src/plugins';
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

  it('N kısayolu yazım alanı dışındayken yeni görev girişine odaklanır', async () => {
    const user = userEvent.setup();
    renderWithFreshStore(false);

    await user.click(document.body);
    await user.keyboard('n');
    expect(screen.getByLabelText('Yeni görev başlığı')).toHaveFocus();
  });

  it('tıklanan görevin ve notun ayrıntılarını doğrudan ilgili satırın altında genişletir ve daraltır', async () => {
    const user = userEvent.setup();
    const store = renderWithFreshStore(false);
    act(() => {
      store.createTask({ title: 'Birinci Görev' });
      store.createTask({ title: 'İkinci Görev' });
      store.createNote({ title: 'Birinci Not', content: 'Not içeriği bir' });
      store.createNote({ title: 'İkinci Not', content: 'Not içeriği iki' });
    });

    // Görevler ekranında tıklanan satırın içinde (altında) açılır, tekrar tıklanınca kapanır
    await user.click(screen.getByRole('button', { name: /^Görevler/ }));
    expect(screen.queryByRole('region', { name: 'Görev ayrıntıları' })).not.toBeInTheDocument();

    const taskBtn = screen.getByRole('button', { name: 'Birinci Görev' });
    await user.click(taskBtn);
    const taskRowItem = taskBtn.closest('li') as HTMLElement;
    expect(within(taskRowItem).getByRole('region', { name: 'Görev ayrıntıları' })).toBeInTheDocument();

    await user.click(taskBtn);
    expect(screen.queryByRole('region', { name: 'Görev ayrıntıları' })).not.toBeInTheDocument();

    // Notlar ekranında tıklanan notun altında açılır ve başlığa tekrar tıklanınca kapanır
    await user.click(screen.getByRole('button', { name: /^Notlar/ }));
    const firstNoteBtn = screen.getByRole('button', { name: /Birinci Not/ });
    const secondNoteBtn = screen.getByRole('button', { name: /İkinci Not/ });
    const firstNoteArticle = firstNoteBtn.closest('article') as HTMLElement;
    const secondNoteArticle = secondNoteBtn.closest('article') as HTMLElement;

    // İlk açılışta en güncel not (İkinci Not) açık başlar; Birinci Not'a tıklayınca onun altında genişler
    expect(within(secondNoteArticle).getByRole('region', { name: 'Not düzenleyici' })).toBeInTheDocument();
    await user.click(firstNoteBtn);
    expect(within(firstNoteArticle).getByRole('region', { name: 'Not düzenleyici' })).toBeInTheDocument();
    expect(within(secondNoteArticle).queryByRole('region', { name: 'Not düzenleyici' })).not.toBeInTheDocument();

    await user.click(firstNoteBtn);
    expect(screen.queryByRole('region', { name: 'Not düzenleyici' })).not.toBeInTheDocument();
  });

  it('varsayılan BUILTIN_PLUGINS yalnızca iki gerçek eklentiyi temiz biçimde listeler', async () => {
    const user = userEvent.setup();
    const adapter = new MemoryStorageAdapter();
    const store = new WorkspaceStore(adapter, { seedOnEmpty: false });
    const registry = new PluginRegistry();
    for (const plugin of BUILTIN_PLUGINS) {
      registry.registerSafely(plugin);
    }
    const pluginManager = new PluginManager(registry, store, adapter);
    pluginManager.initialize();
    render(<App store={store} pluginManager={pluginManager} />);

    await user.click(screen.getByRole('button', { name: /^Eklentiler/ }));
    expect(BUILTIN_PLUGINS).toHaveLength(2);
    expect(screen.getByText('Etiketler')).toBeInTheDocument();
    expect(screen.getByText('Öncelik ve Son Tarih')).toBeInTheDocument();
    expect(screen.queryByText(/Eski Arşiv Biçimi/)).not.toBeInTheDocument();
    expect(screen.queryByText(/yuvalar:/)).not.toBeInTheDocument();
  });

  it('Tamamlanan filtresi seçiliyken yeni görev eklendiğinde filtre Tümü olur ve görev hemen görünür', async () => {
    const user = userEvent.setup();
    renderWithFreshStore(false);

    await user.click(screen.getByRole('button', { name: /^Görevler/ }));
    await user.click(screen.getByRole('button', { name: 'Tamamlanan' }));
    await user.type(screen.getByLabelText('Yeni görev başlığı'), 'Görünür yeni görev{Enter}');

    expect(screen.getByRole('button', { name: 'Görünür yeni görev' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tümü' }).className).toMatch(/filterBtnActive/);
  });

  it('Eklentiler sekmesindeyken arama kutusuna yazıldığında otomatik olarak sonuç görünümüne geçer', async () => {
    const user = userEvent.setup();
    const store = renderWithFreshStore(false);
    act(() => {
      store.createTask({ title: 'Sunum notlarını gözden geçir' });
      store.createTask({ title: 'Başka bir madde' });
    });

    await user.click(screen.getByRole('button', { name: /^Eklentiler/ }));
    expect(screen.getByRole('heading', { name: 'Eklentiler' })).toBeInTheDocument();

    const searchInput = screen.getByLabelText('Görev ve notlarda ara');
    await user.type(searchInput, 'sunum');

    expect(screen.getByRole('heading', { name: 'Bugün' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sunum notlarını gözden geçir' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Başka bir madde' })).not.toBeInTheDocument();
  });
});
