# DefterCore

**DefterCore**, **Plugin Architecture (Eklenti Mimarisi)** odağıyla geliştirilen, eklentilerle genişletilebilen bir not ve görev yönetimi web uygulamasıdır.

Projenin temel amacı; çekirdek sistemin kaynak kodunu değiştirmeden (*Open-Closed Principle*), tip güvenli bir **Eklenti Sözleşmesi (`PluginContract`)** üzerinden yeni özelliklerin modüler biçimde eklenebildiğini, çalışma zamanında etkinleştirilip devre dışı bırakılabildiğini ve eklenti kapatıldığında kullanıcı verilerinin korunduğunu çalışan bir MVP üzerinde kanıtlamaktır.

---

## Tasarım Yaklaşımı: Katman × Kenar

- **Üst yatay gezinme + satır altı genişleme:** Üstte lacivert (`#14213D`) yatay gezinme çubuğu, ortada ferah çalışma gövdesi (`#F8FAFD` arka plan, `#FFFFFF` yaprak yüzeyi) bulunur. Görev veya notlara tıklandığında düzenleme paneli yan sütunu sıkıştırmak yerine doğrudan tıklanan öğenin hemen altında genişler.
- **Renk kaynağı gösterir:** Çekirdek arayüz tek renk koyu lacivert mürekkeple (`#14213D`) çizilir. Her eklentinin ürettiği arayüz çıktısı yalnızca kendi `manifest.ink` rengini taşır (`Etiketler`: `#BCD4EE` dolgu, `Öncelik ve Son Tarih`: `#FFC62B` / `#FFF3CC` dolgu ve `#8F6500` vurgu; tüm yazılar `#14213D`). Eklentiler kapatıldığında renkleri ekrandan kalkar.
- **Yuvaları göster (X-Ray modu):** Alt **Katman çubuğundaki** düğme açıldığında, tüm genişletme yuvaları (`task.margin`, `task.meta`, `note.meta`, `editor.fields`, `list.toolbar`, `today.aside`) kesik çizgi ve bağlı eklenti adıyla canlı olarak çerçevelenir.
- Tasarım ilkeleri, piyasa incelemesi ve hareket token'ları için [DESIGN.md](DESIGN.md) dosyasına bakabilirsiniz.

---

## Teknoloji Yığını ve Seçim Gerekçeleri

| Katman | Teknoloji | Seçim Gerekçesi |
| :--- | :--- | :--- |
| **Arayüz & Çekirdek** | React 19 + TypeScript 5.7 | `PluginContract`, `PluginManifest` ve `PluginContext` için derleme zamanı tip güvenliği ve bileşen bazlı yuva (*UI Slot*) yapısı. |
| **Build & Dev Server** | Vite 6 | Hızlı yerel geliştirme sunucusu ve optimize edilmiş üretim derlemesi. |
| **Stil Sistemi** | CSS Modules + Tasarım Tokenları | Hazır şablon bağımlılığı olmadan izole, gölgesiz editoryal tasarım ve `--plugin-ink` dinamik renk desteği. |
| **Veri Saklama** | `StorageAdapter` + `LocalStorage` | Arayüzden bağımsız soyut veri katmanı; eklenti başına `ScopedStorage` ad alanı izolasyonu. |
| **Yazı Tipleri** | `@fontsource` (çevrimdışı) | `Bricolage Grotesque` ve `Source Sans 3` derlemeye gömülüdür; internetsiz sunumda aynı görünüm korunur. |
| **Otomatik Test** | Vitest 3 + React Testing Library | Birim, sözleşme, mimari sınır, `SlotErrorBoundary` ve kullanıcı etkileşimli entegrasyon testleri (**41 test**). |
| **CI/CD** | GitHub Actions (`.github/workflows/ci.yml`) | Her `main` push ve PR'da otomatik tip kontrolü, test koşumu ve üretim derlemesi doğrulaması. |

---

## Klasör Yapısı

