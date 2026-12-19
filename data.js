/* data.js — every fact, narration line and scene of the premiere.
   Facts come from the project book, the project summary (Ali, Oct 2026) and the memory overview. */
window.DATA = (function () {
'use strict';

const NARR = [
 {id:'s01',title:'الافتتاح',text:'[excited] بص حواليك... في اللحظة دي بالظبط، فيه آلاف الإشارات اللاسلكية بتعدّي من جسمك. راديو، موبايلات، طيارات، أقمار صناعية... كلها حوالينا، ومحدش شايفها. النهارده... هنخليك تشوفها، وتفهمها. بالذكاء الاصطناعي.'},
 {id:'s02',title:'المشروع',text:'ده مشروع AI-Driven Smart Wireless Network Analyzer. جهاز بيصطاد الإشارات من الهوا، ويعرف نوعها، ويكشف أي تداخل أو حاجة غريبة في الطيف... لحظياً، ومن غير إنترنت.'},
 {id:'s03',title:'المشكلة',text:'المشكلة؟ الطيف اللاسلكي بقى زحمة جداً، والتداخل بيضرب الشبكات من غير ما حد يحس. والأجهزة الاحترافية اللي بتراقبه سعرها بيبدأ من خمس آلاف دولار، وممكن يعدّي المية ألف... ومحتاجة مهندس خبير قاعد قدامها ساعات يقرا الشاشة.'},
 {id:'s04',title:'الفكرة',text:'فسألنا سؤال واحد: ينفع نعمل ده كله بتلاتين دولار؟ والإجابة: أيوه. RTL-SDR بتلاتين دولار، ومعاه شبكة عصبية حجمها مية واتنين وعشرين كيلوبايت بس، شغالين على Raspberry Pi. كل الذكاء جوه الجهاز نفسه، على الـ Edge.'},
 {id:'s05',title:'الجهاز',text:'[excited] قدّامكم الجهاز. تصميم Compact Panel: ميتين وعشرة في مية وخمسين مللي، وسُمكه تمانية وتلاتين مللي بس. شاشة سبعة إنش Touch، و Antenna من فوق، و Light bar بينوّر، وتلات LEDs ومعاهم Buzzer للإنذار. يقف على Kickstand، أو يتركّب على أي ذراع VESA.'},
 {id:'s06',title:'التفكيك',text:'يلا نفكّه! أول طبقة: الـ Front shell. وراه شاشة Waveshare سبعة إنش، بدقة ألف وأربعة وعشرين في ستمية. وراها قلب الجهاز: Raspberry Pi 4 بتمانية جيجا رام. وجنبه، متركّب في الـ USB على طول... الـ RTL-SDR. ومن ورا، الـ Back shell بفتحات التهوية، والـ Kickstand.'},
 {id:'s07',title:'جوه الـ RTL-SDR',text:'ندخل جوه الـ RTL-SDR. هنا الـ Tuner، الـ R820T2، بيلقط من حوالي أربعة وعشرين ميجاهرتز لحد واحد فاصلة سبعة جيجاهرتز. بعده الـ RTL2832U، فيه ADC تمانية بت، بيحوّل الموجة لأرقام: عينات I و Q، لحد اتنين فاصلة أربعة مليون عينة في الثانية. وكل ده مظبوط على TCXO دقته واحد PPM.'},
 {id:'s08',title:'جوه الـ Raspberry Pi',text:'ونروح للعقل: معالج Broadcom BCM2711، أربع أنوية Cortex-A72. هو اللي بيشغّل الـ DSP، والـ AI، والـ Dashboard، كله جوه الجهاز. ومن الـ GPIO: بين سبعتاشر للـ LED الأخضر، وبين سبعة وعشرين للـ LED الأحمر، وبين اتنين وعشرين بيشغّل الـ Buzzer عن طريق ترانزستور 2N2222.'},
 {id:'s09',title:'رحلة الإشارة',text:'دلوقتي نتابع رحلة الإشارة، في خمس طبقات. الأولى بتصطاد الـ I/Q. التانية بتنضّفها. التالتة، الـ AI، بيصنّفها. الرابعة بتاخد القرار. والخامسة بتعرضلك كل حاجة على الشاشة.'},
 {id:'s10',title:'معالجة الإشارة',text:'في طبقة الـ DSP: بنشيل الـ DC offset، ونقطّع الإشارة لـ frames، كل واحد ألف وأربعة وعشرين عينة، ونعمل Hann window و STFT عشان الـ Waterfall. وأهم قاعدة: RMS normalization لكل frame. ليه؟ عشان الموديل ميغشّش من قوة الإشارة، ويتعلّم شكل الموجة نفسه.'},
 {id:'s11',title:'العقل: 1D-CNN',text:'[excited] وده النجم: الـ 1D-CNN، النسخة v3. طبقتين Conv1D، كل واحدة أربعة وستين فلتر، ومعاهم Batch Normalization، وبعدين Global Average Pooling بدل الـ Flatten. النتيجة؟ واحد وتلاتين ألف بارامتر بس... أصغر تمانية وستين مرة من النسخة الأولى، اللي كان فيها أكتر من مليونين بارامتر.'},
 {id:'s12',title:'التدريب',text:'اتدرّب على RadioML 2018.01A: اتنين ونص مليون إشارة، وأربعة وعشرين نوع Modulation. اخترنا منهم تمانية: BPSK و QPSK و 8PSK و 16QAM و 64QAM و FM و GMSK و OQPSK. وقسمنا الداتا تمانين، عشرة، عشرة، بـ Seed ثابت اتنين وأربعين، عشان النتايج تتكرر بالظبط.'},
 {id:'s13',title:'النتايج',text:'[excited] والنتيجة: سبعة وتسعين فاصلة اتنين وتلاتين في المية دقة، عند SNR من صفر dB وطالع. وعند تمانية dB حوالي تسعة وتسعين في المية، وفوق اتناشر dB تقريباً مية في المية. وده كله بموديل أصغر من صورة على موبايلك.'},
 {id:'s14',title:'العقل التاني والقرار',text:'بس التصنيف لوحده مش كفاية. عندنا عقل تاني: Isolation Forest بيكشف أي سلوك غريب في الطيف. والـ Decision Engine مش بيصدّق أي توقع: لازم الثقة تعدّي خمسة وتمانين في المية، و FSM بيمنع الإنذارات الكاذبة. ولو فيه خطر... الـ LED الأحمر بيولّع، والـ Buzzer بيصرّخ.'},
 {id:'s15',title:'الـ Dashboard',text:'وكل ده قدامك على Dashboard لحظي: Waterfall و Spectrum، ونوع الإشارة ونسبة الثقة، و RSSI و SNR، وسجل الإنذارات. تلات Threads شغالين مع بعض: واحد بيلقط، وواحد بيفكّر، وواحد بيرسم.'},
 {id:'s16',title:'الأمانة العلمية',text:'والعلم الحقيقي بيقول الحقيقة كاملة: جرّبنا الموديل على داتا Synthetic مستقلة بنيناها بإيدينا، فجاب حوالي تلاتة وستين في المية، و FM و OQPSK وقعوا. ده علّمنا إن الـ benchmark مش هو الواقع. وكمان الـ RTL-SDR بيقف عند واحد فاصلة سبعة جيجا، فالـ Wi-Fi والـ Bluetooth برّه الرينج. وعارفين بالظبط إيه الخطوة الجاية.'},
 {id:'s17',title:'الخطوة الجاية',text:'الخطوة الجاية: الموديل يتحوّل لـ TFLite INT8، ونسجّل إشارات حقيقية: FM و GSM900 و ADS-B، و Front-end adapter يقفل الفجوة بين المحاكاة والواقع، ونسخة v4 متدرّبة على تشويش القنوات الحقيقية. وبعدها: التعرّف على البروتوكولات، وشبكة أجهزة Edge بتغطي مدينة كاملة.'},
 {id:'s18',title:'الختام',text:'[excited] من طيف مش شايفينه... لذكاء تقدر تمسكه في إيدك. ده مش مجرد مشروع تخرّج، دي البداية. فريق من خمس مهندسين، قسم الاتصالات والحاسبات، كلية الهندسة، جامعة النهضة. تحت إشراف الأستاذ الدكتور عماد تمام، والأستاذ الدكتور أحمد الشافعي. شكراً.'}
];

const CLASSES = ['BPSK','QPSK','PSK8','QAM16','QAM64','FM','GMSK','OQPSK'];
const SNR_CURVE = [[-20,12.5],[-14,12.5],[-8,13],[0,85],[2,91],[6,97],[8,99],[12,100],[20,100],[30,100]];
const SYNTH = [['BPSK',100],['QPSK',100],['GMSK',100],['PSK8',91],['QAM64',77],['QAM16',28],['FM',0],['OQPSK',0]];
const CNN_LAYERS = [
 {id:'in',  name:'Input · I/Q frame', ar:'الإدخال: فريم I/Q', shape:'1024 × 2', params:0, note:'فريم واحد = 1024 عينة I/Q بعد RMS normalization.'},
 {id:'c1',  name:'Conv1D · 64 filters · k=7 · ReLU', ar:'التلافيف الأولى', shape:'1024 × 64', params:960, note:'7 × 2 × 64 + 64 = 960. بيلقط أنماط قصيرة في الطور والسعة.'},
 {id:'b1',  name:'BatchNormalization', ar:'تطبيع الدفعة', shape:'1024 × 64', params:256, note:'γ و β قابلين للتدريب (128)، والـ moving mean/variance مش قابلين (128).'},
 {id:'p1',  name:'MaxPooling1D · 2', ar:'تقليل الأبعاد', shape:'512 × 64', params:0, note:'بيقسم الطول على 2 ويحافظ على أقوى استجابة.'},
 {id:'c2',  name:'Conv1D · 64 filters · k=5 · ReLU', ar:'التلافيف التانية', shape:'512 × 64', params:20544, note:'5 × 64 × 64 + 64 = 20,544. أكبر طبقة في الموديل.'},
 {id:'b2',  name:'BatchNormalization', ar:'تطبيع الدفعة', shape:'512 × 64', params:256, note:'نفس فكرة الطبقة الأولى: 128 trainable + 128 non-trainable.'},
 {id:'p2',  name:'MaxPooling1D · 2', ar:'تقليل الأبعاد', shape:'256 × 64', params:0, note:'256 × 64 = 16,384 قيمة: ده اللي كان الـ Flatten بيرميه على الـ Dense في v1.'},
 {id:'gap', name:'GlobalAveragePooling1D', ar:'المتوسط العام', shape:'64', params:0, note:'السر كله هنا: 16,384 → 64 قيمة بس. ده اللي صغّر الموديل 68 مرة.'},
 {id:'d1',  name:'Dense · 128 · ReLU', ar:'طبقة القرار', shape:'128', params:8320, note:'64 × 128 + 128 = 8,320. في v1 نفس الطبقة كانت 2,097,280.'},
 {id:'out', name:'Dense · 8 · Softmax', ar:'المخرج: 8 احتمالات', shape:'8', params:1032, note:'128 × 8 + 8 = 1,032. احتمال لكل Modulation، مجموعهم = 1.'}
];

/* -------- component tree: every clickable part -------- */
const PARTS = {
 device:{ar:'جهاز AI Spectrum Analyzer',en:'D3 Compact Panel enclosure',
  p:'التصميم اللي اخترتوه: لوحة رفيعة بشاشة 7 إنش، كل المكونات جوه 38 مللي بس. اضغط على أي جزء عشان تفتحه.',
  spec:[['الأبعاد','210 × 150 × 38 mm'],['الخامة','PETG · 0.2 mm layers'],['الوزن التقريبي','≈ 535 g (منهم 145 g بطاريات)'],['التثبيت','Kickstand 15° · VESA 75'],['الطاقة','3 × 18650 · 36 Wh · ≈ 3.5 ساعة'],['الشحن','USB-C PD 18 W']],
  role:'بيجمع الـ RF front-end والـ Edge computer والشاشة والإنذارات في قطعة واحدة تتحط على المكتب أو تتعلق.'},
 front:{ar:'الواجهة الأمامية',en:'Front shell · PETG 3 mm',
  p:'فيها شباك الشاشة، وفتحة الـ Light bar، وتلات LEDs، وشبكة صوت الـ Buzzer.',
  spec:[['شباك الشاشة','158 × 90 mm'],['Light bar','120 × 2.4 mm slot'],['LEDs','PWR · OK · ALERT (5 mm)'],['السُمك','3 mm PETG']],
  role:'الواجهة اللي الدكاترة بيشوفوها: كل حالة النظام مقروءة من بعيد من غير ما تبص على الشاشة.'},
 leds:{ar:'لمبات الحالة',en:'Status LEDs',
  p:'تلات لمبات: أزرق للطاقة، أخضر "النظام شغال وبيصنّف"، وأحمر للإنذار.',
  spec:[['PWR (أزرق)','3V3 + resistor'],['OK (أخضر)','GPIO17 · Pin 11'],['ALERT (أحمر)','GPIO27 · Pin 13'],['مقاومة','220 Ω لكل LED']],
  role:'الـ Decision Engine بيكتب على GPIO17 و GPIO27 مباشرة.', schem:'gpio'},
 buzzer:{ar:'الإنذار الصوتي',en:'Buzzer via 2N2222',
  p:'Buzzer بيتشغّل من GPIO22 عن طريق ترانزستور NPN 2N2222، عشان الـ GPIO ميتحمّلش تيار الـ Buzzer مباشرة.',
  spec:[['التحكم','GPIO22 · Pin 15'],['الترانزستور','2N2222 NPN (low-side switch)'],['مقاومة القاعدة','1 kΩ'],['التغذية','5 V']],
  role:'بيصرّخ لما الـ FSM يوصل لحالة ALERT بس، مش مع كل توقع.', schem:'gpio'},
 lightbar:{ar:'شريط الإضاءة',en:'Light bar · WS2812B',
  p:'إضافة في تصميم D3: شريط LEDs ذكي لونه بيتغير حسب نوع الإشارة، وبينبض أحمر وقت الإنذار.',
  spec:[['النوع','WS2812B addressable'],['التحكم','GPIO18 (PWM)'],['الطول','120 mm'],['الحالة','إضافة مقترحة في D3']],
  role:'Feedback بصري للجمهور: الكل يشوف قرار الـ AI حتى من آخر القاعة.'},
 lcd:{ar:'الشاشة',en:'Waveshare 7inch HDMI LCD (H)',
  p:'شاشة IPS لمس، بتعرض الـ Dashboard. اضغط عليها عشان تفصّل طبقاتها.',
  spec:[['المقاس الخارجي','164.9 × 106.96 × 8 mm'],['منطقة العرض','154.21 × 85.92 mm'],['الدقة','1024 × 600'],['اللمس','Capacitive · USB'],['الفيديو','HDMI']],
  role:'Layer 5 كلها بتتعرض هنا: Waterfall و Spectrum ونتيجة التصنيف والإنذارات.'},
 'lcd-glass':{ar:'الزجاج الأمامي',en:'Tempered cover glass',p:'طبقة حماية بإطار أسود مطبوع حوالين منطقة العرض.',spec:[['المنطقة المرئية','154.21 × 85.92 mm']],role:'بيحمي الـ touch panel ويدي شكل زجاجي نضيف.'},
 'lcd-touch':{ar:'طبقة اللمس',en:'Capacitive touch layer',p:'شبكة أقطاب شفافة بتحس بالصباع وتبعت الإحداثيات للـ Pi عن طريق USB.',spec:[['الواجهة','USB HID'],['النوع','Capacitive']],role:'تتحكم في الـ Dashboard من الشاشة نفسها من غير ماوس.'},
 'lcd-panel':{ar:'لوحة الـ IPS',en:'IPS panel 1024×600',p:'البكسلات نفسها. زاوية رؤية واسعة، مهمة لعرض قدام لجنة.',spec:[['الدقة','1024 × 600'],['النوع','IPS']],role:'بترسم الـ Waterfall بمعدل التحديث اللي الـ GUI thread بيطلبه.'},
 'lcd-back':{ar:'الإضاءة الخلفية',en:'LED backlight + frame',p:'مصدر الضوء ورا الـ IPS والإطار المعدني.',spec:[['السُمك','≈ 4 mm']],role:'—'},
 'lcd-drv':{ar:'بوردة التحكم',en:'HDMI driver board',p:'بتستقبل HDMI من الـ Pi وتحوّله لإشارات اللوحة، وفيها USB اللمس.',spec:[['الدخل','HDMI'],['اللمس','micro-USB']],role:'الكابل اللي بيوصلها بالـ Pi هو micro-HDMI → HDMI.'},
 pi:{ar:'Raspberry Pi 4 Model B',en:'Raspberry Pi 4B · 8 GB',
  p:'الكمبيوتر اللي جوه الجهاز. بيشغّل الطبقات الخمسة كلها محلياً من غير Cloud. اضغط عشان تفتح مكوناته.',
  spec:[['المعالج','BCM2711 · 4× Cortex-A72'],['الرام','8 GB LPDDR4'],['التخزين','microSD 64 GB A2'],['المقاس','85 × 56 mm'],['الطاقة','USB-C 5 V / 3 A']],
  role:'Edge computer: Python + NumPy + TFLite + PyQt6، بتلات Threads: Capture و Inference و GUI.'},
 soc:{ar:'المعالج BCM2711',en:'Broadcom BCM2711 SoC',
  p:'أربع أنوية ARM Cortex-A72 64-bit، ومعاهم VideoCore VI للرسوميات. الـ CNN بتاعنا بيشتغل هنا.',
  spec:[['الأنوية','4× Cortex-A72 @ 1.5 GHz'],['المعمارية','ARMv8-A 64-bit'],['GPU','VideoCore VI'],['التبريد','Heatsink + airflow']],
  role:'كل حسابات الـ DSP والـ AI بتحصل جوه الشريحة دي. ادخل جوه عشان تشوف الـ CNN.', schem:'soc', cnn:true},
 ram:{ar:'الذاكرة',en:'8 GB LPDDR4-3200',p:'ذاكرة بتشيل الـ Buffers بتاعة الـ I/Q والـ Queues بين الـ Threads.',spec:[['السعة','8 GB'],['النوع','LPDDR4-3200']],role:'الموديل نفسه 122.5 KB بس، فالذاكرة فاضية لشغل الـ DSP والـ GUI.'},
 usb:{ar:'منافذ USB',en:'2× USB 3.0 · 2× USB 2.0',p:'الـ RTL-SDR متركّب مباشرة في منفذ منهم، والسرعة المطلوبة (2.4 MS/s) أقل بكتير من قدرة USB 2.0.',spec:[['USB 3.0','2 (أزرق)'],['USB 2.0','2'],['المتحكم','VIA VL805 over PCIe']],role:'L1 بتقرا الـ I/Q من هنا عن طريق pyrtlsdr.'},
 eth:{ar:'Ethernet',en:'Gigabit Ethernet',p:'مش مستخدم في التشغيل العادي، بس ممكن يعرض الـ Dashboard على لابتوب عن بعد.',spec:[['السرعة','1 Gb/s']],role:'اختياري: remote dashboard.'},
 gpio:{ar:'الـ GPIO',en:'40-pin GPIO header',p:'الأرجل اللي بتربط الذكاء الاصطناعي بالعالم الحقيقي: LEDs و Buzzer و Light bar.',
  spec:[['GPIO17 · Pin 11','LED أخضر OK'],['GPIO27 · Pin 13','LED أحمر ALERT'],['GPIO22 · Pin 15','Buzzer عبر 2N2222'],['GPIO18 · Pin 12','WS2812B light bar'],['GND','Pin 6']],
  role:'آخر خطوة في L4: القرار بيتحوّل لضوء وصوت.', schem:'gpio'},
 wifi:{ar:'Wi-Fi / Bluetooth',en:'CYW43455 radio module',p:'الراديو بتاع الـ Pi نفسه. ملاحظة هندسية: ممكن نطفيه عشان ميعملش تداخل جوه الجهاز وهو بيقيس الطيف.',spec:[['Wi-Fi','2.4 / 5 GHz'],['Bluetooth','5.0']],role:'يُفضّل تعطيله أثناء القياس (RF hygiene).'},
 power:{ar:'الطاقة',en:'USB-C 5 V · PMIC',p:'مدخل الطاقة بتاع الـ Pi. بياخد 5 V من بوردة الطاقة (IP5328P) جوه الجهاز بكابل USB-A → USB-C قصير. الـ Pi 4 محتاج 5 V / 3 A ثابتين عشان ميحصلش undervoltage throttling.',spec:[['المدخل','USB-C'],['المطلوب','5 V / 3 A']],role:'من بوردة الطاقة اللي تحت، اللي بتشحن البطاريات وبتطلع 5 V.'},
 sd:{ar:'كارت الذاكرة',en:'microSD 64 GB A2',p:'عليه نظام التشغيل والموديل والـ logs. اخترنا A2 لأن سرعة الـ random I/O أهم من المساحة.',spec:[['السعة','64 GB'],['الفئة','A2 · U3 / V30']],role:'—'},
 sdr:{ar:'RTL-SDR Blog V3',en:'Software Defined Radio receiver',
  p:'عين الجهاز على الطيف. اضغط عشان نفتح العلبة الألومنيوم ونشوف الـ PCB.',
  spec:[['المدى','≈ 24 MHz – 1.766 GHz (+ HF direct sampling)'],['معدل العينات','2.4 MS/s مستقر'],['الـ ADC','8-bit'],['السعر','≈ $30'],['المقاس','70 × 30 × 10 mm']],
  role:'Layer 1: بيحوّل موجات الهوا لعينات I/Q رقمية بيقراها الـ Pi.'},
 r820t2:{ar:'الـ Tuner R820T2',en:'Rafael Micro R820T2',p:'بيضخّم الإشارة الضعيفة وينقلها لتردد وسيط (IF) منخفض يقدر الـ ADC يقراه.',
  spec:[['المدى','≈ 24 – 1766 MHz'],['المراحل','LNA → Mixer → IF filter → VGA'],['المرجع','28.8 MHz TCXO']],role:'هو اللي بيحدد ليه الجهاز ميوصلش لـ 2.4 GHz.', schem:'tuner'},
 rtl2832u:{ar:'الـ RTL2832U',en:'Realtek RTL2832U demod / ADC',p:'فيه ADC بـ 8 bit وبيعمل Digital Down-Conversion ويبعت I/Q للـ Pi على USB 2.0.',
  spec:[['الـ ADC','8-bit'],['الإخراج','I/Q uint8 over USB 2.0'],['المعدل المستخدم','2.4 MS/s']],role:'الحدود الحقيقية للـ Dynamic range (8 bit) جاية من هنا.', schem:'adc'},
 tcxo:{ar:'مذبذب الـ TCXO',en:'28.8 MHz TCXO · 1 PPM',p:'ساعة مرجعية مستقرة مع الحرارة. 1 PPM يعني عند 1 GHz الانحراف حوالي 1 kHz بس.',spec:[['التردد','28.8 MHz'],['الدقة','1 PPM']],role:'بيقلل الـ frequency offset اللي بيلخبط الـ CNN.'},
 sma:{ar:'مدخل الهوائي',en:'SMA-F input',p:'مدخل الـ RF، ومتوصل بكابل قصير لـ SMA bulkhead فوق الجهاز.',spec:[['الموصل','SMA female'],['المعاوقة','50 Ω'],['Bias-T','4.5 V (V3)']],role:'أول نقطة في رحلة الإشارة.'},
 case:{ar:'العلبة الألومنيوم',en:'Aluminium enclosure',p:'بتعمل Shielding من الضوضاء وبتساعد في تبديد الحرارة.',spec:[['الخامة','Aluminium'],['التبريد','Thermal pad']],role:'RF shielding.'},
 antenna:{ar:'الهوائي',en:'Telescopic whip on SMA',
  p:'طوله المثالي بيتغير مع التردد: ربع طول الموجة = 75 ÷ التردد بالميجاهرتز (بالمتر). جرّب الحاسبة تحت.',
  spec:[['FM 100 MHz','λ/4 ≈ 75 cm'],['GSM 940 MHz','λ/4 ≈ 8 cm'],['ADS-B 1090 MHz','λ/4 ≈ 6.9 cm'],['الموصل','SMA bulkhead']],
  role:'الإشارة بتبدأ رحلتها من هنا.', calc:true},
 back:{ar:'الغطاء الخلفي',en:'Rear housing · walls + back plate',p:'الجوانب والضهر: فتحات تهوية ورا الـ SoC، ومسامير VESA 75، ومهد البطاريات، ومنفذ الشحن وزرار التشغيل على الجنب الشمال، ومفصّلة الـ Kickstand.',
  spec:[['فتحات التهوية','2 صفوف × 3 × 14 mm ورا الـ Pi'],['VESA','75 × 75 mm · M4 inserts'],['الشحن','USB-C على الجنب الشمال'],['السمك الكلي','38 mm · الضهر 3 mm · الحيطان 2.5 mm']],role:'الهيكل اللي شايل كل حاجة، وفيه الـ SMA bulkhead فوق.'},
 battery:{ar:'البطارية ونظام الطاقة',en:'3 × 18650 · 1S3P · 36 Wh',p:'تلات خلايا Li-ion متوازية في مهد مطبوع جوه الجهاز تحت الشاشة. ده أوطى وأبرد مكان: بعيد عن الـ SoC، ووزنها تحت فبيخلي الجهاز ثابت على الستاند.',
  spec:[['الخلايا','3 × Panasonic NCR18650B'],['الطاقة','3 × 3.35 Ah × 3.6 V = 36.2 Wh'],['التشغيل المتوقع','≈ 3.5 h عادي · ≈ 2.9 h أقصى حمل'],['الشحن','USB-C PD 18 W · ≈ 2.5–3 h'],['مكانها','x −28…41 · y 4.7…62.5 · z 3…22.7 mm']],role:'بتخلي الجهاز يشتغل في الميدان من غير فيشة.'},
 cells:{ar:'خلايا 18650',en:'Panasonic NCR18650B × 3',p:'خلايا Li-ion عالية السعة، موصّلة على التوازي بشرائح نيكل.',spec:[['المقاس (max)','Ø18.5 × 65.3 mm'],['السعة','3350 mAh (typ)'],['الجهد','3.6 V nominal · 4.2 V max'],['الوزن','≤ 48.5 g للخلية']],role:'مخزن الطاقة.'},
 pmod:{ar:'بوردة الطاقة',en:'IP5328P power-bank board',p:'بتشحن الخلايا من USB-C PD وبترفع الجهد لـ 5 V للـ Pi والشاشة والـ SDR.',spec:[['المقاس','65 × 32.5 mm'],['الخرج','5 V · 3.1 A'],['الكفاءة','≥ 95 % عند 5 V / 2 A (datasheet)'],['الدخل','USB-C PD لحد 18 W']],role:'قلب نظام الطاقة.'},
 bms:{ar:'دايرة الحماية',en:'1S BMS · protection',p:'بتفصل الخلايا لو حصل over-charge أو over-discharge أو قصر.',spec:[['النوع','1S Li-ion'],['المكان','جنب بوردة الطاقة']],role:'أمان البطارية.'},
 ina:{ar:'مقياس البطارية',en:'INA219 · I2C gauge',p:'بيقيس جهد وتيار البطارية عشان الشاشة تعرض النسبة، والـ Pi يقفل نفسه بأمان قبل ما البطارية تخلص.',spec:[['الواجهة','I2C · GPIO2/3'],['الـ shunt','0.1 Ω'],['السكريبت','battery_monitor.py']],role:'Safe shutdown + نسبة البطارية.'},
 cradle:{ar:'مهد البطاريات',en:'Printed 1S3P cradle',p:'جزء من الغطاء الخلفي المطبوع: 3 مجاري نص دايرة Ø19 mm، وأنفاق لشريط velcro.',spec:[['الطول الداخلي','69 mm'],['خطوة الخلايا','19.6 mm'],['الأرضية','1.2 mm'],['المسافة للشاشة','4.3 mm']],role:'بيثبت الخلايا ويعزلها.'},
 kick:{ar:'الستاند',en:'Kickstand · 15° tilt',p:'بيسند الجهاز بزاوية 15° على المكتب.',spec:[['الزاوية','15°'],['العرض','100 mm']],role:'زاوية قراءة مريحة.'},
 cnn:{ar:'الشبكة العصبية 1D-CNN v3',en:'GAP + BatchNorm · 31,368 params',p:'المخ اللي بيصنّف الإشارة. كل طبقة هنا قابلة للضغط.',
  spec:[['البارامترات','31,368 (256 non-trainable)'],['الحجم','122.5 KB (float32)'],['الدقة','97.32 % @ SNR ≥ 0 dB'],['الدخل','(1024, 2) float32'],['الخرج','8-class softmax']],
  role:'Layer 3. الشكل ده مستنتج من عدد البارامترات المنشور (31,368 و 2,119,816) وبيطابقهم بالظبط.'}
};
CNN_LAYERS.forEach(L=>{PARTS['cnn-'+L.id]={ar:L.ar,en:L.name,p:L.note,spec:[['Output shape',L.shape],['Parameters',L.params.toLocaleString('en-US')]],role:'جزء من الـ 1D-CNN v3.'};});

/* -------- small SVG builders for scenes -------- */
const C={cy:'#41f0ff',vi:'#a07cff',pk:'#ff5bd6',am:'#ffbe55',rd:'#ff4d5e',gr:'#3dffa6',dim:'#93a7cb',ln:'rgba(110,205,255,.25)'};
function snrSVG(){
  const W=640,H=300,L=56,R=20,T=18,B=44; const x=v=>L+(v+20)/50*(W-L-R), y=v=>T+(1-v/100)*(H-T-B);
  let g=''; for(let v=0;v<=100;v+=25){g+=`<line x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" stroke="${C.ln}"/><text x="${L-8}" y="${y(v)+4}" fill="${C.dim}" font-size="12" text-anchor="end">${v}%</text>`;}
  for(let v=-20;v<=30;v+=10){g+=`<text x="${x(v)}" y="${H-B+20}" fill="${C.dim}" font-size="12" text-anchor="middle">${v}</text>`;}
  g+=`<text x="${(L+W-R)/2}" y="${H-4}" fill="${C.dim}" font-size="12" text-anchor="middle">SNR (dB)</text>`;
  g+=`<line x1="${L}" x2="${W-R}" y1="${y(12.5)}" y2="${y(12.5)}" stroke="${C.rd}" stroke-dasharray="4 5" opacity=".7"/><text x="${W-R}" y="${y(12.5)-6}" fill="${C.rd}" font-size="11" text-anchor="end">chance 12.5%</text>`;
  const a=SNR_CURVE.slice(0,3), b=SNR_CURVE.slice(3);
  const path=p=>p.map((q,i)=>(i?'L':'M')+x(q[0]).toFixed(1)+' '+y(q[1]).toFixed(1)).join(' ');
  g+=`<path d="${path(a)}" stroke="${C.cy}" stroke-width="3" fill="none" data-draw pathLength="1"/>`;
  g+=`<path d="M${x(-8)} ${y(13)} L${x(0)} ${y(85)}" stroke="${C.cy}" stroke-width="2" stroke-dasharray="5 6" fill="none" opacity=".6"/>`;
  g+=`<path d="${path(b)}" stroke="url(#gsn)" stroke-width="4" fill="none" data-draw pathLength="1"/>`;
  b.slice(0,5).forEach((q,i)=>{g+=`<circle cx="${x(q[0])}" cy="${y(q[1])}" r="5" fill="#fff" stroke="${C.cy}" stroke-width="2"/>`;if(i!==1&&i!==3)g+=`<text x="${x(q[0])+10}" y="${y(q[1])+(i===0?4:i===2?24:42)}" fill="#fff" font-size="13">${q[0]} dB · ≈${q[1]}%</text>`;});
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Accuracy versus SNR"><defs><linearGradient id="gsn"><stop offset="0" stop-color="${C.cy}"/><stop offset="1" stop-color="${C.vi}"/></linearGradient></defs>${g}</svg>`;
}
function rulerSVG(){
  const W=760,H=150,L=20,R=20; const f=v=>L+v/2600*(W-L-R);
  let g=`<rect x="${f(24)}" y="40" width="${f(1766)-f(24)}" height="34" rx="6" fill="rgba(65,240,255,.18)" stroke="${C.cy}"/>`;
  g+=`<text x="${(f(24)+f(1766))/2}" y="62" fill="#fff" font-size="14" text-anchor="middle">RTL-SDR · 24 MHz → 1.766 GHz</text>`;
  [[100,'FM'],[940,'GSM900'],[1090,'ADS-B'],[137.9,'LRPT']].forEach(([v,t],i)=>{g+=`<line x1="${f(v)}" x2="${f(v)}" y1="80" y2="${96+i%2*16}" stroke="${C.gr}"/><text x="${f(v)}" y="${110+i%2*16}" fill="${C.gr}" font-size="12" text-anchor="middle">${t}</text>`;});
  g+=`<rect x="${f(2400)}" y="34" width="${f(2483)-f(2400)}" height="46" fill="rgba(255,77,94,.35)" stroke="${C.rd}"/><text x="${f(2440)}" y="26" fill="${C.rd}" font-size="13" text-anchor="middle">Wi-Fi · BT · 2.4 GHz</text>`;
  g+=`<line x1="${L}" x2="${W-R}" y1="140" y2="140" stroke="${C.ln}"/>`;
  [0,500,1000,1500,2000,2500].forEach(v=>{g+=`<line x1="${f(v)}" x2="${f(v)}" y1="134" y2="140" stroke="${C.dim}"/><text x="${f(v)}" y="130" fill="${C.dim}" font-size="11" text-anchor="middle">${v>=1000?(v/1000)+' GHz':v+' MHz'}</text>`;});
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Frequency coverage">${g}</svg>`;
}
function crowdSVG(){
  const W=560,H=170; let d='M0 150'; const peaks=[[40,60,8],[90,95,5],[140,50,14],[200,110,4],[250,70,10],[300,40,6],[340,120,3],[390,85,12],[440,55,7],[500,100,9]];
  for(let x=0;x<=W;x+=4){let v=150-Math.random()*8;peaks.forEach(p=>{v=Math.min(v,150-(150-p[1])*Math.exp(-((x-p[0])**2)/(2*p[2]*p[2]))-Math.random()*4);});d+=` L${x} ${v.toFixed(1)}`;}
  return `<svg viewBox="0 0 ${W} ${H}"><path d="${d} L${W} 170 L0 170Z" fill="rgba(255,77,94,.18)"/><path d="${d}" stroke="${C.rd}" stroke-width="2" fill="none" data-draw pathLength="1"/><text x="10" y="18" fill="${C.dim}" font-size="12">spectrum occupancy · crowded</text></svg>`;
}
function constSVG(cls,s){
  s=s||46; let pts=[]; const r=(m)=>{for(let i=0;i<m;i++)pts.push([Math.cos(2*Math.PI*i/m),Math.sin(2*Math.PI*i/m)]);};
  if(cls==='BPSK')pts=[[-1,0],[1,0]]; else if(cls==='QPSK'||cls==='OQPSK')pts=[[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]];
  else if(cls==='PSK8')r(8); else if(cls==='QAM16'){for(let i=-3;i<=3;i+=2)for(let j=-3;j<=3;j+=2)pts.push([i/3.4,j/3.4]);}
  else if(cls==='QAM64'){for(let i=-7;i<=7;i+=2)for(let j=-7;j<=7;j+=2)pts.push([i/7.6,j/7.6]);}
  let g=`<circle cx="${s/2}" cy="${s/2}" r="${s/2-3}" fill="none" stroke="${C.ln}"/>`;
  if(cls==='FM'||cls==='GMSK'){g+=`<circle cx="${s/2}" cy="${s/2}" r="${s*0.36}" fill="none" stroke="${C.cy}" stroke-width="2" stroke-dasharray="${cls==='FM'?'2 3':'0'}"/>`;}
  else pts.forEach(p=>{g+=`<circle cx="${(s/2+p[0]*s*0.38).toFixed(1)}" cy="${(s/2-p[1]*s*0.38).toFixed(1)}" r="${cls==='QAM64'?1.3:2.4}" fill="${C.cy}"/>`;});
  if(cls==='OQPSK')g+=`<path d="M${s*.23} ${s*.23} L${s*.77} ${s*.77} M${s*.77} ${s*.23} L${s*.23} ${s*.77}" stroke="${C.vi}" stroke-width="1" opacity=".7"/>`;
  return `<svg viewBox="0 0 ${s} ${s}" width="${s}" height="${s}">${g}</svg>`;
}
function iforestSVG(){
  const W=360,H=220; let g=''; let seed=7; const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  for(let i=0;i<90;i++){const a=rnd()*6.28,r=Math.sqrt(rnd())*52;g+=`<circle cx="${(150+Math.cos(a)*r*1.3).toFixed(1)}" cy="${(120+Math.sin(a)*r).toFixed(1)}" r="3" fill="${C.cy}" opacity=".75"/>`;}
  g+=`<line x1="290" x2="290" y1="10" y2="210" stroke="${C.am}" stroke-dasharray="4 4" data-v="1"/><line x1="250" x2="350" y1="70" y2="70" stroke="${C.am}" stroke-dasharray="4 4"/>`;
  g+=`<circle cx="318" cy="42" r="7" fill="${C.rd}" class="pulse"/><circle cx="318" cy="42" r="14" fill="none" stroke="${C.rd}"/><text x="300" y="26" fill="${C.rd}" font-size="12" text-anchor="end">anomaly · isolated in 2 splits</text>`;
  g+=`<text x="10" y="210" fill="${C.dim}" font-size="11">features: RSSI · SNR · OBW · occupancy</text>`;
  return `<svg viewBox="0 0 ${W} ${H}">${g}</svg>`;
}
function dspSVG(){
  const W=1000,H=210,cw=150,gap=18; const steps=['Raw I/Q','DC removal','Frame 1024','Hann window','STFT','Waterfall'];
  let g=''; steps.forEach((s,i)=>{const x=i*(cw+gap);
    g+=`<g data-v="${i}"><rect x="${x}" y="10" width="${cw}" height="150" rx="10" fill="rgba(7,13,30,.85)" stroke="${C.ln}"/>`;
    g+=`<text x="${x+cw/2}" y="186" fill="#fff" font-size="14" text-anchor="middle">${s}</text>`;
    let p=''; for(let k=0;k<=60;k++){const t=k/60; let v;
      if(i===0) v=0.25+0.4*Math.sin(t*28)*Math.cos(t*5);
      else if(i===1) v=0.4*Math.sin(t*28)*Math.cos(t*5);
      else if(i===2) v=0.4*Math.sin(t*28)*Math.cos(t*5)*(t>.1&&t<.9?1:0.15);
      else if(i===3) v=0.45*Math.sin(t*28)*Math.sin(Math.PI*t)**2;
      else v=null;
      if(v!==null)p+=(k?'L':'M')+(x+10+t*(cw-20)).toFixed(1)+' '+(85-v*90).toFixed(1);}
    if(p)g+=`<path d="${p}" stroke="${i===0?C.am:C.cy}" stroke-width="2" fill="none"/>`;
    if(i===0)g+=`<line x1="${x+10}" x2="${x+cw-10}" y1="${85-0.25*90}" y2="${85-0.25*90}" stroke="${C.rd}" stroke-dasharray="4 4"/><text x="${x+cw-12}" y="${85-0.25*90-6}" fill="${C.rd}" font-size="11" text-anchor="end">DC</text>`;
    if(i===1||i===2||i===3)g+=`<line x1="${x+10}" x2="${x+cw-10}" y1="85" y2="85" stroke="${C.ln}"/>`;
    if(i===4){for(let b=0;b<24;b++){const h=10+90*Math.exp(-((b-8)**2)/6)+40*Math.exp(-((b-17)**2)/3)+Math.random()*8;g+=`<rect x="${x+12+b*5.3}" y="${150-h}" width="4" height="${h}" fill="${C.vi}"/>`;}}
    if(i===5){for(let r=0;r<12;r++)for(let b=0;b<24;b++){const v=Math.exp(-((b-8)**2)/6)+0.6*Math.exp(-((b-17-Math.sin(r)*1.5)**2)/3)+Math.random()*0.15;const c=v>0.8?C.am:v>0.45?C.cy:v>0.2?'#1d5ca8':'#0a1840';g+=`<rect x="${x+12+b*5.3}" y="${22+r*11}" width="5.3" height="11" fill="${c}"/>`;}}
    if(i<5)g+=`<path d="M${x+cw+3} 85 l${gap-6} 0" stroke="${C.cy}" stroke-width="2" marker-end="url(#ar)"/>`;
    g+='</g>';});
  return `<svg viewBox="0 0 ${W} ${H}"><defs><marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="${C.cy}"/></marker></defs>${g}</svg>`;
}

/* -------- schematics shown when you drill inside a chip -------- */
function box(x,y,w,h,t,s,col){return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="rgba(10,22,50,.9)" stroke="${col||C.cy}" stroke-width="1.5"/><text x="${x+w/2}" y="${y+h/2-(s?4:-4)}" fill="#fff" font-size="15" text-anchor="middle" font-weight="700">${t}</text>${s?`<text x="${x+w/2}" y="${y+h/2+16}" fill="${C.dim}" font-size="12" text-anchor="middle">${s}</text>`:''}`;}
function wire(d,col){return `<path d="${d}" stroke="${col||C.cy}" stroke-width="2.2" fill="none" class="flow"/>`;}
const SCHEM={
 tuner:{t:'جوه الـ R820T2: من الهوا لتردد وسيط',s:'Antenna → LNA → Mixer (مع PLL/VCO) → IF filter → VGA → RTL2832U',svg:()=>`<svg viewBox="0 0 960 300">${box(10,110,110,70,'Antenna','SMA · 50 Ω')}${wire('M120 145 H160')}${box(160,110,120,70,'LNA','low-noise amp')}${wire('M280 145 H320')}${box(320,110,120,70,'Mixer','× LO')}${box(320,10,120,60,'PLL / VCO','from 28.8 MHz',C.vi)}${wire('M380 70 V110',C.vi)}${wire('M440 145 H480')}${box(480,110,130,70,'IF filter','≈ 3.57 MHz IF')}${wire('M610 145 H650')}${box(650,110,110,70,'VGA','gain control')}${wire('M760 145 H800')}${box(800,110,150,70,'RTL2832U','→ ADC',C.vi)}<text x="480" y="240" fill="${C.dim}" font-size="13" text-anchor="middle">Tuning ≈ 24 – 1766 MHz · ده السبب إن 2.4 GHz برّه المدى</text></svg>`},
 adc:{t:'جوه الـ RTL2832U: من موجة لأرقام',s:'8-bit ADC → Digital Down-Conversion → Decimation → USB 2.0 → pyrtlsdr',svg:()=>`<svg viewBox="0 0 960 300">${box(10,110,120,70,'IF in','from R820T2',C.vi)}${wire('M130 145 H170')}${box(170,110,120,70,'ADC','8-bit')}${wire('M290 145 H330')}${box(330,110,130,70,'DDC','NCO mixer → I/Q')}${wire('M460 145 H500')}${box(500,110,130,70,'Decimate','→ 2.4 MS/s')}${wire('M630 145 H670')}${box(670,110,120,70,'USB 2.0','uint8 I/Q')}${wire('M790 145 H830')}${box(830,110,120,70,'Pi · L1','pyrtlsdr async',C.gr)}<text x="480" y="240" fill="${C.dim}" font-size="13" text-anchor="middle">I = cos path · Q = sin path · كل عينة = رقمين (1024 عينة = فريم واحد)</text></svg>`},
 soc:{t:'جوه الـ BCM2711: مين بيشتغل فين',s:'4 أنوية بتشغّل 3 Threads متوازية، والـ CNN جوه الـ Inference thread',svg:()=>`<svg viewBox="0 0 960 320"><rect x="10" y="10" width="940" height="300" rx="16" fill="rgba(6,14,34,.9)" stroke="${C.ln}"/>${[0,1,2,3].map(i=>box(30+i*150,40,130,80,'Cortex-A72','core '+i)).join('')}${box(640,40,140,80,'L2 cache','1 MB',C.vi)}${box(800,40,130,80,'VideoCore VI','GPU',C.vi)}${box(30,170,270,90,'Capture thread','pyrtlsdr → queue',C.gr)}${box(330,170,270,90,'Inference thread','DSP → CNN v3 → L4',C.am)}${box(630,170,300,90,'GUI thread','PyQt6 + pyqtgraph',C.pk)}${wire('M300 215 H330',C.gr)}${wire('M600 215 H630',C.am)}<text x="480" y="300" fill="${C.dim}" font-size="12" text-anchor="middle">التوزيع على الأنوية بيعمله نظام التشغيل · الـ Queues بتفصل الـ Threads عن بعض</text></svg>`},
 gpio:{t:'الـ GPIO: القرار بيتحوّل لضوء وصوت',s:'GPIO17 → OK · GPIO27 → ALERT · GPIO22 → 2N2222 → Buzzer · GPIO18 → WS2812B',svg:()=>`<svg viewBox="0 0 960 330">${box(20,30,170,270,'Raspberry Pi','40-pin header',C.gr)}${[['GPIO17 · pin 11',70,C.gr],['GPIO27 · pin 13',130,C.rd],['GPIO22 · pin 15',190,C.am],['GPIO18 · pin 12',250,C.pk]].map(([t,y,c])=>`<text x="200" y="${y-8}" fill="${c}" font-size="13">${t}</text>`+wire(`M190 ${y} H360`,c)).join('')}${box(360,40,120,60,'220 Ω','',C.gr)}${wire('M480 70 H560',C.gr)}<circle cx="590" cy="70" r="18" fill="${C.gr}" class="pulse"/><text x="620" y="75" fill="#fff" font-size="14">OK LED</text>${box(360,100,120,60,'220 Ω','',C.rd)}${wire('M480 130 H560',C.rd)}<circle cx="590" cy="130" r="18" fill="${C.rd}" class="pulse"/><text x="620" y="135" fill="#fff" font-size="14">ALERT LED</text>${box(360,160,120,60,'1 kΩ','base',C.am)}${wire('M480 190 H540',C.am)}<circle cx="575" cy="190" r="30" fill="none" stroke="${C.am}" stroke-width="2"/><text x="575" y="195" fill="${C.am}" font-size="12" text-anchor="middle">2N2222</text>${wire('M605 190 H700',C.am)}${box(700,160,150,60,'Buzzer','5 V',C.am)}${box(360,225,120,55,'Data','',C.pk)}${wire('M480 252 H700',C.pk)}${box(700,225,150,55,'WS2812B','light bar',C.pk)}</svg>`}
};

/* -------- scenes: overlays + camera + world keyframes -------- */
const ch=(n,t)=>`<div class="chapter v" data-in=".2"><span class="num">${String(n).padStart(2,'0')}/18</span>${t}</div>`;
const SCENES=[
{id:'s01',cine:1,
 cam:[{t:0,az:0,el:4,d:2600,tx:0,ty:0,tz:0},{t:16,az:6,el:2,d:1500}],
 w:[{t:0,dev:0,waves:1,ped:0}],
 beats:[{t:0,s:'drone'},{t:5.5,s:'hit'},{t:13.5,s:'braam'}],
 html:`<div class="pos-c"><div style="display:grid;gap:16px;justify-items:center">
  <div class="lead v" data-in="1" data-out="12.6" style="font-size:clamp(18px,2.2vw,28px);color:#cfe0ff">في اللحظة دي بالظبط</div>
  <div class="mega-ar v" data-in="3" data-out="12.6" data-fx="zoom">آلاف الإشارات <span class="grad">بتعدّي من جسمك</span></div>
  <div class="row v" data-in="6" data-out="12.6" style="justify-content:center">
   <span class="pill"><i></i><span class="ltr">FM 88–108 MHz</span></span><span class="pill"><i style="background:var(--violet)"></i><span class="ltr">GSM 935–960 MHz</span></span>
   <span class="pill"><i style="background:var(--amber)"></i><span class="ltr">ADS-B 1090 MHz</span></span><span class="pill"><i style="background:var(--pink)"></i><span class="ltr">Meteor LRPT 137.9 MHz</span></span></div>
  <div class="mega-ar v" data-in="13.4" data-fx="glitch"><span class="grad">بالذكاء الاصطناعي.</span></div></div></div>`},
{id:'s02',cine:1,
 cam:[{t:0,az:-30,el:10,d:900,tx:70,ty:0,tz:0},{t:12,az:-16,el:6,d:520,tx:75}],
 w:[{t:0,dev:0,waves:.6,ped:0},{t:1.2,dev:1,ped:1,waves:.2}],
 beats:[{t:0,s:'impact'},{t:1.2,s:'rise'}],
 html:`${ch(2,'المشروع')}<div class="pos-tl" style="max-width:min(760px,60vw)">
  <div class="mega v" data-in=".6" data-fx="up" style="font-size:clamp(28px,4.6vw,70px);direction:ltr;text-align:right">AI-Driven Smart <span class="grad">Wireless Network</span> Analyzer</div>
  <div class="lead v" data-in="2" style="direction:ltr;text-align:right;margin-top:10px">Signal Classification & Interference Detection using SDR</div>
  <div class="row v" data-in="5" style="margin-top:18px"><span class="pill"><i></i>يصطاد الإشارة</span><span class="pill"><i style="background:var(--violet)"></i>يعرف نوعها</span><span class="pill"><i style="background:var(--red)"></i>يكشف التداخل</span></div>
  <div class="row v" data-in="9" style="margin-top:12px"><span class="pill">لحظياً · Real-time</span><span class="pill">من غير إنترنت · Offline</span></div></div>`},
{id:'s03',
 cam:[{t:0,az:25,el:8,d:520},{t:16,az:35,el:12,d:600}],
 w:[{t:0,dev:1,ped:1,waves:.7,chaos:0},{t:2,chaos:1},{t:16,chaos:1}],
 beats:[{t:0,s:'whoosh'},{t:.5,s:'hit'},{t:8,s:'hit'}],
 html:`${ch(3,'المشكلة')}<div class="pos-tl"><div class="h2 v" data-in=".5">الطيف بقى <span style="color:var(--red)">زحمة</span>… والتداخل مستخبي</div>
  <div class="card v" data-in="2.2" style="margin-top:14px">${crowdSVG()}</div></div>
  <div class="pos-br" style="display:grid;gap:12px;width:min(460px,42vw)">
  <div class="card v" data-in="7.5" data-fx="left"><h4>جهاز Spectrum Analyzer احترافي</h4><div class="stat" data-count="5000" data-pre="$" data-in="7.6" data-dur="1.4">$0</div><p>وممكن يعدّي <b class="ltr" style="color:#fff">$100,000+</b></p></div>
  <div class="card v" data-in="12" data-fx="left"><h4>ومحتاج خبير RF</h4><p>قاعد ساعات قدام الشاشة يقرا ويفسّر بإيده… والتعب بيخلّيه يفوّت الإنذار.</p></div></div>`},
{id:'s04',
 cam:[{t:0,az:-10,el:6,d:640},{t:16,az:10,el:4,d:600}],
 w:[{t:0,dev:1,ped:1,waves:.15,chaos:0}],
 beats:[{t:0,s:'whoosh'},{t:4,s:'impact'},{t:9,s:'hit'}],
 html:`${ch(4,'الفكرة')}<div class="pos-tl"><div class="lead v" data-in=".4" style="font-size:clamp(17px,2vw,24px);color:#cfe0ff">سؤال واحد:</div>
  <div class="h2 v" data-in="1">ينفع نعمل ده كله بـ <span class="grad ltr">$30</span>؟</div>
  <div class="row v" data-in="4" style="margin-top:20px;align-items:end;gap:26px"><div><div class="stat" style="font-size:clamp(54px,8vw,120px)">$30</div><div class="cap">RTL-SDR Blog V3</div></div>
  <div style="opacity:.6"><div class="stat" style="text-decoration:line-through;text-decoration-color:var(--red);color:var(--dim)">$5,000+</div><div class="cap">التقليدي</div></div></div></div>
  <div class="pos-br" style="display:grid;gap:10px;width:min(420px,40vw)">
  <div class="card v" data-in="7" data-fx="left"><h4>شبكة عصبية حجمها</h4><div class="stat" data-count="122.5" data-dec="1" data-in="7.1" data-dur="1.2">0<small>KB</small></div></div>
  <div class="card v" data-in="10.5" data-fx="left"><h4>Edge Intelligence</h4><p><span class="ltr">Raspberry Pi 4</span> · من غير Cloud · من غير إنترنت · بيانات الطيف متخرجش برّه الجهاز</p></div>
  <div class="pill v" data-in="13.5" style="justify-self:start"><i></i>Democratized Spectrum Intelligence</div></div>`},
{id:'s05',
 cam:[{t:0,az:-40,el:14,d:430},{t:7,az:0,el:6,d:400},{t:14,az:40,el:10,d:430},{t:19,az:150,el:12,d:470}],
 w:[{t:0,dev:1,ped:1,waves:0,lightbar:1}],
 beats:[{t:0,s:'impact'},{t:.3,s:'rise'}],
 html:`${ch(5,'الجهاز · D3 Compact Panel')}
  <div class="call v" data-in="1.5" data-out="13.5" data-pt="0,-80,20" data-dx="0" data-dy="70"><b>210 × 150 × 38 mm</b><span>PETG · سُمك 38 مللي بس</span></div>
  <div class="call v" data-in="4" data-out="13.5" data-pt="-60,10,19" data-dx="-200" data-dy="-40"><b>7" IPS Touch · 1024×600</b><span>Waveshare HDMI (H)</span></div>
  <div class="call v" data-in="6" data-out="13.5" data-pt="85,110,0" data-dx="150" data-dy="-30"><b>SMA · Telescopic</b><span>الهوائي</span></div>
  <div class="call v" data-in="7.5" data-out="13.5" data-pt="0,68,19" data-dx="-60" data-dy="-90"><b>Light bar · WS2812B</b><span>لونه = قرار الـ AI</span></div>
  <div class="call v" data-in="9.5" data-out="13.5" data-pt="-76,-57,19" data-dx="-140" data-dy="60"><b>PWR · OK · ALERT</b><span>3 LEDs + Buzzer</span></div>
  <div class="call v" data-in="15" data-pt="0,25,-30" data-dx="160" data-dy="40"><b>Kickstand 15° · VESA 75</b><span>يقف أو يتعلّق</span></div>`},
{id:'s06',
 cam:[{t:0,az:35,el:12,d:470},{t:3,az:50,el:14,d:620},{t:18,az:65,el:16,d:640}],
 w:[{t:0,explode:0,dev:1,ped:1},{t:2.2,explode:0},{t:5,explode:1}],
 beats:[{t:0,s:'whoosh'},{t:2.2,s:'servo'},{t:2.6,s:'impact'}],
 html:`${ch(6,'التفكيك')}
  <div class="call v" data-in="3.4" data-anchor="front" data-dx="-60" data-dy="-190"><b>Front shell</b><span>PETG · 3 mm</span></div>
  <div class="call v" data-in="5" data-anchor="lcd" data-dx="-240" data-dy="40"><b>Waveshare 7" · 1024×600</b><span>IPS · Capacitive touch</span></div>
  <div class="call v" data-in="8.5" data-anchor="pi" data-dx="-120" data-dy="120"><b>Raspberry Pi 4 · 8 GB</b><span>قلب الجهاز</span></div>
  <div class="call v" data-in="12" data-anchor="sdr" data-dx="140" data-dy="60"><b>RTL-SDR Blog V3</b><span>متركّب في الـ USB مباشرة</span></div>
  <div class="call v" data-in="15" data-anchor="back" data-dx="150" data-dy="-80"><b>Back shell</b><span>تهوية · VESA · بطارية 36 Wh</span></div>
  <div class="call v" data-in="17" data-anchor="kick" data-dx="150" data-dy="40"><b>Kickstand</b><span>15°</span></div>`},
{id:'s07',
 cam:[{t:0,az:60,el:16,d:600,focus:'sdr'},{t:3,az:28,el:26,d:230,focus:'sdr'},{t:11,az:12,el:24,d:220,focus:'sdr'},{t:14,az:8,el:22,d:300,ty:-48,focus:'sdr'},{t:22,az:-4,el:22,d:310,ty:-50,focus:'sdr'}],
 w:[{t:0,explode:1,focus:'sdr',ghost:0},{t:1.5,ghost:1,sdrOpen:0},{t:3.5,sdrOpen:1}],
 beats:[{t:0,s:'whoosh'},{t:3.5,s:'servo'},{t:13,s:'hit'}],
 html:`${ch(7,'جوه الـ RTL-SDR')}
  <div class="call v" data-in="4.5" data-out="12.5" data-anchor="r820t2" data-dx="-120" data-dy="-80"><b>R820T2 Tuner</b><span>≈ 24 MHz – 1.766 GHz</span></div>
  <div class="call v" data-in="7.5" data-out="12.5" data-anchor="rtl2832u" data-dx="120" data-dy="-90"><b>RTL2832U · 8-bit ADC</b><span>I/Q لحد 2.4 MS/s</span></div>
  <div class="call v" data-in="10" data-out="12.5" data-anchor="tcxo" data-dx="110" data-dy="80"><b>TCXO 28.8 MHz · 1 PPM</b><span>ساعة مرجعية ثابتة</span></div>
  <div class="pos-bc"><div class="card v" data-in="12.8" data-fx="up" style="padding:10px 14px;width:min(900px,92vw)">${SCHEM.tuner.svg().replace('viewBox="0 0 960 300"','viewBox="0 0 960 250"')}</div></div>`},
{id:'s08',
 cam:[{t:0,az:-30,el:20,d:300,focus:'pi'},{t:4,az:-160,el:28,d:240,focus:'pi'},{t:10,az:-185,el:30,d:230,focus:'pi'},{t:12.5,az:-190,el:30,d:330,ty:-58,focus:'pi'},{t:22,az:-200,el:30,d:340,ty:-60,focus:'pi'}],
 w:[{t:0,explode:1,focus:'pi',ghost:1,sdrOpen:0,piOpen:0},{t:2,piOpen:1}],
 beats:[{t:0,s:'whoosh'},{t:2,s:'servo'},{t:11,s:'hit'}],
 html:`${ch(8,'جوه الـ Raspberry Pi')}
  <div class="call v" data-in="3" data-out="10.5" data-anchor="soc" data-dx="-130" data-dy="-80"><b>BCM2711 · 4× Cortex-A72</b><span>DSP + AI + Dashboard</span></div>
  <div class="call v" data-in="5.5" data-out="10.5" data-anchor="ram" data-dx="140" data-dy="-70"><b>8 GB LPDDR4</b><span>Buffers + Queues</span></div>
  <div class="call v" data-in="7.5" data-out="10.5" data-anchor="usb" data-dx="150" data-dy="60"><b>USB 3.0 ← RTL-SDR</b><span>VL805</span></div>
  <div class="pos-bc"><div class="card v" data-in="10.8" data-fx="up" style="padding:10px 14px;width:min(860px,92vw)">${SCHEM.gpio.svg()}</div></div>`},
{id:'s09',
 cam:[{t:0,az:-20,el:8,d:520},{t:13,az:-5,el:6,d:560}],
 w:[{t:0,explode:0,focus:null,ghost:0,piOpen:0,dev:.35}],
 beats:[{t:0,s:'whoosh'},{t:.4,s:'impact'}],
 html:`${ch(9,'رحلة الإشارة · 5 Layers')}<div class="pos-c"><div class="wide" style="display:grid;gap:14px">
  <div class="grid4" style="grid-template-columns:repeat(5,minmax(0,1fr))">
  ${[['L1','الالتقاط','Data Capture','RTL-SDR → I/Q · pyrtlsdr','var(--cyan)'],['L2','التنضيف','Pre-processing','DC · framing · Hann · STFT · RMS','var(--violet)'],['L3','التصنيف','AI Classification','1D-CNN v3 · 8 classes','var(--pink)'],['L4','القرار','Hybrid Decision','τ ≥ 0.85 · FSM · iForest','var(--amber)'],['L5','العرض','Dashboard','Waterfall · KPIs · Alerts','var(--green)']].map((l,i)=>`<div class="card v" data-in="${1+i*2.2}" data-fx="up" style="border-color:${l[4]}"><div class="stat" style="font-size:28px;color:${l[4]}">${l[0]}</div><h4 style="color:#fff;margin-top:6px">${l[1]}</h4><div class="cap ltr" style="color:${l[4]}">${l[2]}</div><p class="ltr" style="font-size:12.5px;margin-top:6px">${l[3]}</p></div>`).join('')}</div>
  <div class="v" data-in="11.5" style="height:4px;border-radius:2px;background:linear-gradient(90deg,var(--cyan),var(--violet),var(--pink),var(--amber),var(--green));box-shadow:0 0 20px rgba(65,240,255,.6)"></div></div></div>`},
{id:'s10',
 cam:[{t:0,az:10,el:10,d:560},{t:18,az:20,el:8,d:600}],
 w:[{t:0,dev:.25}],
 beats:[{t:0,s:'whoosh'},{t:12,s:'hit'}],
 html:`${ch(10,'Layer 2 · معالجة الإشارة')}<div class="pos-c"><div class="wide" style="display:grid;gap:16px">
  <div class="card v" data-in=".6" data-fx="up">${dspSVG()}</div>
  <div class="grid2"><div class="card v" data-in="11.5" data-fx="up"><h4>القاعدة الذهبية: RMS normalization</h4><div class="ltr mono" style="font-size:clamp(16px,1.8vw,22px);color:#fff;margin:6px 0">x̂ = x / √mean(I² + Q²) <span style="color:var(--dim);font-size:.7em">· floor 1e-12</span></div><p>نفس الدالة بالظبط في التدريب والتشغيل. لو اختلفت، الموديل بيبوظ في صمت.</p></div>
  <div class="card v" data-in="15" data-fx="up"><h4>ليه؟</h4><p>في RadioML قوة الإشارة بتكشف الـ SNR (shortcut). على الـ RTL-SDR القوة بتتغير مع الـ gain. فالموديل لازم يتعلم <b style="color:#fff">شكل الموجة</b> مش علوّها.</p></div></div></div></div>`},
{id:'s11',cine:1,
 cam:[{t:0,az:-55,el:20,d:700,cnn:1},{t:8,az:-20,el:14,d:520,cnn:1},{t:21,az:25,el:12,d:560,cnn:1}],
 w:[{t:0,dev:0,cnn:1,cnnPulse:1}],
 beats:[{t:0,s:'warp'},{t:.6,s:'impact'},{t:14,s:'hit'}],
 html:`${ch(11,'Layer 3 · 1D-CNN v3')}
  <div class="call v" data-in="3" data-out="11.5" data-anchor="cnn-in" data-dx="-40" data-dy="-150"><b>Input · 1024 × 2</b><span>I/Q frame</span></div>
  <div class="call v" data-in="4.2" data-out="11.5" data-anchor="cnn-c1" data-dx="-20" data-dy="150"><b>Conv1D · 64 · k=7</b><span>1024 × 64</span></div>
  <div class="call v" data-in="5.4" data-out="11.5" data-anchor="cnn-b1" data-dx="10" data-dy="-160"><b>BatchNorm</b><span>تثبيت التدريب</span></div>
  <div class="call v" data-in="6.6" data-out="11.5" data-anchor="cnn-c2" data-dx="20" data-dy="150"><b>Conv1D · 64 · k=5</b><span>512 × 64</span></div>
  <div class="call v" data-in="8.4" data-out="11.5" data-anchor="cnn-gap" data-dx="0" data-dy="-150"><b>GlobalAvgPool</b><span>16,384 → 64</span></div>
  <div class="call v" data-in="9.6" data-out="11.5" data-anchor="cnn-out" data-dx="40" data-dy="130"><b>Dense 8 · Softmax</b><span>8 احتمالات</span></div>
  <div class="pos-tl"><div class="h2 v" data-in=".8">النجم: <span class="grad ltr">1D-CNN v3</span></div><div class="lead v" data-in="2">Conv1D ×2 · 64 filters · BatchNorm · GlobalAveragePooling</div></div>
  <div class="pos-br" style="display:grid;gap:10px;width:min(440px,42vw)">
  <div class="card v" data-in="12" data-fx="left"><h4>عدد البارامترات</h4><div class="stat" data-count="31368" data-in="12.1" data-dur="1.5">0</div><p class="ltr" style="text-align:end">122.5 KB · float32</p></div>
  <div class="card v" data-in="16" data-fx="left"><h4>مقارنة بالنسخة الأولى (Flatten)</h4>
   <div class="probrow" style="grid-template-columns:40px minmax(0,1fr) 92px"><span>v1</span><div class="bar"><i class="v" data-bar="100" data-in="16.2" style="background:var(--red)"></i></div><span class="pct">2,119,816</span></div>
   <div class="probrow top" style="grid-template-columns:40px minmax(0,1fr) 92px"><span>v3</span><div class="bar"><i class="v" data-bar="1.48" data-in="16.6"></i></div><span class="pct">31,368</span></div>
   <div class="stat v" data-in="18" data-fx="zoom" style="font-size:40px;color:var(--cyan);margin-top:6px">68× <small>أصغر</small></div></div></div>`},
{id:'s12',
 cam:[{t:0,az:40,el:12,d:600,cnn:1},{t:19,az:70,el:16,d:680,cnn:1}],
 w:[{t:0,dev:0,cnn:0,waves:.45,ped:0}],
 beats:[{t:0,s:'whoosh'},{t:6,s:'hit'}],
 html:`${ch(12,'التدريب · RadioML 2018.01A')}<div class="pos-c"><div class="wide" style="display:grid;gap:14px">
  <div class="grid4">${[['2555904','frames',''],['24','modulations',''],['26','SNR levels','−20 → +30 dB'],['1024','I/Q / frame','(1024, 2)']].map((s,i)=>`<div class="card v" data-in="${.6+i*.7}" data-fx="up"><div class="stat" data-count="${s[0]}" data-in="${.7+i*.7}" data-dur="1.2" style="font-size:clamp(24px,3vw,42px)">0</div><div class="cap ltr">${s[1]}</div>${s[2]?`<div class="cap ltr" style="color:var(--faint)">${s[2]}</div>`:''}</div>`).join('')}</div>
  <div class="card v" data-in="5.5" data-fx="up"><h4>اخترنا 8 Modulations</h4><div class="grid4" style="grid-template-columns:repeat(8,minmax(0,1fr));gap:6px;margin-top:8px">${CLASSES.map((c,i)=>`<div class="v" data-in="${6+i*.55}" data-fx="zoom" style="text-align:center">${constSVG(c,56)}<div class="ltr mono" style="font-size:12px;color:#fff">${c}</div></div>`).join('')}</div></div>
  <div class="grid2"><div class="card v" data-in="12.5" data-fx="up"><h4>التقسيم · stratified</h4><div style="display:flex;height:22px;border-radius:6px;overflow:hidden;margin:8px 0;direction:ltr"><div style="width:80%;background:var(--cyan2)"></div><div style="width:10%;background:var(--violet)"></div><div style="width:10%;background:var(--pink)"></div></div><p class="ltr" style="text-align:end">train 80 · val 10 · test 10 · SNR ≥ 0 dB · class-balanced</p></div>
  <div class="card v" data-in="15.5" data-fx="up"><h4>قابل للتكرار</h4><p class="ltr" style="text-align:end;color:#fff;font-family:var(--mono)">seed = 42 · Adam 1e-3 · batch 128 · ≤30 epochs · early stop 5</p><p>من غير seed كانت النتايج بتتراوح 6.58 نقطة بين تشغيل وتاني.</p></div></div></div></div>`},
{id:'s13',
 cam:[{t:0,az:-15,el:8,d:560,cnn:1},{t:16,az:-35,el:10,d:620,cnn:1}],
 w:[{t:0,dev:0,cnn:0,waves:.2,ped:0}],
 beats:[{t:0,s:'whoosh'},{t:.4,s:'braam'},{t:2.2,s:'impact'}],
 html:`${ch(13,'النتايج')}<div class="pos-tl"><div class="stat v" data-in=".5" data-fx="zoom" style="font-size:clamp(70px,12vw,180px);color:#fff;text-shadow:0 0 60px rgba(65,240,255,.6)"><span data-count="97.32" data-dec="2" data-in=".6" data-dur="2">0</span><small>%</small></div>
  <div class="lead v" data-in="2.4">دقة على RadioML 2018.01A عند <span class="ltr">SNR ≥ 0 dB</span> · test split</div>
  <div class="card v" data-in="11" data-fx="up" style="margin-top:14px"><h4>مقارنة المعماريات (نفس الداتا ونفس الـ seed)</h4>
   ${[['v1 · Flatten','96.99',96.99,'8.09 MB'],['v2 · Flatten+BN','62.47',62.47,'collapse'],['v3 · GAP+BN','97.32',97.32,'122.5 KB']].map((r,i)=>`<div class="probrow ${i==2?'top':''}" style="grid-template-columns:120px minmax(0,1fr) 170px"><span>${r[0]}</span><div class="bar"><i class="v" data-bar="${r[2]}" data-in="${11.3+i*.4}" style="${i==1?'background:var(--red)':''}"></i></div><span class="pct">${r[1]}% · ${r[3]}</span></div>`).join('')}</div></div>
  <div class="pos-br" style="width:min(860px,56vw);max-width:none"><div class="card v" data-in="4" data-fx="left"><h4>الدقة مقابل الـ SNR</h4>${snrSVG()}<p style="font-size:12px">قيم تقريبية من تقرير الـ thesis · الخط المتقطع = منطقة الانتقال</p></div></div>`},
{id:'s14',
 cam:[{t:0,az:0,el:6,d:560},{t:20,az:-10,el:8,d:520}],
 w:[{t:0,dev:1,cnn:0,ped:1,waves:0,alert:0},{t:16.5,alert:1}],
 beats:[{t:0,s:'whoosh'},{t:16.5,s:'alarm'}],
 html:`${ch(14,'Layer 4 · العقل التاني والقرار')}
  <div class="pos-tl" style="display:grid;gap:12px;width:min(420px,40vw)"><div class="card v" data-in="2.5" data-fx="right"><h4>Isolation Forest · كشف الشذوذ</h4>${iforestSVG()}</div></div>
  <div class="pos-tr" style="display:grid;gap:12px;width:min(420px,40vw)">
   <div class="card v" data-in="8" data-fx="left"><h4>بوابة الثقة</h4><div class="probrow top" style="grid-template-columns:70px minmax(0,1fr) 60px"><span>conf</span><div class="bar" style="position:relative"><i class="v" data-bar="93" data-in="8.4"></i><span style="position:absolute;left:85%;top:-4px;bottom:-4px;width:2px;background:var(--amber)"></span></div><span class="pct">τ 0.85</span></div><p>أقل من 0.85 → "مش متأكد"، مفيش قرار.</p></div>
   <div class="card v" data-in="11.5" data-fx="left"><h4>FSM · ضد الإنذار الكاذب</h4><div class="fsm" style="margin-top:6px"><span class="st v" data-in="11.8">NORMAL</span><span style="color:var(--faint)">→</span><span class="st v" data-in="13" >SUSPECT</span><span style="color:var(--faint)">→</span><span class="st on bad v" data-in="16.4" data-fx="zoom">ALERT</span></div></div></div>
  <div class="call v" data-in="16.6" data-pt="-64,-57,20" data-dx="-120" data-dy="70" style="border-color:var(--red)"><b style="color:var(--red)">ALERT · GPIO27 + Buzzer</b><span>إنذار حقيقي</span></div>`},
{id:'s15',
 cam:[{t:0,az:0,el:4,d:420},{t:4,az:0,el:2,d:150,ty:5},{t:7,az:0,el:2,d:140,ty:5}],
 w:[{t:0,dev:1,alert:0},{t:7,dev:.15}],
 beats:[{t:0,s:'whoosh'},{t:4.5,s:'warp'}],
 dash:6.5,
 html:`${ch(15,'Layer 5 · Dashboard')}<div class="pos-bc" style="bottom:clamp(160px,22vh,210px)"><div class="card v" data-in="10.5" data-fx="up" style="width:min(760px,90vw)"><h4>3 Threads + Queues · ولا frame بيضيع</h4><div class="row ltr" style="justify-content:center;align-items:center;gap:10px;margin-top:6px"><span class="pill"><i style="background:var(--green)"></i>Capture</span><span style="color:var(--cyan)">⟶ queue ⟶</span><span class="pill"><i style="background:var(--amber)"></i>Inference</span><span style="color:var(--cyan)">⟶ queue ⟶</span><span class="pill"><i style="background:var(--pink)"></i>GUI</span></div></div></div>`},
{id:'s16',
 cam:[{t:0,az:30,el:10,d:520},{t:22,az:45,el:12,d:560}],
 w:[{t:0,dev:.6,cnn:0}],
 beats:[{t:0,s:'whoosh'},{t:.3,s:'drop'}],
 html:`${ch(16,'الأمانة العلمية')}<div class="pos-tl"><div class="h2 v" data-in=".6">الـ benchmark <span style="color:var(--amber)">≠</span> الواقع</div>
  <div class="card v" data-in="2.5" data-fx="up" style="margin-top:12px"><h4>اختبار مستقل · Synthetic generator بنيناه بإيدينا · ≈ 63%</h4>
  ${SYNTH.map((s,i)=>`<div class="probrow ${s[1]>=90?'top':''}" style="grid-template-columns:64px minmax(0,1fr) 52px"><span>${s[0]}</span><div class="bar"><i class="v" data-bar="${Math.max(s[1],1)}" data-in="${3+i*.35}" style="${s[1]<50?'background:var(--red)':s[1]<90?'background:var(--amber)':''}"></i></div><span class="pct">≈${s[1]}%</span></div>`).join('')}
  <p style="font-size:12.5px;margin-top:6px">8,800 frames · 0–20 dB · AWGN only · FM: generator fidelity · OQPSK: سبب لسه بيتحقق منه</p></div></div>
  <div class="pos-br" style="width:min(700px,48vw)"><div class="card v" data-in="15" data-fx="left"><h4>حدود الهاردوير: اللي الجهاز يقدر يستقبله فعلاً</h4>${rulerSVG()}</div></div>`},
{id:'s17',
 cam:[{t:0,az:-25,el:14,d:560},{t:20,az:-50,el:18,d:620}],
 w:[{t:0,dev:.7}],
 beats:[{t:0,s:'whoosh'},{t:.4,s:'rise'}],
 html:`${ch(17,'الخطوة الجاية')}<div class="pos-c"><div class="wide" style="display:grid;gap:12px">
  <div style="position:relative;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px">
  <div class="v" data-in=".8" style="position:absolute;top:22px;left:4%;right:4%;height:3px;background:linear-gradient(90deg,var(--cyan),var(--violet),var(--pink));box-shadow:0 0 16px rgba(65,240,255,.6)"></div>
  ${[['TFLite INT8','قياس الـ latency على الـ Pi · فقد < 1 pp'],['Real captures','FM · GSM900 · ADS-B'],['Front-end adapter','filter → resample → DC → RMS'],['v4 model','CFO · fading · IQ imbalance augmentation'],['Protocol ID','CNN + spectral features'],['Edge network','أجهزة كتير بتغطي مدينة']].map((s,i)=>`<div class="v" data-in="${1.5+i*2.6}" data-fx="up" style="text-align:center"><div style="width:44px;height:44px;margin:0 auto 10px;border-radius:50%;background:var(--deep);border:2px solid var(--cyan);display:grid;place-items:center;font:700 14px var(--mono);box-shadow:0 0 18px rgba(65,240,255,.5)">${i+1}</div><div class="ltr" style="font:700 14px var(--disp);color:#fff">${s[0]}</div><div class="cap" style="margin-top:4px">${s[1]}</div></div>`).join('')}</div></div></div>`},
{id:'s18',cine:1,
 cam:[{t:0,az:-60,el:18,d:700},{t:9,az:0,el:5,d:440},{t:22,az:12,el:4,d:520}],
 w:[{t:0,dev:1,ped:1,waves:.3,lightbar:1,explode:0,cnn:0}],
 beats:[{t:0,s:'braam'},{t:8.6,s:'impact'},{t:16,s:'rise'}],
 html:`<div class="pos-c"><div style="display:grid;gap:14px;justify-items:center">
  <div class="mega-ar v" data-in=".8" data-out="8.4" data-fx="blur">من طيف <span style="color:var(--dim)">مش شايفينه</span>…</div>
  <div class="mega-ar v" data-in="3.4" data-out="8.4" data-fx="blur">لذكاء <span class="grad">تقدر تمسكه في إيدك.</span></div></div></div>
  <div class="pos-tl" style="max-width:min(700px,56vw)"><div class="mega v" data-in="8.8" data-fx="up" style="font-size:clamp(24px,3.6vw,54px);direction:ltr;text-align:right">AI-Driven Smart <span class="grad">Wireless Network</span> Analyzer</div>
  <div class="lead v" data-in="10">قسم الاتصالات والحاسبات · كلية الهندسة · جامعة النهضة ببني سويف</div></div>
  <div class="pos-br" style="width:min(520px,44vw)"><div class="card v" data-in="12" data-fx="left"><h4>الفريق</h4><div class="ltr" style="text-align:right;color:#fff;line-height:1.9;font-weight:600">Ali Mohamed Ali · Ashraf Mohamed AbdulLatif<br>Marwan Walid Ghanem · Mazen Adel Mohamed<br>Nada Hamdy Eid</div>
  <h4 style="margin-top:10px">تحت إشراف</h4><div style="color:#fff;font-weight:600">أ.د. عماد تمام · أ.د. أحمد الشافعي</div></div>
  <div class="mega-ar v" data-in="18.5" data-fx="zoom" style="margin-top:12px;text-align:center"><span class="grad">شكراً</span></div></div>`}
];

/* -------- examiner Q&A -------- */
const QA=[
 ['ليه RTL-SDR مش HackRF أو USRP؟','المحلل محتاج استقبال بس (RX). HackRF بيضيف إرسال مش محتاجينه، و USRP سعره آلاف الدولارات. RTL-SDR بـ $30 بيدي 2.4 MS/s ومدى ≈ 24 MHz–1.766 GHz، وده كفاية لإشارات الديمو (FM و GSM900 و ADS-B).'],
 ['ليه 1D-CNN على I/Q خام مش Spectrogram؟','الـ Modulation بتبان في الطور والسعة لحظة بلحظة، والـ 1D-CNN بيشوفها مباشرة من (1024, 2). الـ STFT بنستخدمه للـ Waterfall والـ spectral features بس.'],
 ['إزاي v3 أصغر 68 مرة وأدق؟','الـ GAP بيحوّل 256 × 64 = 16,384 قيمة لـ 64 بس قبل الـ Dense. فالـ Dense اللي كان 2,097,280 بارامتر بقى 8,320. وده قلل الـ overfitting. الفرق في الدقة (0.33 نقطة) لسه محتاج multi-seed عشان نقول إنه أدق إحصائياً.'],
 ['ليه v2 انهار؟','Batch Normalization مع Dense ضخم (16,384 → 128) عمل optimization مش مستقر. معظم BPSK و QAM16 و OQPSK اتصنفوا QAM64.'],
 ['ليه RMS normalization؟','عشان في RadioML السعة بتكشف الـ SNR (shortcut). على الهاردوير السعة بتتغير مع الـ gain والـ AGC. لازم نفس الدالة بالظبط وقت التشغيل.'],
 ['ليه اتدربتوا على SNR ≥ 0 dB بس؟','تحت 0 dB الضوضاء بتغطي الإشارة، والتدريب هناك بيضيف gradients عشوائية. ده قيد معلن: الدقة ≈ 85% عند 0 dB وبتقرب من الصدفة تحت −8 dB.'],
 ['الجهاز يقدر يشوف Wi-Fi و Bluetooth؟','لأ، والـ R820T2 بيقف حوالي 1.766 GHz. الحل: downconverter أو SDR أوسع زي HackRF. وكمان Wi-Fi الحديث OFDM ومحتاج أسلوب تاني غير تصنيف single-carrier.'],
 ['إيه أكبر خطر على المشروع؟','الـ sim-to-real gap: الموديل لسه مشافش capture حقيقي من RTL-SDR. الخطة: front-end adapter (filter → resample → DC → RMS) وقياس دقة على تسجيلات FM و GSM900 بـ ground truth.'],
 ['إزاي بتمنعوا الإنذار الكاذب؟','ثلاث طبقات: confidence ≥ 0.85، و FSM لازم يشوف الحالة كذا frame ورا بعض، و Isolation Forest على الـ KPIs يمسك الحالات اللي الـ CNN مايعرفهاش.'],
 ['ليه Edge مش Cloud؟','latency أقل، شغال من غير إنترنت، وبيانات الطيف (ممكن تكون حساسة) متخرجش من الجهاز. والموديل 122.5 KB بس فالـ Pi كفاية.']
];

return {NARR,CLASSES,SNR_CURVE,SYNTH,CNN_LAYERS,PARTS,SCHEM,SCENES,QA,constSVG,snrSVG,rulerSVG};
})();
