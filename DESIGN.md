# DefterCore Tasarım Sistemi — "Katman × Kenar"

Bu belge, **DefterCore** uygulamasının görsel kimliğini, tipografi kurallarını, renk sistemini ve eklenti görünürlüğü ilkelerini tanımlar. Tasarım; **editoryal çalışma defteri** yaklaşımını (*Kenar*) ve **şeffaf baskı katmanı / yuva görünürlüğü** disiplinini (*Katman*) tek bir tutarlı ürün dilinde birleştirir.

---

## 1. Üç Temel Yasa

1. **Renk, Kaynağı Gösterir (Mimari Mürekkep Kuralı):**
   - Çekirdek sisteme (`Core System`) ait tüm metinler, çizgiler ve kontroller **yalnızca tek renk koyu mürekkep ve sıcak taş kâğıdı** tonlarıyla çizilir.
   - Bir eklentinin arayüze eklediği her öğe yalnızca o eklentinin `manifest.ink` alanında tanımlı baskı mürekkebi rengini taşır.
   - Çekirdek kodda hiçbir eklentinin rengi sabit olarak yer almaz.
   - Eklentiler kapatıldığında renkleri ekrandan tamamen kaybolur; uygulama (hata bildirimleri dışında) tek renkli sade bir deftere dönüşür.
2. **Kart Yığını Değil, Çizgili Defter ve Satır Altı Genişleyen Sayfa Düzeni:**
   - Gölge (`box-shadow`) kullanılmaz.
   - Üstte tam genişlikte lacivert (`#14213D`) yatay gezinme çubuğu yer alır; gövde kısmı ortalanmış, ferah çalışma alanıdır (`max-width: 1160px`).
   - Görev ve not listeleri ince `1px` ayırıcı çizgilerle bölünmüş beyaz kâğıt yapraklarıdır (`#FFFFFF`). Yan panel sıkışıklığı yerine bir göreve veya nota tıklandığında ayrıntı/düzenleme paneli **doğrudan tıklanan öğenin hemen altında** satır içi (*inline accordion*) genişler.
   - Her ekran kendi kullanım amacına göre farklılaşır: **Bugün** (günlük odak görünümü), **Görevler** (hızlı satır girişi + satır altı genişleyen ayrıntı alanı), **Notlar** (tam genişlikli not listesi + satır altı genişleyen yazım sayfası) ve **Eklentiler** (canlı önizlemeli sade yatay şeritler).
3. **Mimari Şeffaflık (Katman Çubuğu ve Yuva Denetçisi):**
   - Tarayıcı ekranının en altında sabit (`position: fixed; bottom: 0`) duran ve kaydırırken hep görünür kalan **Katman Çubuğu**, etkin eklentileri kendi renk kareleriyle gösterir ve tek tıkla açıp kapatmayı sağlar.
   - **"Yuvaları göster"** düğmesi açıldığında tüm genişletme yuvaları (`task.margin`, `task.meta`, `note.meta`, `editor.fields`, `list.toolbar`, `today.aside`) kesik çizgiyle çerçevelenir; üzerinde yuvanın adı ve onu dolduran eklenti (veya boş olduğu) belirtilir.

---

## 2. Renk Token'ları (Açık Çalışma Alanı + Lacivert Üst Çubuk)

| Rol | CSS Değişkeni | Değer | Kullanım |
| :--- | :--- | :---: | :--- |
| Arka plan (çalışma alanı) | `--paper-bg`, `--sheet-bg` | `#F8FAFD` | Ana uygulama arka planı |
| Saf yüzey (aktif alan) | `--pure-bg` | `#FFFFFF` | Giriş alanları, beyaz kâğıt yaprakları, alt katman çubuğu |
| Alt yüzey | `--subtle-bg` | `#ECF2FA` | Seçili satır ve hover zemini |
| Üst gezinme çubuğu | `--sidebar-bg` | `#14213D` | Lacivert yatay üst gezinme çubuğu (`sticky`) |
| Üst çubuk yazısı | `--sidebar-text` | `#E8EEF7` | Menü metin ve marka rengi |
| Üst çubuk seçili öğe | `--sidebar-active-bg` | `#2A3D69` | Aktif sekme vurgusu |
| Çizgi | `--rule-color` | `#D5DEEA` | `1px` satır ve panel ayırıcı çizgiler |
| Çekirdek mürekkep | `--ink` | `#14213D` | Metin, onay kutusu ve `"Ekle"` butonu (yazısı beyaz) |
| İkincil metin | `--ink-muted` | `#55607A` | Açıklamalar, zaman damgaları, boş durum metinleri |
| Hata | `--ink-error` | `#B42318` | Yalnızca hata uyarıları (her zaman ikon + metinle birlikte) |

