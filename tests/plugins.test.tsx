import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '../src/App';
import { WorkspaceStore } from '../src/core';
import { PluginManager, PluginRegistry } from '../src/plugin-manager';
import {
  createPriorityDeadlinePlugin,
  createTagPlugin,
  legacyIncompatiblePlugin,
} from '../src/plugins';
import { addDaysToIso, describeDueDate } from '../src/plugins/priority-deadline-plugin';
import { MemoryStorageAdapter } from '../src/storage';

function renderWithPlugins(options?: { seedOnEmpty?: boolean; now?: Date }) {
  const now = options?.now ?? new Date(2026, 11, 25, 10, 0, 0);
  const adapter = new MemoryStorageAdapter();
  const store = new WorkspaceStore(adapter, {
    seedOnEmpty: options?.seedOnEmpty ?? true,
    now: () => now,
  });
  const registry = new PluginRegistry();
  const tagInstance = createTagPlugin();
  const priorityInstance = createPriorityDeadlinePlugin();
  registry.registerSafely(tagInstance);
  registry.registerSafely(priorityInstance);
  registry.registerSafely(legacyIncompatiblePlugin);

  const pluginManager = new PluginManager(registry, store, adapter);
  pluginManager.initialize();

  render(<App store={store} pluginManager={pluginManager} />);
  return { adapter, store, registry, pluginManager, now };
}

