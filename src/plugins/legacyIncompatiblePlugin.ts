import type { DefterPlugin } from '../plugin-api';

/**
 * Eklenti sözleşmesinin sürüm kontrolünü canlı göstermek için eklenmiş uyumsuz demo modülü.
 * apiVersion: '99.0.0' nedeniyle PluginRegistry tarafından reddedilir ve "Yüklenemedi" olarak listelenir.
 */
export const legacyIncompatiblePlugin: DefterPlugin = {
  manifest: {
    id: 'eski-arsiv-demo',
    name: 'Eski Arşiv Biçimi (Uyumsuz Sürüm)',
    version: '0.4.0',
    apiVersion: '99.0.0',
    description: 'Eski bir sözleşme sürümünü hedeflediği için güvenlik ve uyumluluk gereği yüklenmeyen örnek modül.',
    ink: '#8F6500',
    inkText: '#FFFFFF',
    inkAccent: '#8F6500',
    slots: ['list.toolbar'],
    defaultEnabled: true,
  },
  activate() {
    // Uyumsuz apiVersion nedeniyle hiçbir zaman çalıştırılmaz.
  },
};
