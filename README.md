# DefterCore

**DefterCore**, Yazılım Mühendisliği dersi kapsamında **Plugin Architecture (Eklenti Mimarisi)** odağıyla geliştirilen genişletilebilir bir not ve görev yönetimi web uygulamasıdır.

Projenin temel hedefi; çekirdek sistemin kodlarını değiştirmeden, açık bir **Eklenti Sözleşmesi (`PluginContract`)** üzerinden yeni özelliklerin modüler biçimde eklenebildiğini, çalışma zamanında etkinleştirilip devre dışı bırakılabildiğini ve eklenti kapatıldığında kullanıcı verilerinin korunduğunu çalışan bir uygulama üzerinde göstermektir.

---

## Teknoloji Yığını ve Seçim Gerekçeleri

- **React 19 + TypeScript 5:** Eklenti sözleşmesinin (`PluginContract`, `PluginManifest`, `PluginContext`) derleme zamanında tip güvenli `interface` yapılarıyla tanımlanmasını ve arayüz genişletme yuvalarının (*UI Slots*) bileşen bazlı sunulmasını sağlar.
- **Vite 6:** Hızlı yerel geliştirme sunucusu ve sıfır ek yapılandırmayla optimize üretim derlemesi sunar.
- **CSS Modules + Tasarım Değişkenleri:** Hazır şablon veya ağır CSS çatısı kullanmadan, bileşen bazlı izole ve özgün bir ürün arayüzü oluşturmayı sağlar.
- **Soyut Veri Katmanı (`StorageAdapter` + `LocalStorage`):** Veri erişimini arayüz bileşenlerinden ayırır; yerel bilgisayarda ek veritabanı sunucusu kurmadan kalıcılık sağlar ve ileride IndexedDB veya REST API'ye geçişi kolaylaştırır.
- **Vitest + React Testing Library:** Hem çekirdek ve eklenti yöneticisi birim testlerini hem de kullanıcı etkileşimli arayüz entegrasyon testlerini hızlı biçimde doğrular.

---

## Klasör Yapısı

```text
defter-core/
├── docs/
│   └── Asama_01_Analiz_ve_Mimari.md   # Gereksinim analizi, MoSCoW ve mimari tasarım
├── src/
│   ├── core/                          # Çekirdek not/görev modelleri ve iş kuralları
│   ├── storage/                       # Soyut veri saklama katmanı
│   ├── plugin-api/                    # Eklenti sözleşmesi (PluginContract ve tipler)
│   ├── plugin-manager/                # PluginRegistry ve PluginManager
│   ├── plugins/                       # Etiketleme ve Öncelik/Son Tarih eklentileri
│   └── ui/                            # Kullanıcı arayüzü bileşenleri ve stiller
└── tests/                             # Otomatik birim ve entegrasyon testleri
```

---

## Kurulum ve Çalıştırma

**Gereksinim:** Node.js 18+ ve npm

```bash
# Bağımlılıkları yükle
npm install

# Geliştirme sunucusunu başlat
npm run dev

# Otomatik testleri çalıştır
npm test

# Tip kontrolü ve üretim derlemesi
npm run build
```

---

## Proje Bilgileri

- **Hazırlayan:** Oğuzhan Bıçakcı (`234410084`)
- **Ders Sorumlusu:** Ahmet Nusret Özalp
- **Bölüm:** Kastamonu Üniversitesi — Yazılım Mühendisliği Bölümü