describe('DefterCore Eklentileri (Tag + Priority & Deadline)', () => {
  it('Etiketler eklentisi görev ve notlara çoklu etiket ekler, filtreler ve katalogdan siler', async () => {
    const user = userEvent.setup();
    renderWithPlugins({ seedOnEmpty: true });

    // Görevler ekranına geç ve bir görevi seç
    await user.click(screen.getByRole('button', { name: /^Görevler/ }));
    await user.click(
      screen.getByRole('button', { name: 'Yazılım Mühendisliği ara raporunu düzenle ve teslim et' }),
    );

    // Başlangıç etiketleri (#okul, #rapor) hem satırda hem editörde görünür ve manifest rengini taşır
    const detailPane = screen.getByRole('region', { name: 'Görev ayrıntıları' });
    expect(within(detailPane).getByRole('button', { name: '#okul etiketini kaldır' })).toBeInTheDocument();
    expect(within(detailPane).getByRole('button', { name: '#rapor etiketini kaldır' })).toBeInTheDocument();

    const tagLayer = document.querySelector('[data-plugin-id="tag-plugin"]') as HTMLElement | null;
    expect(tagLayer).not.toBeNull();
    expect(tagLayer?.style.getPropertyValue('--plugin-ink')).toBe('#2347C5');

    // Boş etiket doğrulaması
    await user.click(within(detailPane).getByRole('button', { name: 'Etiket ekle' }));
    expect(within(detailPane).getByRole('alert')).toHaveTextContent('Geçerli bir etiket adı girin.');

    // Yeni etiket ekle (Türkçe normalizasyon kontrolü)
    const tagInput = within(detailPane).getByLabelText('Yeni etiket adı');
    await user.type(tagInput, '#Vize Hazırlık');
    await user.click(within(detailPane).getByRole('button', { name: 'Etiket ekle' }));
    expect(
      within(detailPane).getByRole('button', { name: '#vize-hazırlık etiketini kaldır' }),
    ).toBeInTheDocument();

    // Etiket filtresi uygula
    const tagFilterGroup = screen.getByRole('group', { name: 'Etikete göre filtrele' });
    await user.click(within(tagFilterGroup).getByRole('button', { name: '#vize-hazırlık' }));
    const taskList = screen.getByRole('region', { name: 'Görev listesi' });
    expect(
      within(taskList).getByRole('button', {
        name: 'Yazılım Mühendisliği ara raporunu düzenle ve teslim et',
      }),
    ).toBeInTheDocument();
    expect(
      within(taskList).queryByRole('button', {
        name: '12 dakikalık sunum ve canlı demo provasını yap',
      }),
    ).not.toBeInTheDocument();

    // Katalogdan silme
    await user.click(within(detailPane).getByRole('button', { name: 'Etiketleri yönet' }));
    await user.click(
      within(detailPane).getByRole('button', { name: '#vize-hazırlık etiketini katalogdan sil' }),
    );
    expect(
      within(detailPane).queryByRole('button', { name: '#vize-hazırlık etiketini kaldır' }),
    ).not.toBeInTheDocument();

    // Notlar ekranında etiket atama ve filtreleme
    await user.click(screen.getByRole('button', { name: /^Notlar/ }));
    const noteEditor = screen.getByRole('region', { name: 'Not düzenleyici' });
    const noteTagInput = within(noteEditor).getByLabelText('Yeni etiket adı');
    await user.type(noteTagInput, 'ödev');
    await user.click(within(noteEditor).getByRole('button', { name: 'Etiket ekle' }));
    expect(within(noteEditor).getByRole('button', { name: '#ödev etiketini kaldır' })).toBeInTheDocument();

    const noteFilterGroup = screen.getByRole('group', { name: 'Etikete göre filtrele' });
    await user.click(within(noteFilterGroup).getByRole('button', { name: '#ödev' }));
    expect(screen.getByRole('region', { name: 'Not dizini' })).toHaveTextContent('Canlı Sunum Demo Akışı');
  });

  it('describeDueDate yaklaşan, bugün, yarın, geciken ve tamamlanan görevleri doğru etiketler', () => {
    const now = new Date(2026, 11, 25, 10, 0, 0);
    expect(describeDueDate(addDaysToIso(now, -2), false, now)).toEqual({
      label: '2 gün gecikti',
      tone: 'overdue',
      days: -2,
    });
    expect(describeDueDate(addDaysToIso(now, 0), false, now)).toEqual({
      label: 'Bugün',
      tone: 'soon',
      days: 0,
    });
    expect(describeDueDate(addDaysToIso(now, 1), false, now)).toEqual({
      label: 'Yarın',
      tone: 'soon',
      days: 1,
    });
    expect(describeDueDate(addDaysToIso(now, 3), false, now)).toEqual({
      label: '3 gün kaldı',
      tone: 'soon',
      days: 3,
    });
    expect(describeDueDate(addDaysToIso(now, 5), false, now)).toEqual({
      label: '5 gün kaldı',
      tone: 'plain',
      days: 5,
    });
    expect(describeDueDate(addDaysToIso(now, -1), true, now)?.tone).toBe('completed');
  });

  it('Öncelik ve Son Tarih eklentisi Bugün özetini, filtrelemeyi ve sıralamayı çalıştırır', async () => {
    const user = userEvent.setup();
    renderWithPlugins({ seedOnEmpty: true });

    // Bugün ekranında yaklaşan son tarihler (today.aside) ve erişilebilir öncelik metinleri görünür
    const aside = screen.getByLabelText('Yaklaşan ve geciken son tarihler');
    expect(aside).toHaveTextContent('1 gün gecikti');
    expect(aside).toHaveTextContent('Bugün');
    expect(aside).toHaveTextContent('2 gün kaldı');
    expect(screen.getAllByText('Yüksek öncelik').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('Orta öncelik').length).toBeGreaterThanOrEqual(1);

    // Görevler ekranında filtreleme
    await user.click(screen.getByRole('button', { name: /^Görevler/ }));
    const priorityFilterGroup = screen.getByRole('group', { name: 'Önceliğe göre filtrele' });
    await user.click(within(priorityFilterGroup).getByRole('button', { name: 'Orta' }));

    const taskList = screen.getByRole('region', { name: 'Görev listesi' });
    expect(
      within(taskList).getByRole('button', {
        name: 'Use Case ve Bileşen diyagramlarını koda göre doğrula',
      }),
    ).toBeInTheDocument();
    expect(
      within(taskList).queryByRole('button', {
        name: '12 dakikalık sunum ve canlı demo provasını yap',
      }),
    ).not.toBeInTheDocument();

    // Filtreyi sıfırla ve son tarihe göre sırala
    await user.click(within(priorityFilterGroup).getByRole('button', { name: 'Tümü' }));
    await user.selectOptions(screen.getByLabelText('Görev sıralaması'), 'dueDate');

    const rows = within(taskList).getAllByRole('listitem');
    expect(rows[0]).toHaveTextContent('Git deposunu oluştur'); // -2 gün (tamamlandı ama tarih en eski)
    expect(rows[1]).toHaveTextContent('Use Case ve Bileşen'); // -1 gün
  });

  it('Canlı demo akışı: yeni görev -> etiket + öncelik + son tarih -> kapat -> doğrula -> aç -> veri korunumu', async () => {
    const user = userEvent.setup();
    const { now } = renderWithPlugins({ seedOnEmpty: false });
    const dueIso = addDaysToIso(now, 1);

    // 1. Yeni görev oluştur (Görevler ekranında)
    await user.click(screen.getByRole('button', { name: /^Görevler/ }));
    const quickInput = screen.getByLabelText('Yeni görev başlığı');
    await user.type(quickInput, 'Sunum slaytlarını son kez kontrol et{Enter}');

    const detailPane = screen.getByRole('region', { name: 'Görev ayrıntıları' });
    expect(detailPane).toBeInTheDocument();

    // 2. #vize etiketi, Yüksek öncelik ve Yarın son tarih ekle
    await user.type(within(detailPane).getByLabelText('Yeni etiket adı'), 'vize');
    await user.click(within(detailPane).getByRole('button', { name: 'Etiket ekle' }));

    const priorityGroup = within(detailPane).getByRole('group', { name: 'Görev önceliği' });
    await user.click(within(priorityGroup).getByRole('button', { name: 'Yüksek' }));

    const dateInput = within(detailPane).getByLabelText('Son tarih');
    await user.type(dateInput, dueIso);

    const taskList = screen.getByRole('region', { name: 'Görev listesi' });
    expect(taskList).toHaveTextContent('#vize');
    expect(taskList).toHaveTextContent('Yarın');
    expect(taskList).toHaveTextContent('Yüksek öncelik');

    // 3. Alttaki Katman Çubuğundan iki eklentiyi de kapat
    const layerBar = screen.getByLabelText('Katman çubuğu');
    await user.click(within(layerBar).getByRole('button', { name: 'Etiketler: açık' }));
    await user.click(within(layerBar).getByRole('button', { name: 'Öncelik ve Son Tarih: açık' }));

    // Çekirdek görev hâlâ görünür, ancak eklenti katmanları ve renkleri kalkmıştır
    expect(taskList).toHaveTextContent('Sunum slaytlarını son kez kontrol et');
    expect(taskList).not.toHaveTextContent('#vize');
    expect(taskList).not.toHaveTextContent('Yarın');
    expect(taskList).not.toHaveTextContent('Yüksek öncelik');
    expect(document.querySelector('[data-plugin-id="tag-plugin"]')).toBeNull();
    expect(document.querySelector('[data-plugin-id="priority-deadline-plugin"]')).toBeNull();

    // 4. İki eklentiyi tekrar aç -> veriler ScopedStorage'dan silinmeden geri gelir
    await user.click(within(layerBar).getByRole('button', { name: 'Etiketler: kapalı' }));
    await user.click(within(layerBar).getByRole('button', { name: 'Öncelik ve Son Tarih: kapalı' }));

    expect(taskList).toHaveTextContent('#vize');
    expect(taskList).toHaveTextContent('Yarın');
    expect(taskList).toHaveTextContent('Yüksek öncelik');
  });

  it('Uyumsuz demo eklentisi Eklentiler ekranında Yüklenemedi olarak görünür', async () => {
    const user = userEvent.setup();
    renderWithPlugins({ seedOnEmpty: true });

    await user.click(screen.getByRole('button', { name: /^Eklentiler/ }));
    expect(screen.getByText('Etiketler')).toBeInTheDocument();
    expect(screen.getByText('Öncelik ve Son Tarih')).toBeInTheDocument();
    expect(screen.getByText('Eski Arşiv Biçimi (Uyumsuz Sürüm)')).toBeInTheDocument();
    expect(screen.getByText('Yüklenemedi')).toBeInTheDocument();
  });
});
