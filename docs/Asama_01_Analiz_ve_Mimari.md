# Aşama 1 — Gereksinim Analizi ve Yazılım Mimarisi Tasarımı

- **Proje Adı:** DefterCore — Plugin Tabanlı Genişletilebilir Not ve Görev Yönetimi Uygulaması
- **Üniversite / Bölüm:** Kastamonu Üniversitesi · Mühendislik ve Mimarlık Fakültesi · Bilgisayar Mühendisliği Bölümü
- **Ders:** Yazılım Mühendisliği Proje Raporu (Hazırlık Çalışması)
- **Hazırlayan:** Oğuzhan Bıçakcı (234410084)
- **Ders Sorumlusu:** Ahmet Nusret Özalp
- **Akademik Yıl:** 2026–2027

---

## 1. Problem Tanımı, Amaç ve Kapsam

### 1.1 Problem Tanımı
Geleneksel not alma ve görev yönetimi uygulamaları çoğunlukla monolitik yapıda geliştirilir. Etiketleme, görev önceliği, son tarih takibi gibi her ek ihtiyaç doğrudan çekirdek veri modeline ve arayüz bileşenlerine eklendiğinde kod tabanında sıkı bağımlılık (*tight coupling*) oluşur, Açık-Kapalı İlkesi (*Open-Closed Principle*) zedelenir ve kullanıcının istemediği özellikleri devre dışı bırakması imkânsız hâle gelir.

### 1.2 Projenin Amacı
**DefterCore**, çekirdek not ve görev yönetimi işlevlerini eklentilerden net sınırlarla ayıran bir **Plugin Architecture (Eklenti Mimarisi)** uygulaması geliştirmeyi amaçlar. Çekirdek koda müdahale edilmeden yeni yeteneklerin tip güvenli bir **Eklenti Sözleşmesi (`PluginContract`)** üzerinden sisteme bağlanabildiğini, çalışma zamanında etkinleştirilip devre dışı bırakılabildiğini ve eklenti kapatıldığında verilerin korunduğunu çalışan bir MVP üzerinde doğrulamaktır.

### 1.3 Kapsam
- **Kapsam İçi:**
  - Çekirdek not oluşturma, görüntüleme, düzenleme, silme; görev oluşturma, tamamlandı/devam ediyor durum değiştirme, düzenleme, silme; arama ve filtreleme.
  - Arayüzden bağımsız soyut veri saklama katmanı (`StorageAdapter` + `LocalStorageAdapter`) ve bozuk veri/kayıt hatası yönetimi.
  - Tip güvenli `PluginContract`, `PluginRegistry`, `PluginManager`, `PluginContext`, yaşam döngüsü yönetimi, yinelenen ID ve uyumsuz API sürümü kontrolü.
  - **Eklenti 1 — Etiketleme Eklentisi (`tag-plugin`):** Not ve görevlere çoklu etiket ekleme, etiket oluşturma/silme, etikete göre filtreleme ve kalıcı saklama.
  - **Eklenti 2 — Öncelik ve Son Tarih Eklentisi (`priority-deadline-plugin`):** Görevlere düşük/orta/yüksek öncelik ve son tarih atama, önceliğe göre sıralama/filtreleme, yaklaşan ve geciken görevleri görsel ayırt etme.
  - Eklenti Yönetim Ekranı ve Vitest + React Testing Library ile otomatik birim/entegrasyon testleri.
- **Kapsam Dışı:**
  - Çok kullanıcılı sunucu tarafı oturum açma ve bulut senkronizasyonu.
  - Güvenilmeyen üçüncü taraf kodlar için işletim sistemi veya WebWorker/iframe düzeyinde güvenlik sandbox'ı (MVP kapsamında uygulamayla birlikte paketlenen güvenilir modül eklentileri yüklenir).
- **Hedef Kullanıcılar:** Ders notlarını ve proje görevlerini sade veya eklentilerle zenginleştirilmiş bir çalışma alanında yönetmek isteyen üniversite öğrencileri, yazılım geliştiriciler ve eklenti mimarisini inceleyen değerlendiriciler.

---

## 2. Gereksinim Analizi (Fonksiyonel Gereksinimler ve MoSCoW)