### Eklenti Renk Paleti (`manifest.ink` / `inkText` / `inkAccent` üzerinden okunur)
> **Kontrast kuralı:** Sarı (`#FFC62B`) ve açık mavi (`#BCD4EE`) **asla yazı rengi olarak kullanılmaz**; yalnızca dolgu rengidir ve üzerindeki yazılar daima koyu lacivert (`#14213D`) olur.

- **Etiketler (`tag-plugin`):** Etiket, buton ve şerit dolgusu `#BCD4EE`, yazı `#14213D`, vurgu `#14213D`
- **Öncelik ve Son Tarih (`priority-deadline-plugin`):** Gecikmiş rozet ve `"Açık"` butonu `#FFC62B` (yazı `#14213D`), bugün/yaklaşan rozet `#FFF3CC` (kenarlık `#8F6500`, yazı `#14213D`), öncelik çizgileri ve eklenti başlıkları `#8F6500`
- **Demo eklentileri (`faultyRenderDemoPlugin`, `legacyIncompatiblePlugin`):** `#8F6500` (yazı `#FFFFFF`)

---

## 3. Tipografi ve Türkçe Yerelleştirme

Yazı tipleri `@fontsource` ile projeye gömülür; mono font kullanılmaz ve uygulama internetsiz ortamda aynı görünümü korur.

- **Sayfa ve not başlıkları (`--font-heading`):** `Bricolage Grotesque` (`600`)
- **Diğer tüm metinler ve not içeriği (`--font-ui`):** `Source Sans 3` (`400`, `600`)
- **Boyut ölçeği:** sayfa başlığı `30px`, bölüm başlığı `18px/600`, not başlığı `19px`, not metni `18px` (`line-height: 1.6`), arayüz `16px`, açıklama `15px`, rozet ve tarih `13px` (`tabular-nums`)
- **Form uyumu:** `input`, `button`, `select`, `textarea` öğelerine `font-family: inherit` uygulanır.
- **Türkçe kuralları:** `<html lang="tr">` kullanılır; CSS ile `text-transform: uppercase` uygulanmaz; aramada `.toLocaleLowerCase('tr-TR')` kullanılır (`İ/i` ve `I/ı` doğru eşleşir).

---

## 4. Hareket ve Erişilebilirlik

- Klavye odağı: `2px solid var(--ink)` çerçeve (`outline-offset: 2px`).
- `prefers-reduced-motion: reduce` desteklenir.
- Tüm etkileşimli öğelerde Türkçe `aria-label`, `role="checkbox"`, `aria-checked`, `aria-pressed` ve `role="alert"` kullanılır.
- Masaüstü (`1440px`) ve mobil (`375px`) ekranlarda yatay taşma olmadan çalışır; görev/not ayrıntıları tıklanan satırın hemen altında genişler, alttaki katman çubuğu kaydırırken ekranın altında sabit görünür kalır.

---

## 5. Kesin Yasaklar

- Mor-mavi degrade, cam efekti, neon parlama
- Gölgeli yuvarlak kart ızgaraları, anlamsız sayaç/istatistik kutuları
- `"Hoş geldin 👋"` türü yapay karşılama başlıkları ve ikon yerine emoji
- Hap şeklinde renkli etiket kutuları (etiketler altı çizgili düz metin olarak çizilir)
- Harf aralığı açılmış büyük harfli mini başlıklar (`uppercase` + `letter-spacing`)
- İşlevi olmayan dekoratif butonlar

---

## 6. Piyasa İncelemesi ve Referans Platformlardan Benimsenen İlkeler

Aşağıdaki karşılaştırma, üretkenlik ve eklenti tabanlı modern masaüstü/web araçlarının (*Linear, Things 3, iA Writer, Bear, Obsidian, VS Code, Raycast, Notion*) yerleşim yapısı, tipografi, eklenti deneyimi ve hareket dili incelenerek **DefterCore'un "Katman × Kenar" kurallarıyla uyumlu olacak şekilde** sentezlenmiştir.

