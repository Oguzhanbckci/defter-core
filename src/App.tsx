import { CORE_LAYER_VERSION } from './core';
import { PLUGIN_API_VERSION } from './plugin-api';
import { BUILTIN_PLUGIN_SLOTS } from './plugins';
import { STORAGE_SCHEMA_VERSION } from './storage';
import styles from './App.module.css';

const ARCHITECTURAL_LAYERS = [
  {
    module: 'src/core',
    responsibility: 'Not ve görev varlık modelleri, doğrulama ve arama/filtreleme iş kuralları',
    phase: 'Aşama 2',
  },
  {
    module: 'src/storage',
    responsibility: `Soyut StorageAdapter katmanı ve kalıcı yerel depolama (Şema v${STORAGE_SCHEMA_VERSION})`,
    phase: 'Aşama 2',
  },
  {
    module: 'src/plugin-api',
    responsibility: `Tip güvenli PluginContract, yaşam döngüsü ve PluginContext (API v${PLUGIN_API_VERSION})`,
    phase: 'Aşama 3',
  },
  {
    module: 'src/plugin-manager',
    responsibility: 'PluginRegistry, PluginManager, etkinleştirme/kapatma ve çakışma yönetimi',
    phase: 'Aşama 3',
  },
  {
    module: 'src/plugins',
    responsibility: `Yerleşik eklentiler: ${BUILTIN_PLUGIN_SLOTS.join(', ')}`,
    phase: 'Aşama 4',
  },
] as const;

export function App() {
  return (
    <div className={styles.shell}>
      <header className={styles.topbar}>
        <div className={styles.brand}>
          <h1 className={styles.brandName}>DefterCore</h1>
          <span className={styles.brandTag}>Eklenti Tabanlı Not &amp; Görev Çalışma Alanı</span>
        </div>
        <span className={styles.versionBadge}>Çekirdek v{CORE_LAYER_VERSION}</span>
      </header>

      <main className={styles.workbench}>
        <section className={styles.sheet} aria-labelledby="setup-heading">
          <p className={styles.kicker}>Aşama 1 · Mimari İskelet Hazır</p>
          <h2 id="setup-heading" className={styles.heading}>
            Modüler Katman Yapısı Doğrulandı
          </h2>
          <p className={styles.lead}>
            Çekirdek sistem, veri saklama katmanı, eklenti sözleşmesi ve yerleşik eklentiler
            birbirinden bağımsız modüller olarak yapılandırıldı.
          </p>

          <table className={styles.layerTable}>
            <thead>
              <tr>
                <th scope="col">Modül</th>
                <th scope="col">Sorumluluk</th>
                <th scope="col">Planlanan Aşama</th>
              </tr>
            </thead>
            <tbody>
              {ARCHITECTURAL_LAYERS.map((layer) => (
                <tr key={layer.module}>
                  <td className={styles.codeCell}>{layer.module}</td>
                  <td>{layer.responsibility}</td>
                  <td>{layer.phase}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </main>
    </div>
  );
}

export default App;
