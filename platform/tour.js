/* CoraNova platform page: tour steps (the engine is shared/tour.js). */
(function () {
  'use strict';
  var STEPS = [
    { el: null,
      en: ['Welcome to CoraNova', 'A one-minute tour of the platform: what each part does and who it is for.'],
      ar: ['مرحباً بك في كورا نوفا', 'جولة في دقيقة واحدة داخل المنصة: ما يفعله كل جزء ولمن هو.'] },
    { el: '#lang-btn',
      en: ['Arabic or English', 'Switch the language at any time. Your choice is remembered on the citizen page too.'],
      ar: ['العربية أو الإنجليزية', 'بدّل اللغة في أي وقت، ويُحفظ اختيارك في صفحة البلاغات أيضاً.'] },
    { el: '#a11y-btn',
      en: ['Accessibility options', 'Make text larger, switch on high contrast, stop animations, highlight links or use an easier-to-read font. Your choices are remembered on this device.'],
      ar: ['خيارات إمكانية الوصول', 'كبّر النص، أو فعّل التباين العالي، أو أوقف الحركة، أو أبرز الروابط، أو استخدم خطاً أسهل للقراءة. تُحفظ اختياراتك على هذا الجهاز.'] },
    { el: '.showcase',
      en: ['How an alert looks', 'The satellite spots water whose colour is unusual for that place and season, and CoraNova asks people nearby to take a look. This picture is an illustration, not live data.'],
      ar: ['شكل التنبيه', 'يرصد القمر الصناعي مياهاً لونها غير معتاد لذلك المكان والموسم، ويطلب كورا نوفا من الموجودين قربها إلقاء نظرة. هذه الصورة توضيحية وليست بيانات حية.'] },
    { el: '.entries a[href="../citizen/"]',
      en: ['Report to Protect', 'For fishermen, residents and beach visitors: send a photo, the place and any smell in under a minute. No sign-up.'],
      ar: ['أبلغ لتحمي', 'للصيادين والسكان وزوار الشاطئ: أرسل صورة والموقع وأي رائحة في أقل من دقيقة، دون تسجيل.'] },
    { el: '.entries a[href="../staff/"]',
      en: ['Investigations', 'For rangers and scientists: satellite alerts with confidence and evidence, “Satellite asks you” requests with a QR code, field investigations and lab results. Staff sign-in required.'],
      ar: ['التحقيقات', 'للحراس والعلماء: تنبيهات الأقمار الصناعية مع الثقة والأدلة، وطلبات «القمر الصناعي يسألك» برمز QR، والتحقيقات الميدانية ونتائج المختبر. يتطلب دخول الموظفين.'] },
    { el: '#ee',
      en: ['Satellite console', 'For scientists: real Sentinel-2 data in Google Earth Engine. Pick a date to see unusual water patches and the reasons behind each priority. Opens in a new tab.'],
      ar: ['منصة الأقمار الصناعية', 'للعلماء: بيانات Sentinel-2 الحقيقية على Google Earth Engine. اختر تاريخاً لترى بقع المياه غير المعتادة وسبب كل أولوية. تُفتح في تبويب جديد.'] },
    { el: '#how',
      en: ['How it works', 'Detect, verify, act: compare each new image with the same spot’s history, filter out clouds and tide, then ask the shore and investigate.'],
      ar: ['كيف يعمل', 'رصد، ثم تحقق، ثم استجابة: مقارنة كل صورة جديدة بتاريخ الموقع، واستبعاد الغيوم والمد، ثم سؤال الشاطئ والتحقيق.'] },
    { el: '.note',
      en: ['Early warning, not a diagnosis', 'A satellite signal or a citizen report is supporting evidence only. Only a laboratory test confirms a harmful algal bloom.'],
      ar: ['إنذار مبكر، لا تشخيص', 'إشارة القمر الصناعي أو بلاغ المواطن دليل مساعد فقط. ولا يؤكد ازدهار الطحالب الضارة إلا فحص مخبري.'] }
  ];

  CoraNovaTour({
    id: 'platform',
    steps: STEPS,
    mount: function (btn) { var a = document.querySelector('.header-actions'); if (a) a.insertBefore(btn, a.firstChild); }
  });
})();