| Platform | Site / Yerleşim Yapısı | Öne Çıkan Görsel ve Etkileşim İlkesi | DefterCore'a Alınan İyi Yön | Bilinçli Olarak Alınmayanlar |
| :--- | :--- | :--- | :--- | :--- |
| **Linear** | Sol gezinme + sıkı satırlı ana liste + sağ bağlamsal ayrıntı paneli | İnce çizgili (`hairline`) ayrım, `4px` ritim ızgarası, tek vurgu rengi kuralı, `150ms` altı hızlı geçişler, klavye önceliği | Modalsız bölünmüş yaprak (*split-pane*), `1px` ayırıcılar, hızlı `Enter`/`Escape` akışı ve kısa keşfedilebilir ipuçları | Koyu tema (*dark-mode*) ve mor-mavi/indigo vurgu tonları |
| **Things 3** | *Bugün / Yaklaşan* odaklı sade listeler ve ferah beyaz alan | **Aşamalı açıklama** (*Progressive Disclosure*): ayrıntılar satırı kalabalıklaştırmaz, seçilince açılır; dokunsal tamamlama hissi | `Bugün` görünümünün sade odağı, satırlarda yalnızca taranabilir özet bilgi, görev tamamlamada net ve tatmin edici geri bildirim | Gölgeli yüzen kart kutuları ve aşırı yuvarlatılmış bileşenler |
| **iA Writer & Bear** | Dikkati dağıtmayan tek sayfalık editoryal yazım alanı | Okuma/yazma konforu için optimize edilmiş satır genişliği (*measure*), dengeli başlık/gövde tipografi eşleşmesi | `Notlar` ekranında **`Source Sans 3`** ile `72ch` ideal satır genişliği, kâğıt benzeri sakin yazım yüzeyi | Kalabalık zengin metin araç çubukları ve dekoratif renk vurguları |
| **Obsidian** | Modüler panel düzeni + kapsamlı eklenti/stil ayarları | Her şeyin eklenti/CSS token üzerinden özelleştirilebilmesi ve eklenti bazlı net yönetim ekranı | Merkezi CSS token mimarisi, her eklentinin kendi durum/yuva/hata bilgisini şeffaf biçimde göstermesi | İlk açılışta aşırı yoğun ve mühendislik paneli gibi duran karmaşık ayar yığını |
| **VS Code & Raycast** | Çekirdek arayüz + izole eklenti katmanı / komut paleti | Çekirdek ile eklenti çalışma alanının kesin ayrımı; hatalı eklentinin arayüzü çökertmemesi; tutarlı çizgi ikon dili | Sürüm/API doğrulaması, hata izolasyonu (`Yüklenemedi`), tek çizgi (`1.5px` stroke) ikon tutarlılığı | Ağır eklenti mağazası kart ızgaraları ve çok renkli uygulama simgeleri |
| **Notion** | Modüler bloklar + bağlamsal sayfa özellikleri | Sayfa/kayıt metaverisinin içeriği bölmeden düzenli biçimde bağlanması | Eklenti alanlarının çekirdek başlık/metin akışını bozmadan `editor.fields` yuvasında derli toplu toplanması | Her yeri kaplayan veritabanı kontrolleri ve görsel gürültü yaratan kapak/emoji süsleri |

### Benimsenen Yerleşim ve Okuma Ritmi İlkeleri

- **Aşamalı Açıklama (*Progressive Disclosure* — Things 3):** Liste satırları yalnızca taranabilir temel bilgiyi (öncelik çizgisi, onay kutusu, başlık, etiket, son tarih) gösterir; notlar, katalog yönetimi ve tarih seçiciler gibi ayrıntılar yalnızca ilgili öğe seçildiğinde hemen satırın altında açılır.
- **Satır İçi Genişleyen Çalışma Düzeni (*Inline Accordion*):** Ekranı karartan ağır modallar veya dar yan paneller yerine liste bağlamını koruyan ferah satır altı genişleme düzeni kullanılır.
- **Editoryal Satır Genişliği (*Measure* — iA Writer):** `Notlar` düzenleyicide uzun paragrafların gözü yormaması için metin bloğu ideal okuma bandında (`72ch`) tutulur.
- **Klavye-Öncelikli Ergonomi (*Keyboard-First* — Linear & Raycast):** `Enter` ile hızlı ekleme ve başlık kaydetme, `Escape` ile iptal, keşfedilebilir kısayollar (`/` ile arama, `N` ile yeni görev) klavye akışını destekler.
- **Eklenti Merkezi Şeffaflığı (Obsidian & VS Code):** `Eklentiler` ekranında her modülün adı, açıklaması, sürümü, canlı örnek satırı ve aç/kapat durumu sade biçimde tek bakışta okunabilir olmalıdır.

---

## 7. Hareket Dili, Mikro-Etkileşimler ve CSS Animasyon Token'ları

Üretkenlik uygulamalarında animasyon süs değil, **hız hissi ve mekânsal yönlendirme** aracıdır. Rutin arayüz geçişleri hiçbir zaman `300ms` süresini aşmamalıdır.

### Süre Standartları (*Productivity Motion Budget*)

| Kategori | Örnek Etkileşim | Süre |
| :--- | :--- | :---: |
| **Mikro geri bildirim** | Hover, buton basımı (`:active`), onay kutusu tik değişimi | `100ms – 150ms` |
| **Arayüz geçişi** | Eklenti katmanı aç/kapa, bildirim/hata bandı girişi, sekme geçişi | `150ms – 180ms` |
| **Yapısal geçiş** | Satır altı ayrıntı paneli ve not düzenleyici açılışı | `180ms` |

