# DefterCore Tasarım Sistemi — "Katman × Kenar"

Bu belge, **DefterCore** uygulamasının görsel kimliğini, tipografi kurallarını, renk sistemini ve eklenti görünürlüğü ilkelerini tanımlar. Tasarım; **editoryal çalışma defteri** yaklaşımını (*Kenar*) ve **şeffaf baskı katmanı / yuva görünürlüğü** disiplinini (*Katman*) tek bir tutarlı ürün dilinde birleştirir.

---

## 1. Üç Temel Yasa

1. **Renk, Kaynağı Gösterir (Mimari Mürekkep Kuralı):**
   - Çekirdek sisteme (`Core System`) ait tüm metinler, çizgiler ve kontroller **yalnızca tek renk koyu mürekkep ve sıcak taş kâğıdı** tonlarıyla çizilir.
   - Bir eklentinin arayüze eklediği her öğe yalnızca o eklentinin `manifest.ink` alanında tanımlı baskı mürekkebi rengini taşır.
   - Çekirdek kodda hiçbir eklentinin rengi sabit olarak yer almaz.
   - Eklentiler kapatıldığında renkleri ekrandan tamamen kaybolur; uygulama (hata bildirimleri dışında) tek renkli sade bir deftere dönüşür.
2. **Kart Yığını Değil, Çizgili Defter ve Editoryal Sayfa Düzeni:**
   - Gölge (`box-shadow`) kullanılmaz.
   - Görev ve not listeleri ince `1px` ayırıcı çizgilerle bölünmüş satırlardır (`0px` satır köşe yarıçapı). Kontrollerde keskin `2px` köşe yarıçapı kullanılır.
   - Her ekran kendi kullanım amacına göre farklılaşır: **Bugün** (günlük odak görünümü), **Görevler** (hızlı satır girişi + sağ ayrıntı yaprağı), **Notlar** (sol dizin + geniş serifli yazım sayfası) ve **Eklentiler** (canlı önizlemeli yatay şeritler).
3. **Mimari Şeffaflık (Katman Çubuğu ve Yuva Denetçisi):**
   - Ekranın altındaki sabit **Katman Çubuğu**, etkin eklentileri kendi mürekkep kareleriyle gösterir ve tek tıkla açıp kapatmayı sağlar.
   - **"Yuvaları göster"** düğmesi açıldığında tüm genişletme yuvaları (`task.margin`, `task.meta`, `note.meta`, `editor.fields`, `list.toolbar`, `today.aside`) kesik çizgiyle çerçevelenir; üzerinde yuvanın adı ve onu dolduran eklenti (veya boş olduğu) teknik yazı tipiyle belirtilir.

---

## 2. Renk Token'ları (Yalnızca Açık Tema)

| Rol | CSS Değişkeni | Değer | Kullanım |
| :--- | :--- | :---: | :--- |
| Kâğıt (dış zemin) | `--paper-bg` | `#EFECE4` | Uygulama arka planı ve sol navigasyon omurgası |
| Yaprak (çalışma yüzeyi) | `--sheet-bg` | `#FBFAF7` | Ana çalışma alanı ve editoryal not sayfası |
| Saf yaprak (aktif alan) | `--pure-bg` | `#FFFFFF` | Odaklanılan giriş alanları ve sağ ayrıntı yaprağı |
| Alt yüzey | `--subtle-bg` | `#E6E2D8` | Seçili satır ve ikincil kontrol zemini |
| Çizgi | `--rule-color` | `#D2CEC3` | `1px` satır ve panel ayırıcı çizgiler |
| Güçlü çizgi | `--rule-strong` | `#B2ADA0` | Giriş kenarlıkları ve kesik yuva çerçeveleri |
| Çekirdek mürekkep | `--ink` | `#1C2421` | Tüm çekirdek başlıklar, metin, buton ve odak halkası |
| Soluk mürekkep | `--ink-muted` | `#5B635E` | İkincil açıklamalar, zaman damgaları, boş durum metinleri |
| Hata mürekkebi | `--ink-error` | `#B42318` | Yalnızca hata uyarıları (her zaman ikon + metinle birlikte) |
| Hata zemini | `--error-bg` | `#FDF2F2` | Hata bildirimi arka planı |

