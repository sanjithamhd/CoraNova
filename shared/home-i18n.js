/* CoraNova homepage: Arabic / English switch.
   The English page is the source. In Arabic, each visible text, image description and map label is swapped
   for its translation below, and the page turns right-to-left. The choice is remembered and shared with the
   platform and citizen pages (localStorage "coranova.lang"). Arabic strings should be checked by a native speaker. */
(function () {
  'use strict';

  var TEXT = {
    'CoraNova · From Space to Shore · Al Dhafra, UAE': 'كورا نوفا · من الفضاء إلى الشاطئ · الظفرة، الإمارات',
    'Skip to content': 'انتقل إلى المحتوى',
    'Home': 'الرئيسية',
    'The Challenge': 'التحدي',
    'How It Works': 'كيف يعمل',
    'Our Coast': 'ساحلنا',
    'About Us': 'من نحن',
    'Explore Platform': 'استكشف المنصة',
    'Menu': 'القائمة',

    'Al Dhafra · Abu Dhabi · United Arab Emirates': 'الظفرة · أبوظبي · الإمارات العربية المتحدة',
    'From Space to Shore.': 'من الفضاء إلى الشاطئ.',
    'Watching over the waters of Al Dhafra.': 'نراقب مياه الظفرة.',
    'An early-warning system using satellite observations to identify unusual changes in coastal water and help protect the Mirfa–Marawah coastline.':
      'نظام إنذار مبكر يستخدم رصد الأقمار الصناعية لاكتشاف التغيرات غير المعتادة في المياه الساحلية، ويساعد على حماية ساحل المرفأ ومروح.',
    'Explore the Platform': 'استكشف المنصة',
    'Discover How It Works': 'اكتشف كيف يعمل',
    'Bu Tinah, Marawah Marine Biosphere Reserve · Photo: Aenaon, Wikimedia Commons': 'بوطينة، محمية مروح البحرية للمحيط الحيوي · الصورة: Aenaon، ويكيميديا كومنز',

    'An Invisible Threat Beneath the Surface.': 'خطر خفي تحت السطح.',
    'Harmful algal blooms are sudden surges of microscopic algae. Some turn the water green, brown or red; many begin unseen. On this coast, the same water feeds seagrass meadows and a desalination plant.':
      'ازدهار الطحالب الضارة هو تكاثر مفاجئ لطحالب مجهرية. بعضه يلوّن المياه بالأخضر أو البني أو الأحمر، وكثير منه يبدأ دون أن يُرى. وعلى هذا الساحل، تغذّي المياه نفسها مروج الأعشاب البحرية ومحطة لتحلية المياه.',
    'Clear water.': 'مياه صافية.',
    'Coral reefs fringe the UAE’s shore and islands · Landsat 7, NASA (public domain)': 'شعاب مرجانية تحيط بشواطئ الإمارات وجزرها · Landsat 7، ناسا (ملكية عامة)',
    'Changed water.': 'مياه متغيرة.',
    'Blooms and sediment swirl across the Gulf · MODIS, NASA (public domain)': 'ازدهار طحالب ورواسب تدور في الخليج · MODIS، ناسا (ملكية عامة)',
    'Marine life': 'الحياة البحرية',
    'As a bloom dies and bacteria break it down, oxygen in the water can fall, threatening fish and other animals.':
      'عندما يموت الازدهار وتحلّله البكتيريا، قد ينخفض الأكسجين في الماء فيهدد الأسماك والكائنات الأخرى.',
    'Seagrass': 'الأعشاب البحرية',
    'Cloudy, discoloured water blocks the sunlight that seagrass meadows, and the dugongs that graze them, depend on.':
      'المياه العكرة المتغيرة اللون تحجب ضوء الشمس الذي تعتمد عليه مروج الأعشاب البحرية وأبقار البحر التي ترعى فيها.',
    'Water quality': 'جودة المياه',
    'Some bloom species release toxins; others change the colour, smell and chemistry of coastal water.':
      'بعض أنواع الازدهار تطلق سموماً، وبعضها يغيّر لون المياه الساحلية ورائحتها وكيمياءها.',
    'Desalination': 'تحلية المياه',
    'Blooms can clog seawater intakes and filters, putting pressure on plants that supply drinking water.':
      'قد يسد الازدهار مآخذ مياه البحر ومرشحاتها، فيضغط على المحطات التي توفر مياه الشرب.',

    'The Monitoring Gap': 'فجوة الرصد',
    'A large sea, checked at a few points.': 'بحر واسع يُفحص في نقاط قليلة.',
    'Buoys and boat sampling are accurate, but only where and when they are taken. Between them, a bloom can start, spread and fade without anyone seeing it.':
      'العوامات وأخذ العينات بالقوارب دقيقة، لكن في مكانها ووقتها فقط. وبينها قد يبدأ ازدهار الطحالب وينتشر ويختفي دون أن يراه أحد.',
    'Marawah Marine Biosphere Reserve': 'محمية مروح البحرية للمحيط الحيوي',
    'monitoring buoys, referenced in our project research': 'عوامتا رصد، بحسب بحث مشروعنا',
    'sampling visits a year at Mirfa, referenced in our project research': 'زيارات لأخذ العينات سنوياً في المرفأ، بحسب بحث مشروعنا',
    'algal bloom incidents in Abu Dhabi in 2023, compared with 19 in 2021': 'حادثة ازدهار طحالب في أبوظبي عام 2023، مقارنة بـ 19 عام 2021',
    'Sources: Protected Planet (WDPA) and Visit Abu Dhabi for the reserve area;': 'المصادر: Protected Planet (WDPA) و«زوروا أبوظبي» لمساحة المحمية؛',
    'Environment Agency – Abu Dhabi, Marine Water Quality Annual Report 2024': 'هيئة البيئة – أبوظبي، التقرير السنوي لجودة المياه البحرية 2024',
    'for bloom incidents. Buoy and visit figures come from our project research and have not been independently validated.':
      'لحوادث الازدهار. أرقام العوامات والزيارات من بحث مشروعنا ولم يتم التحقق منها بشكل مستقل.',

    'Our Solution': 'حلّنا',
    'Seeing What the Shoreline Cannot.': 'نرى ما لا يراه الشاطئ.',
    'CoraNova compares every new Sentinel-2 image of the coast with five years of history for the same spot and season. Where the water looks unusual, it shows the evidence and helps people decide where to look first.':
      'يقارن كورا نوفا كل صورة جديدة للساحل من Sentinel-2 بتاريخ خمس سنوات للموقع نفسه في الموسم ذاته. وحيث تبدو المياه غير معتادة، يعرض الأدلة ويساعد على تحديد أين يُنظر أولاً.',
    'Satellite intelligence · Al Dhafra, UAE': 'معلومات من الأقمار الصناعية · الظفرة، الإمارات',
    'One Coastline. A View From Space.': 'ساحل واحد. نظرة من الفضاء.',
    'By observing changes across the Mirfa–Marawah coastline, CoraNova helps identify unusual water patterns and direct attention towards locations that may require investigation.':
      'برصد التغيرات على امتداد ساحل المرفأ ومروح، يساعد كورا نوفا على اكتشاف أنماط المياه غير المعتادة وتوجيه الاهتمام إلى المواقع التي قد تحتاج إلى تحقق.',
    'free European satellite images, 10–20 m detail, a new view every few days': 'صور أقمار صناعية أوروبية مجانية بدقة 10–20 م، ومشهد جديد كل بضعة أيام',
    'the history each new image is compared with': 'التاريخ الذي تُقارن به كل صورة جديدة',
    'where the comparison runs': 'حيث تجري المقارنة',
    'Illustration of the idea, not live satellite tracking.': 'رسم توضيحي للفكرة، وليس تتبعاً حياً للقمر الصناعي.',
    'See': 'رصد',
    'Check': 'تحقق',
    'Act': 'استجابة',
    'The satellite console looks at the whole coast at once. For a chosen date it marks every patch of water whose colour is far from that spot’s own normal, after removing clouds and haze.':
      'تنظر منصة الأقمار الصناعية إلى الساحل كله دفعة واحدة. ولتاريخ محدد، تحدد كل بقعة مياه يبتعد لونها عن المعتاد لذلك الموقع، بعد إزالة الغيوم والضباب.',
    'Clouds masked with Cloud Score+, plus a 300 m border': 'حجب الغيوم بأداة Cloud Score+ مع هامش 300 م',
    'Chlorophyll, turbidity and floating-algae indices': 'مؤشرات الكلوروفيل والعكارة والطحالب الطافية',
    'Only water seen in at least 95% of past images': 'فقط المياه الظاهرة في 95% على الأقل من الصور السابقة',
    'Open the satellite console': 'افتح منصة الأقمار الصناعية',
    'The real CoraNova console on Google Earth Engine · Contains modified Copernicus Sentinel data': 'منصة كورا نوفا الحقيقية على Google Earth Engine · تحتوي على بيانات Copernicus Sentinel معدّلة',
    'Each flagged patch arrives with its evidence. CoraNova scores it against eight checks and says plainly when it is more likely sea floor, tide or sediment than a bloom.':
      'تصل كل بقعة مرصودة مع أدلتها. يقيّمها كورا نوفا بثمانية فحوص، ويوضح صراحةً متى يُرجّح أن تكون قاع البحر أو المد أو الرواسب لا ازدهاراً للطحالب.',
    'How far each index is from normal, in standard deviations': 'مدى ابتعاد كل مؤشر عن المعتاد، بالانحرافات المعيارية',
    'Checks for clouds, tile seams, shallow sea floor and sediment': 'فحوص للغيوم وحواف الصور والقاع الضحل والرواسب',
    'High, medium or low confidence, with the reasons shown': 'ثقة عالية أو متوسطة أو منخفضة، مع عرض الأسباب',
    'Open Investigations': 'افتح التحقيقات',
    'A real patch from 6 Dec 2026, rated low confidence: likely sea floor and tide, not a bloom': 'بقعة حقيقية من 6 ديسمبر 2026 بثقة منخفضة: على الأرجح قاع البحر والمد، لا ازدهار طحالب',
    'Rangers and scientists decide where to go first. With one click they can ask people near the spot for a photo, open an investigation and record field readings and the lab result.':
      'يقرر الحراس والعلماء أين يذهبون أولاً. وبنقرة واحدة يمكنهم طلب صورة من الموجودين قرب الموقع، وفتح تحقيق، وتسجيل القراءات الميدانية ونتيجة المختبر.',
    '“Satellite asks you” link, QR code and WhatsApp message': 'رابط «القمر الصناعي يسألك» ورمز QR ورسالة واتساب',
    'Field checklist, oxygen and gas readings, response taken': 'قائمة فحص ميدانية، وقراءات الأكسجين والغازات، والإجراء المتخذ',
    'Every alert tracked from detection to response': 'متابعة كل تنبيه من الرصد حتى الاستجابة',
    'See the public reporting app': 'شاهد تطبيق البلاغات العامة',
    'A real verification request and the alert journey tracker (investigation entries in testing)': 'طلب تحقق حقيقي ومتتبع مسار التنبيه (إدخالات التحقيق من الاختبار)',
    'Early warning, not a diagnosis.': 'إنذار مبكر، لا تشخيص.',
    'CoraNova flags places worth checking. Only a laboratory test of a water sample can confirm a harmful algal bloom.':
      'يحدد كورا نوفا أماكن تستحق الفحص. ولا يؤكد ازدهار الطحالب الضارة إلا فحص مخبري لعينة من المياه.',

    'Explore the Coast. Understand the Signals.': 'استكشف الساحل. افهم الإشارات.',
    'Discover how CoraNova brings satellite observations, coastal intelligence and environmental investigation together in one monitoring experience.':
      'اكتشف كيف يجمع كورا نوفا رصد الأقمار الصناعية والمعرفة الساحلية والتحقيق البيئي في تجربة رصد واحدة.',
    'Screenshots of the working prototype with the real 6 Dec 2026 satellite alerts. Staff screens are shown with a demo account.':
      'لقطات من النموذج الأولي العامل مع تنبيهات الأقمار الصناعية الحقيقية ليوم 6 ديسمبر 2026. شاشات الموظفين معروضة بحساب تجريبي.',
    'Coastal Monitoring': 'رصد الساحل',
    'Explore the Mirfa–Marawah coastline through satellite observations.': 'استكشف ساحل المرفأ ومروح عبر رصد الأقمار الصناعية.',
    'Satellite console': 'منصة الأقمار الصناعية',
    'Anomaly Investigation': 'التحقيق في الحالات غير المعتادة',
    'Understand unusual water patterns and examine available supporting evidence.': 'افهم أنماط المياه غير المعتادة وافحص الأدلة الداعمة المتاحة.',
    'Investigations': 'التحقيقات',
    'Community Observations': 'ملاحظات المجتمع',
    'Connect local observations with environmental monitoring.': 'اربط ملاحظات السكان بالرصد البيئي.',
    'Report to Protect': 'أبلغ لتحمي',
    'Launch CoraNova Platform': 'افتح منصة كورا نوفا',
    'Report a Coastal Observation': 'أبلغ عن ملاحظة ساحلية',

    'Dunes of Al Dhafra, east of Liwa Oasis · Photo: Nepenthes, Wikimedia Commons': 'كثبان الظفرة شرق واحة ليوا · الصورة: Nepenthes، ويكيميديا كومنز',
    'A Coastline Worth Protecting.': 'ساحل يستحق الحماية.',
    'On Al Dhafra’s western shore, desert meets a shallow, living sea. The same water holds seagrass, coral and dugongs, and is drawn in at Mirfa to make drinking water. That is why CoraNova watches it.':
      'على الساحل الغربي للظفرة، تلتقي الصحراء ببحر ضحل نابض بالحياة. تحتضن المياه نفسها الأعشاب البحرية والمرجان وأبقار البحر، وتُسحب في المرفأ لإنتاج مياه الشرب. لهذا يراقبها كورا نوفا.',
    'The Mirfa–Marawah coast': 'ساحل المرفأ ومروح',
    'One stretch of sea, seen from above.': 'امتداد واحد من البحر، من الأعلى.',
    'Choose a place to see where it sits. The band crossing the map shows how a Sentinel-2 satellite pass sweeps the whole coast at once.':
      'اختر مكاناً لترى موقعه. يوضح الشريط العابر للخريطة كيف يمسح مرور القمر الصناعي Sentinel-2 الساحل كله دفعة واحدة.',
    'Al Dhafra coast': 'ساحل الظفرة',
    'From Bu Tinah in the north-west to Abu al Abyad in the east, the reserve’s islands, shoals and seagrass lie between the open Gulf and the mainland.':
      'من بوطينة في الشمال الغربي إلى أبو الأبيض في الشرق، تمتد جزر المحمية وضحاضحها وأعشابها البحرية بين الخليج المفتوح والبر.',
    'Bu Tinah': 'بوطينة',
    'Marawah': 'مروح',
    'Al Mirfa': 'المرفأ',
    'Abu al Abyad': 'أبو الأبيض',
    'N ↑': 'ش ↑',
    'Place positions from published coordinates. Coastline, shoals and the satellite band are drawn schematically, not to scale.':
      'مواقع الأماكن من إحداثيات منشورة. الساحل والضحاضح وشريط القمر الصناعي مرسومة بشكل تخطيطي، لا بمقياس رسم.',
    'Al Mirfa from space: Sentinel-2, 26 Nov 2025 · From the CoraNova console. Small orange marks are patches the console flagged that day.':
      'المرفأ من الفضاء: Sentinel-2، 26 نوفمبر 2025 · من منصة كورا نوفا. العلامات البرتقالية الصغيرة بقع رصدتها المنصة ذلك اليوم.',
    'Al Mirfa · 24.1° N, 53.4° E': 'المرفأ · 24.1° شمالاً، 53.4° شرقاً',
    'A coastal town with a long fishing and maritime heritage and a public beach facing the Gulf. Nearby, the Mirfa power and water complex draws seawater to make drinking water, so the health of this water reaches far inland.':
      'بلدة ساحلية ذات تراث عريق في الصيد والبحر، وشاطئ عام يطل على الخليج. وبالقرب منها يسحب مجمع المرفأ للطاقة والمياه مياه البحر لإنتاج مياه الشرب، فتمتد صحة هذه المياه إلى عمق البر.',
    'Marawah area from space: Sentinel-2 seasonal median, 2021–2025 · From the CoraNova console': 'منطقة مروح من الفضاء: الوسيط الموسمي من Sentinel-2، 2021–2025 · من منصة كورا نوفا',
    'The UAE’s first UNESCO-recognised marine biosphere reserve. Its 4,255 km² of shallow sea, islands and sandbanks hold seagrass beds, coral reefs and mangroves, and the world’s second-largest dugong community.':
      'أول محمية بحرية للمحيط الحيوي في الإمارات تعترف بها اليونسكو. تضم مساحتها البالغة 4,255 كم² من البحر الضحل والجزر والكثبان الرملية مروجاً من الأعشاب البحرية وشعاباً مرجانية وأشجار قرم، وثاني أكبر تجمع لأبقار البحر في العالم.',
    'This is a real satellite view, not a photograph: the same Sentinel-2 data CoraNova uses to watch the water.':
      'هذا مشهد حقيقي من القمر الصناعي، لا صورة فوتوغرافية: بيانات Sentinel-2 نفسها التي يراقب بها كورا نوفا المياه.',
    'Hawksbill turtle, regional photo from the Ad Dimaniyat Islands, Oman · Photo: Diego Delso, Wikimedia Commons': 'سلحفاة صقرية المنقار، صورة إقليمية من جزر الديمانيات في عُمان · الصورة: Diego Delso، ويكيميديا كومنز',
    'Bu Tinah · core area of the reserve': 'بوطينة · المنطقة المركزية في المحمية',
    'A cluster of low islands and shoals inside the Marawah reserve, kept as a protected core area with very little human activity. Its clear shallows are feeding grounds for dugongs and for hawksbill and green turtles, among coral and seagrass.':
      'مجموعة من الجزر المنخفضة والضحاضح داخل محمية مروح، تُحفظ منطقةً مركزية محمية بنشاط بشري قليل جداً. مياهها الضحلة الصافية مناطق تغذية لأبقار البحر وللسلاحف الصقرية المنقار والخضراء، بين المرجان والأعشاب البحرية.',
    'The aerial photograph at the top of this page is Bu Tinah.': 'الصورة الجوية أعلى هذه الصفحة هي بوطينة.',

    'Who we protect': 'من نحمي',
    'A meadow under the sea, and the gentle giants that graze it.': 'مروج تحت البحر، والعمالقة اللطيفة التي ترعاها.',
    'The Marawah reserve shelters the world’s second-largest dugong community. Dugongs feed almost only on seagrass, so the meadows and the dugongs rise and fall together.':
      'تؤوي محمية مروح ثاني أكبر تجمع لأبقار البحر في العالم. تتغذى أبقار البحر تقريباً على الأعشاب البحرية وحدها، فتزدهر المروج والأبقار معاً وتتراجع معاً.',
    'Seagrass meadows': 'مروج الأعشاب البحرية',
    'Nursery for fish and shrimp, food for dugongs and green turtles, and a store of blue carbon. They need clear, sunlit water.':
      'حضانة للأسماك والروبيان، وغذاء لأبقار البحر والسلاحف الخضراء، ومخزن للكربون الأزرق. تحتاج إلى مياه صافية مشمسة.',
    'Dugongs and turtles': 'أبقار البحر والسلاحف',
    'Dugongs graze the meadows; hawksbill and green turtles feed among coral and seagrass and nest on quiet islands.':
      'ترعى أبقار البحر في المروج، وتتغذى السلاحف الصقرية المنقار والخضراء بين المرجان والأعشاب البحرية وتعشش على الجزر الهادئة.',
    'Coastal communities': 'المجتمعات الساحلية',
    'Fishing families, Mirfa’s residents and everyone who drinks water made from this sea.': 'أسر الصيادين وسكان المرفأ وكل من يشرب مياهاً تُنتج من هذا البحر.',
    'Dugong in a seagrass meadow, regional photo from Marsa Abu Dabbab, Red Sea · Photo: Ruth and Dave, Wikimedia Commons': 'بقرة بحر في مرج من الأعشاب البحرية، صورة إقليمية من مرسى أبو دباب، البحر الأحمر · الصورة: Ruth and Dave، ويكيميديا كومنز',

    'Fishing among the mangroves, Abu Dhabi · Photo: Wikimedia Commons contributor': 'صيد بين أشجار القرم، أبوظبي · الصورة: مساهم في ويكيميديا كومنز',
    'Community participation': 'مشاركة المجتمع',
    'Protecting the Coast Takes All of Us.': 'حماية الساحل مسؤوليتنا جميعاً.',
    'A satellite sees colour. People on the shore see the rest: a photo, a smell, dead fish at the waterline. Their reports are matched to nearby alerts.':
      'يرى القمر الصناعي اللون، ويرى الناس على الشاطئ الباقي: صورة، رائحة، أسماك نافقة عند حافة الماء. وتُربط بلاغاتهم بالتنبيهات القريبة.',
    'Scientists': 'العلماء',
    'read the signals and plan sampling': 'يقرؤون الإشارات ويخططون لأخذ العينات',
    'Rangers': 'الحراس',
    'decide where boats go first': 'يقررون أين تذهب القوارب أولاً',
    'Fishermen': 'الصيادون',
    'see changes at sea every day': 'يرون تغيرات البحر كل يوم',
    'Coastal residents': 'سكان الساحل',
    'know what normal looks like': 'يعرفون شكل المعتاد',
    'Beach visitors': 'زوار الشاطئ',
    'can send a photo in under a minute': 'يمكنهم إرسال صورة في أقل من دقيقة',
    'Arabic and English, no sign-up needed.': 'بالعربية والإنجليزية، دون حاجة إلى تسجيل.',

    'About Us · Anthos Terra': 'من نحن · أنثوس تيرا',
    'Why we built CoraNova.': 'لماذا بنينا كورا نوفا.',
    'We are Anthos Terra, a student team from the University of West London, Ras Al Khaimah, and the Dubai College of Tourism, competing in Tatweer Hackathon Edition 2 on the Environment track.':
      'نحن أنثوس تيرا، فريق طلابي من جامعة غرب لندن في رأس الخيمة وكلية دبي للسياحة، نشارك في هاكاثون تطوير، النسخة الثانية، ضمن مسار البيئة.',
    'Al Dhafra’s coast supports extraordinary marine life and an essential water supply, yet no one can watch all of it from the water. We built CoraNova to test whether free satellite data, careful science and the people of the coast could together spot unusual changes sooner.':
      'يدعم ساحل الظفرة حياة بحرية استثنائية ومصدراً أساسياً للمياه، لكن لا أحد يستطيع مراقبته كله من الماء. بنينا كورا نوفا لنختبر ما إذا كانت بيانات الأقمار الصناعية المجانية والعلم الدقيق وأهل الساحل قادرين معاً على رصد التغيرات غير المعتادة أبكر.',
    'Team': 'الفريق',
    'Anthos Terra': 'أنثوس تيرا',
    'Project': 'المشروع',
    'CoraNova — From Space to Shore': 'كورا نوفا — من الفضاء إلى الشاطئ',
    'Location': 'الموقع',
    'Al Dhafra, Abu Dhabi, UAE': 'الظفرة، أبوظبي، الإمارات',
    'Event': 'الفعالية',
    'Tatweer Hackathon Edition 2 · Environment': 'هاكاثون تطوير، النسخة الثانية · البيئة',
    'Satellite analysis': 'تحليل بيانات الأقمار الصناعية',
    'Front end and UI': 'الواجهة الأمامية وتصميم الواجهة',
    'Back end': 'الأنظمة الخلفية',
    'Testing and documentation': 'الاختبار والتوثيق',
    'Site research and geographical analysis': 'بحث الموقع والتحليل الجغرافي',

    'The sea doesn’t always tell us when something is wrong. Now, we have a way to listen.': 'البحر لا يخبرنا دائماً حين يحدث خطب ما. والآن، لدينا وسيلة للإصغاء.',
    'The Future of This Coast Starts With What We Notice Today.': 'مستقبل هذا الساحل يبدأ بما نلاحظه اليوم.',
    'Abu al Abyad and the Abu Dhabi coast from the International Space Station · NASA (public domain)': 'أبو الأبيض وساحل أبوظبي من محطة الفضاء الدولية · ناسا (ملكية عامة)',

    'Satellite early warning of harmful algal blooms along the Mirfa–Marawah coastline.': 'إنذار مبكر بالأقمار الصناعية لازدهار الطحالب الضارة على امتداد ساحل المرفأ ومروح.',
    'CoraNova — From Space to Shore.': 'كورا نوفا — من الفضاء إلى الشاطئ.',
    'Explore': 'استكشف',
    'About Anthos Terra': 'عن أنثوس تيرا',
    'Platform': 'المنصة',
    'Staff sign-in': 'دخول الموظفين',
    'Where': 'أين',
    'Tatweer Hackathon Edition 2 · Environment Track': 'هاكاثون تطوير، النسخة الثانية · مسار البيئة',
    'Image credits': 'مصادر الصور',
    'Bu Tinah island, aerial': 'جزيرة بوطينة، صورة جوية',
    'Dunes east of Liwa Oasis': 'كثبان شرق واحة ليوا',
    'Hawksbill turtle, Ad Dimaniyat Islands, Oman': 'سلحفاة صقرية المنقار، جزر الديمانيات، عُمان',
    'Dugong in seagrass, Marsa Abu Dabbab, Red Sea': 'بقرة بحر بين الأعشاب البحرية، مرسى أبو دباب، البحر الأحمر',
    'Coral reefs in the Persian Gulf (Landsat 7)': 'شعاب مرجانية في الخليج (Landsat 7)',
    '· NASA, public domain': '· ناسا، ملكية عامة',
    'Blooms, sediment and contrails over the Persian Gulf (MODIS)': 'ازدهار طحالب ورواسب وآثار طائرات فوق الخليج (MODIS)',
    'Fisherman at Eastern Mangroves, Abu Dhabi': 'صياد في القرم الشرقي، أبوظبي',
    '· Wikimedia Commons contributor': '· مساهم في ويكيميديا كومنز',
    'Abu al Abyad from the ISS (ISS039-E-1986)': 'أبو الأبيض من محطة الفضاء الدولية (ISS039-E-1986)',
    'Sentinel-2 views and console screenshots: contains modified Copernicus Sentinel data (ESA), processed in the CoraNova console':
      'مشاهد Sentinel-2 ولقطات المنصة: تحتوي على بيانات Copernicus Sentinel معدّلة (وكالة الفضاء الأوروبية)، عولجت في منصة كورا نوفا',
    'Product screenshots: the CoraNova prototype, captured by the team': 'لقطات المنتج: النموذج الأولي لكورا نوفا، التقطها الفريق',
    'Wikimedia Commons images are used under the licence shown on each file page; NASA images are in the public domain. Regional photos are labelled with the place they were taken.':
      'صور ويكيميديا كومنز مستخدمة وفق الترخيص المبيّن في صفحة كل ملف، وصور ناسا ملكية عامة. الصور الإقليمية موسومة بالمكان الذي التُقطت فيه.',
    'Read more': 'اقرأ المزيد'
  };

  // Image descriptions, labels and map texts (attributes)
  var ATTR = {
    'CoraNova, back to the top': 'كورا نوفا، العودة إلى الأعلى',
    'Main': 'القائمة الرئيسية',
    'Footer': 'تذييل الصفحة',
    'Platform': 'المنصة',
    'How CoraNova works': 'كيف يعمل كورا نوفا',
    'Aerial photograph of Bu Tinah island, off the western coast of Abu Dhabi, Al Dhafra': 'صورة جوية لجزيرة بوطينة قبالة الساحل الغربي لأبوظبي، الظفرة',
    'Landsat satellite image of pale green coral reefs fringing the shoreline and islands of the United Arab Emirates': 'صورة من القمر الصناعي Landsat لشعاب مرجانية خضراء فاتحة تحيط بشواطئ الإمارات وجزرها',
    'MODIS satellite image of algal blooms and sediment swirling in the Persian Gulf': 'صورة من القمر الصناعي MODIS لازدهار طحالب ورواسب تدور في الخليج',
    'Illustration: a satellite crossing the Arabian Gulf, its beam over the Mirfa–Marawah coast of Al Dhafra': 'رسم توضيحي: قمر صناعي يعبر الخليج العربي وشعاعه فوق ساحل المرفأ ومروح في الظفرة',
    'The CoraNova satellite console in Google Earth Engine: a Sentinel-2 view of the Al Dhafra coast with unusual water patches marked': 'منصة كورا نوفا على Google Earth Engine: مشهد Sentinel-2 لساحل الظفرة مع تحديد بقع المياه غير المعتادة',
    'An alert card from CoraNova Investigations showing a low confidence score, index bars and a list of evidence checks for a patch near Marawah': 'بطاقة تنبيه من تحقيقات كورا نوفا تعرض ثقة منخفضة وأشرطة المؤشرات وقائمة فحوص الأدلة لبقعة قرب مروح',
    'A verification request in CoraNova with the patch coordinates, the question for people on the shore, a QR code and buttons to copy the link or share on WhatsApp': 'طلب تحقق في كورا نوفا بإحداثيات البقعة والسؤال الموجّه لرواد الشاطئ ورمز QR وأزرار لنسخ الرابط أو المشاركة عبر واتساب',
    'The alert journey tracker: detected, reviewed, request sent, shore reports, investigation, lab result, response': 'متتبع مسار التنبيه: رُصد، رُوجع، أُرسل الطلب، بلاغات الشاطئ، التحقيق، نتيجة المختبر، الاستجابة',
    'CoraNova Investigations: the satellite alerts page with the CSV import, filters for date, status and confidence, and an alert card with its journey tracker': 'تحقيقات كورا نوفا: صفحة تنبيهات الأقمار الصناعية مع استيراد CSV وفلاتر التاريخ والحالة والثقة، وبطاقة تنبيه مع متتبع مسارها',
    'Report to Protect on a phone: a Satellite asks you card with the requested location and date, and a Start a report button': 'تطبيق «أبلغ لتحمي» على الهاتف: بطاقة «القمر الصناعي يسألك» بالموقع والتاريخ المطلوبين، وزر لبدء البلاغ',
    'Sand dunes east of Liwa Oasis in Al Dhafra, Abu Dhabi': 'كثبان رملية شرق واحة ليوا في الظفرة، أبوظبي',
    'Copernicus Sentinel-2 view of the Al Mirfa coast: the town and harbour on the shore, the seawater intake, and shallow turquoise flats offshore': 'مشهد Copernicus Sentinel-2 لساحل المرفأ: البلدة والميناء على الشاطئ، ومأخذ مياه البحر، ومسطحات ضحلة فيروزية في البحر',
    'Copernicus Sentinel-2 view of shallow turquoise water, sandbanks and seagrass flats in the Marawah area, seasonal median 2021 to 2025': 'مشهد Copernicus Sentinel-2 لمياه ضحلة فيروزية وكثبان رملية ومسطحات أعشاب بحرية في منطقة مروح، الوسيط الموسمي 2021 إلى 2025',
    'Hawksbill sea turtle swimming over a reef, Ad Dimaniyat Islands, Oman': 'سلحفاة بحرية صقرية المنقار تسبح فوق شعاب، جزر الديمانيات، عُمان',
    'A dugong grazing in a seagrass meadow': 'بقرة بحر ترعى في مرج من الأعشاب البحرية',
    'A fisherman among the mangroves of Abu Dhabi': 'صياد بين أشجار القرم في أبوظبي',
    'The reporting app’s last step: a short description and a choice of smell, with a Send report button': 'الخطوة الأخيرة في تطبيق البلاغات: وصف قصير واختيار الرائحة، مع زر إرسال البلاغ',
    'Astronaut photograph of Abu al Abyad island and the shallow coastal waters of Abu Dhabi, seen from the International Space Station': 'صورة التقطها رائد فضاء لجزيرة أبو الأبيض والمياه الساحلية الضحلة في أبوظبي من محطة الفضاء الدولية',
    'Bu Tinah': 'بوطينة',
    'Marawah Island': 'جزيرة مروح',
    'Al Mirfa': 'المرفأ',
    'Abu al Abyad': 'أبو الأبيض',
    'A protected core area of the reserve: low islands and shoals with very little human activity, feeding grounds for dugongs and turtles.': 'منطقة مركزية محمية في المحمية: جزر منخفضة وضحاضح بنشاط بشري قليل جداً، ومناطق تغذية لأبقار البحر والسلاحف.',
    'The island at the heart of the UAE’s first marine biosphere reserve, surrounded by seagrass beds, coral and mangroves.': 'الجزيرة في قلب أول محمية بحرية للمحيط الحيوي في الإمارات، تحيط بها مروج الأعشاب البحرية والمرجان وأشجار القرم.',
    'Coastal town and the Mirfa power and water complex, which turns Gulf seawater into drinking water.': 'بلدة ساحلية ومجمع المرفأ للطاقة والمياه الذي يحوّل مياه الخليج إلى مياه شرب.',
    'The largest island on this stretch of coast, at the eastern edge of the area CoraNova watches.': 'أكبر جزيرة على هذا الامتداد من الساحل، عند الطرف الشرقي للمنطقة التي يراقبها كورا نوفا.'
  };

  var META_AR = 'كورا نوفا نظام إنذار مبكر لازدهار الطحالب الضارة على ساحل المرفأ ومروح في الظفرة، أبوظبي. يستخدم رصد الأقمار الصناعية لاكتشاف التغيرات غير المعتادة في المياه الساحلية ويساعد العلماء والحراس على تحديد أماكن الفحص.';
  var ATTRS = ['alt', 'aria-label', 'data-name', 'data-text'];
  var KEY = 'coranova.lang';
  var store = [];      // [textNode, englishValue]
  var attrStore = [];  // [element, attribute, englishValue]
  var collected = false;

  function norm(s) { return s.replace(/\s+/g, ' ').trim(); }

  function collect() {
    if (collected) return; collected = true;
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentNode;
        while (p && p !== document.body) {
          var t = p.nodeName;
          if (t === 'SCRIPT' || t === 'STYLE' || t === 'svg' || t === 'SVG' || (p.hasAttribute && p.hasAttribute('data-no-i18n'))) return NodeFilter.FILTER_REJECT;
          p = p.parentNode;
        }
        return TEXT[norm(n.nodeValue)] ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
      }
    });
    var n; while ((n = walker.nextNode())) store.push([n, n.nodeValue]);
    Array.prototype.forEach.call(document.querySelectorAll('[alt],[aria-label],[data-name],[data-text]'), function (el) {
      if (el.closest('[data-no-i18n]')) return;
      ATTRS.forEach(function (a) { var v = el.getAttribute(a); if (v && ATTR[v]) attrStore.push([el, a, v]); });
    });
  }

  var titleEN = document.title, metaEl = document.querySelector('meta[name="description"]'), metaEN = metaEl ? metaEl.content : '';

  function apply(lang) {
    collect();
    var ar = lang === 'ar';
    document.documentElement.lang = ar ? 'ar' : 'en';
    document.documentElement.dir = ar ? 'rtl' : 'ltr';
    store.forEach(function (s) {
      var en = s[1], lead = en.match(/^\s*/)[0], tail = en.match(/\s*$/)[0];
      s[0].nodeValue = ar ? lead + TEXT[norm(en)] + tail : en;
    });
    attrStore.forEach(function (s) { s[0].setAttribute(s[1], ar ? ATTR[s[2]] : s[2]); });
    document.title = ar ? TEXT[titleEN] || titleEN : titleEN;
    if (metaEl) metaEl.content = ar ? META_AR : metaEN;
    var btn = document.getElementById('lang-btn'), label = document.getElementById('lang-label');
    if (btn && label) {
      label.textContent = ar ? 'English' : 'العربية';
      btn.setAttribute('data-short', ar ? 'EN' : 'ع');
      btn.setAttribute('lang', ar ? 'en' : 'ar');
      btn.setAttribute('aria-label', ar ? 'Switch to English' : 'التبديل إلى العربية');
    }
    try { document.dispatchEvent(new CustomEvent('coranova:lang', { detail: { lang: lang } })); } catch (e) { /* old browsers */ }
  }

  function current() { return document.documentElement.lang === 'ar' ? 'ar' : 'en'; }
  window.CoraNovaI18n = { apply: apply, lang: current, t: function (s) { return current() === 'ar' && TEXT[s] ? TEXT[s] : s; } };

  function init() {
    var saved = 'en';
    try { var v = localStorage.getItem(KEY); if (v === 'ar' || v === 'en') saved = v; } catch (e) { /* storage blocked */ }
    if (saved === 'ar') apply('ar');
    var btn = document.getElementById('lang-btn');
    if (btn) btn.addEventListener('click', function () {
      var next = current() === 'ar' ? 'en' : 'ar';
      apply(next);
      try { localStorage.setItem(KEY, next); } catch (e) { /* storage blocked */ }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