```text
defter-core/
├── .github/
│   └── workflows/
│       └── ci.yml                          # Otomatik tip kontrolü, test ve üretim derlemesi (GitHub Actions)
├── docs/
│   ├── Asama_01_Analiz_ve_Mimari.md        # Aşama 1 gereksinim ve mimari hazırlık dokümanı
│   ├── DefterCore_Proje_Raporu.pdf         # Nihai proje raporu (PDF)
│   └── DefterCore_Sunum.pdf                # Proje sunumu (16:9 PDF, 11 slayt)
├── src/
│   ├── core/                               # WorkspaceStore, TaskItem, NoteItem, olaylar, tr-TR metin
│   ├── storage/                            # StorageAdapter, LocalStorageAdapter, MemoryStorageAdapter, ScopedStorage
│   ├── plugin-api/                         # PluginContract, PluginManifest, ExtensionSlotName
│   ├── plugin-manager/                     # PluginRegistry, PluginManager, hata sınıfları
│   ├── plugins/
│   │   ├── tag-plugin/                     # Eklenti 1: Etiketler (#BCD4EE)
│   │   ├── priority-deadline-plugin/       # Eklenti 2: Öncelik ve Son Tarih (#FFC62B / #8F6500)
│   │   ├── faultyRenderDemoPlugin.tsx      # Otomatik testler için Error Boundary yalıtım fikstürü
│   │   ├── legacyIncompatiblePlugin.ts     # Otomatik testler için apiVersion: 99.0.0 uyumsuz sürüm fikstürü
│   │   └── index.ts                        # BUILTIN_PLUGINS (yalnızca 2 gerçek eklenti)
│   ├── ui/
│   │   ├── Workbench.tsx                   # Ana çalışma alanı ve Katman Çubuğu
│   │   ├── SlotFrame.tsx                   # Arayüz genişletme yuvası çerçevesi
│   │   ├── SlotErrorBoundary.tsx           # Eklenti bazlı çalışma zamanı hata sınırı
│   │   ├── icons.tsx                       # Tek çizgi (1.5px stroke) SVG ikon seti
│   │   └── styles/tokens.css               # Renk, tipografi, boşluk ve hareket tokenları
│   ├── App.tsx
│   └── main.tsx
├── tests/                                  # 5 test dosyası (storage, core, plugin-system, workbench, plugins)
├── DESIGN.md                               # Katman × Kenar tasarım ilkeleri ve hareket tokenları
└── README.md
```

---

## Kurulum, Çalıştırma ve Testler

**Gereksinimler:** Node.js 18+ ve npm

```powershell
# 1. Bağımlılıkları yükle
npm install

# 2. Yerel geliştirme sunucusunu başlat (http://127.0.0.1:5173/)
#    Durdurmak için terminalde Ctrl+C tuşlarına bas.
npm run dev

# 3. Otomatik test paketini çalıştır (5 test dosyası, 41 test)
npm test

# 4. TypeScript tip kontrolü
npm run typecheck

# 5. Tip kontrolü ve üretim derlemesi
npm run build
```

### Klavye Kısayolları
- **`/`** (yazım alanı dışındayken): Üst gezinme çubuğundaki arama kutusuna odaklanır.
- **`N`** (yazım alanı dışındayken): Yeni görev giriş kutusuna odaklanır.
- **`Enter`**: Yeni görev ekler veya düzenlenmekte olan görev/not başlığını kaydeder.
- **`Escape`**: Kaydedilmemiş görev/not başlığı düzenlemesini iptal edip son geçerli başlığa döner.

### Sürekli Entegrasyon (CI/CD)
`.github/workflows/ci.yml` akışı, `main` dalına yapılan her `push` ve `pull_request` işleminde sırasıyla `npm ci`, `npm run typecheck`, `npm test` ve `npm run build` adımlarını otomatik olarak çalıştırır.

---

## Gerçekleştirilen Gereksinimler ve Hata Yönetimi

| Kategori | Kapsam | Uygulanan Mekanizma |
| :--- | :--- | :--- |
| **Çekirdek İşlevler** | Not ve görev yönetimi | `WorkspaceStore` üzerinden oluşturma, görüntüleme, düzenleme, silme, görev tamamlama durumu değiştirme ve durum filtresi (`Tümü` / `Devam eden` / `Tamamlanan`). |
| **Arama ve Kalıcılık** | `tr-TR` arama ve veri saklama | Türkçe `İ/i` ve `I/ı` duyarlı arama (`#etiket` dahil), arayüzden ayrılmış `StorageAdapter` ve `LocalStorageAdapter` ile tarayıcıda kalıcı saklama. |
| **Eklenti Mimarisi** | Genişletilebilirlik (MVP) | `PluginContract v1.0.0`, `PluginRegistry`, `PluginManager`, `ScopedStorage`, çalışma zamanında aç/kapa ve veri korunumu, sabit alt **Katman Çubuğu** ve `"Yuvaları göster"` (X-Ray) denetçisi. |
| **İki Çalışan Eklenti** | Modüler özellik katmanları | **Etiketler** (`tag-plugin`: çoklu etiket, katalog yönetimi, filtreleme) ve **Öncelik ve Son Tarih** (`priority-deadline-plugin`: düşük/orta/yüksek öncelik, son tarih rozetleri, sıralama/filtreleme, `Son tarihler` özeti). |
| **Hata ve İstisna Yönetimi** | Kullanıcı ve sistem güvenilirliği | `CoreValidationError` (boş/200+ karakter başlık), bozuk JSON yedekleme (`defter:core:corrupted_backup`), `StorageReadError`/`StorageWriteError` (erişim/kota uyarısı), `PluginRegistrationError` (yinelenen kimlik, geçersiz manifest, uyumsuz `apiVersion`) ve `SlotErrorBoundary` (render çökmesi yalıtımı). |

