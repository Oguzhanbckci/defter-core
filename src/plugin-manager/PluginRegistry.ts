import {
  ALL_EXTENSION_SLOTS,
  SUPPORTED_PLUGIN_API_VERSION,
  type DefterPlugin,
  type PluginManifest,
} from '../plugin-api';
import { PluginRegistrationError } from './errors';

const PLUGIN_ID_PATTERN = /^[a-z][a-z0-9-]{1,48}$/;
const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

export interface RejectedPluginEntry {
  readonly manifest: PluginManifest;
  readonly reason: string;
}

function validateManifest(plugin: DefterPlugin): string | null {
  if (!plugin || typeof plugin !== 'object' || !plugin.manifest) {
    return 'Geçersiz eklenti nesnesi: manifest alanı bulunamadı.';
  }

  const { manifest } = plugin;
  if (typeof plugin.activate !== 'function') {
    return 'Geçersiz eklenti: activate(context) fonksiyonu tanımlı olmalıdır.';
  }
  if (!PLUGIN_ID_PATTERN.test(manifest.id)) {
    return `Geçersiz eklenti kimliği: "${manifest.id}". Küçük harf, rakam ve tire kullanın.`;
  }
  if (!manifest.name?.trim() || !manifest.version?.trim() || !manifest.description?.trim()) {
    return `"${manifest.id}" eklentisinde ad, sürüm veya açıklama alanı boş bırakılamaz.`;
  }
  if (!HEX_COLOR_PATTERN.test(manifest.ink)) {
    return `"${manifest.id}" eklentisinin mürekkep rengi #RRGGBB biçiminde olmalıdır.`;
  }
  if (manifest.inkText !== undefined && !HEX_COLOR_PATTERN.test(manifest.inkText)) {
    return `"${manifest.id}" eklentisinin inkText rengi #RRGGBB biçiminde olmalıdır.`;
  }
  if (manifest.inkAccent !== undefined && !HEX_COLOR_PATTERN.test(manifest.inkAccent)) {
    return `"${manifest.id}" eklentisinin inkAccent rengi #RRGGBB biçiminde olmalıdır.`;
  }
  if (!Array.isArray(manifest.slots)) {
    return `"${manifest.id}" eklentisinde slots alanı bir dizi olmalıdır.`;
  }
  for (const slot of manifest.slots) {
    if (!ALL_EXTENSION_SLOTS.includes(slot)) {
      return `"${manifest.id}" eklentisi bilinmeyen bir yuva bildirdi: "${slot}".`;
    }
  }
  if (manifest.apiVersion !== SUPPORTED_PLUGIN_API_VERSION) {
    return (
      `Uyumsuz eklenti API sürümü (${manifest.apiVersion}). ` +
      `Desteklenen sürüm: ${SUPPORTED_PLUGIN_API_VERSION}.`
    );
  }
  return null;
}

/**
 * Sisteme eklenecek eklentilerin tekilliğini, manifest yapısını ve API uyumluluğunu doğrular.
 */
export class PluginRegistry {
  private readonly plugins = new Map<string, DefterPlugin>();
  private readonly rejected: RejectedPluginEntry[] = [];

  register(plugin: DefterPlugin): void {
    const errorReason = validateManifest(plugin);
    if (errorReason) {
      throw new PluginRegistrationError(errorReason);
    }
    if (this.plugins.has(plugin.manifest.id)) {
      throw new PluginRegistrationError(
        `Aynı kimliğe sahip bir eklenti zaten kayıtlı: "${plugin.manifest.id}".`,
      );
    }
    this.plugins.set(plugin.manifest.id, plugin);
  }

  /**
   * Başlangıç yüklemesinde uyumsuz/geçersiz eklentileri çökmeden reddedip kayıt altına alır.
   */
  registerSafely(plugin: DefterPlugin): { ok: true } | { ok: false; reason: string } {
    try {
      this.register(plugin);
      return { ok: true };
    } catch (err) {
      const reason =
        err instanceof Error ? err.message : 'Eklenti sözleşme doğrulamasından geçemedi.';
      if (plugin?.manifest) {
        this.rejected.push({ manifest: plugin.manifest, reason });
      }
      return { ok: false, reason };
    }
  }

  has(id: string): boolean {
    return this.plugins.has(id);
  }

  getPlugin(id: string): DefterPlugin | undefined {
    return this.plugins.get(id);
  }

  getAllPlugins(): DefterPlugin[] {
    return Array.from(this.plugins.values());
  }

  getRejectedPlugins(): readonly RejectedPluginEntry[] {
    return this.rejected;
  }
}