### Eklenti Mürekkep Paleti (Aşama 3–4'te `manifest.ink` üzerinden okunur)
- Etiketleme Eklentisi (`tag-plugin`): `#2347C5`
- Öncelik ve Son Tarih Eklentisi (`priority-deadline-plugin`): `#A62458`
- Örnek / Uyumsuz Demo Eklenti: `#7A5A00`

---

## 3. Tipografi ve Türkçe Yerelleştirme

Yazı tipleri `@fontsource` ile projeye gömülür; uygulama internetsiz ortamda aynı görünümü korur.

- **Arayüz (`--font-ui`):** `Schibsted Grotesk` (`400`, `600`)
- **Not başlığı ve metni (`--font-editorial`):** `Literata` (`400`, `600`)
- **Tarih, sürüm ve yuva etiketleri (`--font-mono`):** `IBM Plex Mono` (`400`, `500`), tarih ve sayaçlarda `font-variant-numeric: tabular-nums`
- **Boyut ölçeği:** `13px`, `15px`, `18px`, `24px`
- **Boşluk ölçeği:** `4px`, `8px`, `16px`, `24px`, `40px`
- **Türkçe kuralları:** `<html lang="tr">` kullanılır; CSS ile `text-transform: uppercase` uygulanmaz; aramada `.toLocaleLowerCase('tr-TR')` kullanılır (`İ/i` ve `I/ı` doğru eşleşir).

---

## 4. Hareket ve Erişilebilirlik

- Klavye odağı: `2px solid var(--ink)` çerçeve (`outline-offset: 2px`).
- `prefers-reduced-motion: reduce` desteklenir.
- Tüm etkileşimli öğelerde Türkçe `aria-label`, `role="checkbox"`, `aria-checked`, `aria-pressed` ve `role="alert"` kullanılır.
- Masaüstü (`1440px`) ve mobil (`375px`) ekranlarda yatay taşma olmadan çalışır; mobilde ayrıntı yaprağı tam ekran açılır, alttaki katman çubuğu görünür kalır.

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
| **iA Writer & Bear** | Dikkati dağıtmayan tek sayfalık editoryal yazım alanı | Okuma/yazma konforu için optimize edilmiş satır genişliği (*measure*), dengeli serif/sans/mono tipografi eşleşmesi | `Notlar` ekranında **`Literata`** ile `62ch–72ch` ideal satır genişliği, kâğıt benzeri sakin yazım yüzeyi | Kalabalık zengin metin araç çubukları ve dekoratif renk vurguları |
| **Obsidian** | Modüler panel düzeni + kapsamlı eklenti/stil ayarları | Her şeyin eklenti/CSS token üzerinden özelleştirilebilmesi ve eklenti bazlı net yönetim ekranı | Merkezi CSS token mimarisi, her eklentinin kendi durum/yuva/hata bilgisini şeffaf biçimde göstermesi | İlk açılışta aşırı yoğun ve mühendislik paneli gibi duran karmaşık ayar yığını |
| **VS Code & Raycast** | Çekirdek arayüz + izole eklenti katmanı / komut paleti | Çekirdek ile eklenti çalışma alanının kesin ayrımı; hatalı eklentinin arayüzü çökertmemesi; tutarlı çizgi ikon dili | Sürüm/API doğrulaması, hata izolasyonu (`Yüklenemedi`), tek çizgi (`1.5px` stroke) ikon tutarlılığı | Ağır eklenti mağazası kart ızgaraları ve çok renkli uygulama simgeleri |
| **Notion** | Modüler bloklar + bağlamsal sayfa özellikleri | Sayfa/kayıt metaverisinin içeriği bölmeden düzenli biçimde bağlanması | Eklenti alanlarının çekirdek başlık/metin akışını bozmadan `editor.fields` yuvasında derli toplu toplanması | Her yeri kaplayan veritabanı kontrolleri ve görsel gürültü yaratan kapak/emoji süsleri |

### Benimsenen Yerleşim ve Okuma Ritmi İlkeleri

