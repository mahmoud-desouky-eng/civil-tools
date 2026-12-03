/* عدة المهندس — منطق الحاسبات. كل حاسبة ترجّع صفوف نتيجة + المعادلة + الافتراضات. */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.CIVIL = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const MIX = {
    C15: { c: 250, s: 0.50, g: 0.90, wc: 0.55, label: 'C15 — خرسانة عادية (1:3:6)' },
    C20: { c: 300, s: 0.47, g: 0.88, wc: 0.52, label: 'C20 (1:2:4)' },
    C25: { c: 350, s: 0.45, g: 0.85, wc: 0.50, label: 'C25 (1:1.5:3)' },
    C30: { c: 400, s: 0.44, g: 0.84, wc: 0.47, label: 'C30 (1:1:2.5)' },
    C35: { c: 450, s: 0.43, g: 0.83, wc: 0.45, label: 'C35 (1:1:2)' }
  };
  const BAR_D = [8, 10, 12, 14, 16, 18, 20, 22, 25, 28, 32];
  const dOpts = BAR_D.map(function (d) { return { v: d, l: d + ' مم' }; });
  const gradeOpts = ['C15', 'C20', 'C25', 'C30', 'C35'].map(function (g) { return { v: g, l: MIX[g].label }; });

  // وزن المتر الطولي للسيخ: d²/162.2 كجم/م (كثافة 7850)
  function wpm(d) { return (Math.PI / 4 * d * d * 7850) / 1e6; }

  const UNITS = {
    length: { name: 'طول', base: 'م', list: [
      { k: 'm', l: 'متر', f: 1 }, { k: 'cm', l: 'سنتيمتر', f: 0.01 }, { k: 'mm', l: 'مليمتر', f: 0.001 },
      { k: 'ft', l: 'قدم', f: 0.3048 }, { k: 'in', l: 'بوصة', f: 0.0254 }] },
    area: { name: 'مساحة', base: 'م²', list: [
      { k: 'm2', l: 'متر مربع', f: 1 }, { k: 'cm2', l: 'سنتيمتر مربع', f: 0.0001 }, { k: 'ft2', l: 'قدم مربع', f: 0.09290304 },
      { k: 'in2', l: 'بوصة مربعة', f: 0.00064516 }, { k: 'fed', l: 'فدان', f: 4200.83 }, { k: 'kir', l: 'قيراط', f: 175.0346 }] },
    volume: { name: 'حجم', base: 'م³', list: [
      { k: 'm3', l: 'متر مكعب', f: 1 }, { k: 'l', l: 'لتر', f: 0.001 }, { k: 'ft3', l: 'قدم مكعب', f: 0.028316846592 },
      { k: 'gal', l: 'جالون', f: 0.003785411784 }] },
    weight: { name: 'وزن', base: 'كجم', list: [
      { k: 'kg', l: 'كيلوجرام', f: 1 }, { k: 'ton', l: 'طن', f: 1000 }, { k: 'lb', l: 'باوند', f: 0.45359237 }] },
    stress: { name: 'إجهاد', base: 'MPa', list: [
      { k: 'mpa', l: 'ميجاباسكال (N/مم²)', f: 1 }, { k: 'kgcm2', l: 'كجم/سم²', f: 0.0980665 },
      { k: 'psi', l: 'psi', f: 0.00689475729 }] }
  };
  const unitCatOpts = Object.keys(UNITS).map(function (k) { return { v: k, l: UNITS[k].name }; });

  const TOOLS = [
    {
      id: 'concrete', icon: 'cube', title: 'كمية الخرسانة والخلطة',
      desc: 'حجم الصبة + أسمنت ورمل وزلط ومياه حسب الدرجة',
      intro: 'اكتب أبعاد العنصر ودرجة الخرسانة، تطلعلك الكمية الصافية والكمية مع الهالك ومكونات الخلطة.',
      fields: [
        { k: 'L', label: 'الطول', unit: 'م', def: 5, min: 0 },
        { k: 'W', label: 'العرض', unit: 'م', def: 4, min: 0 },
        { k: 'D', label: 'الارتفاع / السماكة', unit: 'م', def: 0.2, min: 0 },
        { k: 'grade', label: 'درجة الخرسانة', type: 'select', options: gradeOpts, def: 'C25' },
        { k: 'waste', label: 'هالك', unit: '%', def: 5, min: 0 }
      ],
      compute: function (v) {
        const m = MIX[v.grade] || MIX.C25;
        const vol = v.L * v.W * v.D;
        const volW = vol * (1 + v.waste / 100);
        const cem = volW * m.c, bags = cem / 50, sand = volW * m.s, grav = volW * m.g, water = cem * m.wc;
        return {
          rows: [
            { label: 'الحجم الصافي', value: vol, unit: 'م³', dp: 2, big: true },
            { label: 'الحجم مع الهالك', value: volW, unit: 'م³', dp: 2 },
            { label: 'الأسمنت', value: cem, unit: 'كجم', dp: 0 },
            { label: 'شكاير أسمنت (50 كجم)', value: bags, unit: 'شيكارة', dp: 1 },
            { label: 'الرمل', value: sand, unit: 'م³', dp: 2 },
            { label: 'الرمل بالطن (≈1.6)', value: sand * 1.6, unit: 'طن', dp: 2 },
            { label: 'الزلط', value: grav, unit: 'م³', dp: 2 },
            { label: 'الزلط بالطن (≈1.7)', value: grav * 1.7, unit: 'طن', dp: 2 },
            { label: 'المياه', value: water, unit: 'لتر', dp: 0 }
          ],
          formula: [
            'الحجم = الطول × العرض × الارتفاع',
            'الكمية مع الهالك = الحجم × (1 + نسبة الهالك)',
            'الأسمنت = الحجم × محتوى الأسمنت للدرجة (كجم/م³)',
            'الرمل والزلط = الحجم × معدل الاستهلاك (م³/م³ خرسانة)',
            'المياه = الأسمنت × نسبة الماء/الأسمنت (w/c)'
          ],
          notes: [
            'محتوى الأسمنت المستخدم: ' + m.c + ' كجم/م³ ونسبة w/c = ' + m.wc + ' للدرجة ' + v.grade + '.',
            'الرمل والزلط بالمتر المكعب (حجم مفكوك) زي ما بتشتري بيه؛ تحويل الأطنان تقديري بكثافة 1.6 للرمل و1.7 للزلط.',
            'لو الصبة كبيرة أو مسلحة بكثافة، زوّد الهالك 5–10%.'
          ]
        };
      }
    },
    {
      id: 'rebar', icon: 'bars', title: 'وزن حديد التسليح',
      desc: 'وزن المتر والعدد والأطنان لأي قطر من 8 لـ 32 مم',
      intro: 'القطر والطول وعدد الأسياخ → الوزن الكلي، وعدد الأسياخ في الطن.',
      fields: [
        { k: 'd', label: 'قطر السيخ', type: 'select', options: dOpts, def: 12 },
        { k: 'len', label: 'طول السيخ', unit: 'م', def: 12, min: 0 },
        { k: 'count', label: 'عدد الأسياخ', unit: 'سيخ', def: 100, min: 0 }
      ],
      compute: function (v) {
        const w = wpm(v.d);
        const totalM = v.len * v.count;
        const kg = totalM * w;
        return {
          rows: [
            { label: 'الوزن الكلي', value: kg, unit: 'كجم', dp: 1, big: true },
            { label: 'الوزن بالأطنان', value: kg / 1000, unit: 'طن', dp: 3 },
            { label: 'وزن المتر الطولي', value: w, unit: 'كجم/م', dp: 3 },
            { label: 'إجمالي الأمتار', value: totalM, unit: 'م', dp: 1 },
            { label: 'عدد الأسياخ في الطن', value: (1000 / (v.len * w)), unit: 'سيخ', dp: 1 }
          ],
          formula: [
            'وزن المتر = (π/4) × d² × 7850 ÷ 10⁶ ≈ d² ÷ 162.2 (كجم/م)',
            'الوزن الكلي = الطول × العدد × وزن المتر',
            'عدد الأسياخ في الطن = 1000 ÷ (طول السيخ × وزن المتر)'
          ],
          notes: [
            'كثافة الحديد 7850 كجم/م³. مثال: قطر 12 مم → 0.888 كجم/م، قطر 16 مم → 1.578 كجم/م.',
            'الطول التجاري للسيخ في مصر 12 م (وبيتوفر 6 م).'
          ]
        };
      }
    },
    {
      id: 'slab', icon: 'grid', title: 'حديد البلاطة (فرش وغطاء)',
      desc: 'عدد الأسياخ ووزنها من المساحة والتباعد والقطر',
      intro: 'أبعاد البلاطة والتباعد في الاتجاهين → عدد الأسياخ في كل اتجاه ووزن الحديد.',
      fields: [
        { k: 'L', label: 'الطول', unit: 'م', def: 5, min: 0 },
        { k: 'W', label: 'العرض', unit: 'م', def: 4, min: 0 },
        { k: 's1', label: 'التباعد في اتجاه الطول', unit: 'سم', def: 15, min: 0.1 },
        { k: 's2', label: 'التباعد في اتجاه العرض', unit: 'سم', def: 15, min: 0.1 },
        { k: 'd', label: 'القطر', type: 'select', options: dOpts, def: 12 },
        { k: 'extra', label: 'زيادة للوصلات والهالك', unit: '%', def: 5, min: 0 }
      ],
      compute: function (v) {
        const s1 = v.s1 / 100, s2 = v.s2 / 100;
        const n1 = Math.floor(v.L / s1) + 1;   // أسياخ طولها = العرض
        const n2 = Math.floor(v.W / s2) + 1;   // أسياخ طولها = الطول
        const m1 = n1 * v.W, m2 = n2 * v.L;
        const w = wpm(v.d);
        const totalM = (m1 + m2) * (1 + v.extra / 100);
        const kg = totalM * w;
        return {
          rows: [
            { label: 'الوزن الكلي', value: kg, unit: 'كجم', dp: 1, big: true },
            { label: 'الوزن بالأطنان', value: kg / 1000, unit: 'طن', dp: 3 },
            { label: 'عدد الأسياخ (اتجاه الطول)', value: n1, unit: 'سيخ', dp: 0 },
            { label: 'عدد الأسياخ (اتجاه العرض)', value: n2, unit: 'سيخ', dp: 0 },
            { label: 'أمتار الحديد قبل الزيادة', value: m1 + m2, unit: 'م', dp: 1 },
            { label: 'أمتار الحديد بالزيادة', value: totalM, unit: 'م', dp: 1 },
            { label: 'وزن المتر', value: w, unit: 'كجم/م', dp: 3 }
          ],
          formula: [
            'عدد الأسياخ في الاتجاه الأول = (الطول ÷ التباعد) + 1، وطول السيخ = العرض',
            'عدد الأسياخ في الاتجاه الثاني = (العرض ÷ التباعد) + 1، وطول السيخ = الطول',
            'الأمتار = (عدد١ × العرض) + (عدد٢ × الطول)، ثم × (1 + نسبة الزيادة)',
            'الوزن = الأمتار × وزن المتر (d² ÷ 162.2)'
          ],
          notes: [
            'العدد مقرّب لأسفل + 1، يعني السيخ الأول على الطرف. الأطوال صافية من غير أطوال التثبيت (الرجل) والوصلات، عشان كده في نسبة زيادة.',
            'الغطاء الخرساني والكراسي مش داخلين في الحساب. راجع التصميم للقطر والتباعد الفعلي.'
          ]
        };
      }
    },
    {
      id: 'blocks', icon: 'wall', title: 'عدد البلوك أو الطوب',
      desc: 'بلوك 20×20×40 أو طوب 25×12×6 + مونة البناء',
      intro: 'مساحة الحيط وسماكته → عدد الوحدات والمونة والأسمنت والرمل.',
      fields: [
        { k: 'L', label: 'طول الحيط', unit: 'م', def: 10, min: 0 },
        { k: 'H', label: 'ارتفاع الحيط', unit: 'م', def: 3, min: 0 },
        { k: 't', label: 'سماكة الحيط', unit: 'م', def: 0.2, min: 0.01 },
        { k: 'mat', label: 'نوع الوحدة', type: 'select', def: 'block', options: [
          { v: 'block', l: 'بلوك أسمنتي 20×20×40' }, { v: 'brick', l: 'طوب طفلي 25×12×6' }] },
        { k: 'joint', label: 'سماكة المونة', unit: 'سم', def: 1, min: 0 },
        { k: 'waste', label: 'هالك', unit: '%', def: 5, min: 0 }
      ],
      compute: function (v) {
        const j = v.joint / 100;
        const isBlock = v.mat === 'block';
        const ul = isBlock ? 0.40 : 0.25, uh = isBlock ? 0.20 : 0.06, ut = isBlock ? 0.20 : 0.12;
        const area = v.L * v.H;
        const leaves = isBlock ? 1 : Math.max(1, Math.round(v.t / ut));
        const perM2 = 1 / ((ul + j) * (uh + j)) * leaves;
        const installed = area * perM2;
        const units = Math.ceil(installed * (1 + v.waste / 100));
        const unitVol = ul * uh * ut;
        const wallVol = area * v.t;
        const mortarWet = Math.max(0, wallVol - installed * unitVol);
        const dry = mortarWet * 1.3;
        const ratio = 4; // 1:4
        const cemVol = dry / (1 + ratio);
        const cemKg = cemVol * 1440;
        const sand = dry * ratio / (1 + ratio);
        return {
          rows: [
            { label: 'عدد الوحدات', value: units, unit: isBlock ? 'بلوكة' : 'طوبة', dp: 0, big: true },
            { label: 'مساحة الحيط', value: area, unit: 'م²', dp: 2 },
            { label: 'عدد الوحدات في المتر المربع', value: perM2, unit: 'وحدة/م²', dp: 1 },
            { label: 'حجم المونة (رطب)', value: mortarWet, unit: 'م³', dp: 2 },
            { label: 'الأسمنت', value: cemKg, unit: 'كجم', dp: 0 },
            { label: 'شكاير أسمنت (50 كجم)', value: cemKg / 50, unit: 'شيكارة', dp: 1 },
            { label: 'الرمل', value: sand, unit: 'م³', dp: 2 }
          ],
          formula: [
            'الوحدات في الم² = 1 ÷ ((طول الوحدة + المونة) × (ارتفاع الوحدة + المونة))',
            'العدد = المساحة × العدد في الم² × (1 + الهالك)',
            'حجم المونة = (المساحة × سماكة الحيط) − (عدد الوحدات × حجم الوحدة)',
            'المونة الجافة = الحجم الرطب × 1.3، وخلطة 1:4 (أسمنت : رمل)'
          ],
          notes: [
            'البلوك 20×20×40 سم، الطوب 25×12×6 سم. سماكة المونة 1 سم افتراضيًا.',
            'لو الحيط طوب 25 سم بيتحسب دورين (ضرب 2). الأسمنت بكثافة 1440 كجم/م³.',
            'المونة دي للّحامات بس. لو هتصب البلوك المفرّغ بالخرسانة أو تعمل شدادات، احسبها لوحدها.',
            'مش داخل حساب أي فتحات (شبابيك وأبواب) — اطرح مساحتها الأول لو كبيرة.'
          ]
        };
      }
    },
    {
      id: 'plaster', icon: 'trowel', title: 'المحارة (البياض)',
      desc: 'أسمنت ورمل لمحارة الحوائط بالسماكة والخلطة',
      intro: 'مساحة المحارة والسماكة والخلطة → حجم المونة والأسمنت والرمل.',
      fields: [
        { k: 'area', label: 'مساحة المحارة', unit: 'م²', def: 100, min: 0 },
        { k: 't', label: 'السماكة', unit: 'سم', def: 2, min: 0.1 },
        { k: 'mix', label: 'الخلطة (أسمنت : رمل)', type: 'select', def: '4', options: [
          { v: '3', l: '1 : 3' }, { v: '4', l: '1 : 4' }, { v: '5', l: '1 : 5' }] },
        { k: 'waste', label: 'هالك', unit: '%', def: 10, min: 0 }
      ],
      compute: function (v) {
        const ratio = parseFloat(v.mix);
        const wet = v.area * (v.t / 100);
        const dry = wet * 1.3 * (1 + v.waste / 100);
        const cemVol = dry / (1 + ratio);
        const cemKg = cemVol * 1440;
        const sand = dry * ratio / (1 + ratio);
        return {
          rows: [
            { label: 'شكاير الأسمنت', value: cemKg / 50, unit: 'شيكارة', dp: 1, big: true },
            { label: 'الأسمنت', value: cemKg, unit: 'كجم', dp: 0 },
            { label: 'الرمل', value: sand, unit: 'م³', dp: 2 },
            { label: 'حجم المونة الرطب', value: wet, unit: 'م³', dp: 2 },
            { label: 'حجم المونة الجاف', value: dry, unit: 'م³', dp: 2 }
          ],
          formula: [
            'الحجم الرطب = المساحة × السماكة (بالمتر)',
            'الحجم الجاف = الحجم الرطب × 1.3 (فراغات الرمل) × (1 + الهالك)',
            'الأسمنت = الحجم الجاف ÷ (1 + نسبة الرمل) × 1440 كجم/م³',
            'الرمل = الحجم الجاف × النسبة ÷ (1 + النسبة)'
          ],
          notes: [
            'سماكة المحارة الشائعة 1.5–2.5 سم. لو الحيط مش مستوي أو فيه تخانة كبيرة، زوّد الهالك.',
            'المحارة الأسمنتية 1:4 هي الشائعة في مصر للحوائط؛ 1:3 للأسطح والحمامات.'
          ]
        };
      }
    },
    {
      id: 'slope', icon: 'slope', title: 'الميول والمناسيب',
      desc: 'الميل % والنسبة والزاوية وفرق المنسوب',
      intro: 'المسافة وفرق المنسوب → الميل بالنسبة المئوية والنسبة 1:x والزاوية. أو العكس: من ميل مطلوب لفرق المنسوب.',
      fields: [
        { k: 'dist', label: 'المسافة الأفقية', unit: 'م', def: 30, min: 0 },
        { k: 'dh', label: 'فرق المنسوب', unit: 'م', def: 1.5, min: 0 },
        { k: 'target', label: 'ميل مطلوب (اختياري)', unit: '%', def: 1, min: 0 }
      ],
      compute: function (v) {
        const pct = v.dist > 0 ? (v.dh / v.dist) * 100 : 0;
        const ratioX = v.dh > 0 ? v.dist / v.dh : 0;
        const ang = Math.atan2(v.dh, v.dist) * 180 / Math.PI;
        const slant = Math.sqrt(v.dist * v.dist + v.dh * v.dh);
        return {
          rows: [
            { label: 'الميل', value: pct, unit: '%', dp: 2, big: true },
            { label: 'النسبة', text: v.dh > 0 ? ('1 : ' + ratioX.toFixed(1)) : 'أفقي', dp: 0 },
            { label: 'الزاوية', value: ang, unit: 'درجة', dp: 2 },
            { label: 'الطول المائل', value: slant, unit: 'م', dp: 2 },
            { label: 'فرق المنسوب للميل المطلوب', value: v.dist * v.target / 100, unit: 'م', dp: 3 },
            { label: 'منسوب النهاية لو البداية 0.00', value: -v.dh, unit: 'م', dp: 3 }
          ],
          formula: [
            'الميل % = (فرق المنسوب ÷ المسافة الأفقية) × 100',
            'النسبة 1:x = 1 : (المسافة ÷ فرق المنسوب)',
            'الزاوية = atan(فرق المنسوب ÷ المسافة)',
            'الطول المائل = √(المسافة² + فرق المنسوب²)',
            'فرق المنسوب = المسافة × (الميل % ÷ 100)'
          ],
          notes: [
            'ميل 1% يعني 1 سم لكل متر. ميول الصرف الشائعة 1–2%، وميول الأسطح 1–1.5%.',
            'منسوب النهاية = منسوب البداية − فرق المنسوب (نازل لأسفل).'
          ]
        };
      }
    },
    {
      id: 'earth', icon: 'dig', title: 'الحفر والردم',
      desc: 'حجم الحفر بميل الجوانب والنقلات المطلوبة',
      intro: 'أبعاد الخندق أو القاعدة وعمقها → حجم الحفر والردم وحجم النقل وعدد النقلات.',
      fields: [
        { k: 'L', label: 'الطول', unit: 'م', def: 20, min: 0 },
        { k: 'B', label: 'العرض (القاع)', unit: 'م', def: 1, min: 0 },
        { k: 'D', label: 'العمق', unit: 'م', def: 1.5, min: 0 },
        { k: 'z', label: 'ميل الجوانب (أفقي : رأسي)', type: 'select', def: '0', options: [
          { v: '0', l: 'رأسي (0)' }, { v: '0.25', l: '0.25 : 1' }, { v: '0.5', l: '0.5 : 1' }, { v: '1', l: '1 : 1' }] },
        { k: 'struct', label: 'حجم الأساس/المواسير داخل الحفر', unit: 'م³', def: 0, min: 0 },
        { k: 'bulk', label: 'معامل الانتفاش', unit: '%', def: 25, min: 0 },
        { k: 'truck', label: 'سعة النقلة', unit: 'م³', def: 20, min: 0.1 }
      ],
      compute: function (v) {
        const z = parseFloat(v.z);
        const vol = (v.B + z * v.D) * v.D * v.L;
        const back = Math.max(0, vol - v.struct);
        const loose = (vol - back) * (1 + v.bulk / 100);
        const trips = v.truck > 0 ? Math.ceil(loose / v.truck) : 0;
        return {
          rows: [
            { label: 'حجم الحفر', value: vol, unit: 'م³', dp: 2, big: true },
            { label: 'حجم الردم', value: back, unit: 'م³', dp: 2 },
            { label: 'حجم النقل (بعد الانتفاش)', value: loose, unit: 'م³', dp: 2 },
            { label: 'عدد النقلات', value: trips, unit: 'نقلة', dp: 0 }
          ],
          formula: [
            'مساحة المقطع = (العرض + ميل الجوانب × العمق) × العمق',
            'حجم الحفر = مساحة المقطع × الطول',
            'الردم = حجم الحفر − حجم الأساس/المواسير',
            'حجم النقل = الردم × (1 + معامل الانتفاش)، والنقلات = الحجم ÷ سعة النقلة (تقريب لأعلى)'
          ],
          notes: [
            'معامل الانتفاش 25% شائع للتربة الرملية/الطينية بعد الحفر. لو التربة صخرية أو مضغوطة غيّره.',
            'لو الحفر هيتشال كله بره الموقع، احسب النقل على حجم الحفر كامل مش الردم.'
          ]
        };
      }
    },
    {
      id: 'tiles', icon: 'tile', title: 'السيراميك والبلاط',
      desc: 'عدد البلاطات مع الهالك وكمية مونة اللصق',
      intro: 'المساحة ومقاس البلاطة → عدد البلاطات المطلوبة والمساحة بالهالك وكمية اللاصق.',
      fields: [
        { k: 'area', label: 'المساحة', unit: 'م²', def: 50, min: 0 },
        { k: 'tl', label: 'طول البلاطة', unit: 'سم', def: 60, min: 1 },
        { k: 'tw', label: 'عرض البلاطة', unit: 'سم', def: 60, min: 1 },
        { k: 'waste', label: 'هالك', unit: '%', def: 10, min: 0 },
        { k: 'glue', label: 'لاصق', unit: 'كجم/م²', def: 4, min: 0 }
      ],
      compute: function (v) {
        const tileA = (v.tl / 100) * (v.tw / 100);
        const perM2 = 1 / tileA;
        const areaW = v.area * (1 + v.waste / 100);
        const tiles = Math.ceil(areaW * perM2);
        const glueKg = v.area * v.glue;
        return {
          rows: [
            { label: 'عدد البلاطات', value: tiles, unit: 'بلاطة', dp: 0, big: true },
            { label: 'المساحة بالهالك', value: areaW, unit: 'م²', dp: 2 },
            { label: 'البلاطات في المتر المربع', value: perM2, unit: 'بلاطة/م²', dp: 2 },
            { label: 'اللاصق', value: glueKg, unit: 'كجم', dp: 0 },
            { label: 'شكاير لاصق (25 كجم)', value: glueKg / 25, unit: 'شيكارة', dp: 1 }
          ],
          formula: [
            'مساحة البلاطة = الطول × العرض (بالمتر)',
            'العدد = المساحة × (1 + الهالك) ÷ مساحة البلاطة (تقريب لأعلى)',
            'اللاصق = المساحة × معدل الاستهلاك (كجم/م²)'
          ],
          notes: [
            'الهالك 10% للتركيب المستقيم، و12–15% للتركيب القطري أو الغرف المقطّعة.',
            'اللاصق 4–5 كجم/م² للسيراميك بمونة لاصقة، ويزيد لو الأرضية مش مستوية.'
          ]
        };
      }
    },
    {
      id: 'paint', icon: 'paint', title: 'الدهانات',
      desc: 'لترات الدهان حسب الأوجه والتغطية',
      intro: 'المساحة وعدد الأوجه وتغطية اللتر → كمية الدهان المطلوبة.',
      fields: [
        { k: 'area', label: 'المساحة', unit: 'م²', def: 100, min: 0 },
        { k: 'coats', label: 'عدد الأوجه', unit: 'وجه', def: 2, min: 1 },
        { k: 'cov', label: 'تغطية اللتر', unit: 'م²/لتر', def: 10, min: 0.1 },
        { k: 'waste', label: 'هالك', unit: '%', def: 5, min: 0 }
      ],
      compute: function (v) {
        const liters = v.area * v.coats / v.cov * (1 + v.waste / 100);
        return {
          rows: [
            { label: 'الدهان المطلوب', value: liters, unit: 'لتر', dp: 1, big: true },
            { label: 'عبوات 20 لتر', value: Math.ceil(liters / 20), unit: 'عبوة', dp: 0 },
            { label: 'عبوات 9 لتر', value: Math.ceil(liters / 9), unit: 'عبوة', dp: 0 },
            { label: 'مساحة الأوجه كلها', value: v.area * v.coats, unit: 'م²', dp: 0 }
          ],
          formula: [
            'اللترات = المساحة × عدد الأوجه ÷ تغطية اللتر × (1 + الهالك)',
            'العبوات = اللترات ÷ حجم العبوة (تقريب لأعلى)'
          ],
          notes: [
            'التغطية 10–12 م²/لتر للبلاستيك وجه واحد على سطح مستوي، و8–10 للأسطح الخشنة أو أول وجه على محارة جديدة.',
            'الدهان الزيتي/الإيبوكسي تغطيته أقل. راجع بيانات العلبة.'
          ]
        };
      }
    },
    {
      id: 'steel', icon: 'pipe', title: 'وزن قطاعات الحديد',
      desc: 'لوح وماسورة ومربع مجوف بالوزن الكلي',
      intro: 'اختار نوع القطاع ومقاساته → وزن المتر والوزن الكلي.',
      fields: [
        { k: 'kind', label: 'نوع القطاع', type: 'select', def: 'plate', options: [
          { v: 'plate', l: 'لوح / بلاطة حديد' }, { v: 'pipe', l: 'ماسورة' }, { v: 'box', l: 'مربع / مستطيل مجوف' }] },
        { k: 'a', label: 'المقاس الأول (طول / قطر خارجي)', unit: 'مم', def: 1000, min: 0 },
        { k: 'b', label: 'المقاس الثاني (عرض / قطر ثاني)', unit: 'مم', def: 500, min: 0 },
        { k: 't', label: 'السماكة', unit: 'مم', def: 3, min: 0 },
        { k: 'len', label: 'الطول', unit: 'م', def: 6, min: 0 },
        { k: 'qty', label: 'العدد', unit: 'قطعة', def: 1, min: 0 }
      ],
      compute: function (v) {
        let wpm = 0, note = '';
        if (v.kind === 'plate') {
          const Lm = v.a / 1000, Wm = v.b / 1000;
          wpm = Lm * Wm * (v.t / 1000) * 7850; // وزن اللوح الواحد
          note = 'الوزن هنا للوح كامل: ' + Lm.toFixed(2) + ' × ' + Wm.toFixed(2) + ' م، سماكة ' + v.t + ' مم.';
        } else if (v.kind === 'pipe') {
          const D = v.a, t = v.t;
          wpm = Math.PI * (D - t) * t * 0.00785;
          note = 'ماسورة قطر خارجي ' + D + ' مم وسماكة ' + t + ' مم.';
        } else {
          const A = v.a, B = v.b, t = v.t;
          wpm = 2 * (A + B - 2 * t) * t * 0.00785;
          note = 'مقطع ' + A + '×' + B + ' مم وسماكة ' + t + ' مم.';
        }
        const total = wpm * v.len * v.qty;
        return {
          rows: [
            { label: 'الوزن الكلي', value: total, unit: 'كجم', dp: 1, big: true },
            { label: 'الوزن بالأطنان', value: total / 1000, unit: 'طن', dp: 3 },
            { label: v.kind === 'plate' ? 'وزن اللوح' : 'وزن المتر', value: wpm, unit: 'كجم', dp: 2 },
            { label: 'عدد القطع', value: v.qty, unit: 'قطعة', dp: 0 }
          ],
          formula: [
            'لوح: الوزن = الطول × العرض × السماكة × 7850',
            'ماسورة: وزن المتر = π × (القطر − السماكة) × السماكة × 0.00785',
            'مربع/مستطيل: وزن المتر = 2 × (العرض + الارتفاع − 2×السماكة) × السماكة × 0.00785',
            'الوزن الكلي = وزن الوحدة × الطول × العدد'
          ],
          notes: [note, 'كثافة الحديد 7850 كجم/م³. المقاسات بالمليمتر.']
        };
      }
    },
    {
      id: 'units', icon: 'swap', title: 'تحويل الوحدات',
      desc: 'طول ومساحة وحجم ووزن وإجهاد',
      intro: 'اختار النوع والوحدة، واكتب القيمة — تتحول لكل وحدات النوع.',
      fields: [
        { k: 'cat', label: 'نوع الوحدة', type: 'select', def: 'length', options: unitCatOpts },
        { k: 'val', label: 'القيمة', unit: '', def: 1, min: 0 },
        { k: 'from', label: 'من وحدة', type: 'select', def: 'm', options: dynamicUnitOpts(), dyn: 'units' }
      ],
      compute: function (v) {
        const cat = UNITS[v.cat] || UNITS.length;
        const from = cat.list.filter(function (u) { return u.k === v.from; })[0] || cat.list[0];
        const base = v.val * from.f;
        const rows = cat.list.map(function (u) {
          const val = base / u.f;
          const dp = Math.abs(val) >= 1000 ? 2 : Math.abs(val) >= 1 ? 4 : 6;
          return { label: u.l, value: val, unit: '', dp: dp, big: u.k === from.k };
        });
        return {
          rows: rows,
          formula: ['القيمة الأساسية = القيمة × معامل الوحدة', 'الوحدة الأخرى = القيمة الأساسية ÷ معاملها'],
          notes: ['فدان = 4200.83 م²، قيراط = 175.03 م² (24 قيراط = فدان).', '1 ميجاباسكال = 10.197 كجم/سم².']
        };
      }
    }
  ];

  function dynamicUnitOpts() {
    return UNITS.length.list.map(function (u) { return { v: u.k, l: u.l }; });
  }

  // خيارات "من وحدة" بتتغير مع النوع — بترجع قائمة النوع
  function unitOptions(cat) { return (UNITS[cat] || UNITS.length).list.map(function (u) { return { v: u.k, l: u.l }; }); }

  return { TOOLS: TOOLS, UNITS: UNITS, unitOptions: unitOptions, wpm: wpm, MIX: MIX };
});
