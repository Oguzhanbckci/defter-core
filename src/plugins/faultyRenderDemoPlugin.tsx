import type { ReactNode } from 'react';
import { SUPPORTED_PLUGIN_API_VERSION, type DefterPlugin } from '../plugin-api';

function FaultyAsideComponent(): ReactNode {
  throw new Error('Simüle edilen çalışma zamanı bileşen hatası.');
}

/**
 * React Error Boundary yalıtımını canlı göstermek için eklenmiş isteğe bağlı demo eklentisi.
 * Varsayılan olarak kapalıdır (defaultEnabled: false); açıldığında yalnızca kendi yuvasında hata verir.
 */
export const faultyRenderDemoPlugin: DefterPlugin = {
  manifest: {
    id: 'calisma-hatasi-demo',
    name: 'Çalışma Zamanı Hata Demosu',
    version: '1.0.0',
    apiVersion: SUPPORTED_PLUGIN_API_VERSION,
    description:
      'Etkinleştirildiğinde Bugün ekranındaki today.aside yuvasında bilerek React render hatası fırlatır; SlotErrorBoundary yalıtımını canlı gösterir.',
    ink: '#8F6500',
    inkText: '#FFFFFF',
    inkAccent: '#8F6500',
    slots: ['today.aside'],
    defaultEnabled: false,
  },
  activate(context) {
    context.registerSlot('today.aside', () => <FaultyAsideComponent />);
  },
};
