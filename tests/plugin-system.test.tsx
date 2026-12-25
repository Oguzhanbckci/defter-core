import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import { WorkspaceStore } from '../src/core';
import {
  SUPPORTED_PLUGIN_API_VERSION,
  type DefterPlugin,
} from '../src/plugin-api';
import {
  PluginManager,
  PluginRegistrationError,
  PluginRegistry,
} from '../src/plugin-manager';
import { faultyRenderDemoPlugin, legacyIncompatiblePlugin } from '../src/plugins';
import {
  MemoryStorageAdapter,
  StorageReadError,
  StorageWriteError,
  type StorageAdapter,
} from '../src/storage';

function createSamplePlugin(overrides?: Partial<DefterPlugin>): DefterPlugin {
  return {
    manifest: {
      id: 'ornek-eklenti',
      name: 'Örnek Katman',
      version: '1.0.0',
      apiVersion: SUPPORTED_PLUGIN_API_VERSION,
      description: 'Test amaçlı sözleşmeye uygun örnek eklenti.',
      ink: '#2347C5',
      slots: ['task.meta'],
      defaultEnabled: true,
    },
    activate(context) {
      context.registerSlot('task.meta', ({ task }) =>
        task ? <span data-testid={`meta-${task.id}`}>#test</span> : null,
      );
    },
    renderPreview: () => <span>#örnek</span>,
    ...overrides,
  };
}

describe('PluginRegistry Sözleşme Doğrulaması', () => {
  it('geçerli eklentiyi kaydeder ve yinelenen ID kaydını reddeder', () => {
    const registry = new PluginRegistry();
    const plugin = createSamplePlugin();

    registry.register(plugin);
    expect(registry.has('ornek-eklenti')).toBe(true);
    expect(() => registry.register(plugin)).toThrow(PluginRegistrationError);
  });

  it('uyumsuz apiVersion ve geçersiz mürekkep rengini reddeder', () => {
    const registry = new PluginRegistry();

    expect(() => registry.register(legacyIncompatiblePlugin)).toThrow(PluginRegistrationError);
    expect(() =>
      registry.register(
        createSamplePlugin({
          manifest: {
            ...createSamplePlugin().manifest,
            id: 'kotu-renk',
            ink: 'mavi',
          },
        }),
      ),
    ).toThrow(PluginRegistrationError);

    const safeResult = registry.registerSafely(legacyIncompatiblePlugin);
    expect(safeResult.ok).toBe(false);
    expect(registry.getRejectedPlugins()).toHaveLength(1);
    expect(registry.getRejectedPlugins()[0].reason).toContain('99.0.0');
  });

  it('geçersiz kimlik, eksik activate ve tanımsız yuva adını reddeder', () => {
    const registry = new PluginRegistry();
    const base = createSamplePlugin().manifest;

    expect(() =>
      registry.register(createSamplePlugin({ manifest: { ...base, id: 'BuyukHarf' } })),
    ).toThrow(PluginRegistrationError);

    expect(() =>
      registry.register({
        manifest: { ...base, id: 'eksik-activate' },
      } as unknown as DefterPlugin),
    ).toThrow(PluginRegistrationError);

    expect(() =>
      registry.register(
        createSamplePlugin({
          manifest: {
            ...base,
            id: 'bilinmeyen-yuva',
            slots: ['unknown.slot' as never],
          },
        }),
      ),
    ).toThrow(PluginRegistrationError);
  });
});