- **Aşamalı Açıklama (*Progressive Disclosure* — Things 3):** Liste satırları yalnızca taranabilir temel bilgiyi (öncelik çizgisi, onay kutusu, başlık, etiket, son tarih) gösterir; notlar, katalog yönetimi ve tarih seçiciler gibi ayrıntılar yalnızca ilgili öğe seçildiğinde sağ yaprakta açılır.
- **Bağlamsal Bölünmüş Yaprak (*Contextual Split-Pane* — Linear & Bear):** Ekranı karartan ağır modallar yerine liste bağlamını koruyan yan yana çalışma düzeni kullanılır.
- **Editoryal Satır Genişliği (*Measure* — iA Writer):** `Notlar` düzenleyicide uzun paragrafların gözü yormaması için metin bloğu ideal okuma bandında (`62ch–72ch`) tutulur.
- **Klavye-Öncelikli Ergonomi (*Keyboard-First* — Linear & Raycast):** `Enter` ile hızlı ekleme ve başlık kaydetme, `Escape` ile iptal, ileride opsiyonel olarak eklenebilecek keşfedilebilir kısayol ipuçları (`/` ile arama, `N` ile yeni görev) klavye akışını destekler.
- **Eklenti Merkezi Şeffaflığı (Obsidian & VS Code):** `Eklentiler` ekranında her modülün kimliği, sürümü, API uyumluluğu, kullandığı yuvalar, canlı örnek satırı ve hata izolasyon durumu tek bakışta okunabilir olmalıdır.

---

## 7. Hareket Dili, Mikro-Etkileşimler ve CSS Animasyon Token'ları

Üretkenlik uygulamalarında animasyon süs değil, **hız hissi ve mekânsal yönlendirme** aracıdır. Rutin arayüz geçişleri hiçbir zaman `300ms` süresini aşmamalıdır.

### Süre Standartları (*Productivity Motion Budget*)

| Kategori | Örnek Etkileşim | Süre |
| :--- | :--- | :---: |
| **Mikro geri bildirim** | Hover, buton basımı (`:active`), onay kutusu tik değişimi | `100ms – 150ms` |
| **Arayüz geçişi** | Eklenti katmanı aç/kapa, bildirim/hata bandı girişi, sekme geçişi | `150ms – 180ms` |
| **Yapısal geçiş** | Mobil gezinme çekmecesi, tam ekran ayrıntı yaprağı | `220ms – 260ms` |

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
| **`@fontsource` Yerel Font Paketleri** | Harici CDN bağımsız kurumsal ve editoryal tipografi | **Kullanılıyor.** Demo ve sunumda internet bağlantısı gerektirmeyen tutarlı `Schibsted Grotesk`, `Literata` ve `IBM Plex Mono`. |

### Değerlendirmeye Açık Sonraki Tasarım İyileştirme Adayları

Onayından sonra aşağıdaki iyileştirmeler tek tek ve küçük adımlarla uygulanabilir:

- [x] `tokens.css` içine `--ease-out`, `--ease-in`, `--ease-spring` ve süre token'larının eklenmesi.
- [x] Görev tamamlama onay kutusuna (`checkBox`) `120ms` ölçek/opaklık mikro-etkileşimi ve satır hover/seçim geçişlerinin yumuşatılması.
- [x] Eklenti katmanı açılıp kapandığında (`SlotFrame`), mobil çekmecede ve bildirim bandında `opacity` / `transform` tabanlı pürüzsüz geçiş.
- [x] `Notlar` ekranındaki metin düzenleme alanında ideal okuma satır genişliği (`max-width: 68ch`) uygulaması.
- [x] `Yuvaları göster` modunda kesik çizgi çerçevelerin ve eklenti etiketi hizalamasının inceltilmesi.
- [x] `Eklentiler` ekranındaki aç/kapat anahtarlarına ve alt `Katman Çubuğu` düğmelerine daha net `:active` dokunsal geri bildirim eklenmesi.
- [x] İsteğe bağlı klavye kısayolu ipuçlarının (`/` ile arama odaklama, `Enter`/`Escape` açıklaması) sade biçimde görünür kılınması.
