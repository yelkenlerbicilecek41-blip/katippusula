(function () {
  window.KA = window.KA || {};

  // 50 Additional Exam-Grade Original Turkish Texts (brings total archive to 100+ texts)
  const EXTRA_ARCHIVE = [
    // === CEZA HUKUKU & CMK (10 METİN: PGM-31..40) ===
    {
      id: 'pgm-31', code: 'PGM-31', era: 'Ceza Hukuku', category: 'ceza', difficulty: 'orta',
      title: 'Cezalandırmada Orantılılık ve Bireyselleştirme',
      text: 'Ceza yargılamasında verilecek yaptırımın işlenen fiilin ağırlığı ve failin kusuruyla dengeli olması adalet duygusunun temel koşuludur. Hakim cezayı belirlerken kanuni alt ve üst sınırlar arasında somut olayın bütün özelliklerini titizlikle değerlendirir. Suçun işlendiği yer, zaman, failin güttüğü amaç ve ortaya çıkan zararın boyutu bireyselleştirme sürecinde doğrudan etkili olur. Keyfi uygulamalardan kaçınılarak gerekçeli biçimde kurulan kararlar hem toplumsal güveni güçlendirir hem de kanun yolu denetimini sağlıklı kılar. Orantılılık ilkesi yalnızca hapis cezalarında değil adli para cezası ve güvenlik tedbirlerinin takdirinde de her aşamada gözetilir.'
    },
    {
      id: 'pgm-32', code: 'PGM-32', era: 'Ceza Hukuku', category: 'ceza', difficulty: 'orta',
      title: 'Suçun Nitelikli Halleri ve Zincirleme Suç',
      text: 'Bir suçun belirli araçlarla, birden fazla kişiyle veya kamu görevinin sağladığı nüfuz kötüye kullanılarak işlenmesi halinde kanun koyucu daha ağır yaptırım öngörür. Bir suç işleme kararının icrası kapsamında değişik zamanlarda aynı kişiye karşı aynı suçun birden fazla işlenmesi ise zincirleme suç olarak adlandırılır. Bu durumda fail hakkında tek bir cezaya hükmedilerek belirli oranlarda artırım uygulanır. Hakim her eylemin tarihini, mağdurun kimliğini ve olaylar arasındaki zaman aralığını ayrı ayrı inceleyerek kararını tutanağa bağlar. Böylece fiil sayısı ile yaptırım ağırlığı arasında hakkaniyetli bir denge kurulmuş olur.'
    },
    {
      id: 'pgm-33', code: 'PGM-33', era: 'Ceza Hukuku', category: 'ceza', difficulty: 'zor',
      title: 'Etkin Pişmanlık ve Zararın Giderilmesi',
      text: 'Bazı suç tiplerinde failin fiili tamamladıktan sonra duyduğu pişmanlık doğrultusunda mağdurun uğradığı zararı tamamen veya kısmen gidermesi cezada önemli indirim sağlayabilir. Özellikle malvarlığına karşı işlenen suçlarda iade veya tazmin koşulunun soruşturma ya da kovuşturma evresinde gerçekleşmesi indirim oranını doğrudan etkiler. Etkin pişmanlık hükümlerinin uygulanabilmesi için zararın giderilmesinin failin kendi özgür iradesiyle yapılması ve mağdurun uğradığı maddi kaybın belgelendirilmesi aranır. Mahkeme kalemi ödeme makbuzlarını ve taraf beyanlarını eksiksiz biçimde dosyaya ekleyerek karar sürecinin şeffaflığını sağlar.'
    },
    {
      id: 'pgm-34', code: 'PGM-34', era: 'Ceza Hukuku', category: 'ceza', difficulty: 'orta',
      title: 'Şikayete Bağlı Suçlar ve Uzlaştırma Süreci',
      text: 'Kanun koyucu bazı suçların soruşturulması ve kovuşturulmasını mağdurun şikayetçi olması şartına bağlamıştır. Şikayet hakkı kural olarak fiilin ve failin öğrenildiği tarihten itibaren altı ay içinde kullanılmalıdır. Ayrıca uzlaştırma kapsamındaki dosyalarda cumhuriyet başsavcılığı bünyesindeki uzlaştırma bürosu devreye girerek taraflar arasında dostane bir çözüm aranmasını sağlar. Tarafsız uzlaştırmacı eşliğinde yürütülen görüşmelerde tarafların gönüllü anlaşmaya varması halinde dosya yargılamaya gerek kalmadan kapatılır. Bu yöntem hem yargının iş yükünü azaltır hem de toplumsal barışın hızla onarılmasına katkı sunar.'
    },
    {
      id: 'pgm-35', code: 'PGM-35', era: 'Ceza Hukuku', category: 'ceza', difficulty: 'orta',
      title: 'Hükmün Açıklanmasının Geri Bırakılması',
      text: 'Yargılama sonucunda belirlenen cezanın belirli sınırlar altında kalması ve sanığın yeniden suç işlemeyeceği yönünde mahkemede olumlu kanaat oluşması halinde hükmün açıklanmasının geri bırakılmasına karar verilebilir. Bu kararın uygulanması ile sanık belirli bir denetim süresine tabi tutulur ve bu süre boyunca kasıtlı yeni bir suç işlememesi beklenir. Denetim süresi yükümlülüklere uygun biçimde tamamlandığında açıklanması geri bırakılan hüküm ortadan kaldırılarak davanın düşmesine karar verilir. İtiraz yolları ve tebligat süreleri tutanakta açıkça gösterilerek tarafların hak kaybına uğraması önlenir.'
    },
    {
      id: 'pgm-36', code: 'PGM-36', era: 'Ceza Hukuku', category: 'ceza', difficulty: 'zor',
      title: 'Özel Hayatın Gizliliği ve Haberleşme Hürriyeti',
      text: 'Kişilerin özel yaşamına ait bilgi, görüntü ve yazışmaların rızaları dışında kaydedilmesi veya yayılması hukuk düzenince ağır biçimde yaptırıma bağlanmıştır. Anayasa ile güvence altına alınan haberleşme hürriyeti yalnızca hakim kararıyla veya kanunda öngörülen acil hallerde yetkili merciin yazılı emriyle sınırlandırılabilir. Dijital iletişim araçlarının yaygınlaşmasıyla birlikte elektronik delillerin hukuka uygun yöntemlerle elde edilmesi daha da büyük önem kazanmıştır. Yargı organları elde edilen her dijital kaydın kaynağını, bütünlüğünü ve zaman damgasını titizlikle inceleyerek hükme esas alıp almayacağına karar verir.'
    },
    {
      id: 'pgm-37', code: 'PGM-37', era: 'Ceza Hukuku', category: 'ceza', difficulty: 'orta',
      title: 'Kamu Güvenine Karşı Suçlar ve Belgede Sahtecilik',
      text: 'Resmi ve özel belgeler toplumsal hayatta ticari ve hukuki ilişkilerin güven temelini oluşturur. Bir belgenin gerçeğe aykırı olarak düzenlenmesi, değiştirilmesi veya sahte olduğunun bilinerek kullanılması kamu güvenini doğrudan zedeler. Mahkemeler sahtecilik iddiası bulunan belgeleri kriminal laboratuvarlara veya adli tıp uzmanlarına göndererek yazı, imza ve baskı incelemesi yaptırır. Hazırlanan teknik raporlarda belgenin aldatma kabiliyetine sahip olup olmadığı ayrıntılı biçimde değerlendirilir. Duruşma sırasında orijinal belge güvenli kasada muhafaza edilerek yalnızca onaylı örnekleri dosya içine alınır.'
    },
    {
      id: 'pgm-38', code: 'PGM-38', era: 'Ceza Hukuku', category: 'ceza', difficulty: 'orta',
      title: 'Adliyeye Karşı Suçlar ve Yalan Tanıklık',
      text: 'Yargılamanın maddi gerçeğe ulaşabilmesi tanıkların ve bilirkişilerin doğruyu eksiksiz söylemesine bağlıdır. Mahkeme huzurunda yemin ederek gerçeğe aykırı beyanda bulunan kimse yalan tanıklık suçunu işlemiş olur ve adaletin tecellisini doğrudan engeller. Benzer şekilde işlenmediğini bildiği bir suçu yetkili makamlara ihbar etmek veya masum bir kişiye suç isnat etmek iftira niteliği taşır. Yargı makamları bu tür beyanları tutanaklarla tespit ederek gerekli soruşturmanın başlatılmasını sağlar. Doğru bilgiye dayalı yargılama hukuk devletinin vazgeçilmez güvencesidir.'
    },
    {
      id: 'pgm-39', code: 'PGM-39', era: 'Ceza Hukuku', category: 'ceza', difficulty: 'zor',
      title: 'Bilişim Sistemlerine Girme ve Verileri Bozma',
      text: 'Teknolojinin hızla gelişmesiyle birlikte bilgisayar ağları, veri tabanları ve elektronik hesaplara yönelik hukuka aykırı müdahaleler önemli bir suç alanı haline gelmiştir. Yetkisi olmaksızın bir bilişim sisteminin bütününe veya bir kısmına girmek, sistemdeki verileri silmek, değiştirmek ya da erişilmez kılmak ağır yaptırımlarla karşılanır. Soruşturma evresinde siber suçlarla mücadele birimleri tarafından dijital materyallerin adli kopyaları alınarak hash değerleri kayıt altına alınır. Böylece orijinal verilerin bozulması önlenerek yargılama aşamasında güvenilir ve denetlenebilir delil sunulmuş olur.'
    },
    {
      id: 'pgm-40', code: 'PGM-40', era: 'Ceza Hukuku', category: 'ceza', difficulty: 'orta',
      title: 'Dava ve Ceza Zamanaşımı Kavramları',
      text: 'Ceza hukukunda belirli bir sürenin geçmesiyle devletin yargılama yapma veya verilen cezayı infaz etme yetkisinin sona ermesi zamanaşımı kurumuyla düzenlenir. Dava zamanaşımı suçun işlendiği tarihten itibaren işlemeye başlar ve suç için öngörülen cezanın üst sınırına göre farklı sürelerde dolar. Kesici ve durdurucu sebeplerin varlığı halinde bu sürelerin hesabı kanundaki özel kurallara göre yeniden yapılır. Mahkeme kalemleri ve infaz büroları dosyadaki tarihleri düzenli biçimde kontrol ederek zamanaşımı riski bulunan dosyaları öncelikli olarak takip eder.'
    },

    // === HUKUK & HMK / MEDENİ (10 METİN: PGM-41..50) ===
    {
      id: 'pgm-41', code: 'PGM-41', era: 'Muhakeme & Usul', category: 'usul', difficulty: 'orta',
      title: 'Dilekçeler Aşaması ve İddianın Genişletilmesi Yasağı',
      text: 'Hukuk yargılaması davacının mahkemeye sunduğu dava dilekçesi ile başlar ve bu dilekçenin davalıya tebliğ edilmesiyle dilekçeler aşaması ilerler. Davalı yasal süresi içinde cevap dilekçesi vererek iddia edilen vakıalara karşı savunmalarını ve delillerini açıkça bildirir. Ardından cevaba cevap ve ikinci cevap dilekçeleriyle tarafların uyuşmazlık sınırları net biçimde çizilir. Dilekçeler aşaması tamamlandıktan sonra kural olarak iddia ve savunmanın genişletilmesi veya değiştirilmesi mümkün değildir. Bu disiplin yargılamaların sürüncemede kalmasını önleyerek adil ve hızlı karar verilmesini sağlar.'
    },
    {
      id: 'pgm-42', code: 'PGM-42', era: 'Muhakeme & Usul', category: 'usul', difficulty: 'orta',
      title: 'Görev ve Yetki Kuralları ile Dava Şartları',
      text: 'Bir hukuk davasının esastan incelenebilmesi için kanunda öngörülen dava şartlarının eksiksiz bulunması gerekir. Mahkemenin görevli olması, kesin yetki kurallarına uyulması, tarafların taraf ve dava ehliyetine sahip bulunması ve gider avansının yatırılması başlıca dava şartları arasındadır. Hakim bu şartların mevcut olup olmadığını yargılamanın her aşamasında kendiliğinden gözetmekle yükümlüdür. Eksiklik giderilebilir nitelikteyse tarafa kesin süre verilir; aksi halde dava usulden reddedilir. Doğru ve eksiksiz hazırlanmış ön inceleme tutanağı bu sürecin sağlıklı yürütülmesini kolaylaştırır.'
    },
    {
      id: 'pgm-43', code: 'PGM-43', era: 'Muhakeme & Usul', category: 'usul', difficulty: 'zor',
      title: 'İhtiyati Tedbir ve Geçici Hukuki Korumalar',
      text: 'Davanın sonuçlanması uzun zaman alabileceğinden, dava konusu hakkın yargılama sürerken elde edilmesinin imkansız hale gelmesini önlemek amacıyla geçici hukuki korumalar öngörülmüştür. İhtiyati tedbir talebinde bulunan taraf hakkının varlığını yaklaşık olarak ispatlamak ve ciddi bir zarar tehlikesinin bulunduğunu ortaya koymak zorundadır. Mahkeme uygun gördüğünde karşı tarafın olası zararlarını güvence altına almak için teminat yatırılmasına da karar verebilir. Verilen tedbir kararı derhal ilgili kurumlara müzekkereyle bildirilir ve icrası gecikmeksizin sağlanır.'
    },
    {
      id: 'pgm-44', code: 'PGM-44', era: 'Muhakeme & Usul', category: 'usul', difficulty: 'orta',
      title: 'Tebligat Usulü ve Elektronik Tebligat Sistemi',
      text: 'Yargılamada sürelerin doğru başlayabilmesi ve tarafların hukuki dinlenilme hakkını kullanabilmesi için tebligatların kanuna uygun yapılması zorunludur. Fiziki tebligatın yanı sıra günümüzde yaygınlaşan elektronik tebligat sistemi hem hız hem de maliyet tasarrufu açısından önemli avantajlar sağlar. Ulusal Elektronik Tebligat Sistemi üzerinden gönderilen belgeler muhatabın elektronik adresine ulaştığı tarihi izleyen beşinci günün sonunda tebliğ edilmiş sayılır. Katip tebligat mazbatalarını ve sistem teslim raporlarını dosyaya eksiksiz işleyerek süre hesabında hata yapılmasını engeller.'
    },
    {
      id: 'pgm-45', code: 'PGM-45', era: 'Muhakeme & Usul', category: 'usul', difficulty: 'orta',
      title: 'İstinaf İncelemesi ve Bölge Adliye Mahkemeleri',
      text: 'İlk derece mahkemelerince verilen nihai kararlara karşı tarafların başvurabileceği ilk olağan kanun yolu istinaftır. Bölge adliye mahkemeleri hem maddi vakıaların doğru tespit edilip edilmediğini hem de hukuk kurallarının yerinde uygulanıp uygulanmadığını denetler. İstinaf başvurusu gerekçeli kararın tebliğinden itibaren yasal iki haftalık süre içinde yapılır ve gerekli harç ile giderlerin yatırılmasıyla tamamlanır. Dosya incelemesi sonucunda başvuru esastan reddedilebilir, karar kaldırılarak dosya ilk derece mahkemesine gönderilebilir veya yeniden esas hakkında hüküm kurulabilir.'
    },
    {
      id: 'pgm-46', code: 'PGM-46', era: 'Muhakeme & Usul', category: 'usul', difficulty: 'zor',
      title: 'Temyiz Kanun Yolu ve Yargıtayın İşlevi',
      text: 'Bölge adliye mahkemelerinin temyize açık nihai kararlarına karşı yapılan hukuka uygunluk denetimi talebine temyiz adı verilir. Yargıtay ülke genelinde hukuk kurallarının yeknesak biçimde uygulanmasını sağlayarak içtihat birliği oluşturur. Temyiz incelemesinde esas olarak maddi delil değerlendirmesi yerine hukukun doğru yorumlanıp yorumlanmadığı araştırılır. Kanunda öngörülen bozma nedenlerinden birinin tespiti halinde karar bozularak ilgili mahkemeye iade edilir. İçtihatların düzenli takibi uygulamadaki farklılıkların azalmasına ve öngörülebilirliğin artmasına yardımcı olur.'
    },
    {
      id: 'pgm-47', code: 'PGM-47', era: 'Muhakeme & Usul', category: 'usul', difficulty: 'orta',
      title: 'Arabuluculuk ve Alternatif Uyuşmazlık Çözümleri',
      text: 'Geleneksel yargılama yöntemlerinin yanında tarafların kendi çözümlerini üretebildikleri arabuluculuk sistemi çağdaş hukuk düzeninde giderek önem kazanmaktadır. Ticari, iş ve tüketici uyuşmazlıklarının birçoğunda dava açılmadan önce arabulucuya başvurulması zorunlu dava şartı olarak düzenlenmiştir. Tarafsız ve eğitimli arabulucu tarafları aynı masa etrafında buluşturarak iletişimi kolaylaştırır ve ortak menfaate uygun bir anlaşma zemini oluşturur. Anlaşma tutanağına icra edilebilirlik şerhi verildiğinde bu belge ilam niteliğinde güçlü bir hukuki sonuç doğurur.'
    },
    {
      id: 'pgm-48', code: 'PGM-48', era: 'Muhakeme & Usul', category: 'usul', difficulty: 'orta',
      title: 'Miras Hukuku ve Veraset İlamı İşlemleri',
      text: 'Bir kişinin vefatı halinde malvarlığının, alacaklarının ve borçlarının yasal veya atanmış mirasçılara nasıl geçeceği miras hukuku kurallarıyla belirlenir. Mirasçıların kimler olduğunu ve pay oranlarını gösteren resmi belgeye mirasçılık belgesi veya veraset ilamı denir. Bu belge sulh hukuk mahkemelerinden ya da noterliklerden talep edilerek kısa sürede temin edilebilir. Vasiyetname gibi ölüme bağlı tasarrufların bulunması halinde ise mahkemece açılma ve okunma işlemleri tutanağa bağlanarak ilgili tüm mirasçılara usulüne uygun biçimde tebliğ edilir.'
    },
    {
      id: 'pgm-49', code: 'PGM-49', era: 'Muhakeme & Usul', category: 'usul', difficulty: 'orta',
      title: 'Tüketici Hakları ve Tüketici Hakem Heyetleri',
      text: 'Günlük yaşamda mal ve hizmet satın alan bireylerin ekonomik çıkarlarını korumak amacıyla tüketici hukuku özel güvenceler öngörür. Ayıplı mal veya hizmetle karşılaşan tüketici bedel iadesi, ücretsiz onarım, değişim veya ayıp oranında indirim haklarından birini seçebilir. Belirli parasal sınırların altındaki uyuşmazlıklarda il ve ilçe tüketici hakem heyetleri ücretsiz ve hızlı çözüm mercileri olarak görev yapar. Sınırın üzerindeki uyuşmazlıklarda ise arabuluculuk sürecinin ardından tüketici mahkemelerine başvurularak hak aranabilir.'
    },
    {
      id: 'pgm-50', code: 'PGM-50', era: 'Muhakeme & Usul', category: 'usul', difficulty: 'orta',
      title: 'Kira Sözleşmeleri ve Tahliye Sebepleri',
      text: 'Konut ve çatılı işyeri kiralarında kiracı ile kiraya veren arasındaki hak ve borçlar Türk Borçlar Kanununda dengeli biçimde düzenlenmiştir. Kiracı kira bedelini sözleşmede belirlenen tarihte ödemek ve kiralananı özenle kullanmakla yükümlüdür. Kiraya veren ise taşınmazı sözleşmenin amacına uygun durumda teslim etmek ve kullanım süresince bu halde bulundurmak zorundadır. Kira bedelinin ödenmemesi nedeniyle iki haklı ihtar, ihtiyaç sebebiyle tahliye veya yazılı tahliye taahhüdü gibi hallerde yasal süreler gözetilerek tahliye süreci başlatılabilir.'
    },

    // === İCRA & İFLAS HUKUKU (10 METİN: ICRA-04..13) ===
    {
      id: 'icra-04', code: 'ICRA-04', era: 'İcra Katipliği', category: 'icra', difficulty: 'orta',
      title: 'İtirazın İptali ve İtirazın Kaldırılması',
      text: 'İlamsız icra takibine borçlu tarafından süresi içinde itiraz edildiğinde takip kendiliğinden durur. Alacaklı takibe devam edebilmek için elindeki belgenin niteliğine göre genel mahkemelerde itirazın iptali davası açabilir veya icra hukuk mahkemesinden itirazın kaldırılmasını isteyebilir. İtirazın iptali davası bir yıllık süre içinde açılır ve haklı çıkılması halinde borçlu aleyhine icra inkar tazminatına da hükmedilebilir. İcra katibi durdurma kararlarını ve mahkemeden gelen kesinleşme şerhlerini dosyaya gecikmeksizin işleyerek takip safahatını güncel tutar.'
    },
    {
      id: 'icra-05', code: 'ICRA-05', era: 'İcra Katipliği', category: 'icra', difficulty: 'zor',
      title: 'Maaş Haczi ve Üçüncü Kişiye Haciz İhbarnamesi',
      text: 'Borçlunun düzenli bir işte çalışması halinde alacaklının talebiyle işverenine maaş haczi müzekkeresi gönderilir. İşveren borçlunun ücretinden yasal oranda kesinti yaparak her ay icra dairesinin banka hesabına yatırmakla yükümlüdür. Borçlunun üçüncü kişilerdeki alacak ve haklarının haczi için ise sırasıyla birinci, ikinci ve üçüncü haciz ihbarnameleri tebliğ edilir. Süresi içinde itiraz edilmeyen ihbarnameler sonucunda borç üçüncü kişinin zimmetinde sayılabilir. Bu nedenle icra dairesindeki süre kontrolleri büyük özen gerektirir.'
    },
    {
      id: 'icra-06', code: 'ICRA-06', era: 'İcra Katipliği', category: 'icra', difficulty: 'orta',
      title: 'Kambiyo Senetlerine Özgü Haciz Yolu',
      text: 'Bono, poliçe ve çek gibi kambiyo senetlerine dayalı alacakların tahsili için kanun koyucu daha hızlı işleyen özel bir takip yolu düzenlemiştir. Takip talebiyle birlikte senedin aslının icra dairesine verilmesi zorunludur; icra müdürü senedin kambiyo vasfını ve vadesini resen inceler. Ödeme emrine karşı borçlunun itiraz süresi beş gün olup bu itiraz satış dışındaki takip işlemlerini kendiliğinden durdurmaz. Sürelerin kısalığı nedeniyle kambiyo dosyalarında yapılan tebligat ve kayıt işlemlerinin hatasız olması büyük önem taşır.'
    },
    {
      id: 'icra-07', code: 'ICRA-07', era: 'İcra Katipliği', category: 'icra', difficulty: 'orta',
      title: 'İhtiyati Haciz Kararı ve İnfaz Süreci',
      text: 'Vadesi gelmiş ve rehinle temin edilmemiş para alacaklarında borçlunun mal kaçırma tehlikesi bulunuyorsa alacaklı mahkemeden ihtiyati haciz kararı talep edebilir. Kararın verilmesinin ardından alacaklı belirli yasal süre içinde kararı icra dairesine sunarak infazını istemelidir; aksi halde karar kendiliğinden hükümsüz kalır. İhtiyati haciz işlemi geçici bir güvence tedbiri olup alacaklıya doğrudan satış yetkisi vermez. Takibin kesinleşmesi aşamasına kadar haczedilen mallar güvence altında tutularak alacaklının hakkı korunur.'
    },
    {
      id: 'icra-08', code: 'ICRA-08', era: 'İcra Katipliği', category: 'icra', difficulty: 'zor',
      title: 'İstihkak Davası ve Üçüncü Kişilerin Hakları',
      text: 'Haciz işlemi sırasında borçlunun elinde bulunan bir mal üzerinde üçüncü bir kişinin mülkiyet veya rehin hakkı iddia etmesi halinde istihkak iddiası tutanağa geçirilir. İcra müdürlüğü durumu alacaklıya ve borçluya bildirerek itirazları için süre tanır. İtiraz edilmesi halinde dosya icra hukuk mahkemesine gönderilerek kimin haklı olduğu yargısal olarak incelenir. Zilyetlik karinesi ve sunulan fatura gibi yazılı belgeler delil değerlendirmesinde belirleyici rol oynar. Duruşma ve yazışma kayıtları düzenli tutulduğunda süreç kısa sürede netleşir.'
    },
    {
      id: 'icra-09', code: 'ICRA-09', era: 'İcra Katipliği', category: 'icra', difficulty: 'orta',
      title: 'Elektronik Satış Portalı ve İhale Aşaması',
      text: 'Haczedilen taşınır ve taşınmaz malların paraya çevrilmesi günümüzde şeffaflık ve rekabeti artırmak amacıyla tamamen elektronik satış portalı üzerinden yürütülmektedir. Satış öncesi kıymet takdiri kesinleştirilir, artırma ilanı yayımlanır ve katılımcılar belirlenen teminatı yatırarak çevrimiçi teklif verebilirler. En yüksek teklifi sunan alıcıya ihale yapılır ve ihale bedeli yasal süresi içinde ödendikten sonra tescil veya teslim işlemleri tamamlanır. Elektronik kayıtlar sayesinde tüm süreç geriye dönük olarak güvenle denetlenebilir.'
    },
    {
      id: 'icra-10', code: 'ICRA-10', era: 'İcra Katipliği', category: 'icra', difficulty: 'orta',
      title: 'Sıra Cetveli ve Alacaklılar Arası Paylaştırma',
      text: 'Haczedilen malların satışından elde edilen para bütün alacaklıların alacağını karşılamaya yetmediğinde icra müdürlüğü bir sıra cetveli düzenler. Bu cetvelde imtiyazlı alacaklar, rehinli alacaklar ve adi alacaklar kanundaki sıralamaya göre yer alır. Sıra cetveli ilgili tüm alacaklılara tebliğ edilerek şikayet veya itiraz haklarını kullanmalarına imkan tanınır. Cetvel kesinleştikten sonra satış bedeli hak sahiplerinin paylarına göre banka hesaplarına ödenir ve dosyada reddiyat işlemleri titizlikle kayıt altına alınır.'
    },
    {
      id: 'icra-11', code: 'ICRA-11', era: 'İcra Katipliği', category: 'icra', difficulty: 'orta',
      title: 'İcra Harçları, Masraflar ve Reddiyat İşlemleri',
      text: 'İcra dairelerinde gerçekleştirilen her takip işlemi kanunda belirlenen harç ve gider avanslarına tabidir. Takip açılışında başvurma harcı ve peşin harç alınır; dosya tahsilatla kapandığında ise tahsil harcı kesilerek kalan tutar alacaklıya veya vekiline ödenir. İcra katibi her tahsilat ve reddiyat işleminde makbuz numarasını, dosya esasını ve taraf bilgilerini elektronik sisteme eksiksiz girmekle yükümlüdür. Mali kayıtların şeffaf ve hatasız tutulması kurum güvenilirliğinin en temel göstergesidir.'
    },
    {
      id: 'icra-12', code: 'ICRA-12', era: 'İcra Katipliği', category: 'icra', difficulty: 'zor',
      title: 'Konkordato ve İflas Süreçlerinde Temel İlkeler',
      text: 'Mali durumu bozulan borçluların alacaklılarıyla anlaşarak borçlarını yeniden yapılandırmalarını sağlayan hukuki mekanizmaya konkordato denir. Mahkeme geçici ve kesin mühlet kararlarıyla borçlunun malvarlığını koruma altına alarak iflası önlemeye çalışır. Anlaşma sağlanamadığında veya şartlar gerçekleşmediğinde ise iflas kararı verilerek tasfiye süreci iflas idaresi tarafından yürütülür. Bu karmaşık dosyalarda ilan, alacak kaydı ve toplantı tutanaklarının düzenli hazırlanması tüm tarafların haklarını güvence altına alır.'
    },
    {
      id: 'icra-13', code: 'ICRA-13', era: 'İcra Katipliği', category: 'icra', difficulty: 'orta',
      title: 'Tebliğ İmkansızlığı ve Adres Araştırma İşlemleri',
      text: 'Borçluya veya üçüncü kişilere çıkarılan tebligatların adresten ayrılma veya tanınmama nedeniyle iade edilmesi durumunda icra dairesi sistem üzerinden güncel yerleşim yeri adresini araştırır. Merkezi nüfus idaresi kayıtlarında bulunan adrese yeniden tebligat çıkarılması sürecin hukuken geçerli ilerlemesi için zorunludur. Bilinmeyen adreslerde ise kanunun öngördüğü ilanen tebligat usulüne başvurulabilir. İcra personelinin iade gerekçelerini dikkatle incelemesi usulsüz tebligat nedeniyle doğacak iptal kararlarını önler.'
    },

    // === CTE & İNFAZ HUKUKU (10 METİN: CTE-04..13) ===
    {
      id: 'cte-04', code: 'CTE-04', era: 'CTE (Cezaevi)', category: 'cte', difficulty: 'orta',
      title: 'Müddetname Hazırlama ve Ceza Süresi Hesabı',
      text: 'Kesinleşmiş mahkeme ilamının infazına başlandığında hükümlünün ceza infaz kurumunda kalacağı toplam süreyi, koşullu salıverme tarihini ve hak ederek tahliye tarihini gösteren resmi belgeye müddetname denir. İnfaz katibi gözaltı ve tutuklulukta geçen mahsup sürelerini, yaş durumunu ve suç tarihindeki yasal oranları tek tek kontrol ederek hesaplama yapar. Hazırlanan belge cumhuriyet savcısının onayından geçerek hükümlüye tebliğ edilir. Bu işlemde yapılacak tek bir gün hatası bile kişi özgürlüğünü doğrudan etkileyebileceğinden yüksek dikkat şarttır.'
    },
    {
      id: 'cte-05', code: 'CTE-05', era: 'CTE (Cezaevi)', category: 'cte', difficulty: 'orta',
      title: 'Açık ve Kapalı Ceza İnfaz Kurumları Arası Ayrım',
      text: 'İnfaz sisteminde kurumlar güvenlik düzeyine ve uygulanan rehabilitasyon yöntemlerine göre kapalı ve açık ceza infaz kurumları olarak ayrılır. Kapalı kurumlarda dış ve iç güvenlik tedbirleri yoğun biçimde uygulanırken, açık kurumlarda hükümlülerin iş ve meslek edinme ile topluma uyum becerileri ön plana çıkar. Belirli koşulları taşıyan ve iyi halli olduğu tespit edilen hükümlüler yönetmelik çerçevesinde açık kuruma ayrılabilir. Kurul kararları ve nakil yazışmaları zamanında tamamlanarak infaz sürecinin aksamadan ilerlemesi sağlanır.'
    },
    {
      id: 'cte-06', code: 'CTE-06', era: 'CTE (Cezaevi)', category: 'cte', difficulty: 'orta',
      title: 'İnfaz Hakimliğinin Görev ve Yetki Alanı',
      text: 'Ceza infaz kurumları ve tutukevlerinde bulunan hükümlü ve tutuklular hakkında yapılan işlem veya disiplin tedbirlerine yönelik şikayetleri inceleyen özel yargı merciine infaz hakimliği denir. Hükümlüler kurum içi kararların mevzuata aykırı olduğunu düşündüklerinde belirli yasal süre içinde dilekçe ile infaz hakimliğine başvurabilirler. Hakim dosya üzerinden veya gerektiğinde dinleme yaparak karar verir ve bu kararlara karşı ağır ceza mahkemesinde itiraz yolu açıktır. Şikayet dilekçelerinin kayıt ve sevk işlemleri katip tarafından özenle yürütülür.'
    },
    {
      id: 'cte-07', code: 'CTE-07', era: 'CTE (Cezaevi)', category: 'cte', difficulty: 'zor',
      title: 'Disiplin Cezaları ve Kurum İçi Düzen',
      text: 'Ceza infaz kurumlarında güvenli, huzurlu ve adil bir yaşam ortamının korunması için uyulması gereken temel kurallar mevzuatta açıkça belirlenmiştir. Kuralları ihlal eden hükümlüler hakkında eylemin ağırlığına göre kınama, etkinliklerden alıkoyma, ziyaretçi kabulünden yoksun bırakma veya hücreye koyma gibi disiplin yaptırımları uygulanabilir. Her disiplin soruşturmasında hükümlünün savunma hakkı mutlaka tanınır ve karar gerekçeli biçimde tebliğ edilir. Disiplin cezalarının infazı ve silinme süreleri iyi hal değerlendirmesinde doğrudan etkili olur.'
    },
    {
      id: 'cte-08', code: 'CTE-08', era: 'CTE (Cezaevi)', category: 'cte', difficulty: 'orta',
      title: 'İşyurdu Faaliyetleri ve Mesleki Eğitim',
      text: 'Hükümlülerin cezaevinde geçirdikleri süreyi üretken biçimde değerlendirmeleri ve tahliye sonrasında meslek sahibi olabilmeleri amacıyla işyurtları faaliyet yürütür. Marangozluk, tekstil, tarım, fırın ve el sanatları gibi çeşitli atölyelerde çalışan hükümlüler hem mesleki deneyim kazanır hem de sigorta güvencesiyle ücret elde ederler. İşyurdu kayıtları, puantaj listeleri ve malzeme teslim tutanakları idari büro tarafından eksiksiz tutulur. Bu uygulamalar hükümlünün özgüvenini artırarak yeniden suç işleme riskini önemli ölçüde azaltır.'
    },
    {
      id: 'cte-09', code: 'CTE-09', era: 'CTE (Cezaevi)', category: 'cte', difficulty: 'orta',
      title: 'Ziyaret, Açık Görüş ve İletişim Hakları',
      text: 'Hükümlülerin aile bağlarını sürdürmesi ve sosyal destekten kopmaması topluma yeniden kazandırılma sürecinde büyük rol oynar. Belirlenen takvim ve güvenlik kuralları çerçevesinde açık ve kapalı görüşler gerçekleştirilir; ayrıca hükümlüler avukatlarıyla mesleki gizlilik ilkesine uygun olarak görüşebilirler. Telefon görüşmeleri ve mektup alışverişi kurum güvenliği esas alınarak kayıt altında yürütülür. Görüş izin listelerinin, yakınlık belgelerinin ve iletişim dilekçelerinin düzenli hazırlanması hem güvenliği korur hem de ailelerin mağduriyetini önler.'
    },
    {
      id: 'cte-10', code: 'CTE-10', era: 'CTE (Cezaevi)', category: 'cte', difficulty: 'orta',
      title: 'Hükümlü Nakil İşlemleri ve Güvenlik Planlaması',
      text: 'Sağlık, eğitim, aile yakınlığı veya kurum kapasitesi gibi çeşitli nedenlerle hükümlülerin bir ceza infaz kurumundan diğerine nakli gerekebilir. İsteğe bağlı nakillerde gidilecek kurumun doluluk oranı ve yol giderlerinin karşılanması gibi şartlar kontrol edilir. Zorunlu veya güvenlik gerekçeli nakiller ise ilgili genel müdürlük talimatıyla planlanır. Nakil öncesinde sağlık kontrolü, emanet eşya dökümü ve infaz dosyasının eksiksiz teslimi tutanağa bağlanarak süreç güvenli biçimde tamamlanır.'
    },
    {
      id: 'cte-11', code: 'CTE-11', era: 'CTE (Cezaevi)', category: 'cte', difficulty: 'zor',
      title: 'Denetimli Serbestlikte Bireysel Denetim Planı',
      text: 'Denetimli serbestlik tedbiri kapsamına alınan yükümlülerin topluma uyum sağlamasını desteklemek için her kişiye özgü bir denetim planı hazırlanır. Bu planda imza yükümlülüğünün günleri, katılınacak rehberlik seminerleri, kamuya yararlı işte çalışma saatleri ve gerekiyorsa tedavi programları açıkça belirtilir. Yükümlüye hakları ve kurallara uymaması halinde doğacak sonuçlar yazılı olarak tebliğ edilir. Süreç boyunca düzenli yapılan değerlendirme görüşmeleri tutanaklara işlenerek kamu güvenliği ve iyileştirme dengesi gözetilir.'
    },
    {
      id: 'cte-12', code: 'CTE-12', era: 'CTE (Cezaevi)', category: 'cte', difficulty: 'orta',
      title: 'Sağlık Hizmetlerine Erişim ve Revir İşlemleri',
      text: 'Ceza infaz kurumlarında bulunan herkesin zamanında ve nitelikli sağlık hizmetine erişimi temel bir insan hakkıdır. Kurum revirlerinde ilk muayeneler yapılır, düzenli ilaç takipleri gerçekleştirilir ve ileri tetkik gereken durumlarda hastanelere sevk işlemleri başlatılır. Sevk yazışmaları, doktor raporları ve acil müdahale tutanakları gizlilik ilkesine riayet edilerek sağlık dosyasına kaydedilir. Sağlık ve güvenlik birimlerinin eşgüdüm içinde çalışması hem hükümlü sağlığını korur hem de kurumsal sorumluluğu yerine getirir.'
    },
    {
      id: 'cte-13', code: 'CTE-13', era: 'CTE (Cezaevi)', category: 'cte', difficulty: 'orta',
      title: 'İyi Hal Değerlendirmesi ve Kurul Kararları',
      text: 'İdare ve gözlem kurulu, hükümlünün infaz süresince sergilediği tutum ve davranışları belirli aralıklarla nesnel ölçütlere göre değerlendirir. Bu incelemede disiplin durumu, eğitim ve spor etkinliklerine katılım, kütüphane kullanımı, psikososyal programlara devam ve pişmanlık düzeyi birlikte ele alınır. Alınan kararlar somut gerekçelere dayandırılır ve tutanak altına alınarak ilgili hükümlüye bildirilir. İyi hal kararı koşullu salıverme, açık kuruma ayrılma ve denetimli serbestlik süreçlerinin temel dayanağını oluşturur.'
    },

    // === ANAYASA, İDARE, KLASİK & HIZ (10 METİN: PGM-51..60) ===
    {
      id: 'pgm-51', code: 'PGM-51', era: 'Anayasa & İdare', category: 'anayasa', difficulty: 'orta',
      title: 'Devlet Memurlarının Disiplin Sorumluluğu',
      text: 'Kamu hizmetlerinin düzenli ve güvenilir biçimde yürütülmesi görevlilerin mevzuata ve etik kurallara titizlikle uymasını gerektirir. Görevini aksatan veya kurum itibarını zedeleyen davranışlarda bulunan personel hakkında uyarma, kınama, aylıktan kesme, kademe ilerlemesinin durdurulması veya görevden çıkarma gibi disiplin cezaları uygulanabilir. Her disiplin soruşturmasında memura savunma hakkı tanınması ve kararın gerekçeli olması anayasal bir güvencedir. Disiplin kararlarına karşı idari itiraz ve yargı yolu her zaman açıktır.'
    },
    {
      id: 'pgm-52', code: 'PGM-52', era: 'Anayasa & İdare', category: 'anayasa', difficulty: 'orta',
      title: 'Bilgi Edinme Hakkı ve İdari Şeffaflık',
      text: 'Demokratik hukuk devletinde vatandaşlar kamu kurumlarının yürüttüğü faaliyetler hakkında bilgi ve belge talep etme hakkına sahiptir. Bilgi edinme başvuruları yazılı veya elektronik ortamda yapılabilir ve ilgili kurumlar yasal süresi içinde açık, anlaşılır yanıt vermekle yükümlüdür. Devlet sırrı, özel hayatın gizliliği veya yargısal gizlilik kapsamındaki bilgiler istisna tutulur. Şeffaf yönetim anlayışı hem yurttaş güvenini pekiştirir hem de kamu hizmetlerinde hesap verebilirlik kültürünü güçlendirir.'
    },
    {
      id: 'pgm-53', code: 'PGM-53', era: 'Anayasa & İdare', category: 'anayasa', difficulty: 'orta',
      title: 'Resmi Yazışma Kuralları ve Kurumsal Üslup',
      text: 'Kamu kurumları arasında ve vatandaşlarla yapılan resmi yazışmalarda açık, sade, tarafsız ve dilbilgisi kurallarına uygun bir üslup kullanılır. Her yazıda tarih, sayı, konu, muhatap bilgisi, dayanak mevzuat ve imza bloğu standart biçimde yer alır. Gereksiz tekrarlar ve belirsiz ifadelerden kaçınılarak istenen işlem net biçimde ortaya konulur. Resmi yazışma disiplini bürokratik hataları azaltır, evrak takibini kolaylaştırır ve kurumların profesyonel kimliğini yansıtır.'
    },
    {
      id: 'pgm-54', code: 'PGM-54', era: 'Anayasa & İdare', category: 'anayasa', difficulty: 'orta',
      title: 'Kişisel Verilerin Korunması ve Veri Güvenliği',
      text: 'Bireylerin kimlik, iletişim, sağlık ve finansal bilgileri kişisel veri niteliğinde olup hukuki koruma altındadır. Kamu kurumları ve özel kuruluşlar bu verileri yalnızca hukuka uygun amaçlarla, ölçülü biçimde ve gerekli güvenlik tedbirlerini alarak işleyebilirler. Yetkisiz erişimlerin önlenmesi için şifreleme, erişim yetkilendirmesi ve düzenli denetim mekanizmaları uygulanır. Adliye çalışanları görevleri gereği eriştikleri kişisel bilgileri üçüncü kişilerle kesinlikle paylaşmamak ve veri gizliliğini korumakla yükümlüdür.'
    },
    {
      id: 'pgm-55', code: 'PGM-55', era: 'Klasik Sınav', category: 'edebiyat', difficulty: 'kolay',
      title: 'Zaman Yönetimi ve Odaklanma Alışkanlığı',
      text: 'Modern yaşamın getirdiği sürekli bildirimler ve bilgi yoğunluğu bireylerin derin odaklanma becerisini her geçen gün daha değerli kılmaktadır. Günü önceliklere göre planlamak, dikkat dağıtıcı unsurları çalışma ortamından uzaklaştırmak ve kısa molalarla zihni dinlendirmek verimliliği belirgin biçimde artırır. Bir işi aynı anda birçok şeyle bölmeden tamamlamak hem hata oranını düşürür hem de özgüven duygusunu besler. Düzenli çalışma alışkanlığı uzun vadede her sınav ve meslek alanında en güvenilir başarı anahtarıdır.'
    },
    {
      id: 'pgm-56', code: 'PGM-56', era: 'Klasik Sınav', category: 'edebiyat', difficulty: 'kolay',
      title: 'Anadolu Coğrafyası ve Kültürel Zenginlik',
      text: 'Asya ile Avrupa kıtalarını birbirine bağlayan Anadolu, binlerce yıl boyunca pek çok medeniyete ev sahipliği yapmış eşsiz bir coğrafyadır. Yüksek dağları, bereketli ovaları, uzun kıyıları ve tarihi kentleriyle her bölgede farklı bir kültürel doku göze çarpar. Taş köprüler, antik tiyatrolar, kervansaraylar ve el sanatları geçmişten günümüze uzanan zengin bir miras oluşturur. Bu ortak değerleri korumak ve gelecek kuşaklara aktarmak toplumun tüm kesimlerinin paylaştığı önemli bir sorumluluktur.'
    },
    {
      id: 'pgm-57', code: 'PGM-57', era: 'Klasik Sınav', category: 'edebiyat', difficulty: 'orta',
      title: 'Çevre Bilinci ve Sürdürülebilir Gelecek',
      text: 'Doğal kaynakların bilinçli kullanımı, su tasarrufu ve atıkların geri dönüştürülmesi sağlıklı bir çevrenin korunmasında belirleyici rol oynar. Bireysel düzeyde atılan küçük adımlar toplumsal farkındalıkla birleştiğinde iklim değişikliğinin etkilerini azaltmaya önemli katkı sağlar. Yenilenebilir enerji kaynaklarına yönelmek, yeşil alanları çoğaltmak ve doğayı koruyan üretim yöntemlerini desteklemek gelecek nesillere yaşanabilir bir dünya bırakmanın temel koşuludur. Çevre duyarlılığı eğitimin her aşamasında kazandırılması gereken ortak bir değerdir.'
    },
    {
      id: 'pgm-58', code: 'PGM-58', era: 'Zor İmla & Hız', category: 'zor', difficulty: 'zor',
      title: 'Hukuki Ekler ve Hızlı Parmağa Geçiş Çalışması',
      text: 'Değerlendirilmelerinin gerçekleştirilmesi aşamasında yürürlükteki düzenlemelerin bütüncül biçimde gözetilmesi zorunludur. Sorumluluklarını eksiksiz yerine getiren görevliler olağanüstü yoğunluk dönemlerinde dahi tutarlılıklarını kaybetmezler. Araştırmacılar, istatistiksel bulguların doğruluğunu teyit ederek karar vericilere güvenilir öneriler sundular. Karşılaştırmalı incelemeler sonucunda gereksiz prosedürlerin sadeleştirilmesi ve elektronik ortamda hızlandırılması kararlaştırıldı. Disiplinli tekrar yapan adaylar uzun Türkçe kelimelerde dahi akıcı ve hatasız bir tempo yakalar.'
    },
    {
      id: 'pgm-59', code: 'PGM-59', era: 'Zor İmla & Hız', category: 'zor', difficulty: 'zor',
      title: 'Sessiz Harf Kümeleri ve Denge Egzersizi',
      text: 'İhtiyaçların karşılanması ve hizmet standartlarının yükseltilmesi için planlı bir koordinasyon mekanizması oluşturulmuştur. Stratejik hedeflerin belirlenmesinde şeffaflık, ölçülebilirlik ve sürdürülebilirlik ilkeleri esas alınır. Yetkilendirilmiş ekipler tarafından yürütülen denetimlerde tespit edilen eksiklikler gecikmeksizin giderilerek raporlanmıştır. Teknoloji destekli eğitim programları çalışanların mesleki donanımını güçlendirmekte ve hata payını en aza indirmektedir. Soğukkanlı nefes kontrolü zorlu geçişlerde hızı korumanın en pratik yoludur.'
    },
    {
      id: 'pgm-60', code: 'PGM-60', era: 'Zor İmla & Hız', category: 'zor', difficulty: 'zor',
      title: 'Bölge Adliye Mahkemesi Gerekçeli Karar Metni',
      text: 'İlk derece mahkemesince verilen kararın usul ve kanuna uygun olup olmadığı dosya kapsamındaki deliller, taraf dilekçeleri ve duruşma tutanakları ışığında ayrıntılı olarak incelenmiştir. Toplanan belgelerin bir bütün halinde değerlendirilmesi sonucunda ileri sürülen itirazların yerinde görülmediği anlaşılmış ve istinaf başvurusunun esastan reddine karar verilmiştir. Harç ve yargılama giderlerinin başvuruda bulunan taraf üzerinde bırakılmasına, dosyanın ilgili mahkemesine iadesine ve kararın taraflara tebliğine oy birliğiyle hükmedilmiştir.'
    }
  ];

  window.KA.archiveExtra = EXTRA_ARCHIVE;
})();