describe('PluginManager Yaşam Döngüsü ve İzolasyon', () => {
  it('activate/deactivate çağırır, durum ve ScopedStorage verisini korur', () => {
    const adapter = new MemoryStorageAdapter();
    const store = new WorkspaceStore(adapter, { seedOnEmpty: false });
    const registry = new PluginRegistry();
    const onActivate = vi.fn();
    const onDeactivate = vi.fn();
    const onTaskCreated = vi.fn();

    const plugin: DefterPlugin = {
      manifest: createSamplePlugin().manifest,
      activate(context) {
        onActivate();
        context.storage.set('etiketler', ['okul', 'rapor']);
        context.events.on('task:created', onTaskCreated);
        context.registerSlot('task.meta', () => 'meta');
      },
      deactivate() {
        onDeactivate();
      },
    };
    registry.register(plugin);

    const manager = new PluginManager(registry, store, adapter);
    manager.initialize();
    expect(onActivate).toHaveBeenCalledTimes(1);
    expect(manager.isEnabled('ornek-eklenti')).toBe(true);

    store.createTask({ title: 'Olay testi' });
    expect(onTaskCreated).toHaveBeenCalledTimes(1);

    manager.disablePlugin('ornek-eklenti');
    expect(onDeactivate).toHaveBeenCalledTimes(1);
    expect(manager.isEnabled('ornek-eklenti')).toBe(false);
    expect(manager.renderSlot('task.meta', { view: 'tasks' }).items).toHaveLength(0);

    // Devre dışı iken yeni olaylar iletilmez
    store.createTask({ title: 'Kapalıyken eklenen' });
    expect(onTaskCreated).toHaveBeenCalledTimes(1);

    // Kapatılmış eklentinin ScopedStorage verisi korunmuş olmalı
    expect(adapter.getItem('defter:ns:ornek-eklenti:etiketler')).toBe('["okul","rapor"]');

    // Yeniden başlatma simülasyonu: disabled durumu kalıcı olmalı
    const restartedManager = new PluginManager(registry, store, adapter);
    restartedManager.initialize();
    expect(restartedManager.isEnabled('ornek-eklenti')).toBe(false);
  });

  it('activate sırasında hata fırlatan eklentiyi izole eder', () => {
    const adapter = new MemoryStorageAdapter();
    const store = new WorkspaceStore(adapter, { seedOnEmpty: false });
    const registry = new PluginRegistry();
    registry.register(
      createSamplePlugin({
        manifest: {
          ...createSamplePlugin().manifest,
          id: 'bozuk-eklenti',
          name: 'Bozuk Eklenti',
        },
        activate() {
          throw new Error('Başlatma hatası simülasyonu');
        },
      }),
    );

    const manager = new PluginManager(registry, store, adapter);
    manager.initialize();
    expect(manager.getPluginStatus('bozuk-eklenti')).toBe('error');
    expect(manager.getPluginDescriptors()[0].errorMessage).toContain('Başlatma hatası');
  });

  it('manifestte beyan edilmeyen yuvaya kayıt yapılmasını engeller', () => {
    const adapter = new MemoryStorageAdapter();
    const store = new WorkspaceStore(adapter, { seedOnEmpty: false });
    const registry = new PluginRegistry();
    registry.register(
      createSamplePlugin({
        manifest: {
          ...createSamplePlugin().manifest,
          id: 'izinsiz-yuva',
          slots: ['task.meta'],
        },
        activate(context) {
          context.registerSlot('today.aside', () => 'izinsiz');
        },
      }),
    );

    const manager = new PluginManager(registry, store, adapter);
    manager.initialize();
    expect(manager.getPluginStatus('izinsiz-yuva')).toBe('error');
    expect(manager.getPluginDescriptors()[0].errorMessage).toContain('today.aside');
  });
});

describe('Katman Çubuğu ve Eklentiler Ekranı Entegrasyonu', () => {
  it('eklentiyi alt çubuktan kapatıp açar ve uyumsuz sürümü Yüklenemedi olarak gösterir', async () => {
    const user = userEvent.setup();
    const adapter = new MemoryStorageAdapter();
    const store = new WorkspaceStore(adapter, { seedOnEmpty: false });
    const task = store.createTask({ title: 'Demo görevi' });

    const registry = new PluginRegistry();
    registry.registerSafely(createSamplePlugin());
    registry.registerSafely(legacyIncompatiblePlugin);

    const manager = new PluginManager(registry, store, adapter);
    manager.initialize();

    render(<App store={store} pluginManager={manager} />);

    // Eklenti çıktısı kendi rengiyle görev satırında görünür
    const metaEl = screen.getByTestId(`meta-${task.id}`);
    expect(metaEl).toBeInTheDocument();
    expect(metaEl.parentElement).toHaveStyle({ color: '#2347C5' });

    // Alt Katman Çubuğundan kapat
    await user.click(screen.getByRole('button', { name: 'Örnek Katman: açık' }));
    expect(screen.queryByTestId(`meta-${task.id}`)).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(
      'Örnek Katman kapalı. Kayıtlı verilerin silinmedi.',
    );

    // Eklentiler ekranına geç ve uyumsuz sürüm kaydını kontrol et
    await user.click(screen.getByRole('button', { name: /^Eklentiler/ }));
    expect(screen.getByText('Yüklenemedi')).toBeInTheDocument();
    expect(screen.getByText(/Uyumsuz eklenti API sürümü \(99\.0\.0\)/)).toBeInTheDocument();
    expect(
      screen.getByText('Eklenti kapalı — katman gizlendi, kayıtlı veriler korunuyor.'),
    ).toBeInTheDocument();

    // Tekrar aç ve canlı önizlemenin döndüğünü doğrula
    await user.click(screen.getByRole('switch', { name: 'Örnek Katman eklentisini aç' }));
    expect(screen.getByText('#örnek')).toBeInTheDocument();
  });

  it('SlotErrorBoundary render sırasında çöken eklentiyi yalıtır; çekirdek ve diğer eklentiler çalışır', async () => {
    const user = userEvent.setup();
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const adapter = new MemoryStorageAdapter();
      const store = new WorkspaceStore(adapter, { seedOnEmpty: false });
      const registry = new PluginRegistry();

      const healthyPlugin = createSamplePlugin({
        manifest: {
          ...createSamplePlugin().manifest,
          id: 'saglam-eklenti',
          name: 'Sağlam Katman',
          slots: ['today.aside'],
          defaultEnabled: true,
        },
        activate(context) {
          context.registerSlot('today.aside', () => (
            <div data-testid="healthy-aside">Sağlam eklenti aktif</div>
          ));
        },
      });

      const enabledCrashDemo: DefterPlugin = {
        ...faultyRenderDemoPlugin,
        manifest: { ...faultyRenderDemoPlugin.manifest, defaultEnabled: true },
      };

      registry.registerSafely(healthyPlugin);
      registry.registerSafely(enabledCrashDemo);

      const manager = new PluginManager(registry, store, adapter);
      manager.initialize();

      render(<App store={store} pluginManager={manager} />);

      // Çöken eklenti yalnızca kendi yuvasında hata kutusuna düşer
      const crashAlert = screen.getByRole('alert');
      expect(crashAlert).toHaveTextContent('Çalışma Zamanı Hata Demosu (today.aside) hatası yalıtıldı');
      expect(crashAlert).toHaveTextContent('Simüle edilen çalışma zamanı bileşen hatası.');

      // Diğer sağlıklı eklenti çalışmaya devam eder
      expect(screen.getByTestId('healthy-aside')).toBeInTheDocument();

      // Çekirdek görev oluşturma ve tamamlama kesintisiz çalışır
      await user.type(screen.getByLabelText('Yeni görev başlığı'), 'Çökme sonrası görev{Enter}');
      expect(screen.getByText('Çökme sonrası görev')).toBeInTheDocument();

      // Hatalı eklenti kapatıldığında hata kutusu temizlenir
      const layerBar = screen.getByLabelText('Katman çubuğu');
      await user.click(
        within(layerBar).getByRole('button', { name: 'Çalışma Zamanı Hata Demosu: açık' }),
      );
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(screen.getByTestId('healthy-aside')).toBeInTheDocument();
    } finally {
      errorSpy.mockRestore();
    }
  });
});

