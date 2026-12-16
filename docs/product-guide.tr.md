# dubme — Kullanım ve sunum rehberi

**Teknik olmayan kullanıcılar ve sunum yapan ekipler için**  
Dil: Türkçe · [English version](product-guide.en.md)

dubme’yı ilk kez açıyorsanız önce **2. Hızlı başlangıç** ve **4. On dakikalık sunum** bölümlerini okuyun. Tek bir iş birliğini baştan sona göstermek için **6. Uçtan uca kampanya** bölümünü izleyin.

Arayüz İngilizcedir. Bu rehberde **kalın yazılan İngilizce ifadeler**, ekranda arayacağınız menü veya buton adlarıdır. Süreler yaklaşık sunum önerileridir; aynı ekranda daha fazla ayrıntı göstermek isterseniz uzayabilir.

## İçindekiler

1. [dubme nedir?](#about)
2. [Hızlı başlangıç ve temel kontroller](#start)
3. [Ekran haritası ve ana akış](#map)
4. [On dakikalık sunum planı](#quick-demo)
5. [AI ile fırsattan kampanyaya](#intelligence)
6. [Uçtan uca kampanya: marka ve creator birlikte](#campaign)
7. [Hazır örnekler ve UGC farkı](#examples)
8. [Yeni marka ve creator kaydı](#registration)
9. [Marka ayarları, ekip ve abonelik](#settings)
10. [AI yönetimi, sonuçlar ve durumlar](#management)
11. [Takıldığınızda](#help)
12. [Sunumda kullanılabilecek anlatım ve demo sınırları](#presentation)

<a id="about"></a>
## 1. dubme nedir?

dubme, markaların influencer iş birliklerini tek bir çalışma alanından yönetmesini gösteren bir ürün demosudur. Bir markanın ürünleri için kampanya fikri bulmasından creator seçimine, iletişime, içerik onayına ve ödemeye kadar ilerler.

**Temel fikir:** AI hazırlık ve incelemeyi kolaylaştırır; marka ve creator kararları doğrudan birlikte verir. Arada ayrıca onay vermesi gereken bir ajans veya platform ekibi yoktur.

### Kim kullanır?

| Kişi | Ne yapar? |
| --- | --- |
| Marka sahibi | Markayı, ürünleri, aboneliği, ekibi ve yetkileri yönetir. |
| Kampanya ekibi | Kampanya oluşturur, creator seçer, iletişim kurar ve içerikleri inceler. |
| Finans sorumlusu | Teslim ve fatura koşulları tamamlanan ödemeleri inceler. |
| Creator / influencer | Daveti yanıtlar, anlaşmayı inceler, senaryo ve içerik gönderir, ödeme durumunu görür. |

Her marka kendine ait bir **workspace**, yani çalışma alanı kullanır. Ürünler, kampanyalar, ekip, görünüm, AI kredileri ve karar geçmişi marka bazında tutulur. Creator ise kendisiyle ilgili iş birliklerini daha sade bir portalda görür.

### Kısa sözlük

| Terim | Basit anlamı |
| --- | --- |
| Creator | İçerik üreten influencer. Rehber boyunca aynı kişiyi ifade eder. |
| Brief | Ürünü, amacı, mesajı ve istenen teslimleri anlatan kampanya yönergesi. |
| Script | Creator’ın çekimden önce hazırladığı konuşma / sahne senaryosu. |
| Shortlist | Marka tarafından değerlendirilen kısa creator listesi. Listeye almak davet göndermek değildir. |
| Outreach | Creator’a ulaşma, davet ve takip mesajları. |
| Fixed | Önceden belirlenmiş ücretle iş birliği; bu demoda creator’ın paylaşım yapması ve bağlantı eklemesi beklenir. |
| UGC | Markanın kullanması için içerik üretimi; bu demoda creator’ın kendi hesabında paylaşması gerekmez. |
| AI kredisi | Demo AI işlemlerinde kullanılan kullanım hakkı. Her çalıştırma 5 kredi kullanır. |

<a id="start"></a>
## 2. Hızlı başlangıç ve temel kontroller

Sunumu açacak ekipten çalışan uygulamanın adresini alın. Yerel kurulum kullanılıyorsa adres genellikle `http://localhost:3000` olur. Sayfa açılmıyorsa teknik ekipten uygulamayı başlatmasını isteyin. Kurulum adımları [proje README dosyasındadır](../README.md).

### Sunum öncesi iki dakika

1. **Aurelia** çalışma alanını seçin. Sol üstteki marka adına basarak marka değiştirebilirsiniz.
2. Sol alttaki kullanıcı menüsünden **Owner** rolünde olduğunuzu kontrol edin. Böylece tüm demo adımlarını gösterebilirsiniz.
3. Temiz başlangıç gerekiyorsa **Presentation guide → Reset presentation data → Reset demo** yolunu kullanın. **Bu işlem mevcut demo değişikliklerini siler.** Koruyacağınız düzenlemeler varsa sıfırlamayın.
4. Sol alttaki AI kredi göstergesini kontrol edin. Başlangıç verisinde sunum için yeterli kredi vardır.
5. Sunumu aynı tarayıcıda, mümkünse tek sekmede yapın. Marka ve creator arasında uygulamanın kendi geçişlerini kullanın.

### Sık kullanacağınız kontroller

- **Tarayıcının Geri / İleri düğmeleri:** Akış adımları, sekmeler ve seçili görüşmeler arasında geri dönüp ilerleyebilirsiniz. Kampanya formu, mesaj ve senaryo taslakları aynı sekmede korunur; sayfayı yenilemek bunları silmez. Yeni bir kampanya başlatmak ayrı bir taslak açar. Sekmeyi kapatmak veya **Reset demo** taslakları temizler. Geri gitmek gönderilmiş bir onayı veya ödemeyi geri almaz.
- **Sol üst marka seçimi:** Aurelia, North Studio ve Cosnova arasında geçiş.
- **Sol menü:** Ana ekranlar. Telefonda menü simgesiyle açılır.
- **Creator view:** Sağ üstten creator portalına geçiş.
- **Preview as creator:** Creator portalının üstündeki kişi seçimi. Davet ettiğiniz kişiyi burada seçin.
- **Brand workspace:** Creator portalından markaya dönüş.
- **Open brand review / Open brand payments:** İlgili marka incelemesine veya ödemesine doğrudan geçiş.
- **Presentation guide:** Uygulama içindeki kısa rota ve sıfırlama seçeneği.

> Creator ve rol değiştirme kontrolleri sunum kolaylığı sağlar. Gerçek kişiler arasında oturum açma veya kimlik doğrulama işlemi yapmaz.

### Başlangıç markaları

| Marka | Sunumda neyi göstermek için uygun? |
| --- | --- |
| Aurelia | Birden fazla ürün, hazır onay ve ödeme örnekleri, Fixed ve UGC akışları. Ana sunum için önerilir. |
| North Studio | Giyim ürünleri, farklı tema ve yalnızca Fixed tercihi. Ürünün güzellik sektörüyle sınırlı olmadığını gösterir. |
| Cosnova | Juicy Lip Oil ürünü, ayrı kampanya ve Essential kişiliği. Marka bazlı kişiselleştirmeyi gösterir. |

Bu markalardaki kişiler, kampanyalar ve sonuçlar sunum örnekleridir.

<a id="map"></a>
## 3. Ekran haritası ve ana akış

| Menü | Hangi soruyu yanıtlar? | Burada ne yapılır? |
| --- | --- | --- |
| **Overview** | Şu anda neler oluyor? | Aktif kampanyalar, bekleyen işler, bütçe ve özet göstergeler görülür. |
| **Intelligence** | Hangi ürüne, hangi yaklaşımla odaklanmalıyız? | Ürün ve pazar seçilir; gerekçeli demo analizinden kampanyaya geçilir. |
| **Campaigns** | İş birlikleri hangi aşamada? | Kampanya oluşturulur; brief, creator listesi, outreach ve sonuçlar yönetilir. |
| **Products** | Neyi tanıtıyoruz? | Ürün kataloğu yönetilir: fotoğraf, kategori, fiyat ve onaylı iddialar; ürün etrafında kampanya planlanır. |
| **Creators** | Kimlerle çalışabiliriz? | Creator aranır, filtrelenir, profili incelenir, karşılaştırılır ve kısa liste oluşturulur. |
| **Messages** | Kimle ne konuştuk? | Kampanya konuşmaları ve takip mesajları yönetilir. |
| **Content review** | Neye karar vermemiz gerekiyor? | Senaryo ve içerik için AI kontrolü, onay ve revizyon yapılır. |
| **Payments** | Kimin ödemesi hazır? | Ücretler, teslim/fatura durumu ve demo ödemeler görülür. |
| **AI studio** | AI nasıl yardımcı oluyor, hangi kararlar alındı? | Asistanlar, karar geçmişi ve marka kuralı gösterilir. |
| **Settings** | Marka nasıl çalışmak istiyor? | Marka bilgileri, görünüm, ekip, abonelik ve kampanya türleri düzenlenir. |

### Ana akış şeması

```mermaid
flowchart TD
    A["Marka: ürün ve fırsat analizi"] --> B["Marka: brief ve creator listesi"]
    B --> C["Marka: davet mesajını incele ve gönder"]
    C --> D{"Creator daveti kabul ediyor mu?"}
    D -->|"Hayır"| E["İş birliği reddedilir"]
    D -->|"Evet"| F["Creator: anlaşmayı onayla"]
    F --> G["Creator: senaryo hazırla ve gönder"]
    G --> H{"Marka senaryoyu onaylıyor mu?"}
    H -->|"Revizyon"| G
    H -->|"Evet"| I["Creator: içerik yükle ve gönder"]
    I --> J{"Marka içeriği onaylıyor mu?"}
    J -->|"Revizyon"| I
    J -->|"Evet"| K{"Kampanya türü"}
    K -->|"Fixed"| L["Creator: yayın bağlantısını ekle"]
    K -->|"UGC"| M["Onaylı içerik teslim edilmiş olur"]
    L --> N["Creator: ödeme ve fatura bilgisi"]
    M --> N
    N --> O["Marka: demo ödemesini onayla"]
    O --> P["Sonuçları ve tamamlanan işi gör"]
```

Şemanın kısa okuması: **Fikir → Brief → Creator → Davet → Anlaşma → Senaryo → İçerik → Yayın veya teslim → Ödeme.** Senaryo ve içerik gerektiğinde marka ile creator arasında revizyona döner.

Şemalar Mermaid biçimindedir. Diyagramları destekleyen Markdown görüntüleyicilerde görsel olarak açılır. Desteklemeyen bir okuyucuda her şemanın altındaki kısa açıklama aynı akışı anlatır.

<a id="quick-demo"></a>
## 4. On dakikalık sunum planı

Bu rota, tüm adımları sıfırdan tamamlamak yerine **farklı hazır örneklerle** ürünün değerini hızlıca gösterir. Örneklerin farklı creator’lara ait olduğunu dinleyiciye söyleyin. Tek bir kesintisiz iş birliği için 6. bölümü kullanın.

| Süre | Ekran ve hareket | Anlatılacak nokta |
| --- | --- | --- |
| 1 dk | Aurelia’da **Overview** açın. | “Marka tüm işleri tek yerden takip ediyor.” |
| 2 dk | **Intelligence**: Cloud Soft Moisturizer ve Germany seçin; **Analyze opportunity** çalıştırın. Dayanakları açın. | “Öneri sadece bir trend yüzdesi değil; ürün, yaratıcı fikir ve yerel creator örnekleriyle açıklanıyor.” |
| 1 dk | **Turn this into a campaign → Continue**. Hazır gelen brief’i gösterin. İsterseniz **Save draft** ile saklayın. | “Analiz gerekçesi yeniden yazılmadan kampanya planına dönüşüyor; marka metni düzenleyebiliyor.” |
| 2 dk | **Content review** içinde The daily rituals edit / Maya Chen senaryosunu açın. **Run script check**, ardından onay veya revizyon örneği gösterin. | “AI kontrol ediyor; son kararı marka veriyor.” |
| 1 dk | **Creator view** ile ilgili creator’ı seçip aynı kampanyayı açın. | “Markanın kararı creator’ın sıradaki işini değiştiriyor.” |
| 1 dk | **Payments** içinde The daily rituals edit / Emma Wilson satırından **Review & pay** açın. | “Teslim ve fatura hazır olduğunda ödeme incelenebiliyor.” |
| 1 dk | **Settings → Appearance** içinde tema değiştirin. Sonra North Studio’ya geçin. | “Her markanın ürünleri, işleri ve görünümü ayrı.” |
| 1 dk | **AI studio → Decision history** gösterin. | “Öneriler ve kararlar takip edilebiliyor.” |

Ödeme veya onay penceresini yalnızca göstermek yeterliyse **Cancel** ya da **Keep reviewing** ile çıkabilirsiniz. Onaylarsanız örneğin durumu gerçekten değişir; aynı başlangıcı tekrar göstermek için demo sıfırlaması gerekir.

<a id="intelligence"></a>
## 5. AI ile fırsattan kampanyaya

### Nasıl kullanılır?

1. **Intelligence** ekranını açın.
2. Bir ürün kartı seçin.
3. **Plan for a market** alanından pazar seçin.
4. **Analyze opportunity** butonuna basın ve analizin tamamlanmasını bekleyin.
5. Üç ana alanı okuyun: **WHY NOW**, **THE CREATIVE DIRECTION**, **THE RIGHT PEOPLE**.
6. **What supports this direction** bölümünde önerinin dayanaklarını inceleyin.
7. **Our recommendation** altında önerilen küçük test yaklaşımını okuyun.
8. Uygunsa **Turn this into a campaign** ile devam edin.

### Sonuç nasıl yorumlanır?

| Gösterilen bilgi | Ne demek? |
| --- | --- |
| Örneğin **+22%** | Katalogdaki 30 günlük örnek ilgi değişimi. Almanya’ya özel satış veya talep ölçümü değildir. |
| **Rank 2 of 3** | Ölçümü bulunan ürünler arasında örnek ilgi değişimine göre ikinci. “En çok satacak ürün” anlamına gelmez. |
| Yaratıcı yön | Ürün özelliklerine göre önerilen anlatım. Örneğin nemlendiricide doku ve kullanım hissi, giyimde kombin ve kalıp. |
| Yerel creator örnekleri | Seçilen ülkede ve ilgili/komşu kategoride bulunan demo creator’lar. Creator’ın ülkesi, tüm kitlesinin aynı ülkede olduğunu kanıtlamaz. |
| **Directional** | İlk test fikri oluşturmak için örnek dayanaklar var; kesin ticari sonuç iddiası yok. |
| **Limited evidence** | İlgi, ürün bilgisi veya uygun creator kapsamı eksik. Ek doğrulama öneriliyor. |

Yeni eklenen ürünlerde ilgi verisi henüz ölçülmemiş olabilir. Bu normaldir; sistem her yeni ürün için uydurma büyüme yüzdesi üretmez. Tek ölçümlü üründe karşılaştırmalı sıralama verilmez. Negatif sinyal varsa daha geniş kampanya yerine önce doğrulama önerilir.

### Brief’e ne taşınır?

```mermaid
flowchart LR
    A["Ürün + hedef pazar"] --> B["AI demo analizi"]
    B --> C["Gerekçe + yaratıcı yön + dayanaklar"]
    C --> D["Marka kampanyaya geçmeyi seçer"]
    D --> E["Düzenlenebilir brief taslağı"]
    E --> F["Marka inceler ve onaylar"]
```

Kısaca: **Analiz → Marka seçimi → Düzenlenebilir brief → İnsan onayı.** Ürün ve pazar otomatik seçilir. “Neden bu ürün?”, yaratıcı yön, test önerisi ve dayanaklar brief’e eklenir. Kampanya kaydedildiğinde analiz bağlamı da saklanır.

**Önemli:** Kampanya oluştururken ürün veya pazarı değiştirirseniz mevcut brief temizlenir. Eski analiz yanlış ürüne/pazara uygulanmaz. Yeni bağlam için brief oluşturun. **Generate brief** mevcut metni yeniden üretir; elle yaptığınız düzenlemeleri korumak istiyorsanız yeniden üretmeden önce kopyalayın.

Ekranın altındaki soru alanıyla bütçe, creator ve pazar hakkında örnek cevaplar alınabilir. Bu alan seçili ürün/pazar bağlamıyla çalışan demo cevapları üretir; sınırsız bir araştırma veya sohbet servisi değildir.

<a id="campaign"></a>
## 6. Uçtan uca kampanya: marka ve creator birlikte

Yaklaşık **20–25 dakika** ayırın. Bu senaryoda tek bir yeni **Fixed** kampanyayı tamamlayacaksınız. Ana marka **Aurelia**, ürün **Daily Glow Serum**, pazar **United Kingdom**, creator **Maya Chen** olsun.

### Adım 1 — Fikri seçin · Marka

**Intelligence** içinde Daily Glow Serum ve United Kingdom seçin. **Analyze opportunity → Turn this into a campaign** ile devam edin.

**Beklenen sonuç:** Kampanya oluşturma ekranı ürün, pazar, önerilen isim ve brief taslağıyla açılır.

### Adım 2 — Kampanya koşullarını belirleyin · Marka

**The essentials** adımında:

- **Campaign name:** Kolay bulmak için `Sunum — Daily Glow` yazın.
- **Featured product:** Daily Glow Serum.
- **Campaign format:** Fixed-fee collaboration.
- **Target market:** United Kingdom.
- **Total budget (EUR):** Örneğin 12.000. Seçilen creator ücretlerinin toplamını karşılamalıdır.
- Başlangıç/bitiş tarihlerini ve **Deliverables per creator** alanını inceleyin. Örnek teslim: `1 Instagram Reel + 2 Stories`.

**Continue** ile ilerleyin. Bitiş tarihi başlangıçtan önce olamaz.

### Adım 3 — Brief’i inceleyin · Marka

**Your creative brief** adımında aktarılan metni okuyun. Kampanya adını veya teslimleri değiştirdiyseniz **Generate brief** ile güncel bilgilerle yeniden üretin; sonra gerekli düzenlemeleri yapın.

**The opportunity behind this brief** bölümünü açarak analizin dayanaklarını gösterebilirsiniz. Metne kendi cümlenizi ekleyin; örneğin “Çekimi doğal gün ışığında yapın.” Ardından **Approve brief & continue** seçin.

**Beklenen sonuç:** Marka yönergeyi onaylamış olur. Henüz creator’a davet gönderilmez.

### Adım 4 — Creator seçin · Marka

**The right creators → Find matches**, yapılandırılan matching servisine kampanya, marka ve ürün bağlamını gönderir. Dönen gerçek profilleri inceleyip kendiniz seçin ve önerdiğiniz ücretleri girin. Canlı servis doğrulama durumu README’de açıklanmıştır. Bu rehberdeki Maya senaryosunu sürdürmek için matching çalıştırmadan mevcut demo listesinden **Maya Chen** seçin.

**Approve shortlist** ile ilerleyin. Son ekranda kampanya bilgilerini, brief’teki hedefleri ve kuralları, seçilen creator’ları ve bütçeyi kontrol edin. **View full brief** metnin tamamını, **Edit** ilgili adımı açar. Hedefler, teslimatlar, takvim ve bütçe dağılımı yalnızca brief’te yazıyorsa görünür; diğer bölümler **More from the brief** altında açılır. Onay kutusunu işaretleyip **Create campaign** seçin; onaydan sonra bir şey değişirse onay yeniden istenir.

**Beklenen sonuç:** Kampanya oluşur. Creator listesi hazırdır; outreach bir sonraki ayrı adımdır.

### Adım 5 — Daveti hazırlayın · Marka

Kampanya içindeki **Outreach** sekmesini açın:

1. Email, WhatsApp veya Instagram DM kanalını seçin.
2. **Draft a personal invitation** ile mesaj taslağı üretin.
3. Mesajı düzenleyin; **Review invitations** ile kişi bazlı önizlemeye geçin.
4. Ücret, teslimler ve alıcıyı kontrol edin.
5. **Approve terms & send 1 invitations** ile demo davetini gönderin. Butondaki sayı seçili alıcı sayısına göre değişir.

**Beklenen sonuç:** Maya’nın durumu **Invitation sent** olur. Mesaj demo konuşmasına eklenir. Gerçek email veya sosyal mesaj gönderilmez.

### Adım 6 — Daveti kabul edin · Creator

Sağ üstten **Creator view** açın. **Preview as creator** alanında Maya Chen’i seçin ve `Sunum — Daily Glow` kampanyasına girin.

Ücret, teslim ve tarihi gösterin; ardından brief’in tamamını gezin: fikirler, kurallar, süreç ve anlaşma koşulları. Creator, brief’i okuduğunu onaylamadan daveti kabul edemez. Onay kutusunu işaretleyip **Accept invitation** seçin. Anlaşma ekranında **Your full name** alanına Maya Chen yazın; onay kutusunu işaretleyip **Confirm agreement & continue** seçin.

**Beklenen sonuç:** Senaryo hazırlama adımı açılır. Gerçek elektronik imza oluşturulmaz.

Alternatif olarak **Not this time** ile davet reddedilebilir. Ana sunumu tamamlamak istiyorsanız bu senaryoda kabul ederek ilerleyin.

### Adım 7 — Senaryo hazırlayın · Creator

**Help me get started** ile örnek senaryo üretin. Metni inceleyin; **Check my script** ile kontrol çalıştırın. Ürün adı, reklam açıklaması, yönlendirme ve iddialarla ilgili sonuçları gösterin. Taslak, kampanyanın brief’inden üretilir.

Altta duran **AI assistant**, davetten ödemeye kadar her adımda o adıma uygun sorular sunar. Örneğin **Give me an opening line** seçip **Use this** ile açılışı senaryoya ekleyin. **Give me feedback on my script** açılışı, reklam etiketini, ürün adını, dili ve süreyi tek tek değerlendirir; **Give me feedback on my content** yüklenen dosyanın ölçüsünü ve süresini brief ile karşılaştırır, görüntünün içeriğini değerlendirmez. Alttaki kutuya serbest soru da yazılabilir. Cevaplar kampanyanın brief’inden ve koşullarından gelir; canlı bir dil modeli kullanılmaz. Gönderilen senaryo, marka incelerken sayfanın ortasında okunabilir.

**Send for brand review** ile markaya gönderin.

**Beklenen sonuç:** Creator inceleme bekler; marka tarafında yeni bir senaryo incelemesi oluşur.

### Adım 8 — Onay veya revizyon verin · Marka

**Open brand review** ile doğru incelemeye geçin. **Run script check** çalıştırın.

- Doğrudan ilerlemek için **Approve script → Confirm approval**.
- Revizyon göstermek için **A note for your creator** alanına “Açılışı daha kişisel yap ve ürün dokusunu doğal ışıkta göster” yazın. **Request changes → Send feedback** seçin.

Revizyon yaptıysanız **Creator view → Maya → aynı kampanya** yoluyla dönün. Geri bildirimi gösterin, senaryoyu düzenleyin ve **Resubmit script** seçin. Markaya dönüp yeni sürümü onaylayın.

**Beklenen sonuç:** Senaryo onaylanınca creator içerik yükleyebilir. Revizyon tek bir marka–creator döngüsünde ilerler.

### Adım 9 — İçerik gönderin ve onaylayın · Creator → Marka

Creator tarafında:

1. **Choose your content** ile görsel/video yükleyin veya hızlı sunum için **Or use demo content** seçin.
2. **Send content for review** butonuna basın.

Marka tarafında **Open brand review → Run content check → Approve content → Confirm approval** yolunu izleyin. İçerik de senaryo gibi **Request changes** ile revizyona dönebilir.

**Beklenen sonuç:** Fixed kampanyada yayın bağlantısı adımı açılır. Kendi dosyanızı kullanacaksanız demo sınırı dosya başına 25 MB’tır.

### Adım 10 — Yayın bağlantısını ekleyin · Creator

Aynı creator ve kampanyaya dönün. **Use a sample post link**, ardından **Share published link** seçin.

**Beklenen sonuç:** İçerik **Published** aşamasına geçer. Örnek bağlantı gerçek bir paylaşım açmak veya sosyal hesabınızda yayın yapmak için değildir.

### Adım 11 — Ödeme bilgilerini tamamlayın · Creator

**Fill with sample details → Submit payment details** seçin. Creator adı, demo ödeme referansı ve fatura referansı tamamlanır.

**Beklenen sonuç:** Marka ödemeyi inceleyebilir. Gerçek banka veya kimlik bilgisi girmeyin; örnek bilgiler bu sunum için yeterlidir.

### Adım 12 — Ödemeyi ve kampanyayı tamamlayın · Marka

**Open brand payments** ile geçin veya **Payments** ekranını açın. Doğru kampanya/creator satırında **Review & pay → Approve demo payment** seçin.

Creator tarafında **My payments** veya aynı kampanyada **Paid** durumunu gösterin. Marka tarafında kampanya detayına dönüp **Results** alanını inceleyin. Tüm katılımcılar ödendiğinde veya daveti reddettiğinde, **Actions → Complete campaign** seçeneğiyle kampanya kapatılabilir; en az bir katılımcı olmalıdır.

**Beklenen sonuç:** Tek bir iş birliğinin başlangıçtan ödemeye kadar tüm adımları birbiriyle bağlantılı şekilde tamamlanır.

<a id="examples"></a>
## 7. Hazır örnekler ve UGC farkı

Aşağıdaki durumlar **başlangıç/sıfırlama verisi** içindir. Sunumda işlem yapıldıktan sonra değişebilir.

| Marka / kampanya | Creator | Hazır başlangıç | Gösterilebilecek özellik |
| --- | --- | --- | --- |
| Aurelia / The daily rituals edit | Maya Chen | Script in review | Senaryo kontrolü, onay ve revizyon. |
| Aurelia / The daily rituals edit | Sofia Laurent | Content in review | İçerik kontrolü ve onay. |
| Aurelia / The daily rituals edit | Emma Wilson | Published, ödeme bilgileri hazır | Review & pay ile hızlı ödeme örneği. |
| Aurelia / A softer kind of winter | Maya Chen | Invitation sent | Davet kabulü veya reddi. |
| Aurelia / A softer kind of winter | Amira Hassan | Content needed | UGC teslimi; yayın bağlantısı istemeden ilerleme. |
| North Studio / Everyday, considered | Leo Martins | Invitation sent | Farklı marka ve giyim iş birliği. |
| Cosnova / A little more gloss | Sofia Laurent | Invitation sent | Ayrı marka, lip oil ürünü ve görünüm. |

### UGC’yi üç dakikada gösterin

1. **Creator view → Preview as creator: Amira Hassan**.
2. **A softer kind of winter** kampanyasını açın.
3. **Or use demo content → Send content for review**.
4. **Open brand review → Run content check → Approve content → Confirm approval**.
5. Creator tarafına dönün. Yayın bağlantısı istenmeden ödeme bilgilerine geçilebildiğini gösterin.
6. **Fill with sample details → Submit payment details**. Sonrasında marka ödeme onayı verebilir.

**Fixed:** Onaylı içerik → creator yayın bağlantısı → fatura → ödeme.  
**UGC:** Onaylı içerik teslimi → fatura → ödeme.

**Performance:** Taban ücret ve onaylanan satışlardan komisyon (değiştirmezseniz %10). Adımlar Fixed kampanyayla aynıdır; ücret ve komisyon onay ekranında, davette ve anlaşmada görünür. Kod, mağaza satışı ve komisyon ödemesi bu demoda takip edilmez.

<a id="registration"></a>
## 8. Yeni marka ve creator kaydı

### Yeni marka

Sol üst marka menüsünden yeni workspace oluşturma seçeneğini kullanın veya uygulama adresinin sonuna `/onboarding` ekleyin.

```mermaid
flowchart LR
    A["Marka ve yetkili bilgileri"] --> B["Görünüm ve kampanya türleri"]
    B --> C["Demo abonelik planı"]
    C --> D["Yeni çalışma alanı"]
    D --> E["Ürün ve marka bilgilerini ekle"]
    E --> F["Analiz veya kampanya başlat"]
```

Kısaca: **Kaydol → Tercihlerini seç → Planını seç → Ürünlerini ekle → Çalışmaya başla.**

**Your brand**, **Your way**, **Your plan** adımlarını tamamlayın. Yeni marka boş ürün/kampanya listesiyle açılır. **Products** sayfasından ilk ürünü, **Settings → Brand** üzerinden marka bilgisini ekleyin. Yeni markanın hazır müşteri işleriyle dolu olmaması normaldir.

Plan seçimi demo aboneliği oluşturur; karttan ödeme alınmaz.

### Yeni creator

Uygulama adresinin sonuna `/creator/join` ekleyin. Ad, email ve isteğe bağlı sosyal kullanıcı adını girin. **Continue with email** ile devam edip ekrandaki demo giriş bağlantısını kullanın.

Instagram veya TikTok hesabına bağlanmak gerekmez. Gerçek email gönderilmez. Kayıt, örnek creator iş birlikleriyle portal deneyimini gösterir; yeni bir canlı sosyal profil oluşturmaz. Anlaşma ve ödeme bilgileri, iş birliği ilerledikçe ilgili adımda istenir.

<a id="settings"></a>
## 9. Marka ayarları, ekip ve abonelik

### Marka — Brand

Marka adı, sektör, pazarlar ve **Brand knowledge** burada düzenlenir. Ürünler ayrı **Products** sayfasındadır. Brand knowledge, markanın tonu ve dikkat edilmesi gereken noktaları anlatan kısa bilgidir.

Örnek: “Sade ve samimi dil kullan. Ürünü doğal ışıkta göster. Desteklenmeyen klinik iddialardan kaçın.”

Yeni AI brief’leri güncel marka ve ürün bilgilerini kullanır. Daha önce kaydedilmiş brief ve analizler kendiliğinden yeniden yazılmaz.

### Görünüm — Appearance

Altı marka kişiliği vardır: **Essential** (her sektöre uyan varsayılan), **Ritual** (güzellik & wellness), **Atelier** (moda & yaşam), **Circuit** (teknoloji & elektronik), **Kinetic** (spor & fitness) ve **Harvest** (yiyecek-içecek & ağırlama). Her kişilik kendi fontlarını, köşe dilini, başlık ve buton karakterini ve hero görselini getirir; ayrı bir font seçimi yoktur. Markanın sektörüne uyan kişilik “Suggested” olarak işaretlenir.

**Light / Dark / System** modu kişisel bir tercihtir; tüm workspace’lerde geçerlidir ve üst bardaki ay/güneş simgesiyle de değiştirilebilir.

Kişilik; tipografi, şekiller, sayfa zemini, kartlar, grafikler, menüler ve creator görünümü dahil arayüzün genelini değiştirir. Başarı, uyarı ve hata renkleri kendi anlamlarını korur. Tercih seçili markaya aittir; diğer markaların görünümü ayrı kalır.

### Ekip — Team & access

Üye oluşturun, rol veya özel izinler seçin ve **Save team member** ile kaydedin. Üyeler düzenlenebilir ve devre dışı bırakılabilir. Davet/kayıt işlemleri bu demoda gerçek email göndermez.

| Varsayılan rol | Temel kapsam |
| --- | --- |
| Owner | Tüm marka işlemleri ve ayarlar. |
| Campaign manager | Kampanya yönetimi, içerik inceleme ve outreach. |
| Finance | Ödeme işlemleri. |
| Viewer | Görüntüleme; değişiklik ve AI çalıştırma yetkisi yok. |

Özel izinler atandıysa gerçek davranışı bu izinler belirler. Sunumda sol alttaki kullanıcı menüsüyle rol değiştirin: örneğin Viewer seçildiğinde değişiklik kontrollerinin kapanmasını gösterin. Sonra ana akışa dönmeden **Owner** rolünü geri seçin.

### Abonelik — Plans & billing

**Starter**, **Growth**, **Scale** planları; örnek ücret, AI kredi ve ekip koltuğu seçenekleriyle gösterilir. Plan değişikliği onaylanabilir. Bunlar demo planlarıdır; yayınlanmış ticari teklif veya gerçek tahsilat değildir.

### Kampanya tercihleri — Campaign preferences

Fixed, Performance ve UGC seçeneklerini marka bazında açıp kapatabilirsiniz. En az bir tür açık kalır. Bu tercih yeni kampanya oluşturma seçeneklerini etkiler; mevcut kampanyaları silmez.

<a id="management"></a>
## 10. AI yönetimi, sonuçlar ve durumlar

### AI nerede yardımcı olur?

| Aşama | AI yardımı | Kararı kim verir? |
| --- | --- | --- |
| Fırsat | Ürün, ilgi ve creator örneklerini ilişkilendirir. | Marka kampanya başlatmayı seçer. |
| Brief | Kampanya yönergesini taslak haline getirir. | Marka düzenler ve onaylar. |
| Eşleştirme | Creator adaylarını önerir. | Marka kısa listeyi seçer. |
| Outreach | Davet veya takip mesajı taslağı hazırlar. | Marka inceler ve gönderir. |
| Senaryo / içerik | Demo kurallarına göre kontrol sonuçları gösterir. | Marka onaylar veya revizyon ister. |
| Finans | Ödemeye uygun kayıtların incelenmesini kolaylaştırır. | Finans yetkisi olan kullanıcı ödeme onayı verir. |

AI çalışırken kısa bir bekleme görünür. Bir işlem tamamlanmadan diğerini başlatmayın. **AI studio → Agents** bölümünde asistanlar duraklatılabilir; duraklatılan asistan ilgili işlemi yapmaz. Kartlar tüm uzmanlık alanlarını tanıtır; her kart ayrı, bağımsız bir üretim servisi anlamına gelmez.

**Decision history**, işlem ve kararların gerekçelerini gösterir. **Learning & rules** bölümünde önerilen kuralı bir gerekçeyle **Approve rule** yapabilirsiniz. Bu, sonraki senaryo kontrollerine kişisel deneyim diliyle ilgili ek kontrol getirir. Canlı bir AI modeli eğitilmez.

### Sonuçları nasıl anlatmalı?

**Overview**, **Intelligence** ve kampanya **Results** ekranları; erişim, etkileşim, içerik teslimi ve ücretleri gösterir. İlgili ekranlarda CSV dışa aktarma bulunur.

Bu göstergeler demo ilerleyişini anlatır. Erişim ve etkileşim satış kanıtı değildir. Katalogdaki ilgi artışıyla kampanya sonuçlarını birbirinin yerine kullanmayın.

### İki ayrı durum seviyesi vardır

**Kampanya durumu:** Draft, Active, Paused, Completed veya Archived.  
**Creator’ın kampanyadaki aşaması:** Invitation sent, Script in review, Content needed, Ready to publish, Paid gibi.

Bir kampanya Active iken creator’ları farklı aşamalarda olabilir. Maya senaryo onayı beklerken Emma ödemeye hazır olabilir.

- **Draft:** Hazırlık devam eder. Brief ve shortlist onayından sonra **Actions → Start campaign** kullanılır.
- **Active:** İş birliği adımları ilerleyebilir.
- **Paused:** İşlem akışı durur; **Resume campaign** ile açılır.
- **Completed / Archived:** İş birliği ve ödeme işlemleri açık değildir.
- **Complete campaign:** En az bir katılımcı olmalı; tüm katılımcılar Paid veya Declined aşamasında olmalıdır.

<a id="help"></a>
## 11. Takıldığınızda

| Durum | Kontrol edin |
| --- | --- |
| Kampanyayı bulamıyorum. | Doğru marka seçili mi? Kampanya filtresi daraltılmış mı? Creator tarafında doğru kişi seçili mi? |
| Creator portalında yeni kampanya görünmüyor. | Kısa listeye almak yetmez. Outreach önizlemesinden daveti gerçekten gönderin. |
| Buton kapalı veya yetki uyarısı var. | Owner rolüne dönün; kampanyanın Active olduğundan ve gerekli alanların tamamlandığından emin olun. |
| AI çalışmıyor. | Kredi en az 5 mi? AI studio’da ilgili asistan açık mı? Başka AI işlemi sürüyor mu? |
| Yeni markada Intelligence boş. | Products sayfasından ürün ekleyin. |
| Analizde Limited evidence görüyorum. | Bu hata değildir. İlgili pazar veya ürün için yeterli örnek dayanak olmadığını anlatır. |
| Başka markada fırsat bağlantısı açılmıyor. | Analiz seçili markaya aittir. Doğru workspace’e dönün veya yeni analiz yapın. |
| Ürün/pazar değiştirdim, brief boşaldı. | Eski önerinin yanlış bağlamda kullanılmasını önlemek için taslak temizlenir. Yeni brief üretin. |
| Content review boş görünüyor. | Creator senaryo/içeriği gönderdi mi? Needs review sekmesi ve kampanya filtresi doğru mu? Onaylı işler artık bekleyen listede olmaz. |
| Onay tamamlanmıyor. | Açılan pencerede Confirm approval yapın. Kontrolde sorun varsa onay gerekçesi eklemeniz gerekebilir; revizyon için geri bildirim gerekir. |
| Ödeme yapılamıyor. | Teslim/yayın tamam mı? Creator ödeme ve fatura bilgisini gönderdi mi? Finance veya Owner yetkisi var mı? Kampanya Active mi? |
| Yayın bağlantısı kabul edilmiyor. | Use a sample post link kullanın. Elle girilen bağlantı HTTPS ve desteklenen Instagram/TikTok/YouTube adresi olmalıdır. |
| Yeniden başladığımda eski işlemler duruyor. | Aynı tarayıcıdaki değişiklikler saklanır. Temiz sunum için Presentation guide üzerinden sıfırlayın. |
| Başka cihazda aynı değişiklikleri göremiyorum. | Demo cihazlar ve kullanıcılar arasında senkronize olmaz. Aynı tarayıcıyı kullanın. |

<a id="presentation"></a>
## 12. Sunumda kullanılabilecek anlatım ve demo sınırları

### Otuz saniyelik giriş

> “dubme, markaların influencer iş birliklerini fikirden ödemeye kadar tek bir alanda yönetmesini sağlamak için tasarlandı. AI ürün ve kampanya hazırlığında yardımcı oluyor; marka creator’ları seçiyor, iletişimi ve onayları doğrudan yönetiyor. Her marka kendi ekibini, görünümünü ve çalışma biçimini belirleyebiliyor. Creator tarafı ise yalnızca o anda yapılması gereken işi gösteren sade bir deneyim sunuyor.”

### Ekranlar arasında geçerken

- **Intelligence:** “Sadece hangi ürünün yükseldiğini değil, neden ve nasıl test edebileceğimizi görüyoruz.”
- **Brief:** “Fikrin gerekçesi kaybolmadan kampanya yönergesine taşınıyor.”
- **Creator portalı:** “Creator’dan tüm bilgileri baştan istemiyoruz; gerekli bilgiler ilgili aşamada geliyor.”
- **Content review:** “AI yardımcı oluyor; onay ve revizyon kararı markada.”
- **Payments:** “Teslim ve fatura tamamlandığında ödeme iki tarafın ekranında da takip ediliyor.”
- **Settings:** “Tek bir müşterinin sabit yapısı yerine, farklı markaların kendi çalışma alanları var.”

### Neyi çalışan demo olarak gösterebiliriz?

Ürün/marka seçimi, kampanya oluşturma, düzenleme, davet durumları, senaryo ve içerik revizyonları, dosya yükleme, yayın bağlantısı kaydı, ödeme durumu, tema/rol değişimi ve kayıtların sayfa yenilendiğinde korunması uygulamada çalışır.

### Neyi gerçek hizmet gibi anlatmamalıyız?

- Brief, intelligence, senaryo ve içerik analizleri örnek verilerle hazırlanır. Kampanya matching ayrı servisi çağırır; canlı doğrulama durumu README’de belirtilir. Canlı piyasa araştırması veya HypeAuditor bağlantısı yoktur.
- Mesaj, email, WhatsApp ve Instagram gönderimleri uygulama içi simülasyondur.
- Abonelik, ödeme ve anlaşma adımları gerçek tahsilat, banka transferi veya yasal e-imza oluşturmaz.
- Video kontrolü gerçek görüntü/ses çözümlemesi yapmaz; demo senaryo ve teslim bağlamına dayanır.
- Rol ve marka geçişleri sunum davranışını gösterir; gerçek çok kullanıcılı giriş sistemi değildir.
- Fotoğraflar, kişiler ve performans değerleri temsilidir; gerçek müşteri sonucu veya kişi ilişkisi olarak sunulmamalıdır.

Mock kampanya akışları, uygulama bağımlılıkları kurulduktan sonra yerel fotoğraf ve fontlarla çevrimdışı sunulabilir. Creators → Discover arama alanı boş açılır ve API isteği yapmadan yerel demo profillerini gösterir. Kullanıcının gönderdiği aramada önce önbellek, gerekirse Creator Lookup kullanılır. Infinite scroll 12 profillik gruplarla ilerler; sağlayıcının 10’luk sayfalarından artan kayıtlar sonraki grup için tutulur; kart/liste iskeletleri ve 72 saatlik tarayıcı önbelleği kullanılır. Limit veya bağlantı hatasında canlı kayıtlar korunur ve aynı grid içinde etiketli yerel demo profilleri sunulur; kaydırma hataları listenin sonunda gösterilir. Sunumu sıfırlamak bu geçici keşif kayıtlarını da siler. Canlı arama için internet bağlantısı ve sunucuda `CREATORLOOKUP_API_KEY` gerekir. Canlı profiller kısa liste ve kampanya akışına eklenebilir; seçimler yalnızca sıfırlanabilir yerel demo verisinde saklanır. Sağlayıcıya yazma yapılmaz. Arama verisinde platform onay durumu gösterilir; ücret, kitle kalitesi ve marka uyumu bulunmaz, kampanya için ücret ayrıca girilir. Ekranlardaki bazı rapor tarihleri örnek senaryoya sabitlenmiştir; yeni işlem kayıtları işlem zamanını gösterir. Mock akışlar için gerçek sosyal hesap veya banka bilgisi gerekmez.
