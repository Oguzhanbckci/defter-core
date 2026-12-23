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