describe('Çekirdek Bağımsızlığı (Mimari Sınır Testi)', () => {
  function stripComments(source: string): string {
    return source
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/(^|[^:])\/\/.*$/gm, '$1');
  }

  it('çekirdek ve altyapı klasörleri plugins dizinine veya eklenti kimliklerine bağımlı değildir', () => {
    const coreFiles = import.meta.glob<string>(
      [
        '/src/core/**/*.{ts,tsx}',
        '/src/storage/**/*.{ts,tsx}',
        '/src/plugin-api/**/*.{ts,tsx}',
        '/src/plugin-manager/**/*.{ts,tsx}',
        '/src/ui/**/*.{ts,tsx}',
      ],
      { query: '?raw', eager: true, import: 'default' },
    );
    const paths = Object.keys(coreFiles);
    expect(paths.length).toBeGreaterThan(10);

    for (const file of paths) {
      const code = stripComments(coreFiles[file]);
      expect(code, `${file} plugins klasörünü import etmemeli`).not.toMatch(
        /from\s+['"][^'"]*\/plugins(?:\/|['"])/,
      );
      expect(code, `${file} tag-plugin kimliğine referans vermemeli`).not.toContain('tag-plugin');
      expect(
        code,
        `${file} priority-deadline-plugin kimliğine referans vermemeli`,
      ).not.toContain('priority-deadline-plugin');
    }
  });

  it('sıfır eklenti ile uygulama eksiksiz çalışır', async () => {
    const user = userEvent.setup();
    const adapter = new MemoryStorageAdapter();
    const store = new WorkspaceStore(adapter, { seedOnEmpty: false });
    const manager = new PluginManager(new PluginRegistry(), store, adapter);
    manager.initialize();
    render(<App store={store} pluginManager={manager} />);

    await user.type(screen.getByLabelText('Yeni görev başlığı'), 'Saf çekirdek görevi{Enter}');
    expect(screen.getByText('Saf çekirdek görevi')).toBeInTheDocument();

    await user.click(
      screen.getByRole('checkbox', { name: 'Saf çekirdek görevi görevini tamamlandı olarak işaretle' }),
    );
    expect(screen.getByText('Bugün için bekleyen görev kalmadı.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Notlar/ }));
    await user.click(screen.getByRole('button', { name: 'Yeni not' }));
    const body = screen.getByLabelText('Not metni');
    await user.type(body, 'Eklentisiz not içeriği');
    expect(screen.getByDisplayValue('Eklentisiz not içeriği')).toBeInTheDocument();
  });

  it('depolama okuma erişimi engellendiğinde uygulama çökmeden açılır ve uyarı gösterir', () => {
    const blockedAdapter: StorageAdapter = {
      getItem: () => {
        throw new StorageReadError('Yerel depolama alanına erişilemedi.');
      },
      setItem: () => {
        throw new StorageWriteError('Değişiklik kaydedilemedi. Depolama alanı dolu olabilir.');
      },
      removeItem: () => {
        throw new StorageWriteError('Kayıt depolama alanından silinemedi.');
      },
      listKeys: () => [],
    };

    const store = new WorkspaceStore(blockedAdapter, { seedOnEmpty: true });
    const registry = new PluginRegistry();
    registry.registerSafely(createSamplePlugin());
    const manager = new PluginManager(registry, store, blockedAdapter);
    manager.initialize();

    render(<App store={store} pluginManager={manager} />);
    expect(screen.getByRole('heading', { name: 'Bugün' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Yerel depolama alanına erişilemedi.');
  });
});
