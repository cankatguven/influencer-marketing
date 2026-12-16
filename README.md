# dubme — Creator marketing workspace

Bağımsız, **Next.js + React + TypeScript** ile geliştirilmiş influencer marketing sunum projesi. Marka–creator ilişkisinin kampanya akışları demo veri modeli üzerinden çalışır. Creator Lookup bağlantısı, gerçek creator aramasını isteğe bağlı olarak ekler.

## Kullanım ve sunum rehberleri

Teknik olmayan kullanıcılar için ekran tanıtımları, akış şemaları, 10 dakikalık sunum planı ve adım adım kampanya demosu:

- [Türkçe kullanım ve sunum rehberi](docs/product-guide.tr.md)
- [English user and presentation guide](docs/product-guide.en.md)

## Başlatma

Node.js 22 veya üzeri önerilir.

```bash
cd forma  # the project folder
npm install
npm run dev
```

Arayüz: **http://localhost:3000**

```bash
npm run typecheck
npm run build
npm start
```

Fontlar ve fotoğraflar projeye dahildir. Mock kampanya akışları internet bağlantısı olmadan çalışır; canlı creator araması bağlantı ve API anahtarı gerektirir. Geliştirme başlangıcı [Next.js App Router](https://nextjs.org/docs/app/getting-started/installation) yapısını kullanır.

### Creator Lookup canlı arama

`.env.example` dosyasını `.env` olarak kopyalayıp `CREATORLOOKUP_API_KEY` değerini ekleyin. `.env*` dosyaları Git tarafından dışlanır. Anahtarı `NEXT_PUBLIC_` önekiyle tanımlamayın; yalnızca Next.js sunucusundaki `/api/creator-lookup/search` Route Handler sağlayıcıya gönderir.

**Creators → Discover** arama kutusu boş açılır. İlk açılışta yerel demo profilleri gösterilir ve API isteği yapılmaz. Canlı keşif yalnızca kullanıcı Search creators ile arama gönderdiğinde başlar. Kullanıcı arama yaptığında toplam eşleşme sayısı API yanıtındaki `total` değerinden gelir. Infinite scroll 12 profillik gruplarla ilerler (12, 24, 36…). Sağlayıcının sabit 10 profillik sayfaları gerektiği kadar alınır; artan kayıtlar sonraki gruba saklanır. Sonuçların sonu veya kota hatası nedeniyle son grup daha küçük olabilir. Yükleme sırasında kart/liste iskeletleri gösterilir.

Başarılı aramalar ve yüklenen sonraki sayfalar `localStorage` içinde 72 saat, en fazla 12 arama olarak saklanır. Eski oturum önbelleği otomatik taşınır. Aynı arama tekrarlandığında önbellek kullanılır; sayfa yenilendiğinde demo açılışına dönülür ve API çağrılmaz; **Refresh live results** açıkça yeni veri ister. Hata mevcut sonuçları silmez. Limit dolunca yeni istekler belirtilen yenilenme saatine kadar durur; canlı kayıt yoksa 16 yerel demo profilinden devam edilir. Canlı ve demo profilleri tek grid içinde gösterilir; kaydırma hatası listenin sonunda görünür. Yeni bir arama başarısız olursa sorguya uyan demo profilleri, eşleşme yoksa açıkça öneri olarak belirtilen demo profilleri gösterilir. Başarılı arama boş sonuç döndürürse ilgisiz demo sonuçları eklenmez. Demo ve sağlayıcı profilleri etiketleriyle ayırt edilir.

Seçilen profiller kısa listeye veya kampanyaya eklenebilir. Bu seçimler sıfırlanabilir yerel demo workspace verisinde tutulur; Creator Lookup'a yazılmaz. **Reset presentation data**, kısa liste/kampanya düzenlemelerini, kayıtlı aramaları, önerileri, paylaşımları ve içerik analizlerini siler; kredi harcanmış iletişim bilgilerini korur. Canlı arama sonucu platform onayını sağlar; ücret ve kitle kalitesi sağlamaz. Kampanya daveti için ücret demo içinde girilir. İletişim bilgisi açma ve export yapılmaz.

Sunum için aynı tarayıcı profilini ve aynı adresi (ör. `http://localhost:3000`) kullanın. Eski canlı kayıtları taşıması için mevcut Creators sekmesini bir kez açın; tarayıcı site verilerini temizlemeyin. Fotoğraf URL'lerinin sağlayıcıda süresi dolabilir; yüklenemeyen fotoğraf için isim avatarı gösterilir. Demo fotoğrafları yereldir.

Sağlayıcının günlük ücretsiz kotası 75 dönen profildir; 24 saatlik kayan pencere yerine **00:00 UTC / Türkiye saatiyle 03:00** yenilenir. Ücretli kullanım açıksa ücretsiz kota sonrası kredi harcanabilir. 200 test kredisi bulunması tek başına ücretli API kullanımının açık olduğu anlamına gelmez. Güncel kurallar için [Creator Lookup API dokümanı](https://creatorlookup.com/docs/api).


### Kampanyaya göre creator önerileri

`Campaign creation → Find matches` ve `Campaign → Creators → Suggest creators`, sunucudaki `/api/creator-matching` üzerinden ayrı matching servisini çağırır. `.env` değişkenleri:

```dotenv
CREATOR_MATCHING_API_BASE_URL=http://63.184.26.206/influencer_app
CREATOR_MATCHING_API_TOKEN=
```

Token değerinde `Bearer ` öneki bulunmamalıdır; sunucu header'a ekler. Token tarayıcıya aktarılmaz. Mevcut `CREATORLOOKUP_API_KEY` doğrudan Discover araması içindir; iki entegrasyon birbirinden ayrıdır. Sağlayıcının HTTPS adresi varsa base URL olarak onu kullanın.

Seçilen kampanyanın adı, tipi, pazarı, tarihleri, bütçesi, brief'i, hedefi ve teslimleri; aktif markanın adı, sektörü, bilgisi ve pazarları; seçili ürünün adı, kategorisi ve açıklaması gönderilir. `top_n` 10'dur. Hedef ve teslimler brief'e eklenir. Ücret üretilmez. Servisin 0–1 aralığındaki `fit_score` değeri kampanyaya özel “Match score …/100” olarak gösterilir; başarı olasılığı değildir ve genel creator puanına yazılmaz. Sonuç sırası korunur; kullanıcı creator seçimini ve ücretini onaylar. Yenileme mevcut seçimleri ve ücretleri korur. Başarısız istek 5 demo AI kredisi tüketmez. İstek 120 saniyede zaman aşımına uğrar; otomatik tekrar veya sahte sonuçla tamamlama yapılmaz.

Sonuçlar tarayıcıda (`localStorage`) kampanya/taslak ve gönderilen bağlama göre yenilenene veya demo sıfırlanana kadar, en fazla 20 kayıt olarak saklanır. Brief, ürün veya marka bağlamı değiştiğinde eski öneriler güncel sonuç olarak gösterilmez. Kaydedilen gerçek profiller workspace'te kalır. Ekrandan ayrılınca devam eden istek iptal edilir.

**Give feedback**, kampanyadaki creator panelinin en altındadır. Not ve "Good fit / Not a fit" seçimi kampanyayla birlikte bu tarayıcıda saklanır ve karar geçmişine yazılır; eşleştirme servisine gönderilmez, skoru değiştirmez.

**Results → Why it worked**, kampanya hakkındaki soruları LLM kullanmadan yanıtlar (`src/features/campaigns/campaign-insights.ts`). Yanıtlar kampanyanın erişim, etkileşim, creator, ücret, brief ve ürün verisinden kurulur. Sonuçlar creator bazında tutulmadığı için katkı tahmin olarak belirtilir; yayın yoksa "yorum için erken" denir, satış ölçülmediği açıkça yazılır.

Aynı yan panel kampanya oluştururken **The right creators** adımında da açılır: satır profili açar, seçim checkbox'la yapılır. Seçilenlerin skorları kampanyayla kaydedilir; **Give feedback** ise kampanya oluşunca gelir.

**Why this match**, neden bu creator'ın önerildiğini doğal bir dille, LLM kullanmadan açıklar (`src/features/campaigns/match-summary.ts`). Metin puan saymaz; içerik, ürün, kitle ve teyit edilmesi gerekenlerden bahseder, rakamlar altındaki skor dökümündedir. Genel yargı yalnızca toplam skordan gelir; AI relevance ayrıca yorumlanmaz, böylece metin sıralamayla çelişmez. İçerik konuları ücretsiz içerik analizindeki hashtag ve caption terimlerinden ve bio'dan gelir; yalnızca `content-topics.ts` listesindeki konular adlandırılır, tek seferlik bir hashtag konu sayılmaz. Panel açılınca analiz bir kez istenir (demo sıfırlanana kadar saklanır, en fazla 8 saniye beklenir); gelmezse metin bio ile yazılır ve sonraki açılışta yeniden denenir. Kampanyaya eklenen creator'ın metni, paylaşımları bir kez okunduktan sonra kampanyayla birlikte kalıcı kaydedilir (`matches[id].explanation`); bir daha okunmaz ve değişmez. İlk kez okunan profiller sağlayıcının canlı okuma sınırına sayılır (ücretli planda saatte 60, günde 300; aşılırsa kullanım bazlı ücretlendirme açıksa 10 okuma 1 kredi). Bilinmeyen konum uyumsuz sayılmaz, teyit edilmesi istenir. Arama hedefleri (`search.targets`) shortlist'e eklenen creator'la birlikte saklanır; skor/ağırlık yoksa açıklama gösterilmez.

**Canlı doğrulama (15 Aralık 2026):** Yeni `/influencer_app` adresinde tokensız health ve tokenlı discovery `200` döndü. Kurgusal Almanya/güzellik/Instagram kampanyası yaklaşık 8–11 saniyede gerçek profil döndürdü. `items` profil alanları (`platform`, `handle`, `name`, `follower_count`, `engagement_rate_pct`, `location`, `profile_url`, `photo_url`, `bio`, `is_verified`) doğrulandı; ek olarak `fit_score`, `provider_rank`, `scores` ve `weights` geliyor. `scores.llm_relevance` ve `debug.llm_candidates_scored`, arama sonrası AI puanlamasını gösteriyor. Sayısal alt skorlar geliyor; yazılı uygunluk gerekçesi gözlenmedi. Debug ve traceback tarayıcıya aktarılmaz.

Alan testlerinde boş/eksik `campaign` ve `brand` nesneleri `400` döndürdü. Yalnızca `campaign_name` ve `brand_name` içeren nesneler `top_n: 1` ile kabul edildi; diğer alanlar bu testte zorunlu tutulmadı. Bu, eksik bağlamla öneri kalitesinin yeterli olduğu anlamına gelmez; Forma kendi daha sıkı girdi doğrulamasını korur. Sayıya çevrilemeyen `top_n`, serviste HTTP `200` içinde `error`/traceback döndürüyor; Forma bunu güvenli `502 upstream_error` yanıtına çevirir. `top_n: 1` testinde servis 5 adayı puanlayıp 2 sağlayıcı araması yaptı; istenen sonuç sayısı sağlayıcı tüketimiyle aynı değildir.

**Servis sınırları:** `campaign_budget` hem `EUR 1000` hem sayısal `1000` gönderildiğinde Fixed debug çıktısında `budget_usd: 0` ve varsayılan ölçek görüldü. Bu nedenle bütçeye uygunluk doğrulanmış değildir; ücretler ayrıca girilir. `UGC campaign` ve `UGC` istekleri sonuç döndürdü fakat tip normalize edilmedi ve aylık gelir/payout varsayılan hesaplamaları kullanıldı; UGC'ye özel bütçe mantığı servis sahibiyle netleştirilmelidir. `location` boş gelebilir; hedef ülke gerçek profil konumu olarak yazılmaz. İlk 404 testleri, görseldeki `createrlookup_app` yolunun yanlışlıkla `creatorlookup_app` okunmasından kaynaklandı.

## Feature flag'ler

Tüm flag'ler tek dosyada: [`src/config/feature-flags.ts`](src/config/feature-flags.ts). Değeri `true` / `false` yapıp kaydetmek yeterlidir (canlı ortamda yeniden deploy gerekir).

| Flag | `true` | `false` |
| --- | --- | --- |
| `cosnovaPresentation` | Sol üstte Cosnova logosu; marka menüsünde essence, Catrice ve INAO by essence. Üç marka aynı güzellik temasını paylaşır; her birinin kendi hero tasarımı, ürünleri ve kampanyaları vardır. | dubme logosu ile Aurelia, North Studio ve Cosnova'dan oluşan önceki marka sistemi. |

Her mod verisini ayrı saklar (`dubme-workspace-cosnova-v4` / `dubme-workspace-v3`); geçiş yapmak diğer moddaki düzenlemeleri silmez. Cosnova modunun verisi `src/data/cosnova.ts`, logo ve metinleri `src/lib/brand-kits.ts`, görselleri `public/images/cosnova/` ve `public/brand/cosnova/` içindedir. Logolar ve ürün fotoğrafları markaların kendi sitelerinden alınmıştır (cosnova.com, essence.eu, catrice.eu, inao.eu); ürün adı, fiyat, boyut ve açıklamalar da aynı sitelerdendir (Aralık 2026). `publicInfo` alanı olan altı kampanya gerçekten yayınlanmıştır: yalnızca kaynak bağlantılarındaki bilgileri gösterir, açıklanmayan bütçe ve tarihler boş bırakılır ve salt okunurdur. Diğer kampanyalar, trendler ve sonuçlar örnektir. `npm test`, açık olan moda ait testleri çalıştırır.

**Brief PDF'leri:** Kampanyanın Brief sekmesi tasarlanmış brief'i sayfa sayfa gösterir; marka kendi PDF'ini yükleyebilir (en fazla 25 MB, yalnızca o tarayıcıda saklanır). Creator'lar PDF'i değil, altındaki metni görür. Kampanya oluştururken **Upload brief** PDF'in metnini tarayıcıda okuyup (`pdfjs-dist`) brief alanına yazar ve dosyayı kampanyaya ekler; taranmış (metinsiz) PDF yalnızca eklenir. Hazır dosyalar `content/briefs/` içindedir ve `/api/briefs/<kampanya>/pdf` üzerinden demo girişiyle açılır. Big Lash Energy ajansın kendi PDF'idir; diğer 11 brief örnektir, metinleri `scripts/briefs/content.mjs` içindedir ve `node scripts/briefs/generate.mjs [kampanya]` ile yeniden üretilir (Google Chrome gerekir).

Aşağıdaki senaryolar `cosnovaPresentation: false` iken geçerlidir.

## Sunuma hızlı başlangıç

Arayüz İngilizcedir. Başlangıç tarihi, karşılaştırılabilir bir sunum senaryosu için **25 Kasım 2026** olarak sabitlenmiştir. İşlem kayıtları gerçek işlem zamanını kullanır.

Başlangıçta üç bağımsız marka bulunur:

- **Aurelia:** Beauty & wellness; senaryo, içerik ve ödeme aşamalarında hazır örnekler.
- **North Studio:** Technology & electronics; farklı ürün kataloğu ve yalnızca Fixed kampanya tercihi.
- **Cosnova:** Alternatif müşteri teması ve ayrı kampanya örneği.

Sol alttaki **Presentation guide** ana akışı açıklar. Aynı paneldeki **Reset presentation data**, tarayıcıdaki düzenlemeleri kaldırıp başlangıç senaryosunu geri getirir.

### Baştan sona yeni bir kampanya

1. **Intelligence:** Ürün seçin, **Analyze opportunity** ile gerekçeli demo analizini çalıştırın. **Turn this into a campaign** ile ürün bilgisi kampanya formuna taşınır.
2. **Campaign creation:** İsim, format, bütçe, pazar, tarihler ve teslimleri belirtin. AI brief üretin, düzenleyin ve onaylayın. Creator eşleştirmesi çalıştırıp shortlist’i onaylayın.
3. **Campaign → Outreach:** Email, WhatsApp veya Instagram DM seçin. AI mesajı üretin; kişi, kategori ve ücret değişkenleri her creator için özelleştirilir. Önizlemede kapsam/ücretleri onaylayıp demo davetlerini gönderin.
4. **Creator view:** Üstteki seçimden davet ettiğiniz creator’ı seçin. İlgili kampanyayı açın; daveti kabul edin, ad ve onay kutusuyla demo anlaşmasını tamamlayın.
5. **Script:** Creator assistant ile senaryo üretin veya kendiniz yazın. AI kontrolü ürün adı, reklam etiketi, CTA, desteklenmeyen iddialar ve senaryo uzunluğunu değerlendirir. Markaya gönderin.
6. **Brand → Content review:** Senaryoyu kontrol edin. Revizyon isteyin veya onaylayın. Revizyon gerekçesi creator tarafına taşınır; yeniden gönderildiğinde versiyon artar.
7. **Creator → Content:** Görsel/video yükleyin veya demo içerik seçin. Dosya tarayıcıdaki IndexedDB’de tutulur. Markaya gönderin, marka AI kontrolünü çalıştırıp içeriği onaylasın.
8. **Fixed:** Creator HTTPS Instagram/TikTok/YouTube yayın bağlantısını ekler. **UGC:** İçerik onayı doğrudan teslimi tamamlar; yayın bağlantısı istenmez.
9. **Creator → Payment details:** Örnek ödeme ve fatura bilgilerini ekleyin. Gerçek banka bilgisi gerekli değildir.
10. **Brand → Payments:** Yetkili kullanıcı ödemeyi inceler ve demo ödemesini onaylar. Aynı durum creator cüzdanında görünür. Tüm katılımcılar ödendiğinde kampanya tamamlanabilir.

### Daha kısa hazır senaryolar

- **Maya / The daily rituals edit:** Senaryo incelemesinden başlayın.
- **Sofia / The daily rituals edit:** İçerik incelemesinden başlayın.
- **Emma / The daily rituals edit:** Faturası hazır ödeme örneği.
- **Maya / A softer kind of winter:** Davet kabulü veya reddi örneği.
- **Amira / A softer kind of winter:** UGC içerik teslimi örneği.

## Marka, ekip ve görünüm

- Sol üst workspace seçimi markalar arasında geçiş yapar. Kampanyalar, ürünler, kredi, çalışanlar, shortlist, ayarlar ve karar geçmişi tenant’a aittir.
- **Settings → Appearance:** Altı marka kişiliği: Essential (her sektöre uyan varsayılan), Ritual (güzellik & wellness), Atelier (moda & yaşam), Circuit (teknoloji & elektronik), Kinetic (spor & fitness) ve Harvest (yiyecek-içecek & ağırlama). Her kişiliğin kendi font eşleşmesi, köşe dili, başlık/etiket/buton karakteri ve hero görseli vardır; ayrıca font seçimi yoktur. Markanın sektörüne uyan kişilik “Suggested” olarak işaretlenir. Light / Dark / System modu kişisel tercihtir ve tüm workspace’lerde geçerlidir; üst bardaki ay/güneş simgesiyle de değiştirilebilir.
- Temalar tüm arayüzün paletini değiştirir: sayfa zemini, hero ve dekoratif şekiller, kartlar, metinler, grafikler, AI yüzeyleri, formlar ve creator portalı. Başarı/uyarı/hata renkleri anlamlarını korur. Kişiliklerin tek kaynağı `src/design-system/themes.ts` (açık/koyu palet, fontlar, şekil ve tipografi token’ları); kişiliğe özel görsel kurallar `src/design-system/personality.css` içindedir. Tema önizlemeleri ve onboarding de aynı tanımları kullanır. Eski tema kimlikleri yüklenirken yenilerine eşlenir.
- **Settings → Campaign preferences:** Fixed ve UGC formatları marka bazında açılıp kapatılır. Mevcut kampanyalar korunur; en az bir format açık kalır.
- **Products:** Ürün kataloğu (fotoğraf, kategori, fiyat, onaylı iddialar) kendi sayfasında yönetilir; ürün fotoğrafı kategoriye göre seçilir, marka temasından bağımsızdır. Karttan doğrudan kampanya planlanabilir.
- **Settings → Brand:** Marka bilgi tabanı, sektör ve pazarlar düzenlenir. Yeni brief’ler güncel marka/ürün bağlamını kullanır.
- **Settings → Team & access:** Çalışan ekleme, düzenleme, aktifleştirme/devre dışı bırakma; preset veya özel izinler.
- Sol alttaki kullanıcı menüsü **Owner / Campaign manager / Finance / Viewer** rollerini önizler. Salt görüntüleme rolü kampanya değiştiremez; finans rolü ödeme yapabilir fakat kampanya oluşturamaz.
- **/onboarding:** Marka kaydı, tema ve kampanya tipi tercihi, demo abonelik seçimi. Yeni tenant boş kampanya/ürün kayıtlarıyla başlar.
- **/creator/join:** Ad ve email ile basit creator kayıt/magic-link gösterimi. Gerçek email gönderilmez; örnek creator işlerini önizler.
- **Settings → Plans & billing:** Örnek planlar, kredi/koltuk sınırları ve demo abonelik değişimi. Para çekilmez.

## AI ve karar modeli

Brief, intelligence, senaryo ve içerik kontrolü **deterministik demo simülasyonudur**. Kampanya matching butonları ayrı harici servise bağlanır; doğrulama durumu yukarıda açıklanmıştır. HypeAuditor entegrasyonu yoktur. Sonuçlar, marka/ürün/kampanya girdilerini ve örnek creator verilerini kullanır; üretim sırasında bekleme durumu, sonrasında gerekçe ve kaynak bağlamı gösterilir.

**Intelligence → kampanya:** Ürün ve pazar seçip **Analyze opportunity** çalıştırın. Ürün özelliklerine göre yaratıcı yön değişir; örnek ilgi sıralaması, ürün/marka bilgisi ve ülke/kategoriye göre creator kapsamı dayanaklarıyla gösterilir. Katalogdaki 30 günlük örnek ilgi verisi pazara özel talep olarak sunulmaz. Yeni ürünlerde `trend: 0` ölçülmemiş kabul edilir; yerel creator veya ilgi verisi yoksa değerlendirme **Limited evidence** olur. Negatif sinyal genişleme yerine doğrulama önerir.

**Turn this into a campaign**, ürün ve pazarı doldurur; gerekçe, yaratıcı yön, önerilen test ve dayanaklar düzenlenebilir brief’e taşınır. Aktarım sayfa yenilemesinde korunur; kaydedilen kampanya analizin bir kopyasını saklar. Ürün/pazar değiştirmek mevcut brief’i temizler ve uyumsuz fırsat bağlamını kaldırır. Yeni brief üretimi güncel bağlamı kullanır. Analizler tenant’a aittir; başka workspace aynı bağlantıyla onları kullanamaz. Son 50 analiz tarayıcıda tutulur; kampanyaya kaydedilmiş kopyalar bu sınırdan etkilenmez.

**AI studio**, PDF’teki uzmanlıkları ve creator assistant’ı görünür kılar. Kullanılan assistant’lar duraklatılabilir; aktif olmayan agent çalıştırılamaz. Başarılı AI çalışmaları 5 demo kredisi kullanır. Kararlar, feedback ve AI kullanımları kayıt altına alınır. Önerilen marka kuralı ancak kullanıcı onayıyla versiyon değiştirir. Canlı bir model eğitilmez.

**Learning & rules → Approve rule**, marka için v1.2 kuralını etkinleştirir. Sonraki senaryo kontrollerine kişisel deneyim dili ve mutlak iddialar için altıncı bir kontrol eklenir; aynı kural creator assistant tarafında da uygulanır.

İnsan onayları: **brief, shortlist, anlaşma/ücret, içerik, bütçe, ödeme**. AI önerileri kendiliğinden harici işlem başlatmaz.

## Veri ve durum yönetimi

- Gezinme ve taslak kuralları: [Navigation and draft state](docs/navigation.md). Adımlar, sekmeler ve seçili kayıtlar URL geçmişinde; tamamlanmamış çalışmalar sekmeye özel `sessionStorage` içinde tutulur.
- Uygulama verisi: `localStorage`, anahtar `dubme-workspace-v3`.
- Yüklenen medya: `IndexedDB`, veritabanı `dubme-media`.
- Görsel/video başına demo sınırı: **25 MB**.
- `src/lib/model.ts`: Tipler, seed, aşama geçişleri, senaryo kontrolü.
- `src/lib/intelligence.ts`: Ürün özelliklerine göre demo öneriler, katalog sıralaması, yerel creator kapsamı ve brief’e taşınan analiz bağlamı.
- `src/lib/store.tsx`: Ortak React store, persist, tenant/rol kontrolü, geçiş ve AI işlemleri.
- `src/components/campaigns.tsx`: Kampanya listesi, oluşturma, detay ve outreach.
- `src/components/creator-portal.tsx`: Creator kayıt, anlaşma, senaryo, içerik, yayın ve cüzdan.
- `src/components/operations.tsx`: Mesaj, içerik inceleme ve ödeme ekranları.
- `src/components/overview.tsx`: Dashboard, analiz, agent ve karar geçmişi.
- `src/components/creators.tsx`: Arama/filtreleme, profil, shortlist, karşılaştırma.
- `src/components/settings.tsx`: Marka, ürün, tema, ekip, abonelik ve onboarding.

State geçişi:

```text
invited → contract → script → script_review → content → content_review
    ↘ declined             ↘ script_revision ↗        ↘ content_revision ↗

Fixed: content_review → publish → published → paid
UGC:   content_review → published → paid
```

Durdurulmuş/arşivlenmiş/tamamlanmış kampanyalarda creator değişiklikleri ve ödemeler durur. Ödeme için teslim, fatura ve ödeme referansı gerekir. Yayın URL’leri HTTPS ve desteklenen sosyal alan adlarıyla doğrulanır. CSV çıktılarında formül başlangıçları etkisizleştirilir.

## Doğrulama

Projede hazır **Playwright** uçtan uca testleri vardır. Varsayılan tarayıcı, makinede kurulu Google Chrome’dur.

```bash
npm test
```

Chrome yoksa `npx playwright install chromium` çalıştırıp `playwright.config.ts` içindeki `channel: 'chrome'` satırını kaldırabilirsiniz.

Testler; tüm sayfaları, bozuk görselleri, mobil taşmayı ve menüyü, AI brief’ten ödemeye Fixed akışını, gerçek dosya yükleme/persist’i, revizyonu, UGC teslimini, tenant izolasyonunu, yetkileri, tema persist’ini, agent duraklatmayı, creator filtrelerini, çalışan oluşturmayı ve yeni abonelik/ürün eklemeyi kapsar. Ürün/pazar bazlı analiz, ölçülmemiş/negatif sinyaller, eşit sıralamalar, analizden düzenlenebilir brief’e aktarım, yenileme sonrası kayıt ve fırsatların tenant izolasyonu da test edilir. Ayrıca kural onayının senaryo kontrolüne etkisi, kampanya duraklatma, davet reddi ve sunum verilerini sıfırlama doğrulanır.

## Kapsam ve sınırlar

Bu repo sunum içindir. Yetki ve tenant kontrolleri frontend davranışını gösterir; üretim güvenliği sağlamaz. Gerçek kimlik doğrulama, ödeme, sözleşme/e-imza, bildirim gönderimi, sosyal bağlantı, model eğitimi veya video analizi yoktur. Video kontrolü demo script/submission bağlamına dayanır; ses transkripsiyonu yapmaz. Analitik ve satış etkisi gerçek müşteri performansı olarak yorumlanmamalıdır.

Creator adları, ilişkiler, ücretler, ürünler ve sonuçlar örnektir. Unsplash fotoğrafları temsili olarak kullanılır; kişilerin platformu kullandığı veya bir markayla çalıştığı iddia edilmez. Fotoğraf kaynakları `public/images/sources.json` içindedir. Tüm fontlar npm paketleriyle yerel olarak sunulur.

Diwan repoları değiştirilmedi. İş akışlarını anlamak için incelendi; UI ve uygulama kodu bağımsız oluşturuldu. Figma akış görüntüleri esas alındı; PDF ve Excel’deki mantık tenant modeli ve doğrudan marka–creator ilişkisine uyarlandı. Diwan ekibi, ajans katmanı, performans/affiliate kampanyaları ve zorunlu sosyal hesap bağlantısı bu demo akışına taşınmadı.
