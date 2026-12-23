(function () {
  window.KA = window.KA || {};

  // 30 Exam-Grade Turkish Zabıt Katipliği Practice Texts
  // Modeled on official Adalet Bakanlığı PGM exam curriculum topics & ~200-260 word exam standards
  const PGM_ARCHIVE = [
    // === CEZA HUKUKU (10 METİN) ===
    {
      id: 'pgm-01',
      code: 'PGM-01',
      era: 'Ceza Hukuku',
      category: 'ceza',
      difficulty: 'orta',
      title: 'Suç Kavramı ve Toplumsal Düzen',
      text:
        'Toplumsal yaşamın huzur, güvenlik ve düzen içinde sürdürülebilmesi için bireylerin hak ve özgürlüklerini koruyan bağlayıcı hukuk kurallarına ihtiyaç duyulur. Kanun koyucu, toplum düzenini ağır biçimde sarsan ve kamu barışını zedeleyen belirli davranışları suç olarak tanımlayarak yaptırıma bağlamıştır. Hukuk devletinde hangi eylemlerin suç sayılacağı ve bunlara ne tür cezalar uygulanacağı önceden, açık ve herkesçe bilinebilir biçimde kanunla belirlenir. Kanunda açıkça suç olarak düzenlenmeyen bir fiilden dolayı kimseye ceza verilemez ve kıyas yoluyla suç oluşturulamaz. Bu temel güvence, bireyleri keyfi müdahalelere karşı koruduğu gibi yargı organlarına da net bir uygulama çerçevesi sunar. Bir davranışın suç teşkil edebilmesi için kanuni tanıma uygun, hukuka aykırı ve kusurlu bir insan fiilinin varlığı aranır. Yalnızca zihinde kalan düşünceler veya dış dünyaya yansımayan niyetler ceza hukukunun konusu değildir. Ceza adaletinin amacı, hem ihlal edilen hukuki değeri korumak hem de benzer ihlallerin gelecekte tekrarlanmasını önleyerek toplumsal barışı kalıcı biçimde tesis etmektir. Bu denge sağlanırken insan onuru ve orantılılık ilkeleri her aşamada titizlikle gözetilir.'
    },
    {
      id: 'pgm-02',
      code: 'PGM-02',
      era: 'Ceza Hukuku',
      category: 'ceza',
      difficulty: 'orta',
      title: 'Ceza Türleri ve Yaptırım Amacı',
      text:
        'Kanunların suç saydığı fiilleri işleyen kişiler hakkında yargılama sonucunda hükmedilen yaptırımlar, hukuk düzeninin korunmasında belirleyici bir işlev üstlenir. Çağdaş ceza hukuku sisteminde yaptırımlar temel olarak hapis cezası, adli para cezası ve güvenlik tedbirleri biçiminde düzenlenmiştir. Yaptırım belirlenirken yalnızca işlenen fiilin dış görünüşü değil, suçun işleniş biçimi, kullanılan araçlar, meydana gelen zararın ağırlığı ve failin kusur derecesi birlikte değerlendirilir. Adli para cezası, belirlenen gün sayısının kişinin ekonomik ve kişisel koşulları göz önüne alınarak takdir edilen günlük tutarla çarpılması suretiyle hesaplanır. Güvenlik tedbirleri ise belirli haklardan yoksun bırakma, eşya müsaderesi, kazanç müsaderesi veya tedavi ve denetimli serbestlik uygulamalarını kapsar. Modern infaz anlayışında temel hedef, hükümlüyü toplumdan tamamen soyutlamak değil, sorumluluk bilincini geliştirerek yeniden topluma kazandırmaktır. Cezaların şahsiliği ilkesi gereğince hiç kimse başkasının işlediği fiilden dolayı sorumlu tutulamaz. Hakim, somut olayın tüm özelliklerini gerekçeli kararında açıkça ortaya koyarak adalet duygusunu tatmin eden ölçülü bir yaptırım kurar.'
    },
    {
      id: 'pgm-03',
      code: 'PGM-03',
      era: 'Ceza Hukuku',
      category: 'ceza',
      difficulty: 'orta',
      title: 'Kast ve Manevi Unsur',
      text:
        'Bir suçun oluşabilmesi için kanuni tanımdaki maddi unsurların gerçekleşmesi tek başına yeterli görülmez; fail ile işlediği fiil arasında manevi bir bağın da bulunması gerekir. Ceza hukukunda bu manevi bağın temel biçimi kast olarak adlandırılır. Kast, suçun kanuni tanımındaki unsurların bilerek ve istenerek gerçekleştirilmesidir. Fail hem davranışının niteliğini ve doğuracağı sonucu öngörür hem de bu sonucun meydana gelmesini arzu ederek hareket eder. Doğrudan kastta fail, hedeflediği neticeye ulaşmak amacıyla bilinçli bir yönelim içindedir. Olası kast durumunda ise kişi, fiilinin suç teşkil eden bir sonucu doğurabileceğini açıkça öngörmesine rağmen olursa olsun düşüncesiyle eylemine devam eder. Mahkemeler yargılama sırasında failin iç dünyasındaki iradeyi doğrudan gözlemleyemeyeceği için olayın akışı, kullanılan vasıtalar, taraflar arasındaki önceki ilişkiler ve olay sonrası davranışlar gibi dışa yansıyan emarelerden hareketle manevi unsuru tespit eder. Kastın doğru belirlenmesi, suç vasfının tayini ve hakkaniyetli bir hükmün kurulması bakımından son derece kritik bir aşamadır.'
    },
    {
      id: 'pgm-04',
      code: 'PGM-04',
      era: 'Ceza Hukuku',
      category: 'ceza',
      difficulty: 'zor',
      title: 'Taksir ve Özen Yükümlülüğü',
      text:
        'Günlük yaşamda trafik akışından mesleki faaliyetlere kadar pek çok alanda bireylerden belirli bir dikkat ve özen standardına uymaları beklenir. Taksir, kanunun gerektirdiği dikkat ve özen yükümlülüğüne aykırılık dolayısıyla bir davranışın suçun kanuni tanımında belirtilen neticesi öngörülmeyerek gerçekleştirilmesidir. Basit taksirde fail gerekli tedbirleri almadığı için zararlı sonucun doğacağını hiç düşünmeden hareket eder. Bilinçli taksirde ise kişi öngördüğü neticenin meydana gelmesini istememekle birlikte, kendi tecrübesine veya şansına güvenerek tehlikeli davranışını sürdürür ve istenmeyen sonuç gerçekleşir. Taksirli fiiller ancak kanunda açıkça öngörüldüğü hallerde cezalandırılır. Birden fazla kişinin taksirle sebep olduğu olaylarda herkes kendi kusur oranına göre ayrı ayrı değerlendirilir; başkasının kusuru diğerinin sorumluluğunu bütünüyle ortadan kaldırmaz. Bilirkişi raporları, keşif tutanakları ve teknik ölçümler özellikle iş kazaları ile trafik olaylarında kusur dağılımının netleştirilmesinde yargıya yol gösterir. Yargı mercileri öngörülebilirlik ve önlenebilirlik ölçütlerini birlikte irdeleyerek adil sonuca ulaşır.'
    },
    {
      id: 'pgm-05',
      code: 'PGM-05',
      era: 'Ceza Hukuku',
      category: 'ceza',
      difficulty: 'orta',
      title: 'Suça Teşebbüs ve İcra Hareketleri',
      text:
        'Bir suç fikrinin zihinde doğması ile eylemin tamamlanması arasında çeşitli aşamalar yer alır. Kişinin işlemeyi kastettiği bir suçu elverişli hareketlerle doğrudan doğruya icraya başlayıp da elinde olmayan nedenlerle tamamlayamaması haline suça teşebbüs denir. Salt hazırlık hareketleri, kural olarak doğrudan icraya geçilmedikçe teşebbüs kapsamında değerlendirilmez; ancak icra hareketlerinin başladığı an somut olayın koşullarına göre dikkatle belirlenir. Kullanılan aracın hedefe ulaşmaya nesnel olarak elverişli bulunması ve korunan hukuki değer açısından gerçek bir tehlikenin doğmuş olması aranır. Teşebbüs aşamasında kalan suçlarda mahkeme, meydana gelen zarar veya tehlikenin ağırlığını dikkate alarak kanunda öngörülen temel cezadan belirli oranlarda indirim uygular. Böylece tamamlanmış suç ile tamamlanamamış eylem arasındaki hakkaniyet farkı gözetilmiş olur. İcra hareketlerinin yarıda kalmasına güvenlik güçlerinin müdahalesi, mağdurun direnmesi veya dışsal bir teknik engel yol açabilir. Tutanaklarda olayın dakika dakika akışının açıkça kayda geçirilmesi, teşebbüs derecesinin sağlıklı takdir edilmesini kolaylaştırır.'
    },
    {
      id: 'pgm-06',
      code: 'PGM-06',
      era: 'Ceza Hukuku',
      category: 'ceza',
      difficulty: 'orta',
      title: 'Gönüllü Vazgeçme İlkesi',
      text:
        'Ceza hukuku yalnızca suç işlendikten sonra yaptırım uygulamayı değil, aynı zamanda başlamış bir hukuka aykırılığın zarara dönüşmeden durdurulmasını teşvik etmeyi de hedefler. Failin suçun icra hareketlerinden kendi özgür iradesiyle vazgeçmesi veya kendi çabalarıyla suçun tamamlanmasını ya da neticenin gerçekleşmesini önlemesi gönüllü vazgeçme olarak tanımlanır. Bu durumda kişi teşebbüs nedeniyle cezalandırılmaz; ancak o ana kadar tamamlanmış olan hareketler başlı başına başka bir suçu oluşturuyorsa yalnızca o fiilden dolayı sorumlu tutulur. Vazgeçmenin geçerli sayılabilmesi için dışarıdan gelen zorlayıcı bir baskı veya yakalanma korkusu yerine failin içsel kararının baskın olması şarttır. Örneğin icra hareketlerini bitirdikten sonra pişmanlık duyarak yaralanan kişiyi derhal hastaneye yetiştiren ve ağır neticenin önüne geçen kimse, kanunun sunduğu bu teşvik mekanizmasından yararlanabilir. Uygulamada gönüllü vazgeçme ile elinde olmayan sebeplerle yarıda kalma arasındaki sınır, tanık beyanları ve dosya delilleri ışığında titizlikle incelenir.'
    },
    {
      id: 'pgm-07',
      code: 'PGM-07',
      era: 'Ceza Hukuku',
      category: 'ceza',
      difficulty: 'zor',
      title: 'Haksız Tahrik ve Kusur Azalması',
      text:
        'İnsan psikolojisi karşısında maruz kalınan haksız davranışlar, bireyin soğukkanlılığını yitirmesine ve irade hakimiyetinin zayıflamasına yol açabilir. Haksız bir fiilin meydana getirdiği hiddet veya şiddetli elemin etkisi altında suç işleyen kimseye verilecek cezada belirli oranlarda indirim yapılmasını öngören düzenlemeye haksız tahrik denir. Bu hükmün uygulanabilmesi için öncelikle tahriki oluşturan haksız bir hareketin bulunması, bu hareketin failde öfke veya derin üzüntü yaratması ve işlenen suçun bu ruhsal etkinin doğrudan tepkisi olması gerekir. Haksız fiilin mutlaka suç niteliği taşıması şart değildir; hukuk düzenince tasvip edilmeyen ağır hakaret veya haksız saldırılar da tahrik oluşturabilir. Hakim indirim oranını takdir ederken tahrik eden davranışın ağırlığı ile verilen tepkinin ölçüsünü karşılaştırır. İlk haksız hareketin hangi taraftan kaynaklandığının belirlenemediği karşılıklı olaylarda ise şüphe sanık lehine yorumlanarak dengeli bir uygulama yapılır. Duruşma tutanaklarındaki ifadelerin eksiksizliği bu incelemede kilit rol oynar.'
    },
    {
      id: 'pgm-08',
      code: 'PGM-08',
      era: 'Ceza Hukuku',
      category: 'ceza',
      difficulty: 'orta',
      title: 'Meşru Savunma ve Zorunluluk Hali',
      text:
        'Hukuk düzeni, bireylerin haksız saldırılar karşısında kendilerini veya başkalarını koruma hakkını açıkça tanır. Gerek kendisine gerekse başkasına ait bir hakka yönelmiş, gerçekleşen, gerçekleşmesi veya tekrarı muhakkak olan haksız bir saldırıyı o anda hal ve koşullara göre saldırı ile orantılı biçimde defetmek zorunluluğu ile işlenen fiillerden dolayı faile ceza verilmez. Meşru savunmanın kabulü için saldırının halen sürmekte olması ve savunma hareketinin saldırıyı bertaraf edecek ölçüde kalması esastır. Saldırı sona erdikten sonra intikam amacıyla yapılan eylemler savunma kapsamında görülmez. Bununla birlikte sınırın mazur görülebilecek bir heyecan, korku veya telaştan ileri gelerek aşılması halinde kanun koyucu failin içinde bulunduğu ağır ruhsal baskıyı dikkate alarak ceza verilmemesini öngörmüştür. Zorunluluk halinde ise kişinin bilerek neden olmadığı ağır ve muhakkak bir tehlikeden kurtulmak amacıyla başka türlü korunma imkanı bulunmayan bir davranışta bulunması söz konusudur. Her iki kurum da adalet ile insan doğası arasındaki hassas dengeyi yansıtır.'
    },
    {
      id: 'pgm-09',
      code: 'PGM-09',
      era: 'Ceza Hukuku',
      category: 'ceza',
      difficulty: 'zor',
      title: 'Suça İştirak ve Sorumluluk Dağılımı',
      text:
        'Bazı suçlar tek bir kişi tarafından işlenebileceği gibi birden çok kişinin ortak irade ve iş bölümüyle gerçekleştirilmesi de mümkündür. Ceza hukukunda birden fazla kimsenin aynı suçun işlenmesine katılması iştirak kurallarıyla düzenlenir. Suçun kanuni tanımında yer alan fiili birlikte gerçekleştiren kişilerin her biri müşterek fail olarak doğrudan sorumlu tutulur. Başkasını suç işleme kararı almaya yönelten kimse azmettiren sıfatını taşır ve kural olarak işlenen suçun cezasıyla cezalandırılır. Suç işlenmesine araç temin ederek, yol göstererek veya icrayı kolaylaştırarak destek sunan kişiler ise yardım eden kapsamında değerlendirilir ve cezalarında kanuni indirim uygulanır. İştirak hükümlerinin doğru uygulanabilmesi için şüphelilerin olay öncesi hazırlık süreçleri, iletişim kayıtları ve olay anındaki somut rolleri ayrıntılı biçimde aydınlatılmalıdır. Bağlılık kuralı uyarınca suça katılan herkes kendi kusurlu fiili ölçüsünde sorumluluk üstlenir; bir ortağa özgü kişisel ağırlatıcı veya hafifletici nedenler diğerlerine otomatik olarak yansıtılmaz.'
    },
    {
      id: 'pgm-10',
      code: 'PGM-10',
      era: 'Ceza Hukuku',
      category: 'ceza',
      difficulty: 'zor',
      title: 'Cezanın Ertelenmesi ve Denetim Süreci',
      text:
        'Yargılama sonucunda kısa süreli hapis cezasına mahkum edilen ve yeniden suç işlemeyeceği yönünde mahkemede olumlu kanaat oluşan kişiler bakımından cezanın ertelenmesi kurumu devreye girebilir. Erteleme kararı verilebilmesi için failin daha önce kasıtlı bir suçtan belirli sürenin üzerinde mahkumiyetinin bulunmaması ve yargılama sürecinde gösterdiği pişmanlık nedeniyle tekrar suç işlemeyeceğine dair inanç oluşması gerekir. Mahkeme, erteleme kararını mağdurun veya kamunun uğradığı zararın aynen iade, suçtan önceki hale getirme veya tazmin suretiyle tamamen giderilmesi koşuluna bağlayabilir. Cezası ertelenen hükümlü hakkında kanunda belirlenen sınırlar içinde bir denetim süresi tayin edilir. Bu süre zarfında kişinin bir meslek edinmesi, eğitim programına devam etmesi veya belirli yükümlülüklere uyması istenebilir. Denetim süresi kasıtlı bir suç işlenmeden ve yükümlülüklere uygun biçimde geçirildiğinde ceza infaz edilmiş sayılır. Bu yaklaşım, ceza adaletinin ıslah edici ve topluma kazandırıcı yönünü güçlendirir.'
    },

    // === MUHAKEME & USUL HUKUKU (10 METİN) ===
    {
      id: 'pgm-11',
      code: 'PGM-11',
      era: 'Muhakeme & Usul',
      category: 'usul',
      difficulty: 'orta',
      title: 'Soruşturma Evresi ve Şüphe Dereceleri',
      text:
        'Yetkili mercilerce bir suç şüphesinin öğrenilmesinden iddianamenin mahkemece kabulüne kadar geçen evreye soruşturma adı verilir. Bu aşama cumhuriyet savcısının yönetiminde ve adli kolluk görevlilerinin desteğiyle yürütülür. Savcı, maddi gerçeğe ulaşmak amacıyla yalnızca şüphelinin aleyhine olan bulguları değil, lehine olan tüm delilleri de eşit özenle toplamak ve muhafaza altına almakla yükümlüdür. Soruşturmanın gizliliği ilkesi, hem delillerin karartılmasını önlemek hem de henüz hakkında kesinleşmiş hüküm bulunmayan kişilerin masumiyet karinesini ve lekelenmeme hakkını korumak için büyük önem taşır. Toplanan deliller suçun işlendiği hususunda yeterli şüphe oluşturduğunda savcı iddianame düzenleyerek görevli ve yetkili mahkemeye sunar. Aksi takdirde kovuşturmaya yer olmadığına dair karar verilerek dosya kapatılır ve ilgili taraflara itiraz hakları bildirilerek tebliğ edilir. Sürecin her adımının düzenli kayda geçirilmesi, yargılamanın adil ve şeffaf temeller üzerine kurulmasını güvence altına alır.'
    },
    {
      id: 'pgm-12',
      code: 'PGM-12',
      era: 'Muhakeme & Usul',
      category: 'usul',
      difficulty: 'orta',
      title: 'Sanığın Duruşmadaki Hakları ve Savunma',
      text:
        'İddianamenin kabul edilmesiyle birlikte kovuşturma evresi başlar ve şüpheli artık sanık sıfatını alır. Kanunun açıkça ayrık tuttuğu durumlar dışında hazır bulunmayan sanık hakkında duruşma yapılmaz; çünkü savunma hakkı adil yargılanmanın vazgeçilmez direğidir. Duruşma açıldığında öncelikle sanığın kimlik bilgileri tespit edilir, kendisine yöneltilen suçlama açık ve anlaşılır biçimde okunarak açıklanır. Sanığa, bir müdafii seçme hakkına sahip olduğu, maddi imkanı bulunmuyorsa baro tarafından görevlendirilecek avukat yardımından yararlanabileceği, isnat edilen suç hakkında açıklamada bulunmama yani susma hakkını kullanabileceği ve lehine delillerin toplanmasını talep edebileceği tek tek hatırlatılır. Sanığın sorgusu sırasında iradesini baskı altına alacak hiçbir yöntem uygulanamaz. Zabıt katibi, hakimin yönlendirmesiyle sanığın savunmasını, sorulan soruları ve verilen yanıtları eksiksiz biçimde duruşma zaptına geçirir. Eksiksiz ve tarafsız tutulan bir tutanak, yargılamanın en güvenilir belgesidir.'
    },
    {
      id: 'pgm-13',
      code: 'PGM-13',
      era: 'Muhakeme & Usul',
      category: 'usul',
      difficulty: 'orta',
      title: 'Ön İnceleme ve Sözlü Yargılama Aşaması',
      text:
        'Hukuk yargılamasında dilekçelerin karşılıklı olarak verilmesinden sonra mahkeme ön inceleme aşamasına geçer. Bu evrede dava şartları ile ilk itirazlar incelenir, tarafların üzerinde anlaştıkları ve anlaşamadıkları uyuşmazlık konuları tek tek belirlenir. Hakim, uyuşmazlığın dostane biçimde çözülebilmesi için tarafları sulhe veya arabuluculuğa teşvik eder; uzlaşma sağlanamazsa tahkikat aşamasına geçilmesine karar verilir. Tahkikat sürecinde iddia ve savunmaların dayandığı belgeler, tanık anlatımları, keşif bulguları ve bilirkişi raporları değerlendirilerek maddi vakıalar aydınlatılır. Tahkikatın tamamlanmasının ardından sözlü yargılama aşamasına gelinir ve taraflara dosya kapsamı hakkında son sözlerini söylemeleri için fırsat tanınır. Sözlü yargılama bitince hakim hükmünü kurar, kısa kararını duruşmada açıklar ve gerekçeli kararını yasal süresi içinde yazdırarak dosyaya ekler. Usul aşamalarının disiplinli takibi, yargılamaların gereksiz yere uzamasını engeller.'
    },
    {
      id: 'pgm-14',
      code: 'PGM-14',
      era: 'Muhakeme & Usul',
      category: 'usul',
      difficulty: 'orta',
      title: 'Tanıklık ve Yemin Usulü',
      text:
        'Uyuşmazlık konusu olay hakkında beş duyusuyla doğrudan bilgi sahibi olan üçüncü kişilerin mahkeme huzurunda yaptıkları açıklamalara tanıklık denir. Tanıklar duruşmaya çağrı kağıdı ile davet edilir ve dinlenmeden önce kimlik tespitleri yapılarak taraflarla akrabalık veya menfaat ilişkilerinin bulunup bulunmadığı sorulur. Kanunda sayılan belirli yakınlık derecelerine sahip kişilere tanıklıktan çekinme hakkı hatırlatılır. Çekinme hakkını kullanmayan tanığa gerçeği eksiksiz söyleyeceğine dair yemin ettirilir ve her tanık diğerlerinden ayrı olarak dinlenir. Hakim, tanığa önce bildiklerini kendi sözcükleriyle kesintisiz anlatma imkanı verir, ardından tereddütlü noktaları netleştirmek için açıklayıcı sorular yöneltir. Taraflar ve vekilleri de mahkeme başkanının izniyle tanığa doğrudan soru sorabilirler. Tanığın sözleri, duraksamaları ve önemli ayrıntıları zabıt katibi tarafından süratle ve doğrulukla tutanağa yazılır; çünkü tanık anlatımı pek çok dosyada kararın aydınlatıcı unsurlarından biridir.'
    },
    {
      id: 'pgm-15',
      code: 'PGM-15',
      era: 'Muhakeme & Usul',
      category: 'usul',
      difficulty: 'zor',
      title: 'Bilirkişi İncelemesi ve Keşif İşlemi',
      text:
        'Mahkeme hakimi hukuk bilgisiyle çözümlenebilecek konularda doğrudan karar verir; ancak çözüm özel veya teknik bilgiyi gerektirdiğinde alanında yetkin bilirkişinin oy ve görüşüne başvurulabilir. Bilirkişi seçilirken tarafsızlık, uzmanlık ve dosya konusuyla ilgisizlik ölçütleri özenle denetlenir. Görevlendirilen uzman, kendisine tevdi edilen dosya üzerinde gerekli bilimsel veya teknik incelemeyi tamamlayarak açık, denetlenebilir ve gerekçeli bir rapor düzenler. Bilirkişi hiçbir koşulda hukuki nitelendirme yapamaz ve hakimin yerine geçerek hüküm kuramaz; hazırlanan rapor takdiri delil niteliğindedir. Rapor taraflara tebliğ edilir ve belirlenen yasal süre içinde itiraz veya ek rapor talebinde bulunulabilir. Olay yerinin, taşınmazın veya fiziki bir bulgunun doğrudan incelenmesi gerektiğinde ise hakim, zabıt katibi, taraflar ve gerekirse teknik uzmanlarla birlikte keşif icra eder. Keşif mahallinde yapılan ölçümler, krokiler ve gözlemler ayrıntılı tutanağa bağlanarak dava dosyasına kazandırılır.'
    },
    {
      id: 'pgm-16',
      code: 'PGM-16',
      era: 'Muhakeme & Usul',
      category: 'usul',
      difficulty: 'zor',
      title: 'Tutuklama ve Adli Kontrol Tedbirleri',
      text:
        'Ceza muhakemesinde koruma tedbirleri, yargılamanın sağlıklı yürütülmesini ve maddi gerçeğe ulaşılmasını sağlamak amacıyla geçici olarak başvurulan hukuki araçlardır. Kişi özgürlüğünü en ağır biçimde sınırlandıran tedbir tutuklama olup, ancak kuvvetli suç şüphesinin varlığını gösteren somut delillerin ve kanunda sayılan tutuklama nedenlerinin birlikte bulunması halinde uygulanabilir. İşin önemi, verilmesi beklenen yaptırım ile ölçülü değilse tutuklama kararı verilemez. Hakim, öncelikle tutuklama yerine kişi özgürlüğüne daha az müdahale eden adli kontrol tedbirlerinin yeterli olup olmayacağını değerlendirmek zorundadır. Yurt dışına çıkış yasağı, belirli aralıklarla yetkili makama imza verme veya belirli yerleşim bölgelerine yaklaşmama gibi adli kontrol yükümlülükleri ölçülülük ilkesinin somut yansımalarıdır. Tutukluluk halleri kanunda öngörülen düzenli aralıklarla resen gözden geçirilir ve tarafların itiraz başvuruları gecikmeksizin üst mercice karara bağlanır.'
    },
    {
      id: 'pgm-17',
      code: 'PGM-17',
      era: 'Muhakeme & Usul',
      category: 'usul',
      difficulty: 'orta',
      title: 'İspat Yükü ve Hukuka Uygun Deliller',
      text:
        'Yargılamanın kalbi olan ispat faaliyeti, ileri sürülen iddia veya savunmaların doğruluğu konusunda mahkemede makul ve sağlam bir kanaat uyandırma sürecidir. Hukuk yargılamasında kanunda aksine bir düzenleme bulunmadıkça iddia edilen vakıadan kendi lehine hak çıkaran taraf bunu ispatlamakla yükümlüdür. Ceza yargılamasında ise masumiyet karinesi uyarınca suçluluğu ispat yükü iddia makamına aittir; sanık masumiyetini kanıtlamak zorunda bırakılamaz. Hangi yargılama türünde olursa olsun delillerin kanuna uygun yöntemlerle elde edilmiş olması vazgeçilmez bir şarttır. Hukuka aykırı aramalarla, usulsüz dinlemelerle veya yasak sorgu teknikleriyle elde edilen hiçbir bulgu hükme esas alınamaz. Yazılı senetler, resmi kayıtlar, elektronik veriler, kamera görüntüleri ve tanık anlatımları dosya bütünlüğü içinde serbestçe tartışılır. Tarafların deliller üzerinde eşit biçimde söz söyleyebilmesi, hukuki dinlenilme hakkının ve silahların eşitliği ilkesinin doğal gereğidir.'
    },
    {
      id: 'pgm-18',
      code: 'PGM-18',
      era: 'Muhakeme & Usul',
      category: 'usul',
      difficulty: 'zor',
      title: 'Duruşma Düzeni, Aleniyet ve Tutanaklar',
      text:
        'Duruşmaların kural olarak herkese açık biçimde yapılması, yargının toplum denetimine açık olmasını ve adalete duyulan güvenin pekişmesini sağlar. Yalnızca genel ahlakın, kamu güvenliğinin veya küçüklerin korunmasının kesin olarak zorunlu kıldığı istisnai hallerde gerekçeli kararla kapalı duruşma yapılmasına hükmedilebilir. Duruşma salonunun düzenini ve disiplinini sağlamak mahkeme başkanının veya hakimin görevidir. Salonda bulunan herkes yargılamanın vakarına uygun davranmak, söz verilmeden konuşmamak ve düzenli akışı bozmamakla yükümlüdür. Duruşmada gerçekleştirilen tüm işlemler, hazır bulunanların adları, okunan belgeler, tarafların talepleri, verilen ara kararlar ve sonraki celse tarihi zabıt katibi tarafından anlık olarak tutanağa yazılır. Tutanak, duruşma sırasında yapılan işlemlerin resmi ve bağlayıcı kanıtı niteliğindedir. Bu nedenle zabıt katibinin yüksek odaklanma, hızlı klavye hakimiyeti ve kusursuz dikkatle çalışması yargılama kalitesini doğrudan yükseltir.'
    },
    {
      id: 'pgm-19',
      code: 'PGM-19',
      era: 'Muhakeme & Usul',
      category: 'usul',
      difficulty: 'orta',
      title: 'İcra Takibi ve Alacakların Tahsili',
      text:
        'Kesinleşmiş mahkeme kararlarının veya vadesi geldiği halde ödenmeyen alacakların devlet gücü aracılığıyla yerine getirilmesi icra hukukunun temel konusunu oluşturur. Alacaklı, yetkili icra dairesine başvurarak ilamlı veya ilamsız takip başlatabilir. İcra müdürlüğü takip talebini inceledikten sonra borçluya ödeme veya icra emri gönderir. Borçlu, yasal süresi içinde borca, imzaya veya yetkiye itiraz etme hakkına sahiptir; süresi içinde itiraz edilmeyen takipler kesinleşir. Takibin kesinleşmesinin ardından alacaklının talebi üzerine borçlunun haczi kabil taşınır, taşınmaz malları veya banka hesapları üzerinde haciz işlemi uygulanabilir. Ancak kanun koyucu, borçlunun ve ailesinin asgari yaşam koşullarını korumak amacıyla zorunlu ev eşyaları ile temel geçim araçlarını haciz dışında bırakmıştır. İcra dairelerindeki yazışmaların, müzekkerelerin ve dosya kayıtlarının zamanında hazırlanması hem alacaklının hakkına kavuşmasını hem de borçlunun haklarının korunmasını sağlar.'
    },
    {
      id: 'pgm-20',
      code: 'PGM-20',
      era: 'Muhakeme & Usul',
      category: 'usul',
      difficulty: 'zor',
      title: 'UYAP Bilişim Sistemi ve Dijital Adliye',
      text:
        'Ulusal Yargı Ağı Bilişim Sistemi, Türkiye genelindeki tüm mahkemeleri, cumhuriyet başsavcılıklarını, icra dairelerini ve adli birimleri tek bir güvenli elektronik altyapı altında birleştiren kapsamlı bir dijital platformdur. Bu sistem sayesinde dava açılışı, harç ödemesi, evrak tarama, elektronik imza ile karar onayı, bilirkişi ataması ve kurumlar arası yazışmalar saniyeler içinde tamamlanabilmektedir. Vatandaşlar ve avukatlar portal üzerinden dosyalarının güncel safahatını inceleyebilir, duruşma günlerini takip edebilir ve elektronik tebligat yoluyla resmi bildirimleri gecikmesiz teslim alabilirler. Ses ve Görüntü Bilişim Sistemi aracılığıyla farklı şehirlerde bulunan tanıkların veya tarafların duruşmaya canlı bağlantı ile katılımı sağlanarak zaman ve yol masraflarından önemli tasarruf elde edilir. Dijital adliye düzeninde zabıt katiplerinin hem hızlı on parmak yazım becerisine hem de bilişim okuryazarlığına sahip olması kamu hizmetinin kalitesini belirgin biçimde artırır.'
    },

    // === ANAYASA & İDARE HUKUKU (6 METİN) ===
    {
      id: 'pgm-21',
      code: 'PGM-21',
      era: 'Anayasa & İdare',
      category: 'anayasa',
      difficulty: 'orta',
      title: 'Cumhuriyetin Temel Nitelikleri ve Eşitlik',
      text:
        'Anayasamızın temel mimarisi, insan haklarına saygılı, demokratik, laik ve sosyal bir hukuk devleti anlayışı üzerine inşa edilmiştir. Devletin temel amaç ve görevleri arasında bireylerin maddi ve manevi varlıklarının gelişmesi için gerekli koşulları hazırlamak, toplumsal refahı yaygınlaştırmak ve adaletli bir düzen kurmak yer alır. Kanun önünde eşitlik ilkesi gereğince herkes dil, ırk, renk, cinsiyet, siyasi düşünce, felsefi inanç, din, mezhep ve benzeri sebeplerle hiçbir ayrım gözetilmeksizin eşittir. Hiçbir kişiye, aileye, zümreye veya sınıfa imtiyaz tanınamaz. Devlet organları ve bütün idare makamları, gerçekleştirdikleri tüm işlemlerde eşitlik ilkesine uygun hareket etmek zorundadır. Temel hak ve hürriyetler yalnızca kanunla ve anayasanın ilgili maddelerinde belirtilen sınırlama sebeplerine bağlı olarak sınırlandırılabilir; bu sınırlamalar hiçbir zaman hakkın özüne dokunamaz ve demokratik toplum düzeninin gereklerine aykırı düşemez.'
    },
    {
      id: 'pgm-22',
      code: 'PGM-22',
      era: 'Anayasa & İdare',
      category: 'anayasa',
      difficulty: 'orta',
      title: 'Hak Arama Hürriyeti ve Adil Yargılanma',
      text:
        'Bireylerin ihlal edilen haklarını bağımsız ve tarafsız yargı organları önünde savunabilmeleri, hukuk düzeninin işlerliğini gösteren en somut ölçüdür. Herkes meşru vasıta ve yollardan faydalanmak suretiyle yargı mercileri önünde davacı veya davalı olarak iddia ve savunma ile adil yargılanma hakkına sahiptir. Hiçbir mahkeme görev ve yetkisi içindeki davaya bakmaktan kaçınamaz. Kanuni hakim güvencesi gereğince hiç kimse kanunen tabi olduğu mahkemeden başka bir merci önüne çıkarılamaz ve olağanüstü yargı yetkisine sahip merciler kurulamaz. Yargılamaların makul bir süre içinde sonuçlandırılması, kararların açık ve anlaşılır gerekçelere dayanması ve taraflara üst mahkemeye başvuru imkanının tanınması adil yargılanmanın ayrılmaz parçalarıdır. Ayrıca bireyler, hak ihlali iddialarıyla olağan kanun yolları tükendikten sonra Anayasa Mahkemesine bireysel başvuru hakkını kullanabilirler. Bu güvenceler vatandaşın devlete ve adalete duyduğu bağlılığı güçlendirir.'
    },
    {
      id: 'pgm-23',
      code: 'PGM-23',
      era: 'Anayasa & İdare',
      category: 'anayasa',
      difficulty: 'orta',
      title: 'Kişi Hürriyeti, Güvenliği ve Konut Dokunulmazlığı',
      text:
        'Bireyin bedensel bütünlüğü, serbestçe hareket edebilmesi ve özel yaşam alanının korunması temel insan haklarının çekirdeğini oluşturur. Herkes kişi hürriyeti ve güvenliğine sahiptir; kanunda açıkça gösterilen şekil ve şartlar dışında kimse özgürlüğünden yoksun bırakılamaz. Yakalanan veya tutuklanan kişiye yakalama sebepleri ile hakkındaki iddialar derhal yazılı veya sözlü olarak bildirilir, yakınlarına gecikmeksizin haber verilir ve kişi yasal süresi içinde hakim önüne çıkarılır. Özel hayatın gizliliği ile aile hayatına saygı gösterilmesini isteme hakkı da anayasal güvence altındadır. Usulüne göre verilmiş hakim kararı olmadıkça veya kanunla yetkili kılınmış merciin gecikmesinde sakınca bulunan hallerdeki yazılı emri bulunmadıkça kimsenin üstü, özel kağıtları, eşyası aranamaz ve konutuna girilemez. Yetkili merciin kararı kısa süre içinde görevli hakimin onayına sunulur. Bu sıkı usul güvenceleri, birey ile kamu gücü arasındaki hassas dengeyi korur.'
    },
    {
      id: 'pgm-24',
      code: 'PGM-24',
      era: 'Anayasa & İdare',
      category: 'anayasa',
      difficulty: 'zor',
      title: 'Yargı Bağımsızlığı ve Hakimlik Teminatı',
      text:
        'Adaletin hiçbir etki, baskı veya yönlendirme altında kalmadan gerçekleşebilmesi için yargı yetkisinin tam bir bağımsızlık ve tarafsızlık içinde kullanılması zorunludur. Hakimler görevlerinde bağımsızdırlar; anayasaya, kanuna ve hukuka uygun olarak vicdani kanaatlerine göre hüküm verirler. Hiçbir organ, makam, merci veya kişi yargı yetkisinin kullanılmasında mahkemelere ve hakimlere emir ve talimat veremez, genelge gönderemez, tavsiye ve telkinde bulunamaz. Görülmekte olan bir dava hakkında yasama meclisinde yargı yetkisinin kullanılması ile ilgili soru sorulamaz, görüşme yapılamaz ve herhangi bir beyanda bulunulamaz. Yasama ve yürütme organları ile idare, mahkeme kararlarına uymak zorundadır; bu kararları hiçbir suretle değiştiremez ve yerine getirilmesini geciktiremez. Hakim ve savcılar azlolunamaz, kendileri istemedikçe anayasada gösterilen yaştan önce emekliye ayrılamazlar. Bağımsız yargı, toplumsal barışın ve özgürlüklerin en sarsılmaz teminatıdır.'
    },
    {
      id: 'pgm-25',
      code: 'PGM-25',
      era: 'Anayasa & İdare',
      category: 'anayasa',
      difficulty: 'orta',
      title: 'Kamu Görevlilerinin Ödev ve Sorumlulukları',
      text:
        'Kamu hizmetlerinin düzenli, verimli ve tarafsız biçimde yürütülmesi devlet memurlarının mesleki etik kurallarına bağlılığıyla doğrudan ilişkilidir. Kamu görevlileri, görevlerini yerine getirirken vatandaşlar arasında hiçbir ayrım yapmaksızın eşitlik, nezaket ve dürüstlük ilkeleriyle hareket ederler. Verilen görevleri kanunlara, yönetmeliklere ve hizmet gereklerine uygun şekilde zamanında tamamlamak temel bir sorumluluktur. Devlet memurları görevleri sırasında öğrendikleri gizli bilgi ve belgeleri görevlerinden ayrılsalar dahi yetkili mercilerin izni olmaksızın açıklayamazlar. Kamu kaynaklarının ve kurum demirbaşlarının özenle korunması, israftan kaçınılması ve kurumsal itibarın gözetilmesi her çalışanın ortak ödevidir. Özellikle adliye teşkilatında görev alan personel, vatandaşların en hassas hukuki süreçlerine tanıklık ettiği için sır saklama, sabır, soğukkanlılık ve dakiklik niteliklerini her koşulda korumalıdır. Nitelikli kamu hizmeti güçlü bir devletin en görünür yüzüdür.'
    },
    {
      id: 'pgm-26',
      code: 'PGM-26',
      era: 'Anayasa & İdare',
      category: 'anayasa',
      difficulty: 'zor',
      title: 'İdari İşlemler ve Yargısal Denetim',
      text:
        'İdare, kamu yararını gerçekleştirmek amacıyla tek taraflı iradesiyle hukuki sonuç doğuran işlemler tesis eder. Hukuk devleti ilkesi gereğince idarenin her türlü eylem ve işlemine karşı yargı yolu açıktır. Bir idari işlemin hukuka uygun sayılabilmesi için yetki, şekil, sebep, konu ve maksat unsurlarının tamamının kanuna uygun olması gerekir. Bu unsurlardan herhangi birinde sakatlık bulunması halinde menfaati ihlal edilen ilgililer yasal süresi içinde idare mahkemelerinde iptal davası açabilirler. İdari eylem ve işlemlerden dolayı kişisel hakları doğrudan zarara uğrayan kişiler ise tam yargı davası yoluyla uğradıkları zararın tazminini isteyebilirler. İdari yargı yerleri yalnızca hukuka uygunluk denetimi yapar; idarenin yerine geçerek yerindelik denetimi yapamaz ve idari işlem niteliğinde karar veremez. İdari işlemlerde açık gerekçe gösterilmesi ve başvuru yollarının bildirilmesi vatandaşların hak arama sürecini şeffaf hale getirir.'
    },

    // === KLASİK EDEBİ & ZOR İMLA SINAV METİNLERİ (4 METİN) ===
    {
      id: 'pgm-27',
      code: 'PGM-27',
      era: 'Klasik Sınav',
      category: 'edebiyat',
      difficulty: 'orta',
      title: 'Bilim, Merak ve Eleştirel Düşünce',
      text:
        'İnsanlık tarihindeki bütün büyük keşifler, sıradan görünen olayların ardındaki nedenleri sorgulayan meraklı bir zihinle başlamıştır. Bilimsel düşünce yalnızca laboratuvarlarda deney yapan araştırmacılara özgü bir yöntem değildir; günlük hayatta karşılaştığımız sorunları akıl, gözlem ve kanıt ışığında değerlendirme alışkanlığıdır. Önyargılardan arınmış bir zihin, yeni bir bilgiyle karşılaştığında hemen hüküm vermek yerine kaynağını araştırır, verileri karşılaştırır ve tutarlı sonuçlara ulaşmaya çalışır. Yanılma ihtimalini kabul etmek ve yeni kanıtlar ortaya çıktığında fikrini güncelleyebilmek entelektüel olgunluğun en belirgin göstergesidir. Eğitim kurumlarının temel hedefi, öğrencilere yalnızca hazır bilgileri ezberletmek değil, onlara soru sorma cesareti ve bağımsız analiz yeteneği kazandırmaktır. Bilgiye hızla ulaşılabilen günümüz dünyasında asıl değer, doğru bilgiyi yanıltıcı gürültüden ayırt edebilen eleştirel bakış açısındadır. Merakını diri tutan toplumlar geleceği yalnızca izlemekle kalmaz, onu bizzat şekillendirir.'
    },
    {
      id: 'pgm-28',
      code: 'PGM-28',
      era: 'Klasik Sınav',
      category: 'edebiyat',
      difficulty: 'kolay',
      title: 'Kütüphanelerin Sessiz Hazinesi',
      text:
        'Büyük bir kütüphanenin kapısından içeri adım attığınızda dış dünyanın bütün telaşı bir anda geride kalır. Uzun ahşap masaların üzerinde yanan okuma lambaları, raflar boyunca dizilmiş binlerce cildin sırtlarına sıcak bir ışık düşürür. Her raf, farklı yüzyıllardan süzülüp gelen insan emeğinin, hayallerinin ve tecrübelerinin sessiz bir arşividir. Bir köşede sınavına hazırlanan genç bir aday notlarını düzenlerken, diğer masada tarih araştırmacısı sararmış belgelerin arasında geçmişin izini sürer. Dijital ekranların hayatımızın her anını kuşattığı bu çağda bile kağıt sayfaların kokusu ve kütüphane sessizliğinin verdiği derin odaklanma duygusu yerini hiçbir şeye bırakmamıştır. Ortak bir sessizliği paylaşan insanlar arasında görünmez ama güçlü bir dayanışma doğar. Kitaplarla kurulan samimi dostluk, insana hem geniş bir perspektif hem de kelimelerle düşünme zarafeti armağan eder.'
    },
    {
      id: 'pgm-29',
      code: 'PGM-29',
      era: 'Zor İmla & Hız',
      category: 'zor',
      difficulty: 'zor',
      title: 'Türkçe Ekler, Yumuşak G ve Seri Geçişler',
      text:
        'Değişikliklerin sürdürülebilir biçimde uygulanabilmesi için tüm birimlerin eşgüdüm içinde çalışması gerekmektedir. Öğleden sonraki değerlendirme toplantısında çeşitli bölgelerden gelen gözlem raporları ayrıntılarıyla karşılaştırıldı. Araştırmacılar, doğal kaynakların bilinçsizce tüketilmesinin gelecek kuşakların yaşam koşullarını ağırlaştıracağını vurguladılar. Özellikle yağış rejiminin düzensizleştiği dönemlerde su yönetiminde bilimsel planlama yapılması zorunluluk haline gelmektedir. Üçüncü aşamada görüşülen öneriler çoğunluğun onayıyla kabul edilerek yürürlüğe konuldu. Görevliler, olağanüstü koşullarda dahi soğukkanlılığını koruyarak başvuru dosyalarını gecikmeksizin sonuçlandırdı. Ölçümlerin doğruluğu, sağduyulu kararların alınmasını ve gereksiz tereddütlerin giderilmesini kolaylaştırdı. Düzenli tekrar yapan adaylar güç görünen harf geçişlerinde dahi akıcı bir ritim kazanır.'
    },
    {
      id: 'pgm-30',
      code: 'PGM-30',
      era: 'Zor İmla & Hız',
      category: 'zor',
      difficulty: 'zor',
      title: 'Resmi Yazışma, Sayılar ve Karar Formatı',
      text:
        'Mahkememizin 2026/418 Esas ve 2026/792 Karar sayılı dosyası üzerinde yapılan açık yargılama sonunda gereği düşünüldü. Davacı vekilinin 12 Mart 2026 tarihli dilekçesi, davalı tarafın cevap layihası, 24 Mayıs 2026 tarihli bilirkişi raporu ve toplanan tüm belgeler birlikte incelendi. Dosya kapsamından, taraflar arasında düzenlenen sözleşmede öngörülen yükümlülüklerin kısmen yerine getirildiği, kalan bakiye yönünden ise yasal faiz işletilmesi gerektiği anlaşıldı. Bu itibarla davanın kısmen kabulüne, yargılama giderlerinin haklılık oranına göre paylaştırılmasına, artan gider avansının karar kesinleştiğinde yatırana iadesine, gerekçeli kararın tebliğinden itibaren iki hafta içinde bölge adliye mahkemesi nezdinde istinaf kanun yolu açık olmak üzere hazır bulunan tarafların yüzüne karşı açıkça okunup usulen anlatıldı.'
    },

    // === İCRA KATİPLİĞİ METİNLERİ (3 METİN) ===
    {
      id: 'icra-01',
      code: 'ICRA-01',
      era: 'İcra Katipliği',
      category: 'icra',
      difficulty: 'orta',
      title: 'Ödeme Emri, İtiraz ve Takibin Kesinleşmesi',
      text:
        'Alacaklının yetkili icra müdürlüğüne yazılı veya elektronik ortamda sunduğu takip talebi üzerine icra dairesi borçluya derhal bir ödeme emri düzenleyerek tebliğe çıkarır. Ödeme emrinde alacaklının ve borçlunun kimlik bilgileri, talep edilen alacağın tutarı, işlemiş ve işleyecek faiz oranları ile alacağın dayandığı belge açıkça gösterilir. Borçlu, ödeme emrinin kendisine tebliğ edildiği tarihten itibaren yasal yedi günlük süre içinde icra dairesine başvurarak borca, imzaya veya yetkiye itiraz edebilir. Süresi içinde usulüne uygun biçimde yapılan itiraz takibi kendiliğinden durdurur ve alacaklının takibe devam edebilmesi için itirazın iptali veya kaldırılması yoluna başvurması gerekir. Borçlu belirtilen yasal sürede herhangi bir itirazda bulunmaz ve borcu da ödemezse takip kesinleşir. Kesinleşen takip aşamasında icra katibi dosya evrakını eksiksiz düzenler, tebligat parçalarını kontrol eder ve alacaklı vekilinin taleplerini icra müdürünün onayına sunarak haciz hazırlıklarını gecikmeksizin tamamlar.'
    },
    {
      id: 'icra-02',
      code: 'ICRA-02',
      era: 'İcra Katipliği',
      category: 'icra',
      difficulty: 'zor',
      title: 'Haciz İşlemleri, Kıymet Takdiri ve Satış Usulü',
      text:
        'Takibin kesinleşmesinin ardından alacaklının talebi üzerine borçlunun malvarlığına yönelik sorgulamalar yapılarak hacze kabil taşınır, taşınmaz ve alacakları tespit edilir. İcra müdürlüğü tarafından fiilen veya kayden uygulanan haciz işleminde borçlunun ve ailesinin yaşamını sürdürmesi için zorunlu eşyalar kanun gereği haczedilemez. Mahcuz malların muhafazası ve değer tespiti sırasında düzenlenen haciz tutanağında eşyanın niteliği, adedi, ayırt edici özellikleri ve takdir edilen kıymeti tereddüte yer bırakmayacak biçimde kayda geçirilir. Haczedilen taşınır veya taşınmazlar üzerinde üçüncü kişilerin mülkiyet ya da rehin hakkı iddia etmesi halinde istihkak prosedürü işletilir. Satış aşamasına gelindiğinde elektronik satış portalı üzerinden ilan hazırlanır, artırma tarihleri duyurulur ve ihale süreci mevzuatta öngörülen sürelere uygun şekilde yürütülür. İcra dairelerindeki tüm müzekkere, kıymet takdiri tebliği ve sıra cetveli yazışmalarında katibin dikkati hak kayıplarını önler.'
    },
    {
      id: 'icra-03',
      code: 'ICRA-03',
      era: 'İcra Katipliği',
      category: 'icra',
      difficulty: 'orta',
      title: 'İlamlı İcra, İcra Kefaleti ve Tahliye Süreçleri',
      text:
        'Mahkemelerce verilmiş kesin veya icrası teminat karşılığında mümkün olan ilamların yerine getirilmesi amacıyla başvurulan yol ilamlı icra takibi olarak adlandırılır. İlamlı takiplerde borçluya ödeme emri yerine icra emri tebliğ edilir ve borçlu yalnızca itfa, imhal veya zamanaşımı gibi sınırlı sebeplere dayanarak icranın geri bırakılmasını isteyebilir. Para alacaklarının yanı sıra çocukla kişisel ilişki kurulması, taşınır teslimi ve kiralanan taşınmazın tahliyesi gibi konularda da özel takip hükümleri uygulanır. Haciz sırasında üçüncü bir kişinin borcu ödemeyi taahhüt etmesi veya borçluyla birlikte dosya borcuna kefil olması halinde düzenlenen icra kefalet tutanağı ilam niteliğinde güçlü bir hukuki belge sayılır. İcra dairesi personeli tahsil edilen paraların harç ve vergi kesintilerini doğru hesaplamak, reddiyat makbuzlarını düzenlemek ve dosyadaki emanet kayıtlarını şeffaf biçimde tutmakla yükümlüdür.'
    },

    // === CTE / CEZAEVİ KATİPLİĞİ METİNLERİ (3 METİN) ===
    {
      id: 'cte-01',
      code: 'CTE-01',
      era: 'CTE (Cezaevi)',
      category: 'cte',
      difficulty: 'orta',
      title: 'Ceza İnfaz Kurumlarında Gözlem ve Sınıflandırma',
      text:
        'Ceza infaz kurumlarına kabul edilen hükümlülerin güvenlik düzeyi, barındırma koşulları ve katılacakları iyileştirme programlarının doğru belirlenmesi amacıyla kapsamlı bir gözlem ve sınıflandırma süreci yürütülür. Kuruma ilk kabul sırasında hükümlünün kesinleşmiş mahkeme ilamı, müddetnamesi, kimlik kayıtları ve sağlık raporları infaz bürosu tarafından titizlikle incelenerek elektronik ortama aktarılır. Gözlem ve sınıflandırma merkezlerinde veya idare ve gözlem kurullarında kişinin işlediği suçun niteliği, geçmiş yaşam öyküsü, eğitim durumu ve psikososyal ihtiyaçları çok yönlü değerlendirilir. İyi hal değerlendirmesi, yalnızca disiplin cezası almamayı değil, aynı zamanda kurallara uyumu, çalışma isteğini ve topluma uyum çabasını birlikte kapsar. Cezaevi katibi infaz dosyalarındaki tarih hesaplamalarını, kurul kararlarını, nakil evrakını ve savcılık yazışmalarını hatasız şekilde tutanağa bağlayarak infaz adaletinin düzenli işlemesine katkı sunar.'
    },
    {
      id: 'cte-02',
      code: 'CTE-02',
      era: 'CTE (Cezaevi)',
      category: 'cte',
      difficulty: 'orta',
      title: 'Hükümlü Hakları, İyileştirme ve Eğitim Programları',
      text:
        'Çağdaş infaz hukukunun temel amacı, özgürlüğünden yoksun bırakılan bireylerin insan onuruna saygılı koşullarda barındırılması ve tahliye sonrasında suçtan uzak bir yaşam sürdürebilmeleri için gerekli donanımı kazanmalarıdır. Hükümlüler kurum güvenliğini ve düzenini bozmamak kaydıyla avukatlarıyla görüşme, yakınlarıyla telefon veya açık görüş yapma, mektup gönderme, kütüphaneden yararlanma ve sağlık hizmetlerine erişme haklarına sahiptir. Kurum bünyesinde açılan okuma yazma kursları, mesleki eğitim atölyeleri, açık öğretim sınav destekleri ve psiko-sosyal rehberlik seminerleri hükümlünün yeniden topluma kazandırılmasını destekler. İnfaz katibi eğitim ve işyurdu faaliyetlerine ilişkin yazışmaları, dilekçe kayıtlarını, ziyaretçi izin listelerini ve kurum içi onay belgelerini zamanında hazırlar. Her resmi belgede açık, sade ve mevzuata uygun ifade kullanılması kurumsal işleyişin temel güvencesidir.'
    },
    {
      id: 'cte-03',
      code: 'CTE-03',
      era: 'CTE (Cezaevi)',
      category: 'cte',
      difficulty: 'zor',
      title: 'Denetimli Serbestlik, Koşullu Salıverme ve İnfaz Takibi',
      text:
        'Cezasının belirli bir bölümünü ceza infaz kurumunda iyi halli olarak geçiren hükümlülerin toplum içinde takip edilerek yeniden suç işlemelerinin önlenmesi amacıyla koşullu salıverme ve denetimli serbestlik tedbirleri uygulanır. İnfaz süresinin hesaplanmasında mahsup süreleri, yaş koşulları, tekerrür hükümleri ve yasal indirim oranları dikkatle kontrol edilerek kesinleştirilmiş müddetname hazırlanır. Koşullu salıverilmesine kanunda öngörülen süre kalan ve iyi halli olduğu idare ve gözlem kurulu kararıyla tespit edilen hükümlüler, infaz hakiminin onayıyla denetimli serbestlik kapsamında serbest bırakılabilir. Denetimli serbestlik müdürlüğü tarafından hazırlanan bireysel denetim planında kişinin imza yükümlülüğü, kamuya yararlı işte çalışma veya rehabilitasyon programlarına katılım esasları belirlenir. Tüm bu süreçlerde sürelerin tek bir gün dahi şaşmaması için infaz ve cezaevi katiplerinin yüksek dikkat, hız ve dosya hakimiyeti büyük önem taşır.'
    }
  ];

  // Parse bulk pasted texts (splits on blank lines or "Metin X" headings)
  function parseBulkTexts(rawText) {
    const trimmed = (rawText || '').trim();
    if (!trimmed) return [];

    // Try splitting by explicit "Metin 1", "METİN 2", or double blank line separators (=== / ---)
    let chunks = trimmed.split(/(?:\r?\n){2,}(?=(?:metin|METİN|Metin)\s*\d+)|(?:\r?\n)[=\-]{3,}(?:\r?\n)/g)
      .map(c => c.trim())
      .filter(c => c.split(/\s+/).length >= 12);

    if (chunks.length <= 1) {
      chunks = [trimmed];
    }

    return chunks.map((chunk, idx) => {
      const lines = chunk.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
      let title = `İçe Aktarılan Metin #${idx + 1}`;
      let body = chunk;
      if (lines.length >= 2 && lines[0].length <= 68 && lines[0].split(/\s+/).length <= 9) {
        title = lines[0].replace(/[:\-–]+$/, '').trim();
        body = lines.slice(1).join(' ');
      } else {
        body = lines.join(' ');
      }
      body = body.replace(/\s+/g, ' ').trim();
      return {
        id: 'usr_' + Date.now().toString(36) + '_' + idx + '_' + Math.random().toString(36).slice(2, 5),
        code: 'KENDİ',
        era: 'Kendi Arşivim',
        category: 'ozel_arsiv',
        difficulty: 'ozel',
        title,
        text: body
      };
    });
  }

  function countWords(text) {
    return (text || '').trim().split(/\s+/).filter(Boolean).length;
  }

  function getAllArchiveTexts() {
    const custom = (KA.storage && KA.storage.getCustomArchive) ? KA.storage.getCustomArchive() : [];
    const extra = KA.archiveExtra || [];
    const base = (KA.texts && KA.texts.EXAM_TEXTS) ? KA.texts.EXAM_TEXTS : [];
    // Deduplicate by id: custom first, then PGM_ARCHIVE, then EXTRA_ARCHIVE, then base EXAM_TEXTS
    const seen = new Set();
    const list = [];
    [...custom, ...PGM_ARCHIVE, ...extra, ...base].forEach(item => {
      if (!item || seen.has(item.id)) return;
      seen.add(item.id);
      list.push(item);
    });
    return list;
  }

  window.KA.archive = {
    PGM_ARCHIVE,
    parseBulkTexts,
    countWords,
    getAllArchiveTexts
  };
})();
