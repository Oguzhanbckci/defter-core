import { useMemo } from 'react';
import { WorkspaceStore } from './core';
import { LocalStorageAdapter } from './storage';
import { Workbench } from './ui/Workbench';

interface AppProps {
  store?: WorkspaceStore;
}

export function App({ store }: AppProps) {
  const activeStore = useMemo(
    () => store ?? new WorkspaceStore(new LocalStorageAdapter(), { seedOnEmpty: true }),
    [store],
  );

  return <Workbench store={activeStore} />;
}

export default App;