---

## Eklenti Mimarisi ve Hata Yalıtımı

1. **`PluginContract v1.0.0` (`src/plugin-api/PluginContract.ts`):** Her eklenti `manifest` (`id`, `name`, `version`, `apiVersion`, `description`, `ink`, `slots`, `defaultEnabled?`), `activate(context)` ve isteğe bağlı `deactivate()`, `renderMarginPreview()`, `renderPreview()` alanlarını uygular.
2. **6 Genişletme Yuvası (*UI Slots*):** `task.margin`, `task.meta`, `note.meta`, `editor.fields`, `list.toolbar`, `today.aside`.
3. **`PluginRegistry`:** Kebab-case `id`, `#RRGGBB` renk formatı, geçerli yuva listesi, `apiVersion` eşitliği ve yinelenen kimlik reddini denetler. `eski-arsiv-demo` (`apiVersion: 99.0.0`) fikstürü canlı arayüzü sade tutmak için `BUILTIN_PLUGINS` dışında bırakılmıştır; reddedilme ve `"Yüklenemedi"` davranışı `tests/plugin-system.test.tsx` ve `tests/plugins.test.tsx` testlerinde otomatik olarak doğrulanır.
4. **`PluginManager`:** Yaşam döngüsünü (`enablePlugin`, `disablePlugin`, `togglePlugin`), arama metni/filtre/sıralayıcı zincirini, depolama hatası bildirimini ve `defter:plugins:enabled:v1` durum kalıcılığını yönetir.
5. **`SlotErrorBoundary`:** Her eklenti yuvası çıktısı ayrı bir React Error Boundary ile sarılır. `calisma-hatasi-demo` fikstürü canlı listede (`BUILTIN_PLUGINS`) gösterilmez; render sırasında çöken bir eklentinin yalnızca kendi yuvasında yalıtılıp çekirdek ve diğer eklentilerin çalışmaya devam ettiği `tests/plugin-system.test.tsx` içinde otomatik olarak doğrulanır.
6. **`ScopedStorage`:** Her eklentiye `defter:ns:<pluginId>:*` ad alanında izole depolama verir. Eklenti kapatıldığında kayıtlı veriler **silinmez**; yeniden açıldığında veya sayfa yenilendiğinde geri yüklenir.

---

## Yeni (Üçüncü) Eklenti Geliştirme Rehberi

Çekirdek koda (`src/core`, `src/storage`, `src/plugin-api`, `src/plugin-manager`) **hiç dokunmadan** üçüncü bir eklenti eklemek için iki adım yeterlidir:

### 1. Adım: `src/plugins/reading-time-plugin/readingTimePlugin.tsx` oluşturun

```tsx
import {
  SUPPORTED_PLUGIN_API_VERSION,
  type DefterPlugin,
  type PluginContext,
} from '../../plugin-api';

export function createReadingTimePlugin(): DefterPlugin {
  return {
    manifest: {
      id: 'reading-time-plugin',
      name: 'Okuma Süresi',
      version: '1.0.0',
      apiVersion: SUPPORTED_PLUGIN_API_VERSION,
      description: 'Notların kelime sayısına göre tahmini okuma süresini gösterir.',
      ink: '#7A5A00',
      slots: ['note.meta'],
      defaultEnabled: true,
    },
    activate(context: PluginContext) {
      context.registerSlot('note.meta', ({ note }) => {
        if (!note) return null;
        const words = note.content.trim().split(/\s+/).filter(Boolean).length;
        const minutes = Math.max(1, Math.ceil(words / 200));
        return <span>~{minutes} dk okuma</span>;
      });
    },
    renderPreview() {
      return <span>~2 dk okuma</span>;
    },
  };
}
```

### 2. Adım: `src/plugins/index.ts` içindeki `BUILTIN_PLUGINS` dizisine ekleyin

```ts
import { createReadingTimePlugin } from './reading-time-plugin/readingTimePlugin';

export const BUILTIN_PLUGINS: readonly DefterPlugin[] = [
  tagPlugin,
  priorityDeadlinePlugin,
  createReadingTimePlugin(),
];
```

Uygulama yeniden açıldığında yeni eklenti **Eklentiler** ekranında, alt **Katman çubuğunda** ve `"Yuvaları göster"` çerçevesinde otomatik olarak görünür.

---

## Bilinen Sınırlılıklar

- MVP kapsamında yalnızca uygulamayla birlikte derlenen güvenilir eklenti modülleri yüklenir; uzaktan indirilen güvenilmeyen üçüncü taraf JavaScript kodları için ayrı bir WebWorker/iframe güvenlik sandbox'ı bulunmamaktadır.
- Varsayılan veri saklama tarayıcının `localStorage` katmanında (~5 MB, tek cihaz) yapılır; çok kullanıcılı oturum açma ve bulut eşitlemesi kapsam dışıdır.