| Kod | Öncelik (MoSCoW) | Gereksinim Tanımı ve Doğrulama Ölçütü |
| :--- | :---: | :--- |
| **FR-01** | **Must** | Kullanıcı başlık ve içerik girerek yeni bir not oluşturabilmeli; boş başlıkla kayıt oluşturulması anlaşılır uyarı mesajıyla engellenmelidir. |
| **FR-02** | **Must** | Kullanıcı mevcut notları görüntüleyebilmeli, başlık/içeriğini düzenleyebilmeli ve silebilmelidir. |
| **FR-03** | **Must** | Kullanıcı yeni bir görev oluşturabilmeli, görevi düzenleyebilmeli ve silebilmelidir. |
| **FR-04** | **Must** | Kullanıcı görevlerin durumunu **Devam Ediyor** ve **Tamamlandı** arasında tek işlemle değiştirebilmelidir. |
| **FR-05** | **Must** | Kullanıcı not ve görevleri bir arada veya türe/duruma göre listeleyebilmeli ve başlık/içerik üzerinden anlık arama yapabilmelidir. |
| **FR-06** | **Must** | Tüm çekirdek ve eklenti verileri soyut `StorageAdapter` üzerinden yerel depolamada kalıcı tutulmalı; sayfa yenilendiğinde kaybolmamalı ve bozuk JSON verisi uygulamayı çökertmeden hata bildirimiyle yönetilmelidir. |
| **FR-07** | **Must** | Eklentiler `PluginContract` arayüzüne uyarak `PluginRegistry` üzerinden kaydedilmeli; aynı `id` ile ikinci kayıt veya uyumsuz `apiVersion` açık hata üreterek reddedilmelidir. |
| **FR-08** | **Must** | Kullanıcı Eklenti Yönetim Ekranından eklentileri etkinleştirebilmeli ve devre dışı bırakabilmeli; devre dışı bırakılan eklentinin arayüz alanları kalkmalı ancak kayıtlı verileri silinmeden korunmalıdır. |
| **FR-09** | **Must** | **Etiketleme Eklentisi (`tag-plugin`):** Not ve görevlere birden fazla etiket eklenebilmeli, yeni etiket oluşturulup yönetilebilmeli ve seçilen etikete göre kayıtlar filtrelenebilmelidir. |
| **FR-10** | **Must** | **Öncelik ve Son Tarih Eklentisi (`priority-deadline-plugin`):** Görevlere Düşük/Orta/Yüksek öncelik ve son tarih atanabilmeli, önceliğe göre filtreleme/sıralama yapılabilmeli ve son tarihi yaklaşan/geçen görevler görsel olarak ayırt edilmelidir. |
| **FR-11** | **Should** | Kullanıcı çalışma alanındaki verileri JSON yedeği olarak dışa aktarabilmeli veya bozuk veri durumunda güvenli sıfırlama yapabilmelidir. |
| **FR-12** | **Could** | Klavye kısayolları ile hızlı yeni not/görev oluşturma ve arama alanına odaklanma sağlanabilmelidir. |
| **FR-13** | **Won't** | Uzak bir eklenti mağazasından çalışma zamanında harici JavaScript paketi indirme ve çok kullanıcılı gerçek zamanlı eşitleme bu sürümde yer almayacaktır. |

---

## 3. Fonksiyonel Olmayan Gereksinimler

- **NFR-01 — Kullanılabilirlik:** Tüm kullanıcı arayüzü metinleri, durum göstergeleri ve hata mesajları açık bir Türkçe ile sunulmalı; boş liste, hata ve işlem bildirimi durumları ayrı ayrı tasarlanmalıdır.
- **NFR-02 — Performans:** Yerel veri üzerinde arama, filtreleme ve eklenti açma/kapatma işlemleri 50 ms altında arayüze yansımalı; üretim derlemesi hızlı yüklenmelidir.
- **NFR-03 — Güvenilirlik ve Hata Yönetimi:** Bozuk `localStorage` içeriği, geçersiz eklenti tanımı, yinelenen eklenti kimliği veya bir eklentinin yaşam döngüsü hatası çekirdek uygulamayı durdurmamalıdır.
- **NFR-04 — Bakım Yapılabilirlik:** Veri erişimi (`src/storage`), çekirdek iş kuralları (`src/core`), eklenti sözleşmesi (`src/plugin-api`), eklenti yöneticisi (`src/plugin-manager`), eklentiler (`src/plugins`) ve arayüz (`src/ui`) ayrı modüller hâlinde tutulmalıdır.
- **NFR-05 — Genişletilebilirlik:** Yeni bir eklenti eklemek için çekirdek iş mantığı dosyalarında değişiklik yapılmasına gerek olmamalı; yalnızca `PluginContract` uygulayan yeni bir modülün kayıt listesine eklenmesi yeterli olmalıdır.
- **NFR-06 — Veri Bütünlüğü ve İzolasyon:** Her eklenti kendi verisini yalnızca `plugin:<pluginId>:*` ad alanında saklamalı; çekirdek kayıt şemasını bozmamalı ve devre dışı bırakıldığında verisi korunmalıdır.
- **NFR-07 — Responsive Tasarım ve Erişilebilirlik:** Arayüz hem masaüstü hem mobil ekran genişliklerinde taşma olmadan çalışmalı; form kontrolleri etiketli (`label`/`aria-*`) ve klavye ile erişilebilir olmalıdır.

---

## 4. Kullanıcı Hikâyeleri ve Kabul Kriterleri

### US-01 — Not ve Görev Çalışma Alanı
> *Bir öğrenci olarak ders notlarımı ve yapılacak görevlerimi tek bir çalışma alanında oluşturup arayabilmek istiyorum; böylece günlük işlerimi düzenli takip edebilirim.*

