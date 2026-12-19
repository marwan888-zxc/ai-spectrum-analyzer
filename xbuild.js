/* ==================================================================
   X · build & print — exact dimensions, battery system, STL files
   (source of truth: hardware/cad.py)
   ================================================================== */
(function () {
'use strict';
const X = window.X, AU = window.AUDIO; const { $, $$, h, esc } = X;
const HW = 'hardware/';
const STL = [
  ['back_shell', 'الغطاء الخلفي (الهيكل)', 'PETG', 1, '210 × 150 × 42', 136, 'الضهر على السرير · سبورت tree للمفصلة بس · brim 5 mm'],
  ['front_shell', 'الواجهة الأمامية', 'PETG', 1, '210 × 150 × 9', 38, 'الوش على السرير (PEI محبب) · من غير سبورت'],
  ['kickstand', 'الستاند', 'PETG', 1, '100 × 108.5 × 9', 33, 'نايم · من غير سبورت'],
  ['lcd_clamp', 'مشابك الشاشة', 'PETG', 4, '18 × 8 × 2', 4, 'نايمين · اطبع 4'],
  ['battery_end_spacer', 'عوازل أطراف البطارية', 'TPU 95A أو PETG', 2, '2 × 60.8 × 20.5', 6, 'على جنبها · اطبع 2']
];
const DIMS = [
  ['الجهاز كله', '210 × 150 × 38 mm (+7 mm مفصلة الستاند ورا) · زوايا R12 · حيطان 2.5 · ضهر 3 · وش 3'],
  ['الواجهة الأمامية', 'شباك الشاشة 158 × 90 R2 عند (0, 84.5) · جيب الشاشة 165.5 × 107.6 × 1 · شق الـ light bar 120 × 2.4 عند y 143.6 · LEDs Ø5.2 عند x −88/−76/−64، y 18 · شبكة الـ buzzer Ø16 (ثقوب Ø1.1) عند (86, 16) · 4 مسامير M3 countersunk عند (±97، 8/142) · شفة تثبيت 2 mm'],
  ['الغطاء الخلفي', 'ارتفاع الصينية 35 · تهوية 2 صف × فتحات 3 × 14 (خطوة 9) عند y 108 و 128 · VESA 75 بـ M4 inserts عند (±37.5، 70/145) · قواعد الـ Pi Ø6 × 20.1 (M2.5) عند (−84/−26، 84.5/133.5) · سنادات الـ SDR عند x 30/60، y 110'],
  ['فتحات الجوانب', 'USB-C للشحن 11 × 5 في الحيطة الشمال (y 30.25، z 9) · زرار التشغيل Ø7.2 (y 58، z 14) · SMA Ø6.6 في الحيطة اللي فوق (x 85، z 19) · مفصلة: كتلتين 18 × 9 × 7 عند y 100، مسمار Ø4'],
  ['الستاند', '100 × 104 × 4 · مفصلة Ø9 × 49 · مسمار/سيخ M4 × 92 · مجرى كاوتش 92 × 3'],
  ['الشاشة', 'Waveshare 7inch HDMI LCD (C): 164.90 × 106.96 × 8 · المساحة الفعالة 154.21 × 85.92 · 1024 × 600 · 2.5 W'],
  ['Raspberry Pi 4', '85 × 56 · ثقوب M2.5 (58 × 49) · مركّب والقطع ناحية الضهر · z 7 → 24.5'],
  ['RTL-SDR Blog V3', '≈ 64 × 30 × 10 + بلج USB ≈ 12 (قيسه عندك) · متركّب في USB 3 · z 14 → 24'],
  ['خلايا البطارية', '3 × NCR18650B: Ø18.5 × 65.3 max · ≤ 48.5 g للخلية · مركز الخلايا z 13.45 · أعلى نقطة z 22.7 · 4.3 mm لحد ضهر الشاشة'],
  ['مهد البطارية', 'طول داخلي 69 · خطوة 19.6 · مجرى Ø19.0 · أرضية 1.2 · نفقين velcro 12 × 3 · x −28 → 41، y 4.7 → 62.5'],
  ['بوردة الطاقة', 'IP5328P · 65 × 32.5 (حسب البايع) · بتدخل في مجرى 1.8 mm · x −101.5 → −36.5، y 14 → 46.5، z 5'],
  ['BMS + INA219', 'BMS 1S ≈ 30 × 10 · INA219 ≈ 20 × 18 (المقاس بيختلف حسب البايع) · y 47 → 66']
];
const BOM = [
  ['3 × Panasonic NCR18650B (أو 3 خلايا متطابقة 3000–3500 mAh من نفس الدفعة)', 'خلايا من غير protection، والـ BMS هو اللي بيحمي'],
  ['بوردة IP5328P (USB-C PD 18 W · خرج 5 V 3.1 A)', 'اتأكد من مقاسها ومكان الـ USB-C قبل الطباعة'],
  ['BMS 1S Li-ion (3–5 A)', 'أو استخدم خلايا protected لو الطول بيسمح'],
  ['INA219 + shunt 0.1 Ω', 'I2C على GPIO2/GPIO3 · العنوان 0x40'],
  ['مكثف 1000–2200 µF low-ESR (10 V)', 'على خط الـ 5 V جنب الـ Pi'],
  ['شريط نيكل 0.15 × 8 mm + سلك silicone 20 AWG', 'يتلحم بـ spot welder، مش بالكاوية على الخلية'],
  ['زرار push Ø7 mm مؤقت', 'على pad الـ KEY في البوردة'],
  ['4 × M3 heat-set (Ø4.0) + 4 × M3 × 8 countersunk', 'قفل الواجهة'],
  ['8 × M2.5 heat-set (Ø3.6) + 4 × M2.5 × 6 + 4 × M2.5 × 5', 'الـ Pi ومشابك الشاشة'],
  ['4 × M4 heat-set (Ø5.6)', 'VESA 75'],
  ['سيخ Ø4 × 92 mm (أو مسمار M4 × 95 + صامولة)', 'مفصلة الستاند'],
  ['شريط velcro 12 mm × 2 · شريط كاوتش 92 × 3 · fish paper', 'تثبيت وعزل']
];
// power model (W) — Pi 4 idle 2.6 / heavy 6.2 (Raspberry Pi), LCD (C) 2.5 (Waveshare), RTL-SDR ≈1.4 (estimate — measure it)
const LOADS = { idle: [2.6, 2.5, 1.4, .3], typ: [4.5, 2.5, 1.4, .3], peak: [6.2, 2.5, 1.4, .3] };
const LNAMES = { idle: 'خامل', typ: 'تشغيل عادي', peak: 'أقصى حمل' };

function calc(n, mah, mode) {
  const L = LOADS[mode], P = L.reduce((a, b) => a + b, 0), E = n * mah / 1000 * 3.6, use = E * .9 * .92;
  return { P, E, use, t: use / P, I5: P / 5, Icell: P / .92 / 3.3 / n, chg: E / (18 * .9) * 1.15 };
}
const fmtH = t => { const hh = Math.floor(t), mm = Math.round((t - hh) * 60); return `${hh} س ${String(mm).padStart(2, '0')} د`; };

X.register('build', {
  kind: 'lab', title: 'التصنيع والطباعة 3D', intensity: .1,
  open(ui) {
    ui.innerHTML = `<div class="bd-wrap pe">
      <header class="bd-head"><div class="xk ltr">BUILD · PRINT · POWER</div><h1>التصنيع والطباعة 3D</h1>
        <p>كل الأبعاد بالمللي، وجاية من نفس ملف التصميم <code class="ltr">hardware/cad.py</code> اللي طلّع ملفات الـ STL. قيس قطعك بالكاليبر قبل الطباعة، خصوصاً بوردة الطاقة والشاشة.</p>
        <div class="bd-chips"><span>210 × 150 × 38 mm</span><span>3 × 18650 · 36 Wh</span><span>≈ 3.5 ساعة تشغيل</span><span>شحن USB-C PD 18 W</span><span>≈ 535 g</span></div></header>

      <section class="bd-sec"><h2>البطارية: اتحسبت فين وإزاي</h2>
        <p>في التصميم القديم الجهاز كان شغال على كابل USB-C من برّه بس، من غير بطارية. دلوقتي البطارية جوه الجهاز في <b>المنطقة اللي تحت ورا الشاشة</b>: ده أوطى مكان (فالجهاز بيبقى ثابت على الستاند)، وأبعد مكان عن الـ SoC السخن، ومن غير ما نزوّد السُمك عن 38 مللي. عشان نوفّر المساحة دي، الـ Pi طلع لفوق (مركزه بقى y 109).</p>
        <div class="bd-figs"><figure><img src="${HW}drawings/layout_front.svg" alt="مسقط أمامي بالأبعاد" loading="lazy" onerror="this.closest('figure').hidden=true"><figcaption>مسقط من قدّام (من غير الواجهة والشاشة)</figcaption></figure>
        <figure><img src="${HW}drawings/section_x0.svg" alt="قطاع جانبي" loading="lazy" onerror="this.closest('figure').hidden=true"><figcaption>قطاع جانبي: الخلايا تحت الشاشة بـ 4.3 mm</figcaption></figure></div>
        <div class="bd-calc"><div class="bd-ctl"><label>عدد الخلايا <select id="bdN"><option value="2">2 (1S2P)</option><option value="3" selected>3 (1S3P)</option></select></label>
          <label>سعة الخلية (mAh) <input id="bdC" type="number" min="1500" max="4000" step="50" value="3350"></label>
          <div class="seg" id="bdM">${Object.keys(LOADS).map(k => `<button data-m="${k}"${k === 'typ' ? ' class="on"' : ''}>${LNAMES[k]}</button>`).join('')}</div></div>
          <div class="bd-out" id="bdOut"></div></div>
        <table class="bd-t"><thead><tr><th>الحمل</th><th>خامل</th><th>عادي</th><th>أقصى</th><th>المصدر</th></tr></thead><tbody>
          <tr><td>Raspberry Pi 4</td><td>2.6 W</td><td>4.5 W</td><td>6.2 W</td><td>Raspberry Pi (idle / heavy) · العادي تقدير لشغلنا</td></tr>
          <tr><td>الشاشة 7" (C)</td><td>2.5 W</td><td>2.5 W</td><td>2.5 W</td><td>Waveshare</td></tr>
          <tr><td>RTL-SDR V3</td><td>1.4 W</td><td>1.4 W</td><td>1.4 W</td><td>تقدير · قيسه بـ USB meter</td></tr>
          <tr><td>LEDs + buzzer</td><td>0.3 W</td><td>0.3 W</td><td>0.3 W</td><td>حد أعلى</td></tr></tbody></table>
        <p class="bd-note">المعادلة: الطاقة = عدد الخلايا × السعة × 3.6 V، والمتاح منها = 90 % (هامش قبل جهد القطع) × 92 % (كفاءة الـ boost). أقصى تيار على الـ 5 V ≈ 2.1 A من 3.1 A (هامش 33 %)، والتيار على كل خلية في أسوأ حالة ≈ 1.1 A.</p>
        <p class="bd-warn"><b>خطر لازم يتجرب:</b> بوردات الـ power bank ساعات بتقطع الخرج لجزء من الثانية لما تشبك أو تشيل الشاحن، وده ممكن يعمل restart للـ Pi. الحل: مكثف 1000–2200 µF على الـ 5 V جنب الـ Pi، وجرّب قبل العرض. لو فضلت المشكلة، اقفل الجهاز قبل ما تشبك الشاحن.</p></section>

      <section class="bd-sec"><h2>الأبعاد بالظبط</h2><table class="bd-t dims"><tbody>${DIMS.map(d => `<tr><th>${esc(d[0])}</th><td>${esc(d[1])}</td></tr>`).join('')}</tbody></table></section>

      <section class="bd-sec"><h2>ملفات الطباعة 3D (STL)</h2><table class="bd-t"><thead><tr><th>القطعة</th><th>الخامة</th><th>العدد</th><th>المقاس (mm)</th><th>≈ الوزن</th><th>وضع الطباعة</th><th></th></tr></thead><tbody>
        ${STL.map(s => `<tr><td>${esc(s[1])}<small class="ltr">${s[0]}.stl</small></td><td>${esc(s[2])}</td><td>${s[3]}</td><td class="ltr">${s[4]}</td><td>${s[5]} g</td><td>${esc(s[6])}</td><td><a class="xb" href="${HW}stl/${s[0]}.stl" download>تحميل</a></td></tr>`).join('')}</tbody></table>
        <div class="bd-grid"><div><h3>إعدادات PETG</h3><ul><li>Nozzle 0.4 · Layer 0.2 mm</li><li>3 walls (1.2 mm) · top 5 / bottom 4</li><li>Infill 20 % gyroid</li><li>Nozzle 235–245 °C · Bed 75–80 °C · Fan 30–50 %</li><li>السرير لازم يبقى ≥ 220 × 160 mm (Ender-3 ينفع)</li><li>الوزن الكلي للطباعة ≈ 217 g (تقدير قبل الـ slicer)</li></ul></div>
        <div><h3>بعد الطباعة</h3><ul><li>الـ heat-set inserts بكاوية 220–240 °C</li><li>M3: ثقب Ø4.0 · M2.5: Ø3.6 · M4: Ø5.6 (راجع مقاس الـ insert بتاعك)</li><li>اطبع قطعة اختبار صغيرة للـ tolerances الأول</li></ul></div></div></section>

      <section class="bd-sec"><h2>القطع اللي هتشتريها (BOM)</h2><table class="bd-t"><tbody>${BOM.map(b => `<tr><td>${esc(b[0])}</td><td>${esc(b[1])}</td></tr>`).join('')}</tbody></table></section>

      <section class="bd-sec"><h2>التجميع</h2><ol class="bd-ol">
        <li>ركّب الـ heat-set inserts في الغطاء الخلفي والواجهة.</li>
        <li>اعمل الباك: 3 خلايا من نفس الدفعة وفرق جهدهم أقل من 0.05 V، على التوازي بشريط نيكل (spot weld). وبعدين الـ BMS، والـ INA219 على السلك الموجب.</li>
        <li>حط الباك في المهد واربطه بالـ velcro، وحط العوازل على الأطراف.</li>
        <li>زحلق بوردة الطاقة في المجرى لحد ما الـ USB-C يقف قصاد فتحة الجنب الشمال، ووصّل الزرار.</li>
        <li>الـ Pi على القواعد والقطع ناحية الضهر، والـ SDR على السنادات بحتة إسفنج، والـ coax لحد الـ SMA.</li>
        <li>الشاشة في جيب الواجهة بالـ 4 مشابك. وبعدين HDMI و USB (touch) وكابل الطاقة القصير من البوردة للـ Pi.</li>
        <li>اقفل بالـ 4 مسامير M3، وشغّل <code class="ltr">battery_monitor.py</code> كـ service.</li></ol>
        <p class="bd-note">التفاصيل الكاملة والسكريبتات في فولدر <code class="ltr">hardware/</code> على GitHub.</p></section>
    </div>`;
    const out = $('#bdOut', ui);
    let mode = 'typ';
    const upd = () => {
      const n = +$('#bdN', ui).value, c = Math.max(1000, Math.min(4500, +$('#bdC', ui).value || 3350)), r = calc(n, c, mode);
      out.innerHTML = `<div><b class="ltr">${r.P.toFixed(1)} W</b><span>الحمل</span></div><div><b class="ltr">${r.E.toFixed(1)} Wh</b><span>طاقة البطارية</span></div><div class="big"><b>${fmtH(r.t)}</b><span>مدة التشغيل (${LNAMES[mode]})</span></div><div><b class="ltr">${r.I5.toFixed(2)} A</b><span>على الـ 5 V من 3.1</span></div><div><b class="ltr">${r.Icell.toFixed(2)} A</b><span>لكل خلية</span></div><div><b>${fmtH(r.chg)}</b><span>الشحن (18 W، مقفول)</span></div>`;
    };
    $$('#bdM button', ui).forEach(b => b.onclick = () => { mode = b.dataset.m; $$('#bdM button', ui).forEach(x => x.classList.toggle('on', x === b)); AU.sfx('click'); upd(); });
    $('#bdN', ui).onchange = upd; $('#bdC', ui).oninput = upd; upd();
  }
});
X.LAUNCH.splice(X.LAUNCH.findIndex(l => l[0] === 'live'), 0, ['build', 'التصنيع والطباعة 3D', 'الأبعاد بالظبط · البطارية · ملفات STL', 'HARDWARE']);
})();
