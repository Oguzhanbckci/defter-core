import { render, screen } from '@testing-library/react';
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
import { legacyIncompatiblePlugin } from '../src/plugins';
import { MemoryStorageAdapter } from '../src/storage';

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
    expect(registry.getRejectedPlugins()[0].reason).toContain('99.0');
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
    expect(screen.getByText(/Uyumsuz eklenti API sürümü \(99\.0\)/)).toBeInTheDocument();
    expect(
      screen.getByText('Eklenti kapalı — katman gizlendi, kayıtlı veriler korunuyor.'),
    ).toBeInTheDocument();

    // Tekrar aç ve canlı önizlemenin döndüğünü doğrula
    await user.click(screen.getByRole('switch', { name: 'Örnek Katman eklentisini aç' }));
    expect(screen.getByText('#örnek')).toBeInTheDocument();
  });
});