- **Verilen:** Uygulama açıkken. **Ne zaman:** Kullanıcı geçerli bir başlıkla yeni bir not veya görev kaydederse. **O zaman:** Kayıt listeye eklenir ve sayfa yenilendiğinde yerel depolamadan geri yüklenir.
- **Verilen:** Yeni kayıt formu açıkken. **Ne zaman:** Kullanıcı başlık alanını boş bırakıp kaydetmeye çalışırsa. **O zaman:** Kayıt oluşturulmaz ve Türkçe doğrulama uyarısı gösterilir.

### US-02 — Etiketleme Eklentisi ile Sınıflandırma
> *Bir kullanıcı olarak notlarıma ve görevlerime birden fazla etiket ekleyip etikete göre filtrelemek istiyorum; böylece aynı derse veya konuya ait içerikleri hızla bulabilirim.*

- **Verilen:** `tag-plugin` etkin durumdayken. **Ne zaman:** Kullanıcı bir kayda `yazılım-mühendisliği` ve `vize` etiketlerini eklerse. **O zaman:** Her iki etiket kayıt üzerinde gösterilir ve sol filtre alanından `vize` seçildiğinde yalnızca ilgili kayıtlar listelenir.

### US-03 — Görev Önceliği ve Son Tarih Takibi
> *Bir kullanıcı olarak görevlerime öncelik ve son tarih vermek istiyorum; böylece hangi görevi önce tamamlamam gerektiğini ve tarihi yaklaşan görevleri görebilirim.*

- **Verilen:** `priority-deadline-plugin` etkin durumdayken. **Ne zaman:** Kullanıcı bir göreve `Yüksek` öncelik ve yaklaşan bir son tarih atarsa. **O zaman:** Görev üzerinde öncelik göstergesi ve yaklaşan tarih uyarısı belirir; önceliğe göre sıralama/filtreleme yapılabilir.

### US-04 — Eklenti Etkinleştirme, Devre Dışı Bırakma ve Veri Korunumu
> *Bir kullanıcı olarak kullanmadığım eklentileri kapatıp istediğimde tekrar açabilmek istiyorum; böylece arayüzü ihtiyacım kadar sade tutarken önceki verilerimi kaybetmem.*

- **Verilen:** Görevlere öncelik/etiket atanmış ve her iki eklenti etkinken. **Ne zaman:** Kullanıcı Eklenti Yönetim Ekranından bir eklentiyi devre dışı bırakırsa. **O zaman:** O eklentiye ait form alanları, filtreler ve rozetler arayüzden kalkar; çekirdek not/görev işlemleri çalışmaya devam eder.
- **Verilen:** Devre dışı bırakılmış eklenti tekrar etkinleştirildiğinde. **O zaman:** Önceden kaydedilmiş etiket veya öncelik/son tarih bilgileri kaybolmadan yeniden görüntülenir.

### US-05 — Geçersiz ve Yinelenen Eklenti Hata Yönetimi
> *Bir geliştirici olarak hatalı veya aynı kimliğe sahip bir eklenti kaydedildiğinde sistemin bunu kontrollü biçimde reddetmesini istiyorum; böylece eklenti çakışmaları çekirdek sistemi bozmaz.*

- **Verilen:** `tag-plugin` sisteme kayıtlıyken. **Ne zaman:** Aynı `id` ile ikinci bir eklenti veya desteklenmeyen `apiVersion` değerine sahip bir eklenti kaydedilmeye çalışılırsa. **O zaman:** `PluginRegistry` işlemi reddeder, anlamlı hata kaydı üretir ve mevcut eklentiler çalışmaya devam eder.

---

## 5. Teknoloji Seçimi ve Katmanlı Mimari Tasarımı

| Katman / Klasör | Teknoloji | Görev ve Sorumluluk |
| :--- | :--- | :--- |
| `src/core` | TypeScript | `Note`, `Task`, `WorkspaceItem` modelleri, doğrulama, CRUD ve arama/filtreleme iş kuralları (arayüz ve eklentilerden bağımsız). |
| `src/storage` | TypeScript + LocalStorage | `StorageAdapter` arayüzü, `LocalStorageAdapter`, JSON serileştirme/doğrulama ve eklenti ad alanı (`ScopedStorage`) izolasyonu. |
| `src/plugin-api` | TypeScript Interfaces | `PluginContract`, `PluginManifest`, `PluginContext`, olay kancaları ve arayüz genişletme yuvası (*UI Slot*) sözleşmeleri. |
| `src/plugin-manager` | TypeScript | `PluginRegistry` (kayıt, tekillik ve sürüm kontrolü) ve `PluginManager` (etkinleştirme, devre dışı bırakma, durum kalıcılığı, hata yakalama). |
| `src/plugins` | TypeScript + React | `tag-plugin` ve `priority-deadline-plugin` modülleri; yalnızca `src/plugin-api` sözleşmesini kullanarak sisteme bağlanır. |
| `src/ui` | React 19 + CSS Modules | Özgün kağıt & mürekkep tasarım dilinde bölünmüş çalışma alanı, eklenti yönetim ekranı, bildirim ve hata durumları. |
| `tests` | Vitest + Testing Library | Çekirdek, depolama, eklenti kayıt/yaşam döngüsü ve kullanıcı arayüzü entegrasyon testleri. |
