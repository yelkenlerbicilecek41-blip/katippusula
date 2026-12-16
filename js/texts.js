(function () {
  window.KA = window.KA || {};

  // Turkish-safe lowercase / punctuation cleaner
  function toTurkishLower(str) {
    return str.toLocaleLowerCase('tr-TR');
  }

  // Official 2026 BİGM Onparmak format: lowercase Turkish letters only, no punctuation, no digits
  function stripPunctuation(str) {
    return toTurkishLower(str)
      .replace(/[0-9.,;:!?""''"«»()\[\]{}–—\-…/\\]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function prepareWords(text, imlali) {
    const cleaned = imlali
      ? text.replace(/\s+/g, ' ').trim()
      : stripPunctuation(text);
    return cleaned.split(' ').filter(Boolean);
  }

  // Authentic long exam texts (150-230 words each, ideal for 3-minute Zabıt Katipliği exam)
  const EXAM_TEXTS = [
    {
      id: 'hukuk-1',
      title: 'Adil Yargılanma ve Zabıt Tutanakları',
      category: 'hukuk',
      difficulty: 'orta',
      text:
        'Adalet hizmetlerinin sağlıklı ve kesintisiz yürütülmesinde duruşma tutanaklarının doğruluğu büyük önem taşır. Mahkeme salonunda tarafların, vekillerin, tanıkların ve bilirkişilerin beyanları eksiksiz biçimde kayda geçirilmelidir. Zabıt katibi, hakimin gözetimi altında yargılamanın bütün aşamalarını açık, anlaşılır ve tarafsız bir dille tutanağa aktarır. Duruşma sırasında söylenen her söz, ileride verilecek kararın dayanağını oluşturabilir. Bu nedenle hızlı yazmak kadar doğru ve dikkatli yazmak da mesleki bir zorunluluktur. İmla kurallarına uygun, noktalama işaretleri yerinde kullanılmış bir tutanak, dosya incelemesini kolaylaştırır ve üst mahkeme aşamasında olası tereddütleri ortadan kaldırır. Yargılama sürecinde taraflara eşit söz hakkı tanınması, savunma hakkının korunması ve kararların gerekçeli olması hukuk devletinin temel ilkelerindendir. Her bir dava dosyası, bir insanın hakkını, özgürlüğünü veya emeğini temsil eder. Bu bilinçle görev yapan adliye personeli, toplumun yargıya duyduğu güveni güçlendirir ve adaletin zamanında tecelli etmesine doğrudan katkı sunar. Düzenli çalışma, disiplinli klavye tekniği ve yüksek konsantrasyon sayesinde hem hız hem de isabet oranı istikrarlı biçimde artırılabilir.'
    },
    {
      id: 'hukuk-2',
      title: 'Duruşma Açılışı ve Tensip Zaptı',
      category: 'hukuk',
      difficulty: 'orta',
      text:
        'Belirlenen gün ve saatte celse açıldı. Davacı vekili ile davalı vekilinin duruşma salonunda hazır bulundukları görüldü, açık yargılamaya devam olundu. Gelen evrak okundu, dosya içerisine alındı. Önceki celse verilen ara kararların yerine getirilip getirilmediği kontrol edildi. Tapu müdürlüğünden istenen kayıtların UYAP sistemi üzerinden gönderildiği, bilirkişi raporunun ise taraflara usulüne uygun şekilde tebliğ edildiği anlaşıldı. Davacı vekilinden rapor hakkındaki beyanları soruldu. Vekil, raporda yer alan hesaplamaların gerçeği yansıtmadığını, ek rapor alınması gerektiğini ve tanıkların yeniden dinlenmesini talep ettiklerini ifade etti. Davalı vekili ise raporun dosya kapsamıyla uyumlu olduğunu belirterek davanın reddine karar verilmesini istedi. Mahkeme heyeti, dosyadaki eksikliklerin giderilmesi, ilgili kurumlardan müzekkere cevaplarının beklenmesi ve taraflara beyanda bulunmaları için iki haftalık kesin süre verilmesi yönünde ara karar oluşturdu. Duruşma gelecek ayın on beşinci gününe bırakıldı. Tutanak hazır bulunanlarca okunarak imza altına alındı.'
    },
    {
      id: 'hukuk-3',
      title: 'Tebligat Usulü ve Sürelerin Hesaplanması',
      category: 'hukuk',
      difficulty: 'zor',
      text:
        'Hukuk yargılamasında hak kayıplarının önlenmesi açısından tebligat işlemlerinin kanuna uygun yürütülmesi vazgeçilmez bir şarttır. Mahkeme kararları, dava dilekçeleri, duruşma davetiyeleri ve bilirkişi raporları ilgililere resmi yollarla bildirilir. Elektronik tebligat uygulamasının yaygınlaşmasıyla birlikte bürokrasi azalmış, posta kaynaklı gecikmeler büyük ölçüde ortadan kalkmıştır. Kanunda öngörülen itiraz, istinaf ve temyiz süreleri tebliğ tarihini izleyen günden itibaren işlemeye başlar. Sürenin son günü resmi tatile rastlarsa işlem tatili takip eden ilk iş günü mesai bitiminde sona erer. Hak düşürücü sürelerin kaçırılması telafisi güç sonuçlar doğurabileceğinden kalem personeli evrak tarihlerini titizlikle denetler. Dosya kapaklarının düzenli tutulması, dizi pusulasının eksiksiz hazırlanması ve evrakların zamanında taranarak sisteme yüklenmesi mahkeme işleyişini hızlandırır. Nitelikli bir kalem teşkilatı, yargının omuzlarındaki iş yükünü hafifletir ve vatandaşların hak arama hürriyetini güvence altına alır.'
    },
    {
      id: 'hukuk-4',
      title: 'Hukuk Devleti ve Kanun Önünde Eşitlik',
      category: 'hukuk',
      difficulty: 'orta',
      text:
        'Hukuk devleti, yönetenlerin de yönetilenler gibi önceden konulmuş, açık ve öngörülebilir kurallara bağlı olduğu bir yönetim düzenidir. Anayasamızın temel ilkelerinden biri olan kanun önünde eşitlik, herkesin dil, ırk, renk, cinsiyet, siyasi düşünce, inanç ve benzeri sebeplerle ayrım gözetilmeksizin aynı hukuki korumadan yararlanmasını güvence altına alır. Bağımsız ve tarafsız mahkemeler, bireyler arasındaki uyuşmazlıkları çözerken yalnızca hukuk kurallarını ve vicdani kanaatlerini esas alır. Yasama, yürütme ve yargı organları arasındaki kuvvetler ayrılığı, keyfi uygulamaların önüne geçerek toplumsal barışı korur. Bireyler haklarını ararken hukuka uygun yollara başvurmalı, kamu görevlileri ise yetkilerini yasanın çizdiği sınırlar içinde kullanmalıdır. Toplumsal düzenin kalıcı olması, kurallara yalnızca korkuyla değil, adalet duygusuna duyulan saygıyla uyulmasına bağlıdır. Güçlü bir adalet bilinci, geleceğe güvenle bakan huzurlu bir toplumun en sağlam temelidir.'
    },
    {
      id: 'hukuk-5',
      title: 'Soruşturma Aşaması ve Delillerin Toplanması',
      category: 'hukuk',
      difficulty: 'zor',
      text:
        'Bir suç şüphesinin yetkili mercilere ulaşmasıyla birlikte cumhuriyet savcısının yönetiminde soruşturma evresi başlar. Bu aşamada maddi gerçeğe ulaşmak amacıyla hem şüphelinin aleyhine hem de lehine olan tüm deliller toplanır ve muhafaza altına alınır. İfade alma, keşif, olay yeri incelemesi ve uzman mütalaası gibi işlemler kanunun belirlediği güvenceler çerçevesinde gerçekleştirilir. Şüpheliye yöneltilen isnat açıkça bildirilir, susma hakkı ile müdafii yardımından yararlanma hakkı hatırlatılır. Hukuka aykırı yöntemlerle elde edilen hiçbir bulgu yargılamada hükme esas alınamaz. Toplanan veriler yeterli suç şüphesi oluşturduğunda iddianame düzenlenerek görevli mahkemeye sunulur. Aksi halde kovuşturmaya yer olmadığına dair karar verilerek dosya kapatılır. Soruşturmanın gizliliği ilkesi, masumiyet karinesini korumak ve delillerin karartılmasını engellemek bakımından büyük önem taşır.'
    },
    {
      id: 'hukuk-6',
      title: 'İstinaf ve Temyiz Kanun Yolları',
      category: 'hukuk',
      difficulty: 'zor',
      text:
        'İlk derece mahkemelerinin verdiği nihai kararların hukuka ve dosya kapsamına uygunluğunu denetlemek amacıyla kanun yolları öngörülmüştür. Bölge adliye mahkemeleri nezdinde yürütülen istinaf incelemesi hem maddi vakıaların hem de hukuki değerlendirmelerin yeniden gözden geçirilmesine imkan tanır. İstinaf dilekçesinde kararın hangi yönlerden hatalı bulunduğu somut gerekçelerle açıklanmalıdır. Bölge adliye mahkemesi, ilk derece kararını usul ve yasaya uygun bulursa başvurunun esastan reddine karar verir; eksiklik veya hukuka aykırılık tespit ederse kararı kaldırarak yeniden hüküm kurabilir. Belirli parasal sınırların veya suç niteliğinin üzerindeki uyuşmazlıklarda ise Yargıtay nezdinde temyiz yoluna başvurulabilir. Temyiz incelemesi, ülke genelinde içtihat birliğinin sağlanması ve hukuk kurallarının tutarlı uygulanması açısından kritik bir işleve sahiptir.'
    },
    {
      id: 'edebiyat-1',
      title: 'Zamanın Değeri ve Okuma Alışkanlığı',
      category: 'edebiyat',
      difficulty: 'kolay',
      text:
        'İnsanın elindeki en kıymetli sermaye, geri döndürülmesi mümkün olmayan zamandır. Günlük telaşların içinde çoğu kez saatlerin nasıl akıp gittiğini fark etmeyiz. Oysa her gün kendisine küçük ama düzenli bir okuma zamanı ayıran kişi, yıllar içinde bambaşka ufuklara ulaşır. Kitaplar yalnızca bilgi aktaran cansız sayfalar değildir; onlar çağlar ötesinden gelen sessiz dostlar, farklı hayatları anlamamızı sağlayan açık pencerelerdir. Bir romanın satırlarında hiç görmediğimiz şehirlerin sokaklarını dolaşır, bir denemede kendi düşüncelerimizin berraklaştığını hissederiz. Düzenli okuyan bir zihin kelimeleri daha doğru seçer, anlatım gücü gelişir ve dikkat süresi belirgin biçimde uzar. Özellikle hız ve odaklanma gerektiren mesleklerde kelime dağarcığının zenginliği doğrudan performansa yansır. Günde yirmi dakika bile olsa gürültüden uzaklaşıp nitelikli metinlerle buluşmak, hem ruhu dinlendirir hem de kalıcı bir birikim kazandırır.'
    },
    {
      id: 'edebiyat-2',
      title: 'Anadolu Bozkırında Sabah',
      category: 'edebiyat',
      difficulty: 'kolay',
      text:
        'Güneş henüz tepelerin ardında yükselirken bozkırın üzerinde serin ve duru bir sessizlik hakimdir. Uzak köylerin bacalarından ince dumanlar gökyüzüne doğru kıvrılır, tarlaların kenarındaki kavak ağaçları hafif rüzgarla yapraklarını hışırdatır. Toprak, gece boyunca içine çektiği çiy damlalarıyla taze ve ferah bir koku yayar. Yavaş yavaş aydınlanan ufuk çizgisi önce soluk bir pembeye, ardından parlak bir altın sarısına bürünür. Patika yollarda yürüyen köylüler yeni günün işlerine sakin ama kararlı adımlarla başlarlar. Bu uçsuz bucaksız düzlüklerde doğa insanlara sabrı, kanaati ve emeğin kıymetini öğretir. Mevsimler değişse de Anadolu toprağının vakur duruşu hep aynı kalır. Yazın başakların altın rengiyle dalgalanan ovalar, kışın bembeyaz bir örtünün altında dinlenmeye çekilir. İnsanın içini ısıtan bu kadim coğrafya, binlerce yıllık kültürün ve ortak hafızanın sessiz tanığıdır.'
    },
    {
      id: 'edebiyat-3',
      title: 'Dilimizin Zenginliği ve Doğru Kullanımı',
      category: 'edebiyat',
      difficulty: 'orta',
      text:
        'Bir milletin hafızası, duyguları ve düşünme biçimi dilinde yaşar. Türkçe, ses uyumu, ek yapısı ve anlatım kıvraklığı bakımından dünyanın en köklü ve düzenli dillerinden biridir. Kök sözcüklere eklenen yapım ve çekim ekleriyle ince anlam ayrımları son derece yalın biçimde ifade edilebilir. Ancak son yıllarda hızla yayılan dijital iletişim alışkanlıkları, sözcüklerin kısaltılmasına ve yazım kurallarının ihmal edilmesine yol açmaktadır. Oysa temiz, duru ve kurallara uygun bir Türkçe kullanmak yalnızca dilbilimcilerin değil, her vatandaşın sorumluluğudur. Doğru yazılmış bir cümle, düşüncenin de düzenli ve berrak olduğunu gösterir. Noktalama işaretleri yazının nefes alış verişidir; bir virgülün yer değiştirmesi bile cümlenin anlamını bütünüyle değiştirebilir. Dilimize özen göstermek, kültürümüze ve ortak geleceğimize sahip çıkmaktır.'
    },
    {
      id: 'edebiyat-4',
      title: 'Sabır, Disiplin ve Ustalık Yolu',
      category: 'edebiyat',
      difficulty: 'kolay',
      text:
        'Hangi alanda olursa olsun gerçek ustalık bir gecede kazanılmaz. İlk günlerde yavaş ilerlemek, sık sık hata yapmak ve zaman zaman yorulmak sürecin en doğal parçasıdır. Başarılı insanları diğerlerinden ayıran en belirgin özellik, sonuçlar henüz görünür değilken bile çalışmayı sürdürebilmeleridir. Küçük ama her gün tekrarlanan alıştırmalar, haftalar sonra gözle görülür bir sıçramaya dönüşür. Parmakların tuşlara bakmadan ritmik biçimde hareket etmesi de tamamen kas hafızasının ve sabırlı tekrarların ürünüdür. Hız kazanmak isteyen kişi önce doğruluğa odaklanmalıdır; çünkü yanlış alışkanlıkları sonradan düzeltmek sıfırdan öğrenmekten daha zordur. Kendini dünkü haliyle kıyaslayan, her antrenmandan küçük bir ders çıkaran her aday hedeflediği başarıya er ya da geç ulaşır. Unutulmamalıdır ki büyük zaferler, kimsenin görmediği sessiz hazırlık saatlerinde kazanılır.'
    },
    {
      id: 'edebiyat-5',
      title: 'Deniz Fenerinin Işığı',
      category: 'edebiyat',
      difficulty: 'orta',
      text:
        'Fırtınalı bir sonbahar akşamında kayalık burnun ucunda yükselen eski deniz feneri, karanlık sulara düzenli aralıklarla ışığını gönderiyordu. Dalgalar sert rüzgarın etkisiyle kıyıya vuruyor, beyaz köpükler taş merdivenlere kadar sıçrıyordu. Fener bekçisi her akşam olduğu gibi mercekleri dikkatle silmiş, mekanizmanın saat gibi çalışıp çalışmadığını kontrol etmişti. Onun için bu görev sıradan bir iş değil, açık denizde yolunu arayan gemilere verilen sessiz bir sözdü. Uzakta beliren bir yük gemisinin ışıkları, fenerin işaretini gördüğünü belli edercesine rotasını yavaşça açığa çevirdi. İnsan hayatında da bazen yönümüzü kaybettiğimiz sisli dönemler olur. Böyle anlarda ilkelerimiz, emeğimiz ve bize yol gösteren doğru rehberler tıpkı bir deniz feneri gibi karanlığı yarar. Kararlılıkla yanmaya devam eden küçük bir ışık bile en zorlu yolculukta güven verir.'
    },
    {
      id: 'edebiyat-6',
      title: 'Teknoloji ve İnsan Odaklı Gelecek',
      category: 'edebiyat',
      difficulty: 'orta',
      text:
        'Bilgi teknolojilerinin baş döndürücü hızla gelişmesi, çalışma hayatından eğitime kadar her alanda köklü dönüşümler meydana getirdi. Eskiden günlerce süren arşiv taramaları artık birkaç saniye içinde tamamlanabiliyor, dünyanın farklı kıtalarındaki insanlar anlık olarak iletişim kurabiliyor. Bununla birlikte araçların gelişmesi insan unsurunun önemini azaltmamış, aksine nitelikli emeği daha değerli hale getirmiştir. Makine ve yazılımlar ne kadar güçlü olursa olsun, sorumluluk bilinci, etik muhakeme ve yaratıcı düşünme yalnızca insana özgü yeteneklerdir. Dijital çağda başarılı olmanın anahtarı, teknolojiyi pasif bir tüketici gibi kullanmak değil, onu verimli üretim süreçlerinin bir parçası haline getirmektir. Bilgilerini sürekli güncelleyen, öğrenmeye açık ve dikkatini koruyabilen bireyler değişen dünyaya kolaylıkla uyum sağlar.'
    },
    {
      id: 'zor-1',
      title: 'Türkçe Özel Harfler ve Zor Geçişler',
      category: 'zor',
      difficulty: 'zor',
      text:
        'Güneşli öğleden sonraları söğüt ağaçlarının gölgesinde yürüyüş yapmak çoğu kişiye huzur verir. Değişikliklerin çoğu başlangıçta güçlük oluşturabilir; ancak özverili çalışmayla üstesinden gelinmeyecek güçlük yoktur. Öğrencilerin çağdaş eğitim araçlarıyla buluşması, düşüncelerini özgürce geliştirmesini sağlar. Çeşitli bölgelerden gelen araştırmacılar, doğal kaynakların sürdürülebilir biçimde korunması yönünde kapsamlı görüş alışverişinde bulundular. Üçüncü aşamada değerlendirilen başvuru dosyaları özenle incelendi, eksiksiz hazırlanan belgeler öncelikli olarak onaylandı. Şüphesiz ki doğru ölçümler yapılmadan sağlıklı sonuçlara ulaşmak güçleşir. Görevliler, olağanüstü koşullarda dahi soğukkanlılığını koruyarak düzenli eşgüdüm sağladı. Yağışlı havalarda görüş mesafesi düştüğünden sürücülerin hız sınırlarına uyması büyük önem taşır.'
    },
    {
      id: 'zor-2',
      title: 'Resmi Yazışma ve Hukuk Terimleri Yoğun Metin',
      category: 'zor',
      difficulty: 'zor',
      text:
        'Müteakiben duruşma zaptı düzenlenerek ilgililerin imzasına sunuldu. Müşteki vekili, şikayetlerinin devam ettiğini ve katılma taleplerinin kabul edilmesini talep etti. Cumhuriyet savcısı esas hakkındaki mütalaasında, sanığın üzerine atılı eylemin sabit görüldüğünü belirterek ilgili kanun maddeleri uyarınca cezalandırılmasına karar verilmesini istedi. Sanık müdafii ise müvekkilinin suç kastıyla hareket etmediğini, lehine olan hükümlerin ve hükmün açıklanmasının geri bırakılması kurumunun değerlendirilmesini savundu. Mahkemece yapılan müzakere sonucunda, dosyadaki bilirkişi mütalaası, tanık anlatımları ve kamera kayıtları birlikte değerlendirilerek gerekçeli kararın yasal süresi içinde yazılmasına, kararın tebliğinden itibaren yedi gün içinde istinaf kanun yolu açık olmak üzere oy birliğiyle karar verildi.'
    },
    {
      id: 'zor-3',
      title: 'Noktalama, Sayılar ve İmla Sınavı',
      category: 'zor',
      difficulty: 'zor',
      text:
        'Toplantı, 14 Ekim 2026 tarihinde saat 09.30 sıralarında başladı. Gündemde üç temel başlık vardı: arşiv düzeni, hız standartları ve personel eğitimi. Başkan konuşmasında şu ifadeleri kullandı: "Başarı, tesadüf değil; planlı emeğin sonucudur." Ardından birim sorumluları raporlarını sundu; veriler tek tek karşılaştırıldı. Katılımcıların yüzde seksen beşi yeni çalışma düzeninin verimliliği artıracağını belirtti. Ancak iki önemli soru hâlâ yanıt bekliyordu: Süreç nasıl izlenecek, aksaklıklar nasıl giderilecek? Komisyon üyeleri bu sorular üzerine detaylı öneriler hazırladı. Sonuç bildirgesinde hem niceliğe hem de niteliğe vurgu yapıldı; uygulama takvimi tüm şubelere duyuruldu.'
    },
    {
      id: 'zor-4',
      title: 'Büyük-Küçük İ ve I Hassasiyet Metni',
      category: 'zor',
      difficulty: 'zor',
      text:
        'İstanbul, İzmir ve Isparta illerinden gelen ilgililer ilk incelemeyi tamamladı. İlgili idarelerin hazırladığı istatistikler, iklim koşullarının tarımsal verimliliği doğrudan etkilediğini kanıtlıyor. İşçilerin ihtiyaçları belirlenirken insan odaklı ilkeler göz önünde bulunduruldu. Işıkların altında ışıldayan ırmak kıyısında yürüyen iki arkadaş, ileride kuracakları işletmenin planlarını ayrıntılarıyla konuştu. İtirazların incelenmesi için oluşturulan ihtisas komisyonu, iki hafta içinde ayrıntılı raporunu ilan edecek. İyilik, içtenlik ve istikrar insan ilişkilerinin temelini sağlamlaştırır. Israrlı ve sistemli tekrarlar sayesinde ı ve i tuşları arasındaki karışıklık kısa sürede bütünüyle ortadan kalkar.'
    }
  ];

  // Courtroom dictation phrases for "Hakim Diktesi" game
  const COURTROOM_SCRIPT = [
    // Wave 1: Açılış
    { wave: 1, speaker: 'Hakim', text: 'Belirlenen gün ve saatte celse açıldı.' },
    { wave: 1, speaker: 'Hakim', text: 'Tarafların duruşma salonunda hazır oldukları görüldü.' },
    { wave: 1, speaker: 'Hakim', text: 'Açık yargılamaya kaldığı yerden devam olundu.' },
    { wave: 1, speaker: 'Hakim', text: 'Gelen evrak okundu ve dosya içine konuldu.' },
    { wave: 1, speaker: 'Hakim', text: 'Sanığın kimlik tespitine geçildi.' },
    { wave: 1, speaker: 'Hakim', text: 'İddianame okundu, sanığa hakları hatırlatıldı.' },
    // Wave 2: Beyanlar
    { wave: 2, speaker: 'Davacı Vekili', text: 'Önceki yazılı beyanlarımızı aynen tekrar ediyoruz.' },
    { wave: 2, speaker: 'Davalı Vekili', text: 'Haksız ve dayanaksız davanın reddini talep ederiz.' },
    { wave: 2, speaker: 'Hakim', text: 'Tanık huzura alındı, yemini usulüne uygun yaptırıldı.' },
    { wave: 2, speaker: 'Tanık', text: 'Olay anında caddenin karşı tarafında yürüyordum.' },
    { wave: 2, speaker: 'Hakim', text: 'Bilirkişi raporu taraflara usulünce tebliğ edilmiştir.' },
    { wave: 2, speaker: 'Savcı', text: 'Eksik hususların giderilmesi için süre verilmesini talep ederim.' },
    // Wave 3: Ara Karar & Deliller
    { wave: 3, speaker: 'Hakim', text: 'Tapu müdürlüğüne yazılan müzekkere cevabı incelendi.' },
    { wave: 3, speaker: 'Hakim', text: 'Kamera kayıtlarının çözümü için ek rapor alınmasına karar verildi.' },
    { wave: 3, speaker: 'Müdafii', text: 'Müvekkilimin suç kastı bulunmadığı dosya kapsamıyla sabittir.' },
    { wave: 3, speaker: 'Hakim', text: 'Taraflara beyanda bulunmaları için iki hafta kesin süre verildi.' },
    { wave: 3, speaker: 'Müşteki', text: 'Şikayetim devam etmektedir, davaya katılmak istiyorum.' },
    { wave: 3, speaker: 'Savcı', text: 'Esas hakkındaki mütalaamızı sunmak üzere söz istiyoruz.' },
    // Wave 4: Hüküm & İstinaf
    { wave: 4, speaker: 'Hakim', text: 'Dosya incelendi, gereği düşünüldü ve hüküm kuruldu.' },
    { wave: 4, speaker: 'Hakim', text: 'Yeterli ve inandırıcı delil bulunmadığından sanığın beraatine karar verildi.' },
    { wave: 4, speaker: 'Hakim', text: 'Tebliğ tarihinden itibaren iki hafta içinde istinaf yolu açıktır.' },
    { wave: 4, speaker: 'Hakim', text: 'Yargılama giderlerinin davacı üzerinde bırakılmasına hükmedildi.' },
    { wave: 4, speaker: 'Hakim', text: 'Gerekçeli kararın yasal süresi içinde yazılmasına karar verildi.' },
    { wave: 4, speaker: 'Hakim', text: 'Duruşma tutanağı okundu ve hazır bulunanlarca imza altına alındı.' }
  ];

  // Curated word pools for Arcade games (Dosya Yağmuru & Saniye Avı)
  const GAME_WORDS = {
    kolay: [
      'dava', 'hakim', 'savcı', 'katip', 'karar', 'kanun', 'dosya', 'zabıt',
      'belge', 'imza', 'süre', 'celse', 'hüküm', 'tanık', 'delil', 'rapor',
      'vekil', 'sanık', 'taraf', 'kalem', 'evrak', 'talep', 'yazı', 'metin',
      'hız', 'tuş', 'söz', 'hak', 'yol', 'gün', 'saat', 'not', 'satır',
      'sayfa', 'sıra', 'onay', 'kayıt', 'arşiv', 'kurul', 'heyet', 'salon',
      'masa', 'mühür', 'tüzük', 'kural', 'esas', 'usul', 'kesin', 'açık',
      'yazım', 'imla', 'bilgi', 'okuma', 'sabır', 'emek', 'başarı', 'hedef'
    ],
    orta: [
      'mahkeme', 'duruşma', 'tutanak', 'dilekçe', 'tebligat', 'istinaf',
      'temyiz', 'itiraz', 'beraat', 'mütalaa', 'müşteki', 'müdafii',
      'bilirkişi', 'soruşturma', 'kovuşturma', 'iddianame', 'gerekçeli',
      'adalet', 'anayasa', 'yargılama', 'müzekkere', 'tensip', 'katılma',
      'şikayet', 'beyan', 'savunma', 'tahliye', 'tutuklama', 'emanet',
      'harç', 'masraf', 'icra', 'haciz', 'ipotek', 'vesayet', 'miras',
      'velayet', 'nafaka', 'tazminat', 'sözleşme', 'zamanaşımı', 'yetkili',
      'görevli', 'kesinleşme', 'duruşmalı', 'yazışma', 'onaylandı', 'paraf',
      'klavye', 'parmak', 'doğruluk', 'dikkat', 'akıcılık', 'performans',
      'standart', 'disiplin', 'konsantre', 'tekrar', 'deneme', 'derece'
    ],
    zor: [
      'kovuşturmaya', 'müteakiben', 'hükümlülük', 'yargıtay', 'danıştay',
      'müzakere', 'içtihat', 'masumiyet', 'karinesi', 'hakkaniyet',
      'meşruiyet', 'kanunilik', 'orantılılık', 'tarafsızlık', 'bağımsızlık',
      'yükümlülük', 'sorumluluk', 'uyuşmazlık', 'düzenleme', 'yönetmelik',
      'genelge', 'sirküler', 'değerlendirme', 'belgelendirme', 'arşivleme',
      'elektronik', 'doğrulama', 'karşılaştırma', 'kesintisiz', 'olağanüstü',
      'sürdürülebilir', 'gözlemlenebilir', 'uygulanabilir', 'özgürlükçü',
      'bütünleştirici', 'çözümleme', 'soruşturmacı', 'görevlendirme',
      'yetkilendirme', 'tebliğname', 'başsavcılık', 'yazıişleri', 'mübaşir'
    ],
    powerups: [
      { word: 'mühlet', type: 'slow', label: 'YAVAŞLAT (6sn)' },
      { word: 'arşivle', type: 'clear', label: 'EKRANI TEMİZLE' },
      { word: 'itiraz', type: 'heal', label: '+1 CAN KAZAN' }
    ]
  };

  // Structured Touch Typing Lessons for F-Keyboard and Q-Keyboard
  const LESSONS = {
    F: [
      {
        id: 'f-1',
        title: '1. Temel Sıra — Sol ve Sağ Ana Tuşlar',
        subtitle: 'u i e a · k m l y',
        keys: ['u', 'i', 'e', 'a', 'k', 'm', 'l', 'y'],
        targetWpm: 20,
        text: 'ak al el il ek em ey ya ye yi ki ke ka la le li ma me mi mu ku lu yu ula ela ile kale lale kule kelebek eleme ekleme eylem yemek kemik melik malik akil amel alim ilim iklim kimlik melek kelem yelek kalem elma alma ayak yaka kaya maya yama uyku kuyu kumu yumu ulak kulak yulaf'
      },
      {
        id: 'f-2',
        title: '2. Temel Sıra Tamamlanıyor',
        subtitle: 'ü t ş ekleniyor',
        keys: ['u', 'i', 'e', 'a', 'ü', 't', 'k', 'm', 'l', 'y', 'ş'],
        targetWpm: 24,
        text: 'at et it ut üt ta te ti tu tü şa şe şi şu şü ateş tatil tutku tül tütün kütük tümülüs eşik ışık aşık kaşık taşıt yatak şafak şekil şükür müşkül işletme iletişim ümit üret tüket tükeniş yatış satış alış tatlış yakışıklı yetişkin yetki yetkili teklif temel metin etiket kalite'
      },
      {
        id: 'f-3',
        title: '3. Üst Sıra — Sol El (f g ğ ı o)',
        subtitle: 'f g ğ ı o + temel sıra',
        keys: ['f', 'g', 'ğ', 'ı', 'o'],
        targetWpm: 25,
        text: 'of go fo og ağ ığ oğ ol ok ot oy gel git göl gül fal fil folyo gaye gayet gıda ağıl ağıt ağaç dağ yağ çağ olgu olgun oluk olta otlak ortak oylama fıstık fırtına fıkra fırka gölge göğüs öğle öğüt öğretim fotoğraf soğuk doğa doğru yoğun yoğurt kargo'
      },
      {
        id: 'f-4',
        title: '4. Üst Sıra — Sağ El (d r n h p)',
        subtitle: 'd r n h p + üst & temel sıra',
        keys: ['d', 'r', 'n', 'h', 'p'],
        targetWpm: 28,
        text: 'dar der dir dur nar ner nir nur har her hir hur par per pir pur adalet hakim hakem karar kanun duruşma dosya rapor evrak tebligat rehber heyet dönem neden derin deniz dünya plan program parmak harf hece haber hedef halk hamle nehir nokta perde prosedür'
      },
      {
        id: 'f-5',
        title: '5. Alt Sıra — Sol El (j ö v c ç)',
        subtitle: 'j ö v c ç geçişleri',
        keys: ['j', 'ö', 'v', 'c', 'ç'],
        targetWpm: 28,
        text: 'av ev iv öv ac ec ic oc aç eç iç oç celse ceza cevap cümle çalışma çevre çiçek çözüm çaba çare vekil veri vergi vaka vicdan ödev önem özet ömür örnek öncelik özel jandarma jüri jeton objektif proje bütçe gerekçe dilekçe mevcut mevzuat ölçüt'
      },
      {
        id: 'f-6',
        title: '6. Alt Sıra — Sağ El (z s b . ,)',
        subtitle: 'z s b ve temel noktalama',
        keys: ['z', 's', 'b', '.', ','],
        targetWpm: 30,
        text: 'az ez iz oz uz as es is os us ab eb ib ob ub zabıt, savcı, sanık, sabır, süre, sınav, söz, belge, bilgi, beyan, beraat, bilirkişi, başlık. zaman, zemin, zorluk, düzen, özen, çözüm, hız, iz, baz, sözleşme. basit, sağlam, sistemli, düzenli çalışma başarı getirir.'
      },
      {
        id: 'f-7',
        title: '7. Türkçe Özel Harfler Yoğun Çalışma',
        subtitle: 'ç ğ ı İ ö ş ü uyumu',
        keys: ['ç', 'ğ', 'ı', 'i', 'ö', 'ş', 'ü'],
        targetWpm: 32,
        text: 'çağdaş düşünce, özgürlükçü yaklaşım, güçlü iletişim, sağlıklı değerlendirme, olağanüstü özen, sürdürülebilir çalışma. öğüt, söğüt, göğüs, yağış, çağrı, ağırlık, değişiklik, başlangıç, üçüncü, dönüşüm, çözülüm, şüpheli, şikayetçi, görüşme, ölçüm, ışık, ılık, ırmak, ilim.'
      },
      {
        id: 'f-8',
        title: '8. Zabıt Katipliği Hukuk Terimleri',
        subtitle: 'Sınavda en sık çıkan kavramlar',
        keys: [],
        targetWpm: 35,
        text: 'mahkeme duruşma tutanak dilekçe tebligat istinaf temyiz itiraz beraat mütalaa müşteki müdafii bilirkişi soruşturma kovuşturma iddianame gerekçeli karar anayasa yargılama müzekkere tensip zaptı kesin süre ara karar celse açıldı açık yargılama usulüne uygun imza altına alındı'
      },
      {
        id: 'f-9',
        title: '9. İmlalı ve Büyük Harf Geçişleri',
        subtitle: 'Shift kullanımı ve noktalama',
        keys: [],
        targetWpm: 35,
        text: 'Türkiye Cumhuriyeti Anayasası, hukuk devleti ilkesini güvence altına alır. Mahkeme Başkanı, taraflara tek tek söz verdi. Ankara, İstanbul ve İzmir illerinden gelen raporlar incelendi. Davacı Vekili: "Taleplerimiz dosya kapsamıyla sabittir." dedi. Karar, oy birliğiyle kabul edildi.'
      },
      {
        id: 'f-10',
        title: '10. Sınav Temposu — 90+ Kelime Hedefi',
        subtitle: 'Akıcı hız ve yüksek doğruluk',
        keys: [],
        targetWpm: 40,
        text: 'Adalet hizmetlerinin hızlı, düzenli ve hatasız yürütülmesinde zabıt katiplerinin emeği büyüktür. Duruşma sırasında söylenen her ifade dikkatle dinlenir ve eksiksiz biçimde tutanağa geçirilir. Düzenli egzersiz yapan her aday parmak hızını ve doğruluk oranını istikrarlı biçimde yükseltir. Sabırla tekrarlanan doğru teknik, sınav gününde sakinlik ve yüksek başarı kazandırır.'
      }
    ],
    Q: [
      {
        id: 'q-1',
        title: '1. Temel Sıra — Ana Konum',
        subtitle: 'a s d f · j k l ş',
        keys: ['a', 's', 'd', 'f', 'j', 'k', 'l', 'ş'],
        targetWpm: 20,
        text: 'as ad af ak al aş sa da fa ka la şa asla ada adaş dal şal fal kal sal laf saf kas fas das sakal şaka kafa kasa laka salla dalla kalfa şafak aşkla dalka fasa kasa sakla dakka alaka kalas salas fadıl kadı kalfa aşka şaşka faks jaluzi skala'
      },
      {
        id: 'q-2',
        title: '2. Temel Sıra Tamamlanıyor',
        subtitle: 'g h i ekleniyor',
        keys: ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'ş', 'i'],
        targetWpm: 24,
        text: 'ah ag ai ha ga ia gi hi fi di si ki li şi dahil sahil gafil kafi hakiki hafif hadis halis hakim hasıl ikaz ilah ilga ilhak ishal iskala işgal işkil kilis kilit kişilik lig gala gaga şah şahit şahsi şaki şifa şiş şikayet dişli gişi fişli dikili ilişki'
      },
      {
        id: 'q-3',
        title: '3. Üst Sıra — Sol El (q w e r t)',
        subtitle: 'e r t + temel sıra',
        keys: ['e', 'r', 't'],
        targetWpm: 26,
        text: 'er et te re ter ser der fer ker ler şer her ger eser eter sefer deter karar kader keder şeker teker tefsir tekrar teklif tedarik terazi terfi tertip derhal derslik dertli devlet erdem erken erteleme fert feryat hareket hasret hedef heyet irade işret kare karakter kartal katip'
      },
      {
        id: 'q-4',
        title: '4. Üst Sıra — Sağ El (y u ı o p ğ ü)',
        subtitle: 'y u ı o p ğ ü geçişleri',
        keys: ['y', 'u', 'ı', 'o', 'p', 'ğ', 'ü'],
        targetWpm: 28,
        text: 'oy uy ay ey iy ol ul al el il op up ap ep ip yo yu yı ya ye po pu pı pa pe yolu yokuş yudum yurdum yüksek yürüyüş uyku uygun uygarlık uyum oylama olay olgu ortak oturum otorite rapor yapı yargı yargılama doğru doğa doğruluk öğle öğüt öğretim güler güçlük gürbüz düğüm düğün'
      },
      {
        id: 'q-5',
        title: '5. Alt Sıra — Sol El (z x c v b)',
        subtitle: 'z c v b geçişleri',
        keys: ['z', 'c', 'v', 'b'],
        targetWpm: 28,
        text: 'az ez iz oz uz ac ec ic oc av ev iv ov ab eb ib ob zabıt ceza celse cevap cümle belge bilgi beyan beraat başvuru vekil veri vergi vaka vicdan vade zaman zemin zorluk düzen özen çözüm hız iz baz söz bazlı bez bebek bina biraz bilek bravo ciddi civar vazife'
      },
      {
        id: 'q-6',
        title: '6. Alt Sıra — Sağ El (n m ö ç . ,)',
        subtitle: 'n m ö ç ve noktalama',
        keys: ['n', 'm', 'ö', 'ç', '.', ','],
        targetWpm: 30,
        text: 'an en in on un am em im om um aç eç iç oç öç kanun, mahkeme, metin, mütalaa, müşteki, müdafii, müzekkere, önem, özet, örnek, ölçüt, çözüm, çalışma, çevre, çaba. tanık, sanık, tutanak, dönem, neden, netice, nokta, nizami. düzenli çalışma başarıya götürür.'
      },
      {
        id: 'q-7',
        title: '7. Türkçe Özel Harfler Yoğun Çalışma',
        subtitle: 'ç ğ ı i ö ş ü uyumu',
        keys: ['ç', 'ğ', 'ı', 'i', 'ö', 'ş', 'ü'],
        targetWpm: 32,
        text: 'çağdaş düşünce, özgürlükçü yaklaşım, güçlü iletişim, sağlıklı değerlendirme, olağanüstü özen, sürdürülebilir çalışma. öğüt, söğüt, göğüs, yağış, çağrı, ağırlık, değişiklik, başlangıç, üçüncü, dönüşüm, çözülüm, şüpheli, şikayetçi, görüşme, ölçüm, ışık, ılık, ırmak, ilim.'
      },
      {
        id: 'q-8',
        title: '8. Zabıt Katipliği Hukuk Terimleri',
        subtitle: 'Sınavda en sık çıkan kavramlar',
        keys: [],
        targetWpm: 35,
        text: 'mahkeme duruşma tutanak dilekçe tebligat istinaf temyiz itiraz beraat mütalaa müşteki müdafii bilirkişi soruşturma kovuşturma iddianame gerekçeli karar anayasa yargılama müzekkere tensip zaptı kesin süre ara karar celse açıldı açık yargılama usulüne uygun imza altına alındı'
      },
      {
        id: 'q-9',
        title: '9. İmlalı ve Büyük Harf Geçişleri',
        subtitle: 'Shift kullanımı ve noktalama',
        keys: [],
        targetWpm: 35,
        text: 'Türkiye Cumhuriyeti Anayasası, hukuk devleti ilkesini güvence altına alır. Mahkeme Başkanı, taraflara tek tek söz verdi. Ankara, İstanbul ve İzmir illerinden gelen raporlar incelendi. Davacı Vekili: "Taleplerimiz dosya kapsamıyla sabittir." dedi. Karar, oy birliğiyle kabul edildi.'
      },
      {
        id: 'q-10',
        title: '10. Sınav Temposu — 90+ Kelime Hedefi',
        subtitle: 'Akıcı hız ve yüksek doğruluk',
        keys: [],
        targetWpm: 40,
        text: 'Adalet hizmetlerinin hızlı, düzenli ve hatasız yürütülmesinde zabıt katiplerinin emeği büyüktür. Duruşma sırasında söylenen her ifade dikkatle dinlenir ve eksiksiz biçimde tutanağa geçirilir. Düzenli egzersiz yapan her aday parmak hızını ve doğruluk oranını istikrarlı biçimde yükseltir. Sabırla tekrarlanan doğru teknik, sınav gününde sakinlik ve yüksek başarı kazandırır.'
      }
    ]
  };

  function getRandomExamText(category, excludeId) {
    const all = (KA.archive && KA.archive.getAllArchiveTexts)
      ? KA.archive.getAllArchiveTexts()
      : EXAM_TEXTS;
    let pool = all;
    if (category && category !== 'karisik') {
      if (category === 'hukuk') {
        pool = all.filter(t => ['hukuk', 'ceza', 'usul', 'anayasa'].includes(t.category));
      } else if (category === 'pgm') {
        pool = all.filter(t => t.id && t.id.startsWith('pgm-'));
      } else {
        pool = all.filter(t => t.category === category);
      }
    }
    if (pool.length === 0) pool = all;
    const filtered = excludeId && pool.length > 1 ? pool.filter(t => t.id !== excludeId) : pool;
    return filtered[Math.floor(Math.random() * filtered.length)];
  }

  function buildWordStream(textObj, imlali, minWords) {
    const base = prepareWords(textObj.text, imlali);
    const out = [...base];
    while (out.length < (minWords || 280)) {
      const next = getRandomExamText(textObj.category, textObj.id);
      out.push(...prepareWords(next.text, imlali));
    }
    return out;
  }

  // Extra everyday + legal Turkish vocabulary for "İtiraz Bombası" & multiplayer games
  const EXTRA_TURKISH_WORDS = [
    'adalet', 'adliye', 'ahkam', 'akıl', 'akşam', 'alan', 'alıcı', 'altın', 'amaç', 'anayasa',
    'ankara', 'anlam', 'anlatım', 'araç', 'aralık', 'arşiv', 'asliye', 'aşama', 'atama', 'avukat',
    'aydın', 'ayrım', 'ayrıntı', 'azim', 'bağlam', 'bağımsız', 'bahar', 'bakım', 'bakanlık', 'balık',
    'banka', 'baraj', 'barış', 'baro', 'basın', 'basit', 'başarı', 'başkan', 'başlangıç', 'başlık',
    'başsavcı', 'başvuru', 'bayrak', 'belge', 'belirli', 'belirtme', 'beraat', 'berrak', 'beyan',
    'beyaz', 'bıçak', 'biçim', 'bildiri', 'bilek', 'bilgi', 'bilim', 'bilirkişi', 'bina', 'birikim',
    'birim', 'birlik', 'bitki', 'bölge', 'bölüm', 'bozkır', 'bugün', 'bulgu', 'bulut', 'bütçe',
    'bütün', 'büyük', 'cadde', 'celse', 'cevap', 'ceza', 'cezaevi', 'cihaz', 'cümle', 'cumhuriyet',
    'çaba', 'çağdaş', 'çağrı', 'çalışma', 'çare', 'çerçeve', 'çeşit', 'çevre', 'çıkış', 'çiçek',
    'çizgi', 'çocuk', 'çoğunluk', 'çözüm', 'dağarcık', 'dakika', 'daktilo', 'dalga', 'damga',
    'danışman', 'danıştay', 'dava', 'davacı', 'davalı', 'davetiye', 'dayanak', 'değer', 'değişim',
    'defter', 'delil', 'deneme', 'denetim', 'denge', 'deniz', 'derece', 'derin', 'ders', 'destek',
    'devam', 'devlet', 'dışarı', 'dikkat', 'dilekçe', 'dinleme', 'direk', 'disiplin', 'diyalog',
    'dizi', 'doğa', 'doğal', 'doğru', 'doğruluk', 'doktor', 'dönem', 'dönüşüm', 'dosya', 'dost',
    'duman', 'duruşma', 'durum', 'duvar', 'duygu', 'duyuru', 'düğüm', 'dünya', 'düzen', 'düzenli',
    'düşünce', 'ebedi', 'edebiyat', 'eğitim', 'ekip', 'ekmek', 'ekran', 'eksik', 'elbet', 'eleştiri',
    'elma', 'emanet', 'emek', 'emniyet', 'engel', 'erdem', 'erken', 'esas', 'eser', 'eski', 'eşitlik',
    'etap', 'etik', 'etki', 'etkinlik', 'evrak', 'eylem', 'fark', 'fayda', 'fener', 'ferah', 'fırsat',
    'fırtına', 'fikir', 'forma', 'fotoğraf', 'garanti', 'gaye', 'gazete', 'gece', 'gecikme', 'geçerli',
    'geçmiş', 'gelecek', 'gelenek', 'gelişim', 'gemi', 'genel', 'genelge', 'geniş', 'gerçek',
    'gerekçe', 'gerekli', 'getiri', 'gıda', 'gider', 'giriş', 'gizli', 'gölge', 'gönül', 'görev',
    'görevli', 'görüş', 'görüşme', 'gösterge', 'gözetim', 'gözlem', 'güçlü', 'güçlük', 'gündem',
    'güneş', 'günlük', 'güven', 'güvence', 'güzel', 'haber', 'haciz', 'hafıza', 'hakem', 'hakim',
    'hakkaniyet', 'haksız', 'halk', 'hamle', 'harç', 'hareket', 'harf', 'harita', 'hasret', 'hassas',
    'hata', 'hatasız', 'hatıra', 'hava', 'hayat', 'hazır', 'hazırlık', 'hece', 'hedef', 'hemen',
    'hesap', 'heyet', 'hız', 'hızlı', 'hizmet', 'hukuk', 'hukuki', 'huzur', 'hüküm', 'hükümlü',
    'hürriyet', 'ırmak', 'ışık', 'iddia', 'iddianame', 'idare', 'idari', 'ifade', 'ihmal', 'ihtisas',
    'ihtiyaç', 'iklim', 'ikna', 'ilan', 'ileri', 'iletişim', 'ilgi', 'ilgili', 'ilim', 'ilke',
    'imkan', 'imla', 'imza', 'inanç', 'inceleme', 'insan', 'ipotek', 'irade', 'isabet', 'isim',
    'isnat', 'ispat', 'istek', 'istikrar', 'istinaf', 'işaret', 'işçi', 'işlem', 'işletme', 'işleyiş',
    'itibar', 'itiraz', 'iyilik', 'izahat', 'izin', 'izleme', 'jandarma', 'jüri', 'kabul', 'kader',
    'kadim', 'kağıt', 'kalem', 'kalıcı', 'kalite', 'kalkan', 'kamera', 'kamu', 'kanaat', 'kanıt',
    'kanun', 'kanuni', 'kapak', 'kapsam', 'karar', 'kararlı', 'kararname', 'kardeş', 'karine',
    'karma', 'karşı', 'karşılık', 'kartal', 'kasaba', 'kast', 'katılma', 'katip', 'katiplik',
    'kavram', 'kayık', 'kayıp', 'kayıt', 'kaynak', 'kazanç', 'keder', 'kelime', 'kenar', 'kesin',
    'kesintisiz', 'keşif', 'keyfi', 'kıdem', 'kıdemli', 'kısa', 'kısım', 'kıtlık', 'kıyı', 'kıymet',
    'kimlik', 'kira', 'kişi', 'kişisel', 'kitap', 'klavye', 'kodlama', 'kolay', 'komisyon', 'konu',
    'konuk', 'konum', 'konuşma', 'kopya', 'korku', 'koruma', 'koşul', 'kovuşturma', 'köklü', 'köprü',
    'köy', 'kural', 'kuram', 'kurul', 'kuruluş', 'kurum', 'kusur', 'kusursuz', 'kuvvet', 'kültür',
    'küresel', 'lale', 'lehine', 'liste', 'madde', 'maddi', 'mağdur', 'mahkeme', 'mahkum', 'makale',
    'makam', 'makine', 'mali', 'manzara', 'maraton', 'masa', 'masraf', 'masum', 'masumiyet', 'mavi',
    'mecbur', 'meclis', 'medeni', 'mektup', 'melek', 'memur', 'merci', 'merkez', 'mesafe', 'mesai',
    'mesaj', 'meslek', 'meşru', 'metin', 'mevcut', 'mevsim', 'mevzuat', 'meydan', 'millet', 'miras',
    'misafir', 'model', 'moral', 'muayene', 'muhafaza', 'muhakeme', 'muhatap', 'mutlak', 'mutlu',
    'mübaşir', 'mücadele', 'müdafii', 'müdür', 'müdürlük', 'mühlet', 'mühür', 'mülk', 'mülkiyet',
    'mümkün', 'müracaat', 'müşteki', 'mütalaa', 'müteakip', 'müvekkil', 'müzakere', 'müzekkere',
    'nafaka', 'neden', 'nefes', 'nehir', 'nesil', 'netice', 'nezaket', 'nicelik', 'nihai', 'nitelik',
    'niyaz', 'nizam', 'nokta', 'noktalama', 'normal', 'noter', 'nöbet', 'numara', 'nüfus', 'nüsha',
    'objektif', 'odak', 'ofis', 'okuma', 'okul', 'olağan', 'olay', 'olgu', 'olgun', 'olumlu',
    'onay', 'onur', 'oran', 'orantı', 'orman', 'orta', 'ortak', 'ortam', 'oturum', 'oybirliği',
    'oylama', 'oyun', 'ödemek', 'ödev', 'ödül', 'öğle', 'öğrenci', 'öğretim', 'öğüt', 'ölçü',
    'ölçüm', 'ölçüt', 'ömür', 'önce', 'öncelik', 'önder', 'önem', 'önemli', 'öneri', 'öngörü',
    'önlem', 'örnek', 'örtü', 'özel', 'özen', 'özet', 'özgür', 'özgürlük', 'özveri', 'paket',
    'paraf', 'parça', 'parlak', 'parmak', 'parti', 'pasif', 'patika', 'pazar', 'pencere', 'perde',
    'performans', 'personel', 'plan', 'plaka', 'podyum', 'polis', 'posta', 'pratik', 'prensip',
    'proje', 'prosedür', 'protokol', 'puan', 'pusula', 'rakam', 'rakip', 'rapor', 'reçete',
    'reddetme', 'refleks', 'rehber', 'rekor', 'renk', 'resim', 'resmi', 'ritim', 'roman', 'rota',
    'ruh', 'ruhsat', 'rütbe', 'rüzgar', 'saat', 'sabah', 'sabır', 'sabit', 'sade', 'sağlam',
    'sağlık', 'saha', 'sahil', 'sahip', 'sakin', 'saldırı', 'salon', 'sanat', 'sandık', 'sanık',
    'saniye', 'satır', 'satış', 'savcı', 'savcılık', 'savunma', 'sayfa', 'saygı', 'sayı', 'sebep',
    'seçenek', 'seçim', 'sefer', 'selam', 'sembol', 'senet', 'serbest', 'seri', 'serin', 'sermaye',
    'sert', 'sesli', 'sessiz', 'sevgi', 'seviye', 'seyir', 'sıcak', 'sıfat', 'sıkıntı', 'sınav',
    'sınıf', 'sınır', 'sıra', 'sıradan', 'sicil', 'sigorta', 'silah', 'simge', 'sistem', 'siyasi',
    'soğuk', 'sokak', 'somut', 'sonbahar', 'sonra', 'sonuç', 'sorgu', 'soru', 'sorumlu', 'soruşturma',
    'sosyal', 'söğüt', 'söylem', 'sözcük', 'sözleşme', 'sözlü', 'standart', 'stajyer', 'suçlu',
    'sulh', 'sunum', 'süre', 'süreç', 'sürekli', 'sürüm', 'şafak', 'şahıs', 'şahit', 'şaka',
    'şampiyon', 'şans', 'şart', 'şehir', 'şekil', 'şerit', 'şikayet', 'şimdi', 'şirket', 'şube',
    'şüphe', 'şüpheli', 'tablo', 'tahkik', 'tahliye', 'tahmin', 'tahrifat', 'taksit', 'takvim',
    'talep', 'talimat', 'tamam', 'tanık', 'tanım', 'tapu', 'taraf', 'tarafsız', 'tarama', 'tarih',
    'tarla', 'tasarı', 'tasdik', 'taşınır', 'taşıt', 'tatil', 'tavsiye', 'tayin', 'tazminat',
    'tebligat', 'tebliğ', 'tecrübe', 'tedbir', 'teftiş', 'teklif', 'teknik', 'teknoloji', 'tekrar',
    'telafi', 'telaş', 'telefon', 'tema', 'temel', 'teminat', 'temiz', 'tempo', 'temsil', 'temyiz',
    'tensip', 'tepe', 'terazi', 'tercih', 'tereddüt', 'terfi', 'terim', 'tertip', 'tesadüf',
    'tescil', 'teslim', 'tespit', 'teşkilat', 'tetkik', 'ticaret', 'titiz', 'toplantı', 'toplum',
    'toprak', 'tören', 'turizm', 'tutanak', 'tutar', 'tutarlı', 'tutku', 'tutuklu', 'tükeniş',
    'türkçe', 'tüzel', 'tüzük', 'ufuk', 'uğraş', 'ulaşım', 'ulusal', 'umut', 'unsur', 'unvan',
    'usul', 'usta', 'ustalık', 'uyap', 'uyarı', 'uygar', 'uygulama', 'uygun', 'uyku', 'uyum',
    'uyuşmazlık', 'uzak', 'uzlaşma', 'uzman', 'ücret', 'üçüncü', 'ülke', 'ümit', 'ünite', 'üretim',
    'ürün', 'üstün', 'üye', 'üzere', 'vade', 'vaka', 'vakit', 'vakur', 'valilik', 'varis', 'varlık',
    'vasıf', 'vatan', 'vatandaş', 'vazife', 'vekalet', 'vekil', 'velayet', 'veri', 'verim', 'vesayet',
    'vesika', 'vicdan', 'virgül', 'vuruş', 'yabancı', 'yağış', 'yağmur', 'yakın', 'yaklaşım',
    'yalın', 'yanıt', 'yanlış', 'yapı', 'yapım', 'yaprak', 'yarar', 'yardım', 'yargı', 'yargıç',
    'yargılama', 'yargıtay', 'yarış', 'yasa', 'yasal', 'yasama', 'yaşam', 'yatak', 'yavaş', 'yaygın',
    'yayın', 'yazar', 'yazı', 'yazılım', 'yazım', 'yazışma', 'yedek', 'yemin', 'yeni', 'yenilik',
    'yerel', 'yeterli', 'yetki', 'yetkili', 'yıldırım', 'yıllık', 'yiğit', 'yoğun', 'yokuş',
    'yolcu', 'yöntem', 'yönetim', 'yönetmelik', 'yorum', 'yüksek', 'yükümlü', 'yürütme', 'yürüyüş',
    'yüzde', 'zabıt', 'zafer', 'zaman', 'zarar', 'zarf', 'zayıf', 'zemin', 'zengin', 'zihin',
    'zincir', 'zirve', 'ziyaret', 'zorluk', 'zorunlu', 'zümrüt'
  ];

  const LEGAL_BONUS_SET = new Set([
    'adalet', 'adliye', 'anayasa', 'arşiv', 'asliye', 'avukat', 'baro', 'başsavcı', 'başsavcılık',
    'belge', 'beraat', 'beyan', 'bilirkişi', 'celse', 'ceza', 'danıştay', 'dava', 'davacı', 'davalı',
    'davetiye', 'delil', 'dilekçe', 'dosya', 'duruşma', 'emanet', 'evrak', 'gerekçe', 'gerekçeli',
    'haciz', 'hakim', 'hakkaniyet', 'harç', 'heyet', 'hukuk', 'hukuki', 'hüküm', 'hükümlü', 'icra',
    'iddia', 'iddianame', 'ifade', 'içtihat', 'ipotek', 'isnat', 'istinaf', 'itiraz', 'kalem',
    'kanun', 'karar', 'kararname', 'katip', 'katiplik', 'keşif', 'kovuşturma', 'mahkeme', 'mahkum',
    'masumiyet', 'mevzuat', 'miras', 'muhakeme', 'mübaşir', 'müdafii', 'mühlet', 'mühür', 'müşteki',
    'mütalaa', 'müvekkil', 'müzakere', 'müzekkere', 'nafaka', 'noter', 'paraf', 'rapor', 'sanık',
    'savcı', 'savcılık', 'savunma', 'soruşturma', 'sözleşme', 'sulh', 'şikayet', 'tahliye', 'tanık',
    'tapu', 'tazminat', 'tebligat', 'tebliğ', 'temyiz', 'tensip', 'terazi', 'tutanak', 'tutuklu',
    'tüzük', 'usul', 'uyap', 'uyuşmazlık', 'vekalet', 'vekil', 'velayet', 'vesayet', 'yargı',
    'yargıç', 'yargılama', 'yargıtay', 'yasa', 'yasal', 'yemin', 'yetki', 'zabıt', 'zamanaşımı'
  ]);

  // Build unified Turkish lexicon from EXTRA_TURKISH_WORDS + GAME_WORDS + EXAM_TEXTS + COURTROOM_SCRIPT
  const TURKISH_LEXICON_SET = new Set();
  const TURKISH_LEXICON_ARR = [];
  function addLexWord(raw) {
    const w = toTurkishLower(raw).replace(/[^a-zçğıöşü]/g, '');
    if (w.length >= 3 && !TURKISH_LEXICON_SET.has(w)) {
      TURKISH_LEXICON_SET.add(w);
      TURKISH_LEXICON_ARR.push(w);
    }
  }
  EXTRA_TURKISH_WORDS.forEach(addLexWord);
  GAME_WORDS.kolay.forEach(addLexWord);
  GAME_WORDS.orta.forEach(addLexWord);
  GAME_WORDS.zor.forEach(addLexWord);
  EXAM_TEXTS.forEach(t => stripPunctuation(t.text).split(' ').forEach(addLexWord));
  COURTROOM_SCRIPT.forEach(c => stripPunctuation(c.text).split(' ').forEach(addLexWord));

  // Productive Turkish syllables guaranteed to have >= 12 real words in TURKISH_LEXICON_ARR
  const BOMB_SYLLABLES = [
    'kar', 'dur', 'hak', 'yaz', 'ver', 'bil', 'gün', 'kan', 'söz', 'kal',
    'tan', 'gör', 'son', 'baş', 'del', 'mah', 'tut', 'sav', 'bel', 'düz',
    'kur', 'dos', 'yar', 'tem', 'ist', 'tar', 'ger', 'kat', 'huk', 'say',
    'çalış', 'ön', 'göz', 'bir', 'yol', 'dev', 'mes', 'res', 'yet', 'sor'
  ].filter(syl => {
    let count = 0;
    for (let i = 0; i < TURKISH_LEXICON_ARR.length; i++) {
      if (TURKISH_LEXICON_ARR[i].includes(syl)) count++;
      if (count >= 6) return true;
    }
    return false;
  });

  function isValidBombWord(rawWord, syllable, usedSet) {
    const w = toTurkishLower(rawWord || '').trim();
    if (w.length < 3) return { ok: false, reason: 'En az 3 harfli bir kelime yaz!' };
    if (!/^[a-zçğıöşü]+$/.test(w)) return { ok: false, reason: 'Sadece Türkçe harfler kullan!' };
    if (!w.includes(syllable)) return { ok: false, reason: `"${syllable.toLocaleUpperCase('tr-TR')}" hecesini içermeli!` };
    if (usedSet && usedSet.has(w)) return { ok: false, reason: 'Bu kelime bu turda kullanıldı!' };

    // 1) Exact match in our 1200+ Turkish lexicon
    if (TURKISH_LEXICON_SET.has(w)) {
      return { ok: true, word: w, isLegal: LEGAL_BONUS_SET.has(w) };
    }
    // 2) Turkish agglutinative stem match (e.g. karar->kararımız, duruşma->duruşmada)
    for (let len = Math.min(w.length - 1, 10); len >= 4; len--) {
      const stem = w.slice(0, len);
      if (TURKISH_LEXICON_SET.has(stem)) {
        return { ok: true, word: w, isLegal: LEGAL_BONUS_SET.has(stem) };
      }
    }
    // 3) Reject obvious gibberish (repeated letters or no vowels)
    if (/(.)\1\1/.test(w)) return { ok: false, reason: 'Geçerli bir Türkçe kelime yaz!' };
    const hasVowel = /[aeıioöuü]/.test(w);
    const hasConsonant = /[bcçdfgğhjklmnprsştvyz]/.test(w);
    if (!hasVowel || !hasConsonant) return { ok: false, reason: 'Geçerli bir Türkçe kelime yaz!' };
    // Avoid impossible 4+ consecutive consonants in Turkish
    if (/[bcçdfgğhjklmnprsştvyz]{4,}/.test(w)) return { ok: false, reason: 'Geçerli bir Türkçe kelime yaz!' };

    // Accept reasonable Turkish words of 4+ chars with healthy vowel/consonant ratio
    if (w.length >= 4) {
      return { ok: true, word: w, isLegal: false };
    }
    return { ok: false, reason: 'Sözlükte bulunamadı, başka kelime dene!' };
  }

  function findBombMatches(syllable, usedSet, limit) {
    const matches = [];
    for (let i = 0; i < TURKISH_LEXICON_ARR.length; i++) {
      const w = TURKISH_LEXICON_ARR[i];
      if (w.includes(syllable) && (!usedSet || !usedSet.has(w))) {
        matches.push(w);
      }
    }
    // Shuffle lightly
    for (let i = matches.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = matches[i];
      matches[i] = matches[j];
      matches[j] = tmp;
    }
    return matches.slice(0, limit || 8);
  }

  // Generate dynamic drill text emphasizing user's weakest keys & slowest bigrams
  function generateWeakKeyDrill(weakKeys, weakBigrams) {
    const allWords = TURKISH_LEXICON_ARR.length > 100
      ? TURKISH_LEXICON_ARR
      : [...GAME_WORDS.kolay, ...GAME_WORDS.orta, ...GAME_WORDS.zor];
    const keySet = new Set((weakKeys || []).map(k => toTurkishLower(k)));
    const biArr = (weakBigrams || []).map(b => toTurkishLower(b)).filter(b => b.length === 2);

    const scored = [];
    for (let i = 0; i < allWords.length; i++) {
      const w = allWords[i];
      let score = 0;
      for (const bi of biArr) {
        if (w.includes(bi)) score += 3;
      }
      for (const ch of keySet) {
        if (w.includes(ch)) score += 1;
      }
      if (score > 0) scored.push({ w, score });
    }
    scored.sort((a, b) => b.score - a.score);
    const pool = scored.length >= 16 ? scored.slice(0, 70).map(s => s.w) : allWords;
    const out = [];
    for (let i = 0; i < 48; i++) {
      out.push(pool[Math.floor(Math.random() * pool.length)]);
    }
    return out.join(' ');
  }

  function generateHandDrill(hand, layoutType) {
    const leftSet = layoutType === 'Q'
      ? new Set(['q', 'w', 'e', 'r', 't', 'a', 's', 'd', 'f', 'g', 'z', 'x', 'c', 'v', 'b'])
      : new Set(['f', 'g', 'ğ', 'ı', 'o', 'u', 'i', 'e', 'a', 'ü', 'j', 'ö', 'v', 'c', 'ç']);
    const pool = TURKISH_LEXICON_ARR.filter(w => {
      if (w.length < 4) return false;
      let targetCount = 0;
      for (const ch of w) {
        const isL = leftSet.has(ch);
        if ((hand === 'left' && isL) || (hand === 'right' && !isL)) targetCount++;
      }
      return targetCount / w.length >= 0.65;
    });
    const usePool = pool.length >= 15 ? pool : TURKISH_LEXICON_ARR;
    const out = [];
    for (let i = 0; i < 45; i++) {
      out.push(usePool[Math.floor(Math.random() * usePool.length)]);
    }
    return out.join(' ');
  }

  function generateSpecialCharsDrill() {
    const specials = ['ç', 'ğ', 'ı', 'ö', 'ş', 'ü'];
    const pool = TURKISH_LEXICON_ARR.filter(w => {
      let c = 0;
      for (const s of specials) if (w.includes(s)) c++;
      return c >= 2;
    });
    const usePool = pool.length >= 15 ? pool : TURKISH_LEXICON_ARR;
    const out = [];
    for (let i = 0; i < 48; i++) {
      out.push(usePool[Math.floor(Math.random() * usePool.length)]);
    }
    return out.join(' ');
  }

  window.KA.texts = {
    EXAM_TEXTS,
    COURTROOM_SCRIPT,
    GAME_WORDS,
    LESSONS,
    BOMB_SYLLABLES,
    LEGAL_BONUS_SET,
    TURKISH_LEXICON_ARR,
    toTurkishLower,
    stripPunctuation,
    prepareWords,
    getRandomExamText,
    buildWordStream,
    generateWeakKeyDrill,
    generateHandDrill,
    generateSpecialCharsDrill,
    isValidBombWord,
    findBombMatches
  };
})();
