import { useMemo } from 'react';
import { WorkspaceStore } from './core';
import type { DefterPlugin } from './plugin-api';
import { PluginManager, PluginRegistry } from './plugin-manager';
import { BUILTIN_PLUGINS } from './plugins';
import { LocalStorageAdapter } from './storage';
import { Workbench } from './ui/Workbench';

interface AppProps {
  store?: WorkspaceStore;
  pluginManager?: PluginManager;
  plugins?: readonly DefterPlugin[];
}

export function App({ store, pluginManager, plugins }: AppProps) {
  const runtime = useMemo(() => {
    if (store && pluginManager) {
      return { store, pluginManager };
    }
    const adapter = new LocalStorageAdapter();
    const activeStore = store ?? new WorkspaceStore(adapter, { seedOnEmpty: true });
    if (pluginManager) {
      return { store: activeStore, pluginManager };
    }
    const registry = new PluginRegistry();
    for (const plugin of plugins ?? BUILTIN_PLUGINS) {
      registry.registerSafely(plugin);
    }
    const manager = new PluginManager(registry, activeStore, adapter);
    manager.initialize();
    return { store: activeStore, pluginManager: manager };
  }, [store, pluginManager, plugins]);

  return <Workbench store={runtime.store} pluginManager={runtime.pluginManager} />;
}

export default App;
