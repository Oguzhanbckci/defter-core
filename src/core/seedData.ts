import type { WorkspaceItem } from './types';

function isoHoursAgo(now: Date, hours: number): string {
  return new Date(now.getTime() - hours * 60 * 60 * 1000).toISOString();
}

/**
 * İlk açılışta gerçekçi bir yazılım mühendisliği öğrencisi çalışma alanı oluşturur.
 * Tarihler her zaman ilk açılış anına göre hesaplanır.
 */
export function createSeedItems(now: Date = new Date()): WorkspaceItem[] {
  return [
    {
      id: 'task-rapor-teslim',
      kind: 'task',
      title: 'Yazılım Mühendisliği ara raporunu düzenle ve teslim et',
      notes: 'Gereksinim tablosu (MoSCoW), kullanıcı hikâyeleri ve veri modeli bölümünü gözden geçir.',
      completed: false,
      createdAt: isoHoursAgo(now, 30),
      updatedAt: isoHoursAgo(now, 3),
    },
    {
      id: 'task-sunum-prova',
      kind: 'task',
      title: '12 dakikalık sunum ve canlı demo provasını yap',
      notes: 'Eklenti kapatıp açma adımında verilerin korunduğunu sırasıyla kontrol et.',
      completed: false,
      createdAt: isoHoursAgo(now, 26),
      updatedAt: isoHoursAgo(now, 5),
    },
    {
      id: 'task-uml-kontrol',
      kind: 'task',
      title: 'Use Case ve Bileşen diyagramlarını koda göre doğrula',
      notes: 'Diyagramdaki katman isimleri ile src/ klasör yapısı birebir örtüşmeli.',
      completed: false,
      createdAt: isoHoursAgo(now, 18),
      updatedAt: isoHoursAgo(now, 8),
    },
    {
      id: 'task-git-etiket',
      kind: 'task',
      title: 'Git deposunu oluştur ve Aşama 1 commit kaydını gönder',
      notes: 'Temel kurulum, klasör iskeleti ve gereksinim dokümanı main dalına eklendi.',
      completed: true,
      createdAt: isoHoursAgo(now, 48),
      updatedAt: isoHoursAgo(now, 20),
    },
    {
      id: 'note-mimari-ders',
      kind: 'note',
      title: 'Eklenti Mimarisi Ders Notu',
      content:
        'Monolitik yapılarda her yeni özellik çekirdek sınıfları değiştirme riski doğurur.\n\n' +
        'Eklenti mimarisinde (Plugin Architecture) çekirdek sistem yalnızca temel iş kurallarını ' +
        've genişletme sözleşmesini tanımlar. Eklentiler arayüze belirli yuvalardan bağlanır ve ' +
        'kapatıldıklarında çekirdek çalışmaya kesintisiz devam eder.\n\n' +
        'Temel bileşenler:\n' +
        '— Plugin Contract (tip güvenli arayüz)\n' +
        '— Plugin Registry (tekillik ve API sürümü kontrolü)\n' +
        '— Plugin Manager (etkinleştirme ve yaşam döngüsü)\n' +
        '— Scoped Storage (ad alanı izolasyonu)',
      createdAt: isoHoursAgo(now, 40),
      updatedAt: isoHoursAgo(now, 2),
    },
    {
      id: 'note-sozlesme-kararlari',
      kind: 'note',
      title: 'Sözleşme Tasarımı ve Renk Katmanı Kararları',
      content:
        'DefterCore içinde çekirdek tüm metinleri ve çizgileri tek renk koyu mürekkeple çizer.\n\n' +
        'Her eklentinin arayüzde ürettiği bilgi kendi manifestindeki mürekkep rengini taşır. ' +
        'Böylece kullanıcı bir bakışta hangi bilginin çekirdeğe, hangi bilginin hangi eklentiye ' +
        'ait olduğunu ayırt edebilir.\n\n' +
        'Alttaki Katman Çubuğunda bulunan "Yuvaları göster" anahtarı ise sunum sırasında ' +
        'eklentilerin bağlandığı tüm genişletme yuvalarını canlı olarak çerçeveler.',
      createdAt: isoHoursAgo(now, 28),
      updatedAt: isoHoursAgo(now, 6),
    },
    {
      id: 'note-demo-akisi',
      kind: 'note',
      title: 'Canlı Sunum Demo Akışı',
      content:
        '1. Yeni bir görev oluştur ve Enter ile listeye ekle.\n' +
        '2. Görev ayrıntısında eklenti alanlarını doldur (etiket, öncelik, son tarih).\n' +
        '3. Eklenti merkezinden bir eklentiyi kapat; ilgili rengin ve alanların kalktığını göster.\n' +
        '4. Eklentiyi yeniden aç ve kayıtlı verilerin silinmeden geri geldiğini doğrula.\n' +
        '5. "Yuvaları göster" ile mimari bağlantıları ekranda işaretle.\n' +
        '6. Terminalde npm test çıktısını çalıştır.',
      createdAt: isoHoursAgo(now, 14),
      updatedAt: isoHoursAgo(now, 1),
    },
  ];
}