### Planlanan CSS Easing Token'ları (`tokens.css` için)

```css
:root {
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);        /* Giriş / açılış: hızlı başlar, yumuşak durur */
  --ease-in: cubic-bezier(0.7, 0, 0.84, 0);         /* Çıkış / kapanış: hızlanarak ayrılır */
  --ease-spring: cubic-bezier(0.175, 0.885, 0.32, 1.275); /* Yalnızca tik işareti gibi mikro dokunsal tepkilerde */

  --duration-fast: 120ms;
  --duration-ui: 180ms;
  --duration-panel: 240ms;
}
```

### Performans ve Erişilebilirlik Kuralları

- **Yalnızca GPU kompozitör özellikleri:** Animasyonlarda sadece `opacity` ve `transform` kullanılır; düzen yeniden hesaplatan (*layout thrashing*) `width`, `height`, `top`, `left` özellikleri canlandırılmaz.
- **Gölgesiz geri bildirim:** `box-shadow` animasyonu yasaktır; satır ve buton etkileşimleri ince yüzey tonu (`--paper-bg` / `--subtle-bg`) ve `1px` kenarlık rengi değişimiyle hissettirilir.
- **Hareket hassasiyeti:** `prefers-reduced-motion: reduce` etkin olan sistemlerde tüm geçiş ve animasyonlar anlık görünürlüğe düşürülür.

---

## 8. Piyasada Kullanılan UI Araçları ve DefterCore Teknoloji Tercihleri

| Araç / Yaklaşım | Piyasadaki Yaygın Kullanımı | DefterCore Kararı ve Gerekçesi |
| :--- | :--- | :--- |
| **CSS Custom Properties + CSS Modules** | Tasarım tokenları, tema ve bileşen izolasyonu (Linear, Obsidian) | **Kullanılıyor.** Sıfır çalışma zamanı maliyeti, `manifest.ink` için dinamik `--plugin-ink` desteği ve sade bağımlılık ağacı. |
| **Framer Motion / Motion** | Karmaşık yay fizikleri ve paylaşılan düzen geçişleri | **Kullanılmıyor.** Basit ve hızlı üretkenlik geçişleri (`120–240ms`) için saf CSS geçişleri yeterlidir; paket boyutu küçük tutulur. |
| **Radix UI / Headless Primitives** | Erişilebilir dialog, switch, combobox davranışları (Raycast/Linear benzeri araçlar) | **Kısmi ilke aktarımı.** Ağır ek bağımlılık yerine WAI-ARIA kurallarına (`role="switch"`, `role="checkbox"`, `aria-pressed`, `aria-live`/`role="alert"`, klavye odak halkası) doğrudan uyulan özel React bileşenleri. |
| **Lucide / Özel `1.5px` Stroke SVG** | Yoğun arayüzlerde tutarlı monokrom ikon dili (VS Code, Raycast) | **Kullanılıyor.** `src/ui/icons.tsx` içinde tek çizgi kalınlığına sahip hafif özel SVG ikon seti; emoji kullanılmaz. |
| **`@fontsource` Yerel Font Paketleri** | Harici CDN bağımsız kurumsal ve editoryal tipografi | **Kullanılıyor.** Demo ve sunumda internet bağlantısı gerektirmeyen tutarlı `Bricolage Grotesque` ve `Source Sans 3`. |

### Değerlendirmeye Açık Sonraki Tasarım İyileştirme Adayları

Onayından sonra aşağıdaki iyileştirmeler tek tek ve küçük adımlarla uygulanabilir:

- [x] `tokens.css` içine `--ease-out`, `--ease-in`, `--ease-spring` ve süre token'larının eklenmesi.
- [x] Görev tamamlama onay kutusuna (`checkBox`) `120ms` ölçek/opaklık mikro-etkileşimi ve satır hover/seçim geçişlerinin yumuşatılması.
- [x] Eklenti katmanı açılıp kapandığında (`SlotFrame`), satır altı ayrıntı panelinde ve bildirim bandında `opacity` / `transform` tabanlı pürüzsüz geçiş.
- [x] `Notlar` ekranındaki metin düzenleme alanında ideal okuma satır genişliği (`max-width: 72ch`) uygulaması.
- [x] `Yuvaları göster` modunda kesik çizgi çerçevelerin ve eklenti etiketi hizalamasının inceltilmesi.
- [x] `Eklentiler` ekranındaki aç/kapat anahtarlarına ve alt `Katman Çubuğu` düğmelerine daha net `:active` dokunsal geri bildirim eklenmesi.
- [x] İsteğe bağlı klavye kısayolu ipuçlarının (`/` ile arama odaklama, `Enter`/`Escape` açıklaması) sade biçimde görünür kılınması.
