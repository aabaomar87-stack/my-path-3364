// اختبار شامل للواجهة عبر Playwright: يشغّل التطبيق المبني (vite preview) ويتحقق من الوظائف الرئيسية
// الاستخدام: npm run build && npx vite preview --port 4173  ثم  npm run e2e
import { chromium, devices } from './pw.mjs';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = process.env.BASE_URL ?? 'http://localhost:4173';
const OUT = process.env.SHOTS ?? join(dirname(fileURLToPath(import.meta.url)), '..', 'screenshots');
mkdirSync(OUT, { recursive: true });

let passed = 0;
const failures = [];
async function step(name, fn) {
  try { await fn(); passed++; console.log('  ✓', name); }
  catch (e) { failures.push(name); console.log('  ✗', name, '\n     ', String(e?.message ?? e).split('\n').slice(0, 3).join(' | ')); }
}
function assert(c, msg) { if (!c) throw new Error(msg); }
/** يفتح «عرض التحليل الكامل» إن كان مغلقاً (حالته تُتذكّر في الإعدادات) */
async function openFull(pg) {
  await pg.getByTestId('exec-card').first().waitFor();
  if (!(await pg.getByTestId('wish-full').count())) await pg.getByTestId('wish-full-toggle').first().click();
  await pg.getByTestId('wish-full').first().waitFor();
}

const browser = await chromium.launch();
const consoleErrors = [];

// ———————————————— الحاسوب ————————————————
console.log('\n[الحاسوب 1440×900]');
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'ar', timezoneId: 'Asia/Muscat', acceptDownloads: true, permissions: ['notifications'] });
const page = await ctx.newPage();
page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
page.on('pageerror', (e) => consoleErrors.push(String(e)));
page.on('dialog', (d) => d.accept(d.type() === 'prompt' ? 'حذف' : undefined));
const ACCESS_KEY = process.env.ACCESS_KEY;
async function passGate(pg) {
  if (!ACCESS_KEY) return;
  const input = pg.getByLabel('مفتاح الوصول');
  await input.waitFor({ timeout: 8000 });
  await input.fill(ACCESS_KEY.toLowerCase()); // الإدخال غير حساس لحالة الأحرف
  await pg.getByRole('button', { name: 'دخول' }).click();
  await input.waitFor({ state: 'detached' });
}
const go = async (r) => { await page.goto(`${BASE}/#/${r}`); await page.waitForTimeout(500); };

if (ACCESS_KEY) {
  await step('بوابة الوصول: ترفض المفتاح الخاطئ وتقبل الصحيح', async () => {
    await page.goto(BASE);
    await page.getByText('تطبيق خاص').waitFor();
    assert(await page.getByText('رقم الهبة').count() === 0, 'app visible behind gate');
    await page.screenshot({ path: join(OUT, 'access-gate.png') });
    await page.getByLabel('مفتاح الوصول').fill('AAAA-BBBB-CCCC-DDDD');
    await page.getByRole('button', { name: 'دخول' }).click();
    await page.getByText('مفتاح غير صحيح').waitFor();
    await passGate(page);
    await page.reload();
    await page.getByTestId('today-header').waitFor(); // يُتذكّر على الجهاز
  });
}
await step('الرئيسية المبسطة: الساعة الكوكبية وأذكارها وخانة طلباتي، والبقية مخفية', async () => {
  await page.goto(BASE);
  await page.getByTestId('today-header').waitFor();
  await page.getByTestId('daily-plan').waitFor();
  assert((await page.getByTestId('today-next-prayer').textContent()).length > 2, 'next prayer');
  await page.getByTestId('home-hour-toggle').click(); // يُتذكّر فتحه
  await page.getByTestId('hour-now').waitFor();
  assert(/ساعة (الشمس|القمر|المريخ|عطارد|المشتري|الزهرة|زحل)/.test(await page.getByTestId('hour-now-planet').textContent()), 'planet name');
  const l1 = await page.getByTestId('hour-now-left').textContent();
  await page.waitForTimeout(1100);
  assert(l1 !== await page.getByTestId('hour-now-left').textContent(), 'countdown not ticking');
  // ماذا يناسبني الآن: المنافع العامة، ونص المصدرين للساعة بعينها بصفحته، والتالية
  assert((await page.getByTestId('hour-general').textContent()).includes('المنافع العامة'), 'general benefits');
  const src = await page.getByTestId('hour-src').textContent();
  assert(/ص\d+/.test(src) && /البوني|الأدهمي/.test(src), 'source text with page');
  assert(await page.getByTestId('hour-src-item').count() + await page.getByTestId('hour-hidden').count() >= 1, 'source items');
  assert(/الساعة (الأولى|الثانية|الثالثة|الرابعة|الخامسة|السادسة|السابعة|الثامنة|التاسعة|العاشرة|الحادية عشرة|الثانية عشرة)/.test(await page.getByTestId('hour-now-ordinal').textContent()), 'ordinal');
  await page.getByTestId('hour-next').waitFor();
  // أسماء الساعة ظاهرة بلا فتح: «يا …» والغرض والعدد دون «يا»
  assert(await page.getByTestId('hour-name-card').count() >= 3, 'name cards');
  await page.getByTestId('hour-now').getByTestId('hour-name-match').waitFor();
  const nc = await page.getByTestId('hour-name-card').first().textContent();
  assert(nc.startsWith('يا ') && nc.includes('عدد الاسم دون «يا»') && /\d+/.test(nc), nc);
  await page.getByTestId('hour-more-details').locator('summary').click();
  assert(/ص8(0|1)\d/.test(await page.getByTestId('hour-kabir').textContent()), 'kabir quote with page');
  assert((await page.getByTestId('hour-tafhim').textContent()).includes('الأقرب إلى القياس'), 'tafhim critique');
  const nt = await page.getByTestId('hour-names-table').textContent();
  assert(nt.includes('لم يرد') && /\d+/.test(nt), 'names with values, no repeat count');
  await page.getByTestId('hour-adhkar').waitFor();
  assert(await page.getByTestId('hour-dhikr').count() >= 1, 'time dhikr');
  await page.getByTestId('home-wish').waitFor();
  assert(await page.getByTestId('clock').count() === 0, 'full dashboard shown by default');
  assert(await page.getByText('رقم الهبة').count() === 0, 'number tiles shown by default');
  await page.screenshot({ path: join(OUT, 'desktop-home-simple.png'), fullPage: true });
  await page.locator('#home-wish-input').fill('أبغى الرزق يزيد');
  await page.getByTestId('home-wish-send').click();
  await page.waitForURL(/#\/wishes/);
  const r = page.getByTestId('wish-result');
  await r.waitFor();
  assert((await r.textContent()).includes('الرزق'), 'wish result for rizq');
  // البطاقة التنفيذية أولاً، والتحليل خلفها
  for (const id of ['exec-understood', 'exec-now', 'exec-wird', 'exec-dua', 'exec-count', 'exec-timing', 'exec-steps', 'exec-sources', 'exec-status']) assert((await r.getByTestId(id).textContent()).length > 4, id);
  assert((await r.getByTestId('exec-count').textContent()).includes('70 مرة'), 'stated count 70 (p211-212)');
  assert(await r.getByTestId('wish-full').count() === 0, 'full analysis folded by default');
  await r.getByTestId('exec-start').click();
  await r.getByTestId('exec-counter-tap').click();
  assert((await r.getByTestId('exec-counter-tap').textContent()).trim() === '1', 'wird counter');
  await r.getByTestId('exec-orig-btn').click();
  assert(/ص\d+/.test(await r.getByTestId('exec-orig').textContent()), 'original text with page');
  await r.getByTestId('exec-save-dua').click();
  await openFull(page);
  const sh = await r.getByTestId('wish-source-hours').textContent();
  assert(sh.includes('الرزق والمال') && /ص\d+/.test(sh), 'wish source hours');
  await page.goto(BASE);
  await page.getByTestId('home-more').click();
  await page.getByTestId('clock').waitFor();
  await page.waitForTimeout(800); // الحفظ مؤجل 250 ms
  await page.reload();
  await page.getByTestId('clock').waitFor(); // الاختيار يُتذكّر
});
await step('دليل الساعات: يوم وأسبوع، التصفية بالغرض، وتنبيه ساعات الغرض', async () => {
  await go('calendar');
  const g = page.getByTestId('hour-guide');
  await g.waitFor();
  await g.getByTestId('guide-day').click();
  assert(await g.getByTestId('guide-row').count() >= 10, 'day rows');
  assert(await g.getByTestId('guide-names').count() >= 10, 'names in every row');
  await g.getByTestId('guide-week').click();
  await g.getByTestId('guide-purpose').selectOption('wealth');
  const n = await g.getByTestId('guide-row').count();
  assert(n >= 3 && n <= 12, `wealth hours in week: ${n}`);
  for (const t of await g.getByTestId('guide-row').allTextContents()) assert(/المشتري|عطارد/.test(t) && t.includes('الرزق'), 'wealth row planet');
  await g.getByTestId('guide-alerts').locator('summary').click();
  await g.getByTestId('guide-alert-wealth').check();
  await page.screenshot({ path: join(OUT, 'desktop-hour-guide.png'), fullPage: false });
  await g.getByTestId('guide-alert-wealth').uncheck();
});
await step('تحميل لوحة التحكم واتجاه RTL', async () => {
  await page.goto(BASE);
  await page.getByText('رقم الهبة').first().waitFor();
  assert(await page.getAttribute('html', 'dir') === 'rtl', 'dir is not rtl');
  assert(await page.getAttribute('html', 'lang') === 'ar', 'lang is not ar');
  assert((await page.title()).includes('MY PATH'), 'title');
  for (const n of ['33', '6', '4']) assert(await page.locator('.num3d', { hasText: new RegExp(`^${n}$`) }).count() >= 1, `number ${n}`);
  const c1 = await page.getByTestId('clock').textContent();
  await page.waitForTimeout(1100);
  assert(c1 !== await page.getByTestId('clock').textContent(), 'clock not ticking');
  assert((await page.getByTestId('quote').textContent()).length > 5, 'quote');
  assert(await page.getByText(/1448/).count() >= 1, 'hijri date');
  assert(await page.getByTestId('next-symbolic').count() === 1, 'next symbolic');
});
await page.screenshot({ path: join(OUT, 'desktop-dashboard-empty.png') });

await step('إضافة مهمة وإنجازها وتحديث نسبة الإنجاز', async () => {
  const before = await page.getByTestId('daily-percent').textContent();
  await page.getByLabel('مهمة جديدة').fill('قراءة 20 صفحة');
  await page.getByLabel('إضافة مهمة').click();
  await page.getByText('قراءة 20 صفحة').waitFor();
  await page.getByLabel('تم الإنجاز').first().click();
  await page.waitForTimeout(300);
  const after = await page.getByTestId('daily-percent').textContent();
  assert(before !== after, `percent unchanged ${before} -> ${after}`);
});

await step('حفظ البيانات بعد إعادة التحميل', async () => {
  await page.waitForTimeout(600);
  await page.reload();
  await page.getByText('قراءة 20 صفحة').waitFor({ timeout: 4000 });
});

await step('مؤقت 33 دقيقة: تشغيل وإيقاف وحفظ', async () => {
  await go('gift');
  const t0 = await page.getByTestId('timer-growth').textContent();
  assert(t0.trim() === '33:00', `initial timer ${t0}`);
  await page.getByRole('button', { name: 'ابدأ' }).click();
  await page.waitForTimeout(2300);
  const t1 = await page.getByTestId('timer-growth').textContent();
  assert(t1 < '33:00' && t1 >= '32:56', `timer not counting: ${t1}`);
  await page.getByRole('button', { name: 'إيقاف مؤقت' }).click();
  const p1 = await page.getByTestId('timer-growth').textContent();
  await page.waitForTimeout(1200);
  assert(p1 === await page.getByTestId('timer-growth').textContent(), 'pause failed');
  await page.getByRole('button', { name: 'إنهاء وحفظ' }).click();
  await page.getByText('تم حفظ الجلسة').waitFor();
  assert((await page.getByTestId('timer-growth').textContent()).trim() === '33:00', 'not reset after save');
});

await step('المؤقت يكتمل بعد إعادة الفتح (الاعتماد على الطوابع الزمنية)', async () => {
  await page.evaluate(() => localStorage.setItem('mp-timer-growth', JSON.stringify({ duration: 1980, startedAt: Date.now() - 1981000, elapsedBefore: 0, meta: { focus: 'aviation' } })));
  await page.reload();
  await page.getByText('أحسنت! أكملت جلسة 33 دقيقة').waitFor({ timeout: 4000 });
  await page.locator('li', { hasText: 'دراسة الطيران' }).first().waitFor();
});

await step('إضافة عنصر تطوير ذات (دراسة الطيران)', async () => {
  await page.getByRole('tab', { name: 'دراسة الطيران' }).click();
  await page.getByRole('button', { name: 'إضافة' }).first().click();
  await page.getByPlaceholder('مثال: كتاب العادات الذرية').fill('نظرية الطيران الأساسية');
  await page.getByRole('button', { name: 'حفظ', exact: true }).click();
  await page.getByRole('heading', { name: 'نظرية الطيران الأساسية' }).waitFor();
});
await page.screenshot({ path: join(OUT, 'desktop-gift33.png'), fullPage: true });

await step('التقييم اليومي للمجالات الستة والمخطط الراداري', async () => {
  await go('life');
  const slider = page.getByLabel('2. الصحة');
  await slider.fill('9');
  await page.getByLabel('6. الراحة النفسية').fill('3');
  await page.waitForTimeout(400);
  assert(await page.locator('.recharts-radar').count() >= 1, 'radar not rendered');
  await page.reload();
  await page.waitForTimeout(500);
  assert(await page.getByLabel('2. الصحة').inputValue() === '9', 'rating not persisted');
  await page.getByText('الأحوج للاهتمام').waitFor();
});
await step('مؤقت 6 دقائق يعمل', async () => {
  assert((await page.getByTestId('timer-meditation').textContent()).trim() === '06:00', 'meditation init');
  await page.getByRole('button', { name: 'ابدأ' }).click();
  await page.waitForTimeout(1300);
  assert((await page.getByTestId('timer-meditation').textContent()) < '06:00', 'meditation not running');
  await page.getByRole('button', { name: 'إيقاف مؤقت' }).click();
  await page.getByLabel('إعادة ضبط').click();
});
await page.screenshot({ path: join(OUT, 'desktop-life6.png'), fullPage: true });

await step('الأهداف الأربعة: هدف ومهام فرعية ونسبة إنجاز', async () => {
  await go('luck');
  await page.getByLabel('إضافة الهدف المهني').click();
  await page.getByPlaceholder('هدف محدد وقابل للقياس').fill('الحصول على ترقية قيادية');
  await page.getByRole('button', { name: 'حفظ', exact: true }).click();
  const card = page.getByTestId('goal-card').first();
  await card.getByLabel('مهمة فرعية جديدة').fill('إكمال دورة القيادة');
  await card.getByLabel('إضافة مهمة فرعية').click();
  await card.getByLabel('مهمة فرعية جديدة').fill('عرض مشروع للإدارة');
  await card.getByLabel('إضافة مهمة فرعية').click();
  await card.getByLabel('إنجاز المهمة الفرعية').first().click();
  await card.getByText('50%').first().waitFor();
});
await step('المراجعة اليومية تُحفظ', async () => {
  await page.getByPlaceholder('ما الذي أنجزته اليوم؟').fill('أنهيت جلسة طيران');
  await page.getByRole('button', { name: 'حفظ المراجعة' }).click();
  await page.waitForTimeout(500);
  await page.reload();
  assert(await page.getByPlaceholder('ما الذي أنجزته اليوم؟').inputValue() === 'أنهيت جلسة طيران', 'review lost');
});
await page.screenshot({ path: join(OUT, 'desktop-luck4.png'), fullPage: true });

await step('التقويم: إبراز الأيام الرمزية وتشغيله/إيقافه', async () => {
  await go('calendar');
  const n = await page.locator('[data-testid="month-grid"] [data-symbolic]').count();
  assert(n === 7, `expected 7 symbolic days in December, got ${n}`);
  assert(await page.locator('[data-symbolic="four"]').count() === 4, 'four days');
  await page.getByRole('switch', { name: 'إبراز التواريخ الرمزية' }).click();
  assert(await page.locator('[data-testid="month-grid"] [data-symbolic]').count() === 0, 'toggle off failed');
  await page.getByRole('switch', { name: 'إبراز التواريخ الرمزية' }).click();
});
await step('التقويم: الهجري العُماني برؤية الهلال، وتصحيحه بإعلان الوزارة', async () => {
  const li = page.locator('[data-testid="hijri-starts"] > li').first();
  await li.waitFor();
  const label = await page.locator('[data-testid="month-grid"]').evaluate((el) => el.closest('section')?.textContent ?? '');
  const before = await li.textContent();
  assert(before.includes('هـ') && before.includes('عمر الهلال') || before.includes('الاقتران'), before);
  await li.getByRole('button', { name: /أخّر بداية/ }).click();
  assert((await li.textContent()).includes('مصحَّح +1'), 'adjusted');
  assert(label !== await page.locator('[data-testid="month-grid"]').evaluate((el) => el.closest('section')?.textContent ?? ''), 'hijri days shifted');
  await li.getByRole('button', { name: 'إلغاء التصحيح' }).click();
  await page.getByLabel('التقويم الهجري').selectOption('umalqura');
  await page.getByLabel('التقويم الهجري').selectOption('oman');
  await page.screenshot({ path: join(OUT, 'desktop-hijri.png'), fullPage: true });
});
await step('التقويم: إضافة موعد', async () => {
  await page.getByLabel('عنوان الموعد').fill('اجتماع مراجعة سنوية');
  await page.getByLabel('وقت الموعد').fill('10:30');
  await page.getByRole('button', { name: 'إضافة إلى التقويم' }).click();
  await page.getByText('اجتماع مراجعة سنوية').waitFor();
});
await step('حاسبة الأرقام: 03/05/1969 = 33 → 6', async () => {
  await page.getByTestId('calc-date').fill('1969-05-03');
  assert((await page.getByTestId('calc-sum').textContent()) === '33', 'sum');
  assert((await page.getByTestId('calc-final').textContent()) === '33', 'final');
  assert((await page.getByTestId('calc-steps').textContent()).replace(/\s/g, '') === '33→6', 'steps');
  await page.getByRole('button', { name: 'رقم', exact: true }).click();
  await page.getByTestId('calc-number').fill('2026');
  assert((await page.getByTestId('calc-final').textContent()) === '1', 'number 2026 → 1');
});
await step('التقويم السنوي', async () => {
  await page.getByRole('button', { name: 'سنوي' }).click();
  await page.getByTestId('year-grid').waitFor();
  await page.getByRole('button', { name: 'شهري' }).click();
});
await page.screenshot({ path: join(OUT, 'desktop-calendar.png'), fullPage: true });

await step('برنامج 33 يوماً: بدء دورة وتسجيل العادات', async () => {
  await go('challenge');
  await page.getByTestId('start-cycle').click();
  await page.getByTestId('cycle-grid').waitFor();
  assert(await page.locator('[data-testid="cycle-grid"] button').count() === 33, '33 cells');
  await page.getByRole('button', { name: '33 دقيقة تطوير ذات' }).click();
  await page.getByRole('button', { name: '6 دقائق تأمل وتخطيط' }).click();
  await page.getByRole('button', { name: 'مراجعة الأهداف الأربعة' }).click();
  await page.getByPlaceholder('ما الذي نجحت فيه؟').fill('التزمت بالخطة الصباحية');
  await page.getByText('60%').first().waitFor();
});
await step('تقرير مرحلي للدورة', async () => {
  await page.getByRole('button', { name: 'تقرير مرحلي' }).click();
  await page.getByText('مقارنة البداية بالنهاية').waitFor();
  await page.keyboard.press('Escape');
});
await page.screenshot({ path: join(OUT, 'desktop-challenge.png'), fullPage: true });

await step('السجل المالي: دخل ومصروف وادخار', async () => {
  await go('records');
  await page.getByRole('button', { name: 'دخل', exact: true }).click();
  await page.getByLabel('المبلغ').fill('1500');
  await page.getByRole('button', { name: 'إضافة', exact: true }).click();
  await page.getByRole('button', { name: 'مصروف', exact: true }).click();
  await page.getByLabel('المبلغ').fill('320.5');
  await page.getByRole('button', { name: 'إضافة', exact: true }).click();
  await page.getByRole('button', { name: 'ادخار', exact: true }).click();
  await page.getByLabel('المبلغ').fill('300');
  await page.getByRole('button', { name: 'إضافة', exact: true }).click();
  await page.getByText('879.5 ر.ع').first().waitFor();
});
await step('السجل الشخصي: تسجيل قرار مهم', async () => {
  await page.getByRole('tab', { name: 'السجل الشخصي' }).click();
  await page.getByLabel('عنوان السجل').fill('قرار التسجيل في برنامج الطيران');
  await page.getByRole('button', { name: 'حفظ في السجل' }).click();
  await page.getByRole('heading', { name: 'قرار التسجيل في برنامج الطيران' }).waitFor();
  await page.getByRole('tab', { name: 'المقارنة بالتواريخ' }).click();
  await page.getByText('التوثيق الشخصي فقط').waitFor();
});
await page.screenshot({ path: join(OUT, 'desktop-records.png'), fullPage: true });

await step('التقارير: الرسوم البيانية وتصدير CSV', async () => {
  await go('reports');
  await page.waitForTimeout(800);
  const charts = await page.locator('.recharts-surface').count();
  assert(charts >= 6, `charts: ${charts}`);
  await page.getByTestId('weak-areas').waitFor();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByTestId('export-csv').click()]);
  const p = await dl.path();
  const csv = readFileSync(p, 'utf8');
  assert(csv.startsWith('﻿') && csv.includes('1500') && csv.includes('دخل'), 'csv content');
});
await step('التقارير: تصدير PDF', async () => {
  await page.emulateMedia({ media: 'print' });
  await page.pdf({ path: join(OUT, 'report.pdf'), format: 'A4', printBackground: true });
  await page.emulateMedia({ media: 'screen' });
});
await page.waitForTimeout(1600);
await page.screenshot({ path: join(OUT, 'desktop-reports.png'), fullPage: true });

await step('أوقاتي: الساعة الحالية ومواقيت اليوم', async () => {
  await go('times');
  await page.getByTestId('current-hour').waitFor();
  const n = await page.locator('[data-testid="moments"] > li').count();
  assert(n >= 8, `moments ${n}`);
  await page.getByTestId('next-moment').or(page.getByText('انتهت أوقات اليوم')).first().waitFor();
});
await step('أوقاتي: حاسبة الأسماء (محمد + فاطمة = 227 ← القمر)', async () => {
  await page.getByRole('tab', { name: 'حاسبة الأسماء' }).click();
  await page.getByLabel('الاسم', { exact: true }).fill('محمد');
  await page.getByLabel('اسم الأم').fill('فاطمة');
  assert((await page.getByTestId('jummal-total').textContent()) === '227', 'total');
  assert((await page.getByTestId('name-planet').textContent()).includes('القمر'), 'planet');
  assert((await page.getByTestId('name-sign').textContent()) === 'الدلو', 'sign');
  await page.getByTestId('save-profile').click();
  await page.getByText('تم حفظ ملفك').waitFor();
});
await step('أوقاتي: 24 ساعة كوكبية وخطة أسبوعية وخلاصة الجفر', async () => {
  await page.getByRole('tab', { name: 'الساعات الكوكبية' }).click();
  assert(await page.locator('[data-testid="hours-grid"] > div').count() === 24, '24 hours');
  await page.getByRole('switch', { name: 'ساعاتي فقط' }).click();
  const mine = await page.locator('[data-testid="hours-grid"] > div').count();
  assert(mine > 0 && mine < 24, `mine ${mine}`);
  await page.getByRole('tab', { name: 'أسبوعي' }).click();
  assert(await page.locator('[data-testid="week-grid"] > div').count() === 7, 'week');
  await page.getByRole('tab', { name: 'خلاصة علم الجفر' }).click();
  await page.getByTestId('jafr-guide').waitFor();
  await page.getByText('محمد + فاطمة = 227').waitFor();
  await page.screenshot({ path: join(OUT, 'desktop-jafr-guide.png'), fullPage: true });
  await page.getByRole('tab', { name: 'الآن واليوم' }).click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(OUT, 'desktop-times.png'), fullPage: true });
});
await step('سمائي: خريطة الميلاد ومراحل العمر وعودة القمر', async () => {
  await go('times');
  await page.getByRole('tab', { name: 'سمائي' }).click();
  await page.getByLabel('تاريخ الميلاد').fill('2000-01-01');
  await page.getByLabel('مكان الميلاد').selectOption('muscat');
  await page.getByLabel('ساعة الميلاد').fill('12:00');
  await page.getByTestId('sky-asc').waitFor();
  assert((await page.getByTestId('sky-asc').textContent()) === 'الحمل', 'asc');
  assert((await page.getByTestId('sky-mansion').textContent()) === 'القلب', 'mansion');
  assert(await page.locator('[data-testid="sky-planets"] tbody tr').count() === 7, '7 planets');
    assert((await page.getByTestId('firdar').textContent()).includes('عطارد'), 'firdar');
  assert((await page.getByTestId('profection').textContent()).includes('الجوزاء'), 'profection');
  assert(await page.locator('[data-testid="mansion-visits"] > li').count() === 6, 'visits');
    await page.waitForTimeout(300);
  await page.screenshot({ path: join(OUT, 'desktop-sky.png'), fullPage: true });
  await page.waitForTimeout(600);
  await page.reload();
  await page.getByRole('tab', { name: 'سمائي' }).click();
  assert((await page.getByTestId('sky-asc').textContent()) === 'الحمل', 'persisted');
});
await step('أذكاري: العدّاد اليومي والتقدم والسلسلة', async () => {
  await go('adhkar');
  assert((await page.getByTestId('adhkar-pct').textContent()) === '0%', 'start 0');
  await page.getByTestId('dhikr-kursi').click();
  assert((await page.getByTestId('dhikr-kursi').textContent()).includes('1 / 1'), 'kursi done');
  await page.getByRole('tab', { name: 'الورد اليومي' }).click();
  for (let i = 0; i < 3; i++) await page.getByTestId('dhikr-subhan').click();
  assert((await page.getByTestId('dhikr-subhan').textContent()).includes('3 / 100'), 'subhan 3');
  assert((await page.getByTestId('adhkar-pct').textContent()) === '7%', 'pct 1/15');
  assert((await page.getByTestId('adhkar-streak').textContent()) === '1', 'streak');
  await page.waitForTimeout(600);
  await page.reload();
  await page.getByRole('tab', { name: 'الورد اليومي' }).click();
  assert((await page.getByTestId('dhikr-subhan').textContent()).includes('3 / 100'), 'persisted');
  await page.screenshot({ path: join(OUT, 'desktop-adhkar.png'), fullPage: true });
});
await step('طلباتي: المساعد يفهم طلباً مركباً ويعرض الساعات والدعاء والمصادر', async () => {
  await go('requests');
  await page.getByLabel('اكتب طلبك').fill('أريد زيادة قوة حضوري وسرعة بديهتي أمام المسؤولين');
  await page.getByRole('button', { name: 'إرسال' }).click();
  await page.getByTestId('answer').first().waitFor();
  const cats = await page.getByTestId('answer-category').allTextContents();
  assert(cats.length === 3, `categories ${cats.length}`);
  assert(cats.some((c) => c.includes('أصحاب المقام')) && cats.some((c) => c.includes('الحضور')) && cats.some((c) => c.includes('البديهة')), cats.join('|'));
  assert(await page.locator('[data-testid="answer-windows"] li').count() >= 3, 'windows');
  await page.getByText('رَبِّ اشْرَحْ لِي صَدْرِي').first().waitFor();
  await page.screenshot({ path: join(OUT, 'desktop-requests.png'), fullPage: true });
});
await step('طلباتي: الساعة الحالية مع عدّ تنازلي يتحرك', async () => {
  await page.getByRole('button', { name: 'ما الساعة الكوكبية الحالية؟' }).click();
  const cd = page.getByTestId('countdown').last();
  const a = await cd.textContent();
  await page.waitForTimeout(1600);
  const b = await cd.textContent();
  assert(a !== b, `countdown static ${a}`);
});
await step('طلباتي: إضافة إلى الجدول اليومي الموحد وتذكير', async () => {
  await page.getByRole('button', { name: 'أضف إلى جدولي اليومي' }).first().click();
  await page.getByTestId('plan-list').waitFor();
  const n = await page.locator('[data-testid="plan-list"] > li').count();
  assert(n === 2, `plan ${n} (الحضور والمقام يشتركان في الشمس، والبديهة لعطارد)`);
  await page.getByRole('switch', { name: 'تذكير الجدول' }).click();
  assert(await page.getByRole('switch', { name: 'تذكير الجدول' }).getAttribute('aria-checked') === 'true', 'remind on');
});
await step('طلباتي: الأسماء والتوافق بخطوات حرفية وقواعد قابلة للتغيير', async () => {
  await page.getByRole('tab', { name: 'الجفر' }).click();
  await page.getByLabel('اسمك').fill('محمد');
  await page.getByLabel('اسم الأب').fill('علي');
  await page.getByLabel('اسم الأم').fill('فاطمة');
  await page.getByLabel('اسم آخر 1').fill('خديجة');
  const total = (id) => page.getByTestId(`combo-${id}`).getByTestId('combo-total').textContent();
  assert(await total('first') === '92', 'first');
  assert(await total('mother') === '227', 'mother');
  assert(await total('father') === '202', 'father');
  assert(await total('both') === '337', 'both');
  await page.getByTestId('compare').waitFor();
  await page.getByLabel('قاعدة taMarbuta').selectOption('ta');
  assert(await total('mother') === '622', `ta marbuta ${await total('mother')}`);
  await page.getByLabel('قاعدة taMarbuta').selectOption('ha');
  await page.getByTestId('save-names').click();
});
await step('طلباتي: سجل التجارب والرسوم', async () => {
  await page.getByRole('tab', { name: 'سجل التجارب' }).click();
  await page.getByLabel('الطلب').fill('تجربة: مقابلة مسؤول في ساعة الشمس');
  await page.getByLabel('الموعد المختار').fill('09:30');
  await page.getByLabel('النتيجة').selectOption('no');
  await page.getByTestId('save-experiment').click();
  await page.locator('[data-testid="exp-list"] > li').first().waitFor();
  assert((await page.getByTestId('exp-counts').textContent()).includes('1لم يتحقق'), 'counts');
  await page.getByRole('tab', { name: 'المكتبة' }).click();
  assert(await page.locator('[data-testid="sources"] > section').count() >= 12, 'sources');
  await page.getByText('لم تُراجَع الصفحة').first().waitFor();
});
await step('منظومة: المكتبة — إضافة نص من كتاب والبحث فيه', async () => {
  await page.getByLabel('الكتاب').fill('كتاب تجريبي');
  await page.getByLabel('الصفحة').fill('12');
  await page.getByLabel('النص كما هو').fill('نص منقول للاختبار عن ساعة المشتري');
  await page.getByTestId('save-excerpt').click();
  await page.locator('[data-testid="excerpts"] > li').first().waitFor();
  await page.getByLabel('ابحث في المكتبة').fill('المشتري');
  assert((await page.getByTestId('lib-result').textContent()).includes('1 نصاً'), await page.getByTestId('lib-result').textContent());
  await page.getByLabel('ابحث في المكتبة').fill('الرمل');
  assert((await page.getByTestId('lib-result').textContent()).includes('0 نصاً'), 'no excerpt for raml');
  await page.getByText('Islamic Geomancy').first().waitFor();
});
await step('المكتبة: نصان افتراضيان لباب المحبة (أحدهما يدّعي التسخير)', async () => {
  for (const [topic, text] of [['باب المحبة', 'يُقرأ في ساعة الزهرة يوم الجمعة، ويُحسب اسم الطالب واسم امه، سبع مرات'], ['باب المحبة', 'عمل لتسخير المطلوب رغما عنه']]) {
    await page.getByLabel('الكتاب').fill('كتاب تجريبي');
    await page.getByLabel('الموضوع').fill(topic);
    await page.getByLabel('الصفحة').fill('33');
    await page.getByLabel('النص كما هو').fill(text);
    await page.getByTestId('save-excerpt').click();
    await page.waitForTimeout(200);
  }
  await page.getByLabel('ابحث في المكتبة').fill('باب المحبة');
  assert(await page.locator('[data-testid="excerpts"] > li').count() === 2, 'excerpts saved');
  await page.getByLabel('ابحث في المكتبة').fill('');
});
await step('منظومة: «أريد مالاً الآن» → التحليل الثلاثي (بيانات غير كافية ثم مقارنة)', async () => {
  await page.getByRole('tab', { name: 'التحليل الشامل' }).click();
  await page.getByLabel('اكتب طلبك').fill('أريد مالاً الآن');
  await page.getByRole('button', { name: 'إرسال' }).click();
  const v = page.getByTestId('triple-verdict').last();
  await v.waitFor();
  assert((await v.textContent()).includes('بيانات غير كافية'), await v.textContent());
  await page.getByTestId('answer-urgent').last().waitFor();
  assert((await page.getByTestId('triple-title').last().textContent()).includes('الرزق'), 'wealth');
  assert((await page.getByTestId('triple-astro').last().textContent()).includes('المشتري'), 'jupiter');
  assert((await page.getByTestId('triple-jafr').last().textContent()).includes('رزاق 308'), 'rizq names');
  await page.getByTestId('triple-digital').last().click();
  await page.waitForTimeout(300);
  const t = await v.textContent();
  assert(/توافق رمزي|تعارض|غير حاسمة/.test(t) && !t.includes('%'), t);
  assert((await page.getByTestId('triple-raml').last().textContent()).includes('البيت 2'), 'house 2');
  await page.screenshot({ path: join(OUT, 'desktop-triple.png'), fullPage: true });
});
await step('منظومة: الجفر — البسط والموافقات (رزاق = 308)', async () => {
  await page.getByRole('tab', { name: 'الجفر' }).click();
  await page.getByTestId('bast').waitFor();
  await page.getByLabel('عدد للموافقة').fill('308');
  await page.getByTestId('muwafaqat').getByText('رزاق').first().waitFor();
});
await step('منظومة: الهيئة الفلكية الآن (7 كواكب، رجوع واحتراق، اتصالات)', async () => {
  await page.getByRole('tab', { name: 'الهيئة الفلكية' }).click();
  assert(await page.locator('[data-testid="sky-now-table"] tbody tr').count() === 7, 'planets');
  await page.getByTestId('sky-now-mansion').waitFor();
  await page.getByTestId('sky-aspects').waitFor();
});
await step('منظومة: الساعات — الحالية والعدّ والتالية و24 ساعة و7 أيام', async () => {
  await page.getByRole('tab', { name: 'الساعات' }).click();
  const n24 = await page.locator('[data-testid="hours-24"] li').count();
  assert(n24 >= 23 && n24 <= 26, `24h ${n24}`);
  const cd = page.getByTestId('hours-countdown');
  const a = await cd.textContent(); await page.waitForTimeout(1500);
  assert(a !== await cd.textContent(), 'countdown');
  await page.getByTestId('hours-nearest').waitFor();
  assert(await page.locator('[data-testid="hours-week"] li').count() >= 7, 'week');
});
await step('منظومة: لوحة الرمل — نقر 16 سطراً، الاشتقاق، والبيوت منفصلة', async () => {
  await page.getByRole('tab', { name: 'لوحة الرمل' }).click();
  for (let i = 1; i <= 16; i++) { const b = page.getByRole('button', { name: `سطر ${i}`, exact: true }); await b.click(); if (i % 2 === 0) await b.click(); }
  await page.getByTestId('raml-cast').click();
  await page.getByTestId('raml-judge').waitFor();
  assert(await page.locator('[data-testid="raml-houses"] > div').count() === 12, 'houses');
  // 1,2,1,2 لكل أم → كل الأمهات «القبض الخارج» 1212
  assert((await page.getByTestId('raml-board').textContent()).includes('القبض الخارج'), 'mothers');
  await page.getByRole('tab', { name: 'الأمهات مباشرة' }).click();
  await page.getByLabel('الأم 1', { exact: true }).selectOption('1122');
  await page.getByLabel('الأم 2', { exact: true }).selectOption('2121');
  await page.getByLabel('الأم 3', { exact: true }).selectOption('1212');
  await page.getByLabel('الأم 4', { exact: true }).selectOption('2211');
  await page.getByTestId('raml-cast').click();
  await page.waitForTimeout(200);
  assert((await page.getByTestId('raml-judge').textContent()).includes('الجماعة'), await page.getByTestId('raml-judge').textContent());
  assert(await page.locator('[data-testid="raml-history"] > li').count() >= 2, 'history');
  await page.screenshot({ path: join(OUT, 'desktop-raml.png'), fullPage: true });
});
await step('منظومة: سجل التجارب — التوقع يُقفل ولا يُعدَّل إلا بسبب مكتوب', async () => {
  await page.getByRole('tab', { name: 'سجل التجارب' }).click();
  await page.getByLabel('الطلب').fill('تجربة التوقع');
  await page.getByLabel('التوقع').fill('توقع أول');
  await page.getByTestId('save-experiment').click();
  const li = page.locator('[data-testid="exp-list"] > li', { hasText: 'تجربة التوقع' });
  await li.getByRole('button', { name: 'تعديل' }).click();
  await page.getByLabel('التوقع').fill('توقع معدل');
  await page.getByLabel('النتيجة').selectOption('unknown');
  await page.getByTestId('save-experiment').click();
  await page.getByText('تعديل توقع مقفل يحتاج سبباً مكتوباً').first().waitFor();
  await page.getByLabel('سبب التعديل').fill('خطأ كتابي');
  await page.getByTestId('save-experiment').click();
  await li.getByText('مراجعات التوقع').waitFor();
  assert((await li.textContent()).includes('توقع أول') && (await li.textContent()).includes('تعذر التحقق'), await li.textContent());
});
await step('لوحة التحكم: خانة الطلب وزر التحليل الثلاثي', async () => {
  await go('dashboard');
  await page.getByLabel('طلبك اليوم').fill('أريد القبول عند المسؤولين');
  await page.getByRole('button', { name: 'تحليل ثلاثي' }).click();
  await page.getByTestId('triple-verdict').last().waitFor();
  assert((await page.getByTestId('triple-title').last().textContent()).includes('المقام'), 'status');
});
await step('بصمتي: الساعة الآن والفعل المناسب حسب الاهتمامات، والبصمة الشخصية', async () => {
  await go('basma');
  await page.getByTestId('now-action').first().waitFor();
  const goals = page.getByTestId('basma-goals');
  for (const t of ['الرزق والمال', 'الذكاء وسرعة البديهة']) {
    const b = goals.getByRole('button', { name: t });
    if (await b.getAttribute('aria-pressed') !== 'true') await b.click();
  }
  await page.getByTestId('now-action-next').waitFor();
  const cd = page.getByTestId('now-action-left').first();
  const a = await cd.textContent(); await page.waitForTimeout(1300);
  assert(a !== await cd.textContent(), 'countdown');
  assert((await page.getByTestId('basma-numbers').textContent()).includes('227'), 'name+mother 227');
  // موافقة الاسم للأسماء الحسنى: العددان، والجدول لسبعة كواكب، والنصوص بصفحاتها
  const nm = page.getByTestId('basma-name-match');
  assert(await nm.getByTestId('name-match-target').count() === 2, 'two targets');
  assert((await nm.getByTestId('name-match-target').last().textContent()).includes('227'), 'name+mother target');
  assert(await nm.locator('[data-testid="name-match-planets"] tbody tr').count() === 7, 'planets table');
  const nt2 = await nm.getByTestId('name-match-texts').textContent();
  assert(['ص380', 'ص439', 'ص440', 'ص494'].every((x) => nt2.includes(x)) && nt2.includes('الرضا'), 'texts');
  assert((await nm.getByTestId('name-match-verdict').textContent()).includes('لم يرد'), 'verdict');
  await page.getByTestId('basma-tally').waitFor();
  assert((await page.getByTestId('basma-tally').textContent()).includes('زحل'), 'saturn');
  assert(await page.locator('[data-testid="basma-week"] li').count() === 7, 'week');
  await page.screenshot({ path: join(OUT, 'desktop-basma.png'), fullPage: true });
  await go('dashboard');
  await page.getByTestId('now-guidance').waitFor();
});
await step('اسمي ووردي الشخصي: التحليل والبحث العميق ومصفوفة الشروط والمصادر', async () => {
  await go('myname');
  await page.getByTestId('home-hour-wird').waitFor();
  await page.getByRole('tab', { name: 'تحليل الاسم' }).click();
  await page.getByTestId('wird-analysis').first().waitFor();
  assert(await page.getByTestId('wird-analysis').count() >= 2, 'targets');
  await page.getByTestId('wird-cats').getByRole('button', { name: 'الرزق والمال' }).click();
  await page.getByTestId('wird-deep').click();
  await page.getByRole('tab', { name: 'الأسماء الموافقة' }).click();
  await page.getByTestId('wird-report').first().waitFor({ timeout: 20000 });
  assert((await page.getByTestId('wird-checked').first().textContent()).includes('فُحصت'), 'checked');
  assert(await page.getByTestId('wird-cand').count() > 0, 'candidates');
  await page.getByRole('tab', { name: 'التوافق الشامل' }).click();
  const mx = await page.getByTestId('wird-matrix').first().textContent();
  assert(mx.includes('غير قابل للتحقق لعدم اكتمال القاعدة') && mx.includes('غير مطلوب وفق المنهج المعتمد'), 'matrix');
  assert((await page.getByTestId('wird-verdict').first().textContent()).includes('لم يكتمل'), 'verdict');
  await page.getByRole('tab', { name: 'البسط والتكسير' }).click();
  assert((await page.getByTestId('wird-taksir').textContent()).includes('ا ع ل م ب ر ر و'), 'mazj');
  await page.getByRole('tab', { name: 'المصادر والتحقيقات' }).click();
  const src = await page.getByTestId('wird-sources').textContent();
  assert(['ص165', 'ص228', 'ص547', 'ص51'].every((x) => src.includes(x)) && src.includes('لم يُدرس'), 'sources');
  assert((await page.getByTestId('wird-note').textContent()).includes('ليست عدد التلاوة'), 'note');
  await page.screenshot({ path: join(OUT, 'desktop-myname.png'), fullPage: true });
});
await step('ورد الفجر: العدّاد وإعادة الورد والأسماء الموافقة والدعاء', async () => {
  await go('adhkar');
  await page.getByTestId('adhkar-fajr').locator('summary').click();
  const fw = page.getByTestId('fajr-wird');
  await fw.waitFor();
  assert(await fw.getByTestId('fajr-item').count() === 7, 'seven');
  await fw.getByTestId('fajr-reset').click();
  assert((await fw.getByTestId('fajr-progress').textContent()).includes('0 من 7'), 'zero');
  await fw.getByTestId('fajr-tap').first().click();
  assert((await fw.getByTestId('fajr-progress').textContent()).includes('1 من 7'), 'one');
  assert((await fw.getByTestId('fajr-pairs').textContent()).includes('قيمة اسمك'), 'pairs');
  assert(await fw.locator('[data-testid="fajr-needs"] tbody tr').count() === 8, 'needs');
  assert((await fw.getByTestId('fajr-dua').textContent()).includes('يا حفيظ يا سلام'), 'dua');
  assert((await fw.getByTestId('fajr-note').textContent()).includes('ليس نصًا مأثورًا'), 'note');
  assert((await fw.getByTestId('fajr-after').textContent()).includes('ابن ماجه 925'), 'after');
  await fw.getByTestId('fajr-reset').click();
  await page.screenshot({ path: join(OUT, 'desktop-fajr.png'), fullPage: true });
  await go('myname');
  await page.getByRole('tab', { name: 'ورد الفجر' }).click();
  await page.getByTestId('fajr-wird').waitFor();
});
await step('كشف الأسرار: دعاء الساعة بعدده المنصوص وموعده في طلباتي', async () => {
  await page.goto(`${BASE}/#/wishes`);
  await page.getByLabel('ماذا تريد').fill('أريد الفهم والحفظ في دراستي');
  await page.getByTestId('wish-run').click();
  const r = page.getByTestId('wish-result');
  await r.getByTestId('exec-hour-dua').waitFor();
  const t = await r.getByTestId('exec-hour-dua').textContent();
  assert(t.includes('كشف الأسرار') && t.includes('100 مرة') && t.includes('ثماني ركعات'), 'kashf mercury 100');
  assert(t.includes('موعدها القادم'), 'kashf next slot');
  assert((await r.getByTestId('exec-count').textContent()).includes('100 مرة'), 'count lists kashf');
  await r.getByTestId('exec-orig-btn').click();
  assert((await r.getByTestId('exec-orig-kashf').textContent()).includes('حضور القلب'), 'kashf etiquette');
  await page.getByRole('tab', { name: 'طلب جديد' }).click();
  await go('guide');
  assert((await page.getByTestId('guide').textContent()).includes('المنذري'), 'guide kashf');
});
await step('طلبات الأشخاص: الغرض الدقيق (مبادرة الآخر)، ما بيدك، الصمت، الحسابات', async () => {
  await page.goto(`${BASE}/#/wishes`);
  await page.getByLabel('ماذا تريد').fill('أريد أن تبادر فاطمة بالتواصل معي عن رغبة منها');
  await page.getByTestId('wish-run').click();
  const card = page.getByTestId('wish-result').getByTestId('exec-card');
  await card.waitFor();
  const u = await card.getByTestId('exec-understood').textContent();
  assert(u.includes('تبادر فاطمة بالتواصل'), 'precise aim: ' + u);
  assert(!u.includes('الجنسية'), 'not intimacy');
  assert((await card.getByTestId('exec-silence').textContent()).includes('ليس موافقة'), 'silence');
  assert((await card.getByTestId('exec-dua-text').textContent()).includes('عن رضا منها'), 'dua with consent');
  await card.getByTestId('exec-calc').waitFor();
  await card.getByTestId('exec-source-hour').waitFor();
  await page.getByLabel('ماذا تريد').fill('أريد أن يبادر من ظلمني برد حقي');
  await page.getByTestId('wish-run').click();
  await page.waitForTimeout(300);
  assert((await page.getByTestId('wish-result').getByTestId('exec-understood').textContent()).includes('بردّ حقك'), 'rights aim');
});
await step('أعمالي: بطاقة العمل والنقش والوفق والتوقيت والمراجعة', async () => {
  await go('amal');
  await page.getByTestId('amal-page').waitFor();
  assert(await page.getByTestId('amal-card').count() >= 25, 'amal cards');
  const c = page.locator('[data-amal="hafiz-ring"]');
  await c.getByTestId('amal-title').click();
  await c.getByTestId('amal-shape').waitFor();
  assert(await c.getByTestId('amal-svg').count() >= 2, 'ring + wafq svgs');
  assert((await c.getByTestId('amal-shape').textContent()).includes('وفق صحيح'), 'sums verified');
  assert((await c.getByTestId('amal-count').textContent()).includes('3 مرة'), 'stated count 3');
  await c.getByTestId('amal-start').click();
  await c.getByTestId('amal-counter').click();
  await c.getByTestId('amal-step').first().check();
  await c.getByTestId('amal-orig-btn').click();
  assert((await c.getByTestId('amal-orig').textContent()).includes('ص189'), 'original text');
  await c.getByTestId('amal-save-shape').first().click();
  await c.getByTestId('amal-finish').click();
  const k = page.locator('[data-amal="kashf-hayy-qayyum"]');
  await k.getByTestId('amal-title').click();
  assert(/بعد|متحقق الآن/.test(await k.getByTestId('amal-timing').textContent()), 'computed timing');
  const h = page.locator('[data-amal="hasib-agate"]');
  await h.getByTestId('amal-title').click();
  assert((await h.getByTestId('amal-countof').textContent()).includes('80'), 'hasib count 80');
  await page.getByRole('tab', { name: 'للدراسة التاريخية' }).click();
  const st = await page.getByTestId('amal-study').textContent();
  assert(st.includes('خافض') && st.includes('ضار') && st.includes('خاتم العدل'), 'study with reasons and alternatives');
  await page.getByRole('tab', { name: 'أشكالي' }).click();
  assert(await page.getByTestId('saved-shape').count() >= 1, 'saved shape');
  await page.getByRole('tab', { name: 'السجل' }).click();
  assert((await page.getByTestId('amal-log').textContent()).includes('خاتم'), 'log');
  await page.goto(`${BASE}/#/wishes`);
  await page.getByLabel('ماذا تريد').fill('أريد الحفظ والحماية في سفري');
  await page.getByTestId('wish-run').click();
  await page.getByTestId('wish-result').getByTestId('exec-amal').waitFor();
  await page.screenshot({ path: join(OUT, 'mobile-amal.png') });
});
await step('الساعات: جدول 24 ساعة، الساعة الحالية، البطاقة الكاملة، وتغيير اليوم', async () => {
  await go('hours');
  await page.getByTestId('hours-table').waitFor();
  assert(await page.getByTestId('hours-row').count() === 24, '24 rows');
  assert(await page.getByTestId('hours-current').count() <= 1, 'one current');
  const p1 = await page.getByTestId('hours-planet').first().textContent();
  await page.getByTestId('hours-row').first().locator('button').first().click();
  const card = page.getByTestId('hour-card').first();
  await card.waitFor();
  const ct = await card.textContent();
  assert(ct.includes('حاكم اليوم') && ct.includes('حاكم الساعة') && (ct.includes('لا يوجد عدد تكرار موثق') || ct.includes('كشف الأسرار')) && ct.includes('اجتماع'), 'card fields');
  assert(await card.getByTestId('evidence').count() >= 3, 'evidence badges');
  await page.getByTestId('hours-next').click();
  const p2 = await page.getByTestId('hours-planet').first().textContent();
  assert(p1 !== p2, 'next day first hour ruler changes');
  assert((await page.getByTestId('hours-birth').textContent()).includes('لم يجعلها'), 'birth note');
  await page.screenshot({ path: join(OUT, 'desktop-hours.png'), fullPage: true });
});
await step('الرئيسية: وردك الآن والطلبات النشطة', async () => {
  await go('dashboard');
  const w = page.getByTestId('home-hour-wird');
  await w.waitFor();
  const a = await page.getByTestId('home-hour-wird-left').textContent(); await page.waitForTimeout(1300);
  assert(a !== await page.getByTestId('home-hour-wird-left').textContent(), 'countdown');
  assert((await w.getByTestId('hour-card-dua').textContent()).includes('اللهم'), 'dua');
  await page.getByTestId('home-active').waitFor();
});
await step('أذكاري: المكتبة بأبوابها، العدّ، المفضلة، تكبير الخط', async () => {
  await go('adhkar');
  const lib = page.getByTestId('adhkar-library');
  await lib.waitFor();
  assert(await lib.getByRole('tab').count() === 13, '12 + fav');
  await lib.getByRole('tab', { name: 'الرزق' }).click();
  const kinds = (await lib.getByTestId('lib-kind').allTextContents()).join('|');
  assert(kinds.includes('ذكر مأثور') && kinds.includes('دعاء شخصي مصاغ'), kinds);
  await lib.getByTestId('lib-tap').first().click();
  assert((await lib.getByTestId('lib-progress').textContent()).includes('1 من'), 'progress');
  await lib.getByTestId('lib-fav').first().click();
  await lib.getByRole('tab', { name: /المفضلة/ }).click();
  assert(await lib.getByTestId('lib-entry').count() === 1, 'fav listed');
  await page.getByTestId('lib-font-up').click();
  assert((await page.getByTestId('lib-font').textContent()).includes('3'), 'font');
  await lib.getByTestId('lib-fav').first().click();
  await page.getByTestId('lib-font-down').click();
  const al = page.getByTestId('lib-alert-adhkarEvening').getByRole('switch');
  await al.click();
  assert(await al.getAttribute('aria-checked') === 'true', 'adhkar alert on');
  await al.click();
  await lib.getByRole('tab', { name: 'العلم والفهم والذاكرة' }).click();
  assert((await lib.getByTestId('lib-note').textContent()).includes('لم يثبت'), 'memory note');
});
await step('وردي: ورد الحاجة وأدعية المناسبات؛ التقويم: لوحة اليوم؛ بصمتي: الملخص', async () => {
  await go('myname');
  await page.getByRole('tab', { name: 'ورد الحاجة' }).click();
  await page.getByTestId('need-select').selectOption('mind');
  assert((await page.getByTestId('need-wird').textContent()).includes('يا عليم'), 'need names');
  assert((await page.getByTestId('need-dua').textContent()).includes('اللهم'), 'need dua');
  await page.getByRole('tab', { name: 'التطبيق على حاجتي' }).click();
  await page.getByTestId('apply-select').selectOption('protection');
  await page.getByTestId('apply-name').filter({ hasText: 'حفيظ' }).first().click();
  assert((await page.getByTestId('apply-value').textContent()).trim() === '998', 'apply hafiz 998');
  assert((await page.getByTestId('apply-use').textContent()).includes('الأعراف 180'), 'apply use');
  await go('dashboard');
  assert(await page.getByTestId('daily-plan').isVisible(), 'daily plan on home');
  await page.getByTestId('plan-fajr').click();
  await page.waitForTimeout(300);
  assert(page.url().includes('myname'), 'plan goes to myname');
  await page.getByRole('tab', { name: 'الأوفاق' }).click();
  await page.getByTestId('wafq-input').fill('357');
  const wg = page.getByTestId('wafq-grid').last();
  assert((await wg.textContent()).replace(/\s/g, '') === '116123118121119117120115122', await wg.textContent());
  await page.getByTestId('wafq-input').fill('358');
  assert(await page.getByTestId('wafq-none').count() >= 1, 'no wafq for 358');
  await page.getByTestId('wafq-input').fill('476');
  assert((await page.getByTestId('wafq-murabba-sums').last().textContent()).match(/476/g).length === 10, 'murabba 476');
  await page.getByTestId('wafq-input').fill('425');
  await page.getByTestId('wafq-fard').last().locator('summary').click();
  assert(await page.getByTestId('wafq-fard-5').count() >= 1 && (await page.getByTestId('wafq-fard-5').last().textContent()).includes('425'), 'fard 5x5 for 425');
  await go('guide');
  for (const id of ['hours', 'abjad', 'match', 'conditions', 'taksir', 'wafq', 'raml', 'adhkar']) {
    await page.getByTestId(`guide-${id}`).locator('summary').click();
    assert((await page.getByTestId(`guide-${id}-example`).textContent()).length > 10, `guide ${id}`);
  }
  await go('myname');
  await page.getByRole('tab', { name: 'أدعية المناسبات' }).click();
  await page.getByRole('button', { name: 'دعاء قبل الدراسة والاختبار' }).click();
  assert((await page.getByTestId('occasion-line').first().textContent()).includes('اللهم'), 'occasion');
  await go('calendar');
  const dp = page.getByTestId('day-panel');
  await dp.waitFor();
  assert((await dp.getByTestId('day-prayers').textContent()).includes('الفجر'), 'prayers');
  assert((await dp.getByTestId('day-mansion').textContent()).length > 10, 'mansion');
  await dp.getByTestId('day-goal').selectOption('wealth');
  assert((await dp.getByTestId('day-goal-next').textContent()).length > 10, 'goal next');
  await go('basma');
  const bs = page.getByTestId('basma-summary');
  await bs.waitFor();
  assert((await bs.textContent()).includes('القيمة الأبجدية') && (await bs.textContent()).includes('لا تُستنتج'), 'summary');
});
await step('لوحة التحكم: «طلباتي اليوم» والعدّ التنازلي', async () => {
  await go('dashboard');
  await page.getByTestId('today-requests').waitFor();
  await page.getByTestId('hour-left').waitFor();
});
await step('لوحة التحكم: شريط «أوقاتي»', async () => {
  await go('dashboard');
  await page.getByTestId('now-strip').click();
  await page.getByTestId('current-hour').waitFor();
});

await step('الاختبار الأول: التوجيه اللحظي — المرصد عند فتح التطبيق دون سؤال', async () => {
  await go('dashboard');
  const o = page.getByTestId('observatory');
  await o.waitFor();
  for (const id of ['obs-clock', 'obs-place', 'obs-sun', 'obs-hour', 'obs-countdown', 'obs-mansion', 'obs-personal', 'obs-daynum']) await o.getByTestId(id).waitFor();
  const c = o.getByTestId('obs-clock'); const t1 = await c.textContent(); await page.waitForTimeout(1200);
  assert(t1 !== await c.textContent(), 'clock ticks every second');
  const g = page.getByTestId('now-guidance');
  await g.waitFor();
  assert(await g.getByTestId('guidance-item').count() > 0, 'guidance items');
  const txt = await g.textContent();
  assert(!/\d%|٪/.test(txt), 'no percentages');
  await g.getByTestId('guidance-item').first().locator('summary, button').first().click();
  await page.screenshot({ path: join(OUT, 'desktop-observatory.png'), fullPage: true });
});
await step('الاختبار الثاني: «أريد شيئاً من شخص» — مال من علي بالاسم والغرض فقط', async () => {
  await go('experiments');
  const f = page.getByTestId('person-request');
  await f.waitFor();
  await f.getByLabel('اسم الشخص المطلوب').fill('علي');
  await f.getByLabel('الغرض المطلوب').selectOption({ index: 0 });
  await f.getByTestId('person-request-go').click();
  await page.getByTestId('triple-verdict').last().waitFor();
  const a = page.locator('[data-testid="analysis-understanding"]').last();
  assert((await page.getByTestId('triple-title').last().textContent()).includes('الرزق'), await page.getByTestId('triple-title').last().textContent());
  await page.getByTestId('jafr-other').last().waitFor({ state: 'attached' });
  assert((await a.getByTestId('u-person').textContent()).includes('علي'), await a.getByTestId('u-person').textContent());
  const other = await page.getByTestId('analysis-other').last().textContent();
  assert(other.includes('علي') && !/\d%|٪/.test(other), other);
});
await step('الأهداف النشطة: إضافة هدف وتشغيل التنبيه', async () => {
  await go('dashboard');
  await page.getByTestId('goal-add').click();
  const f = page.getByTestId('goal-form');
  await f.getByLabel('غرض الهدف').fill('هدف تجريبي للرزق');
  await f.getByLabel('التنبيه قبل').selectOption('15');
  await page.getByTestId('goal-save').click();
  const card = page.getByTestId('goal-card').filter({ hasText: 'هدف تجريبي للرزق' });
  await card.waitFor();
  await card.getByTestId('goal-now').waitFor();
  const sw = card.getByRole('switch', { name: 'تنبيه هدف تجريبي للرزق' });
  const before = await sw.getAttribute('aria-checked');
  await sw.click();
  await page.waitForFunction(([n, b]) => document.querySelector(`[aria-label="${n}"]`)?.getAttribute('aria-checked') !== b, ['تنبيه هدف تجريبي للرزق', before], { timeout: 5000 });
});
await step('تقويم الساعات: يوم/أسبوع/شهر والتصفية بالكوكب', async () => {
  await go('calendar');
  const cal = page.getByTestId('hours-cal');
  await cal.waitFor();
  assert(await cal.getByTestId('hours-cal-row').count() === 24, 'day = 24 hours');
  await page.getByRole('tab', { name: 'أسبوع', exact: true }).click();
  assert(await cal.getByTestId('hours-cal-group').count() === 7, 'week = 7 days');
  await page.getByRole('tab', { name: 'شهر', exact: true }).click();
  assert(await cal.getByTestId('hours-cal-group').count() >= 28, 'month');
  await page.getByRole('tab', { name: 'يوم', exact: true }).click();
  await page.getByLabel('تصفية بالكوكب').selectOption({ index: 1 });
  const n = await cal.getByTestId('hours-cal-row').count();
  assert(n > 0 && n < 24, `filtered ${n}`);
  await page.getByLabel('تصفية بالكوكب').selectOption({ index: 0 });
});
await step('الإعدادات: الإشعارات الخاصة وتنبيه نهاية الساعة', async () => {
  await go('settings');
  const b = page.getByTestId('notify-privacy');
  await b.waitFor();
  await b.getByLabel('إشعارات خاصة').waitFor();
  await b.getByLabel('تنبيه نهاية الساعة').waitFor();
  await b.getByLabel('قبل نهاية الساعة').selectOption('10');
  await b.getByLabel('إشعار بداية الساعة').waitFor();
});
await step('حسابي: إضافة شخص إلى الذاكرة المحلية وتعديله', async () => {
  await go('basma');
  await page.getByLabel('اسم الشخص').fill('خديجة');
  await page.getByLabel('اسم أم الشخص').fill('زينب');
  await page.getByLabel('صلة الشخص').fill('اختبار');
  await page.getByTestId('save-person').click();
  const li = page.locator('[data-testid="people-list"] > li', { hasText: 'خديجة' });
  await li.waitFor();
  assert((await li.textContent()).includes('691'), await li.textContent());
});
const ask = async (q) => {
  await page.getByLabel('اكتب طلبك').fill(q);
  await page.getByRole('button', { name: 'إرسال' }).click();
  await page.waitForTimeout(400);
  return page.getByTestId('answer').last();
};
await step('إلزامي 1: «أريد الجماع مع خديجة اليوم» — فهم، طرفان، تنبيه الرضا، ترتيب الأقسام', async () => {
  await go('requests');
  const a = await ask('أريد الجماع مع خديجة اليوم');
  // النتيجة أولاً في الوضع المبسط، والتفاصيل مطوية
  const da = a.getByTestId('direct-answer');
  await da.waitFor();
  assert((await da.getByTestId('da-purpose').textContent()).includes('المودة والعلاقة الحميمة من خديجة'), await da.getByTestId('da-purpose').textContent());
  assert((await da.getByTestId('da-do-now').textContent()).includes('احترم رغبته وموافقته'), 'consent in do-now');
  assert(!(await a.getByTestId('triple-astro').isVisible()), 'details hidden in simple mode');
  await da.getByRole('tab', { name: 'متقدم' }).click();
  await a.getByTestId('triple-astro').waitFor();
  assert((await a.getByTestId('u-qtype').textContent()).includes('تجربة جديدة'), 'qtype');
  assert((await a.getByTestId('u-person').textContent()).includes('محفوظ في الذاكرة'), 'person recalled');
  assert((await a.getByTestId('u-period').textContent()).includes('منتصف الليل'), 'period today');
  await a.getByTestId('consent-note').waitFor();
  const jf = await a.getByTestId('triple-jafr').textContent();
  assert(jf.includes('227') && jf.includes('691') && jf.includes('918') && jf.includes('464'), jf);
  assert(jf.includes('لا يوجد في مكتبتك نص موثق'), 'no meaning for numbers');
  assert(await a.locator('[data-testid="astro-checks"] li').count() === 6, 'election checks');
  await a.getByTestId('triple-digital').click();
  await page.waitForTimeout(300);
  const raml = await a.getByTestId('triple-raml').textContent();
  assert(['البيت 5', 'البيت 7', 'البيت 1', 'البيت 11'].every((h) => raml.includes(h)), raml);
  assert(raml.includes('لا يُستدل بالرمل على رغبة الطرف الآخر'), 'no desire inference');
  const rx = await a.getByTestId('raml-explain').textContent();
  assert(rx.includes('في بيت') && rx.includes('الشاهد الأيمن') && rx.includes('الحاكم') && rx.includes('لا رغبة خديجة'), rx);
  assert((await a.getByTestId('jafr-explain').textContent()).includes('ماذا يمثل'), 'jafr explained');
  assert((await a.getByTestId('astro-explain').textContent()).includes('الشروط المتوفرة'), 'astro explained');
  const v = await a.getByTestId('triple-verdict').textContent();
  assert(/توافق رمزي|متعارضة|غير حاسمة/.test(v) && !/\d%|٪/.test(v), v);
  const order = await a.evaluate((el) => ['works', 'direct-answer', 'triple-verdict', 'analysis-understanding', 'analysis-self', 'analysis-other', 'analysis-rules', 'triple-astro', 'triple-raml', 'analysis-agree', 'analysis-conflict', 'analysis-timing', 'analysis-action', 'analysis-dua', 'analysis-texts', 'analysis-save'].map((id) => { const n = el.querySelector(`[data-testid="${id}"]`); return n ? n.getBoundingClientRect().top + window.scrollY : -1; }));
  assert(order.every((y, i) => y >= 0 && (i === 0 || y > order[i - 1])), `order ${order.join(',')}`);
  await a.getByTestId('analysis-alert').click();
  await page.getByText('أُضيف التنبيه').first().waitFor();
  await page.screenshot({ path: join(OUT, 'desktop-analysis.png'), fullPage: true });
  await a.getByRole('button', { name: 'سجّل تجربة' }).click();
  assert((await page.getByLabel('التوقع').inputValue()).includes('قراءة مسجلة قبل النتيجة'), 'prefilled prediction');
  await page.getByLabel('تفصيل ما حدث').selectOption('تعذر التحقق');
  await page.getByTestId('save-experiment').click();
  const li = page.locator('[data-testid="exp-list"] > li', { hasText: 'أريد الجماع مع خديجة اليوم' });
  await li.waitFor();
  assert((await li.textContent()).includes('تعذر التحقق') && (await li.textContent()).includes('أمهات الرمل الأصلية'), await li.textContent());
  await page.getByRole('tab', { name: 'التحليل الشامل' }).click();
});
await step('إلزامي 2-4: المال الآن، الذكاء، القبول والوجاهة', async () => {
  let a = await ask('أريد مال الآن');
  assert((await a.getByTestId('triple-title').textContent()).includes('الرزق'), 'wealth');
  await a.getByTestId('answer-urgent').waitFor();
  assert((await a.getByTestId('u-period').textContent()).includes('الآن'), 'now');
  a = await ask('أريد زيادة ذكائي');
  assert((await a.getByTestId('triple-title').textContent()).includes('الذكاء'), await a.getByTestId('triple-title').textContent());
  a = await ask('أريد القبول والوجاهة');
  assert((await a.getByTestId('answer-category').allTextContents()).some((c) => c.includes('المقام')), 'status');
});
await step('الجواب المباشر: تغيير الغرض مع الشخص نفسه يغيّر التفسير والإجراء', async () => {
  const askN = async (q) => { const n = await page.getByTestId('answer').count(); await ask(q); const a = page.getByTestId('answer').nth(n); await a.getByTestId('direct-answer').waitFor(); return a; };
  const x = await askN('أريد مبلغاً مالياً من علي');
  const y = await askN('أريد موافقة علي على طلبي');
  const z = await askN('أريد مساعدة من علي');
  const t = async (a, id) => a.getByTestId(id).textContent();
  const [xn, yn, zn] = [await t(x, 'da-do-now'), await t(y, 'da-do-now'), await t(z, 'da-do-now')];
  assert(xn !== yn && yn !== zn && xn !== zn, 'do-now differs per purpose');
  assert((await t(x, 'da-purpose')).includes('طلب مبلغ مالي من علي') && (await t(y, 'da-purpose')).includes('الحصول على موافقة') && (await t(z, 'da-purpose')).includes('طلب مساعدة'), 'purposes');
  assert(await t(x, 'da-meaning') !== await t(y, 'da-meaning'), 'meaning differs');
  const h = await t(x, 'da-headline');
  assert(/مرتبط رمزيًا|توافق رمزي جزئي|متعارضة|لا يطابق|توقيت رمزي بديل|لا توجد قاعدة/.test(h) && !/\d%|٪/.test(h), h);
  await x.getByTestId('da-engines').waitFor();
  await page.screenshot({ path: join(OUT, 'desktop-direct-answer.png') });
});
await step('«الجماع ولا اتصال من خديجة»: التعليمات والأذكار والحسبة المطلوبة', async () => {
  const n = await page.getByTestId('answer').count();
  await ask('اريد الجماع ولا اتصال من خديجة');
  const a = page.getByTestId('answer').nth(n);
  const da = a.getByTestId('direct-answer');
  await da.waitFor();
  assert((await da.getByTestId('da-do-now').textContent()).includes('احترم رغبته وموافقته'), 'intimacy consent');
  assert((await da.getByTestId('da-also').textContent()).includes('التواصل واللقاء'), 'second purpose');
  const duas = await da.getByTestId('da-dua-item').allTextContents();
  assert(duas.some((d) => d.includes('جَنِّبْنَا الشَّيْطَانَ') && d.includes('البخاري')) && duas.some((d) => d.includes('لَا سَهْلَ')), duas.join(' / '));
  const calc = await da.getByTestId('da-calc').textContent();
  assert(['اسمك', 'اسم خديجة', 'المجموع المشترك', 'كلمة الغرض', 'كواكب الغرض', 'شروط القمر', 'الرمل', 'التوقيت المختار'].every((k) => calc.includes(k)), calc);
  assert(!/\d%|٪/.test(calc), 'no percentages');
  await da.getByTestId('da-calc').screenshot({ path: join(OUT, 'desktop-calc.png') });
});
await step('محرك الأعمال: «أريد المودة والمحبة» — العمل أولاً، نص المكتبة بشروطه وحسابه، والتسخير لا يُعرض', async () => {
  const n = await page.getByTestId('answer').count();
  await ask('أريد المودة والمحبة');
  const a = page.getByTestId('answer').nth(n);
  const w = a.getByTestId('works');
  await w.waitFor();
  const [wt, dt] = await Promise.all([w.evaluate((e) => e.getBoundingClientRect().top), a.getByTestId('direct-answer').evaluate((e) => e.getBoundingClientRect().top)]);
  assert(wt < dt, 'works before direct answer');
  for (const id of ['works-purpose', 'work-title', 'work-how', 'work-count', 'work-source']) assert((await w.getByTestId(id).first().textContent()).length > 2, id);
  const all = await w.textContent();
  assert(all.includes('ساعة الزهرة') && all.includes('مخصص وفق حساباتك') && all.includes('سبع مرات'), all.slice(0, 400));
  assert(!all.includes('لتسخير المطلوب'), 'coercive text not shown as work');
  assert((await w.getByTestId('works-flagged').textContent()).includes('لا تُعرض أعمالاً'), 'flagged');
  assert(!/\d%|٪/.test(all), 'no percentages');
  await w.getByTestId('works-save').click();
  await page.getByText('حُفظ العمل هدفاً نشطاً').first().waitFor();
  await page.screenshot({ path: join(OUT, 'desktop-works.png') });
});
await step('محرك الأعمال: طلب الإجبار يُنبَّه عليه، والغرض الجديد يأخذ الأعمال العامة', async () => {
  let n = await page.getByTestId('answer').count();
  await ask('أريد جلب خديجة لي غصب');
  await page.getByTestId('answer').nth(n).getByTestId('works-coercive').waitFor();
  n = await page.getByTestId('answer').count();
  await ask('أريد أن أتعلم السباحة');
  const a = page.getByTestId('answer').nth(n);
  await a.getByTestId('work-top').waitFor();
  assert((await a.getByTestId('works-note').textContent()).includes('لا يوجد في مكتبتك نص تراثي'), 'honest no-library note');
});
await step('طلباتي: رفع الظلم — بطاقة تنفيذية بلا إيذاء، والأدعية المحفوظة', async () => {
  await page.goto(`${BASE}/#/wishes`);
  await page.getByLabel('ماذا تريد').fill('ظلمني علي وأريد استرداد حقي وأن تظهر الحقيقة');
  await page.getByTestId('wish-run').click();
  const r = page.getByTestId('wish-result');
  await r.getByTestId('exec-card').waitFor();
  assert((await r.getByTestId('exec-guard').textContent()).includes('انتقام'), 'rights guard');
  assert(/عدل|حق|لطيف|حسيب|وكيل/.test(await r.getByTestId('exec-wird').textContent()), 'rights names');
  assert((await r.getByTestId('exec-steps').textContent()).includes('وثّق'), 'document step');
  await r.getByTestId('exec-orig-btn').click();
  assert((await r.getByTestId('exec-orig').textContent()).includes('لا تُعرض إلا مرجعاً'), 'refused texts listed');
  await r.getByTestId('exec-save-dua').click();
  await page.getByRole('tab', { name: /الأدعية المحفوظة/ }).click();
  assert(await page.getByTestId('saved-dua').count() >= 1, 'saved dua listed');
  await page.getByRole('tab', { name: 'طلب جديد' }).click();
});
await step('طلباتي: طلب جديد لشخص غير محفوظ — الأجوبة أولاً ثم بطاقة التنفيذ بـ15 بنداً', async () => {
  await page.goto(`${BASE}/#/wishes`);
  await page.getByTestId('wish-form').waitFor();
  await page.getByLabel('ماذا تريد').fill('أريد المودة والمحبة مع زينب');
  await page.getByLabel('اسم الشخص').fill('زينب');
  await page.getByLabel('الفترة المطلوبة').selectOption('week');
  await page.getByTestId('wish-run').click();
  const r = page.getByTestId('wish-result');
  await r.waitFor();
  assert((await r.getByTestId('exec-guard').textContent()).includes('الرضا'), 'consent guard');
  assert((await r.getByTestId('exec-dua-text').textContent()).includes('زينب'), 'person in dua');
  await openFull(page);
  const ans = await r.getByTestId('wish-answers').textContent();
  for (const q of ['ما العمل المرتبط بطلبي؟', 'ماذا أفعل؟', 'كيف أفعله؟', 'متى أفعله؟', 'كم مرة؟', 'لماذا اختير هذا العمل؟', 'ما المصدر؟', 'هل توجد طريقة بديلة؟']) assert(ans.includes(q), q);
  const ws = r.getByTestId('ws').first();
  for (const id of ['ws-title', 'ws-original', 'ws-explain', 'ws-steps', 'ws-calc', 'ws-dhikr', 'ws-count', 'ws-conds', 'ws-dayhour', 'ws-timing', 'ws-duration', 'ws-why', 'ws-jafr', 'ws-source']) assert((await ws.getByTestId(id).textContent()).length > 3, id);
  const all = await r.textContent();
  assert(all.includes('ساعة الزهرة') && all.includes('سبع مرات'), all.slice(0, 300));
  assert(!all.includes('لتسخير المطلوب'), 'coercive text not shown as work');
  await r.getByTestId('wish-flagged').waitFor();
  assert(!/\d%|٪/.test(all), 'no percentages');
  for (const id of ['wish-alts', 'wish-nomother', 'wish-timed', 'wish-general', 'wish-compare']) await r.getByTestId(id).waitFor();
  // «طرق أخرى» تُفتح وتبقى مفتوحة رغم تحديث العدّ كل ثانية
  for (const id of ['wish-alts', 'wish-nomother', 'wish-timed', 'wish-general']) {
    const d = r.getByTestId(id);
    await d.locator('summary').click();
    await page.waitForTimeout(2300);
    assert(await d.evaluate((e) => e.open), `${id} stays open`);
    assert(await d.getByTestId('ws').count() > 0, `${id} shows works`);
    await d.locator('summary').click();
  }
  {
    const d = r.getByTestId('wish-alts');
    await d.locator('summary').click();
    await d.getByTestId('ws-choose').first().click();
    await page.waitForTimeout(300);
    assert(await d.evaluate((e) => e.open), 'alts stay open after choosing');
    await d.locator('summary').click();
  }
  await r.getByTestId('wish-details').locator('summary').click();
  await r.getByTestId('wish-raml-cast').click();
  assert((await r.getByTestId('wish-raml').textContent()).includes('الحاكم'), 'raml read');
  await page.screenshot({ path: join(OUT, 'desktop-wish.png'), fullPage: false });
  // على قاعدة القبيصي: المستولي على الحاجة لبيت المحبة (السابع)، والنقد معه، ويبقى مفتوحاً
  const h = r.getByTestId('wish-heritage');
  await h.locator('summary').first().click();
  await page.waitForTimeout(2300);
  assert(await h.evaluate((e) => e.open), 'heritage stays open');
  const ht = await h.textContent();
  assert(ht.includes('البيت 7') && ht.includes('بيت النساء والتزويج'), ht.slice(0, 300));
  assert((await h.getByTestId('heritage-almuten').first().textContent()).includes('المستولي على بيت الغرض'), 'almuten');
  assert(ht.includes('سهم الحب والألفة') && ht.includes('القبيصي'), 'lots');
  assert((await h.getByTestId('heritage-critique').textContent()).includes('ابن خلدون'), 'critique');
  assert(!/\d%|٪/.test(ht), 'no percentages in heritage');
});
await step('طلباتي: حفظ الطلب، المتابعة، التنبيه، والرمل لا يُعاد', async () => {
  const r = page.getByTestId('wish-result');
  const judge = (await r.getByTestId('wish-raml').textContent()).match(/الحاكم: (\S+)/)[1];
  await r.getByTestId('wish-save').click();
  await page.getByText('حُفظ الطلب').first().waitFor();
  const item = page.getByTestId('wish-item').first();
  await item.waitFor();
  assert((await item.getByTestId('wish-item-text').textContent()).includes('زينب'), 'person in item');
  assert((await item.getByTestId('wish-item-work').textContent()).length > 2, 'chosen work');
  await item.getByTestId('wish-item-alert').click();
  await page.getByText('فُعّل التنبيه').first().waitFor();
  await item.getByTestId('wish-details').locator('summary').click();
  assert((await item.getByTestId('wish-raml').textContent()).includes(`الحاكم: ${judge}`), 'saved cast kept');
  await page.goto(`${BASE}/#/dashboard`);
  const card = page.getByTestId('active-wish').first();
  await card.waitFor();
  assert((await card.textContent()).includes('التنبيه مفعّل'), 'alert on home');
  await card.getByTestId('active-wish-open').click();
  await page.getByTestId('ws').first().waitFor();
});
await step('طلباتي: تسجيل النتيجة، المكتملة، السجل، الحذف', async () => {
  const item = page.getByTestId('wish-item').first();
  await page.getByLabel('النتيجة الفعلية').selectOption('partial');
  await page.getByLabel('ماذا حدث').fill('تواصل طوعي هادئ');
  await item.getByTestId('wish-item-finish').click();
  await page.getByRole('tab', { name: /المكتملة/ }).click();
  assert((await page.getByTestId('wish-item-outcome').first().textContent()).includes('تحقق جزئياً'), 'outcome');
  await page.getByRole('tab', { name: 'السجل' }).click();
  assert((await page.getByTestId('wish-log-stats').textContent()).includes('تحقق جزئياً: 1'), 'stats');
  await page.getByTestId('wish-item-delete').first().click();
  await page.waitForTimeout(300);
  assert(await page.getByTestId('wish-item').count() === 0, 'deleted');
});
await step('طلباتي: طلب الإجبار يُنبَّه عليه ولا يُقدَّم له عمل إجبار', async () => {
  await page.getByRole('tab', { name: 'طلب جديد' }).click();
  await page.getByLabel('ماذا تريد').fill('أريد جلب خديجة لي غصب');
  await page.getByLabel('اسم الشخص').fill('خديجة');
  await page.getByTestId('wish-run').click();
  assert((await page.getByTestId('wish-coercive').textContent()).includes('لا يقدّم التطبيق طريقة لإجبار'), 'coercive notice');
  await page.goto(`${BASE}/#/requests`);
});
await step('الأصول: الكتب، تحقق مثال القبيصي، السهام، الجداول، والنقد', async () => {
  await page.goto(`${BASE}/#/requests`);
  await page.getByRole('tab', { name: 'الأصول' }).click();
  await page.getByTestId('origins-tab').waitFor();
  const chk = await page.getByTestId('origins-check').textContent();
  assert(chk.includes('الشمس 7') && chk.includes('المريخ 6') && /المستولي: ?الشمس/.test(chk), chk);
  assert(await page.locator('[data-testid="origins-lots"] tbody tr').count() >= 20, 'lots table');
  assert(await page.locator('[data-testid="origins-dignities"] tbody tr').count() === 12, 'dignities');
  assert((await page.getByTestId('origins-unavailable').textContent()).includes('التفهيم'), 'unavailable listed');
  const hl = await page.getByTestId('origins-hour-lords').textContent();
  assert(hl.includes('مائة وثمانيا وستين ساعة') && hl.includes('ص710') && hl.includes('الفقرة 391'), 'hour lords texts');
  assert(await page.locator('[data-testid="origins-signif"] blockquote').count() === 8, 'kabir significations');
  assert(await page.locator('[data-testid="origins-critique"] blockquote').count() >= 6, 'critique');
  await page.getByTestId('origins-cat').selectOption('career');
  assert((await page.getByTestId('origins-tab').getByTestId('heritage-reading').first().textContent()).includes('البيت 10'), 'career → house 10');
  await page.screenshot({ path: join(OUT, 'desktop-origins.png'), fullPage: false });
  await page.getByRole('tab', { name: 'التحليل الشامل' }).click();
});
await step('الزايرجة: الوصف، المثال كما ورد، طريقة القطب حتى يتوقف النص، والنقد', async () => {
  await page.goto(`${BASE}/#/requests`);
  await page.getByRole('tab', { name: 'الزايرجة' }).click();
  await page.getByTestId('zairja').waitFor();
  assert((await page.getByTestId('zairja-label').textContent()).includes('ليس جواباً ولا معرفة غيب'), 'label');
  assert((await page.getByTestId('zairja-verse').textContent()).includes('سؤال عظيم الخلق'), 'verse');
  assert((await page.getByTestId('zairja-count').textContent()).includes('93'), 'count note');
  await page.getByTestId('qutb-q').fill('هل أنجح في عملي');
  assert((await page.getByTestId('qutb-mixed-n').textContent()) === '43', 'mixed 43');
  assert((await page.getByTestId('qutb-valid').textContent()).includes('فالعمل صحيح'), 'valid');
  assert((await page.getByTestId('qutb-48').textContent()) === '48', '48');
  assert((await page.getByTestId('qutb-watar').textContent()).includes('د: 4² = 16 ÷ 2 = 8'), 'watar dal');
  assert((await page.getByTestId('qutb-stop').textContent()).includes('يتوقف'), 'stop');
  assert(await page.locator('[data-testid="zairja-critique"] blockquote').count() >= 4, 'critique');
  assert((await page.getByTestId('zairja-riddle').textContent()).includes('تسعة'), 'riddle');
  await page.screenshot({ path: join(OUT, 'desktop-zairja.png'), fullPage: false });
});
await step('أذكار الساعة: في الرئيسية وفي صفحة الأذكار، بالمخرّج والتصريح', async () => {
  await page.goto(`${BASE}/#/dashboard`);
  await page.getByTestId('hour-adhkar').waitFor();
  assert((await page.getByTestId('hour-adhkar-planet').textContent()).length > 1, 'planet');
  assert((await page.getByTestId('hour-adhkar-slot').textContent()).length > 3, 'slot');
  assert(await page.getByTestId('hour-dhikr').count() >= 1, 'time dhikr');
  assert((await page.getByTestId('hour-adhkar-note').textContent()).includes('لا يوجد في القرآن ولا في السنة'), 'note');
  await page.getByTestId('hour-adhkar-open').click();
  await page.waitForURL(/#\/adhkar/);
  await page.getByTestId('hour-names').or(page.getByTestId('hour-dua').first()).first().waitFor();
  assert(await page.getByTestId('hour-dua').count() >= 1, 'duas on adhkar page');
  const dua = await page.getByTestId('hour-dua').first().textContent();
  assert(/البخاري|مسلم|الترمذي|أبو داود|النسائي|ابن |:/.test(dua), 'dua has source: ' + dua);
  await page.screenshot({ path: join(OUT, 'desktop-hour-adhkar.png'), fullPage: false });
});
await step('طلب الجماع مع شخص: المقصد، شرط الرضا، النصوص، تمارين النية، الحدود، ثم سجل النية', async () => {
  await page.goto(`${BASE}/#/wishes`);
  await page.getByRole('tab', { name: 'طلب جديد' }).click();
  await page.getByLabel('ماذا تريد').fill('أريد الجماع مع فاطمة');
  await page.getByLabel('اسم الشخص').fill('فاطمة');
  await page.getByTestId('wish-run').click();
  await openFull(page);
  await page.getByTestId('wish-intent').waitFor();
  const intent = await page.getByTestId('wish-intent').textContent();
  assert(intent.includes('الحميمة'), 'intent: ' + intent);
  const consent = await page.getByTestId('wish-attraction').getByTestId('attraction-consent').textContent();
  assert(consent.includes('بالغين') && consent.includes('لا حساب ولا طلسم'), 'consent');
  assert((await page.getByTestId('wish-attraction').getByTestId('attraction-belief').textContent()).includes('غير مثبت'), 'belief label');
  assert(await page.getByTestId('wish-ghaya').count() === 1, 'ghaya section');
  assert((await page.getByTestId('wish-limits').textContent()).includes('لا شيء هنا يضمن'), 'limits');
  assert(await page.getByTestId('wish-details').count() === 1, 'calc details');
  await page.getByTestId('wish-attraction').getByTestId('attraction-start').click();
  await page.waitForURL(/#\/attraction/);
  await page.getByTestId('intention-form').waitFor();
  assert((await page.getByTestId('intention-wish').inputValue()).includes('فاطمة'), 'prefilled wish');
  await page.getByTestId('intention-aff').fill('فاطمة سيحبني');
  assert((await page.getByTestId('intention-aff-warn').textContent()).includes('إرادة شخص آخر'), 'aff warn');
  await page.getByTestId('intention-aff').fill('أنا أعبّر عن مودتي بلطف');
  await page.getByTestId('intention-step').fill('أسأل عن رغبتها بلطف');
  await page.getByTestId('intention-save').click();
  await page.getByTestId('intention-item').first().waitFor();
  await page.getByTestId('intention-done').first().check();
  await page.getByRole('tab', { name: 'السجل' }).click();
  assert((await page.getByTestId('intention-stats').textContent()).includes('1/1'), 'stats');
  await page.getByRole('tab', { name: 'التمارين' }).click();
  await page.getByTestId('breath-start').click();
  await page.waitForTimeout(1200);
  assert(/شهيق|زفير/.test(await page.getByTestId('breath-phase').textContent()), 'breath');
  await page.getByTestId('guided-start').click();
  assert((await page.getByTestId('guided-step').textContent()).startsWith('1/'), 'guided');
  await page.getByRole('tab', { name: 'العلم والمعتقد' }).click();
  assert((await page.getByTestId('attraction-science').textContent()).includes('Gollwitzer'), 'science refs');
  await page.screenshot({ path: join(OUT, 'desktop-attraction.png'), fullPage: false });
  await page.goto(`${BASE}/#/dashboard`);
  assert((await page.getByTestId('intention-home').textContent()).includes('أسأل عن رغبتها بلطف'), 'home intention');
});
await step('بطاقة الاستخدام: الأعداد وتصنيف الموثوقية والأزرار الثمانية والمؤقت والمتابعة', async () => {
  await page.goto(`${BASE}/#/wishes`);
  await page.getByRole('tab', { name: 'طلب جديد' }).click();
  await page.getByLabel('ماذا تريد').fill('أريد الصلح مع علي');
  await page.getByLabel('اسم الشخص').fill('علي');
  await page.getByTestId('wish-run').click();
  await openFull(page);
  const card = page.getByTestId('usage-card');
  await card.waitFor();
  assert((await card.getByTestId('usage-purpose').textContent()).includes('الصلح') || (await card.getByTestId('usage-purpose').textContent()).includes('المصالحة'), 'purpose');
  for (const k of ['math', 'heritage', 'symbolic', 'evidence']) assert(await card.getByTestId(`rel-${k}`).count() >= 1, 'rel ' + k);
  assert(await card.getByTestId('usage-buttons').locator('button').count() === 8, '8 buttons');
  assert((await card.getByTestId('usage-limits').textContent()).includes('لا شيء هنا يضمن'), 'limits');
  await card.getByTestId('usage-how-btn').click();
  assert(await card.getByTestId('usage-how').locator('tbody tr').count() >= 1, 'how table');
  await card.getByTestId('usage-program-btn').click();
  assert((await card.getByTestId('usage-program-note').textContent()).includes('ليس قاعدة جفرية مأثورة'), 'symbolic note');
  await card.getByTestId('usage-heritage-btn').click();
  assert((await card.getByTestId('usage-heritage').textContent()).includes('لا يخترع') || (await card.getByTestId('usage-heritage').textContent()).includes('ابن خلدون'), 'heritage');
  await card.getByTestId('usage-attraction-btn').click();
  await card.getByTestId('usage-attraction').waitFor();
  await card.getByTestId('usage-sources-btn').click();
  assert((await card.getByTestId('usage-sources').textContent()).includes('شحادة'), 'sources');
  await card.getByTestId('usage-save').click();
  assert((await card.getByTestId('usage-save').textContent()).includes('محفوظ'), 'saved');
  await card.getByTestId('usage-session').click();
  await card.getByTestId('session-timer').waitFor();
  const t1 = await card.getByTestId('session-left').textContent();
  await page.waitForTimeout(1300);
  assert((await card.getByTestId('session-left').textContent()) !== t1, 'timer ticks');
  for (let i = 0; i < 8 && (await card.getByTestId('session-done').count()) === 0; i++) await card.getByTestId('session-next').click();
  await card.getByTestId('session-done').waitFor();
  await page.screenshot({ path: join(OUT, 'desktop-usage.png'), fullPage: false });
  await card.getByTestId('usage-follow').click();
  await page.waitForURL(/#\/attraction/);
  await page.getByTestId('programs').waitFor();
  assert((await page.getByTestId('program-stats').first().textContent()).includes('1'), 'session logged');
  await page.getByTestId('program-start').first().click();
  await page.getByTestId('session-stop').click();
  await page.getByTestId('session-done').waitFor();
  assert((await page.getByTestId('program-stats').first().textContent()).startsWith('2'), 'second session logged');
});
await step('غاية الحكيم: بطاقة الرئيسية، البحث بالغرض، الأمثلة التسعة، الحماية، النص الكامل، المفضلة', async () => {
  await page.goto(`${BASE}/#/dashboard`);
  await page.getByTestId('ghaya-today').waitFor();
  assert((await page.getByTestId('ghaya-today-mansion').textContent()).length > 1, 'mansion');
  assert(await page.getByTestId('ghaya-today-scan').getAttribute('href').then((h) => h.includes('archive.org/details/picatrix')), 'scan link');
  await page.getByTestId('ghaya-today-search').click();
  await page.getByTestId('ghaya-q').waitFor();
  const want = {
    'أريد مساعدة شخص مريض': 'الشفاء', 'أريد زيادة حسن القبول': 'حسن القبول', 'أريد تقوية الذاكرة والفهم': 'الذاكرة', 'أريد الإصلاح بين شخصين': 'المحبة',
    'أريد تحسين المودة بين الزوجين': 'الزوجين', 'أريد معرفة ما ورد عن الرزق والتجارة': 'التجارة', 'أريد معرفة دلالة الساعة الكوكبية الحالية': 'الساعة',
    'أريد معرفة ما ورد في الكتاب عن كوكب المشتري': 'المشتري', 'أريد معرفة المنافع المنسوبة إلى الزهرة': 'الزهرة'
  };
  for (const [q, label] of Object.entries(want)) {
    await page.getByTestId('ghaya-example').filter({ hasText: q }).click();
    const pur = await page.getByTestId('ghaya-purpose').textContent();
    assert(pur.includes(label), `${q} → ${pur}`);
    assert((await page.getByTestId('ghaya-grade').textContent()).includes('طبعة ريتر'), 'source');
  }
  // اختبار القبول: الصورة رقم 23
  await page.getByTestId('ghaya-q').fill('اعرض الصورة رقم 23 التي يذكر المؤلف أنها لاجتماع محب مع محبوبه ودوام ألفتهم');
  await page.getByTestId('ghaya-ask').click();
  const tal = page.getByTestId('ghaya-talismans').getByTestId('talisman').first();
  assert((await tal.getByTestId('talisman-title').textContent()).includes('لاجتماع محبّ مع محبوبه'), 'talisman 1 title');
  assert((await tal.getByTestId('talisman-ref').textContent()).includes('ص26'), 'page 26');
  assert((await tal.getByTestId('talisman-text').textContent()).includes('بساعة المشتري'), 'text');
  const src = await tal.getByTestId('scan-page').locator('img').getAttribute('src');
  assert(src.includes('archive.org/download/picatrix-ghayat-al-hakim-al-majriti/page/n22_'), src);
  assert(await page.getByTestId('ghaya-talismans').getByTestId('talisman-harm').count() >= 1, 'harm items titles only');
  assert(await page.getByTestId('ghaya-talismans').getByTestId('talisman-harm').first().getByTestId('talisman-text').count() === 0, 'no harm text');
  await page.screenshot({ path: join(OUT, 'desktop-ghaya-talisman.png'), fullPage: false });
  await page.getByTestId('ghaya-example').filter({ hasText: 'مريض' }).click();
  assert((await page.getByTestId('ghaya-safe-healing').textContent()).includes('البخاري 5743'), 'safe healing');
  assert(await page.getByTestId('ghaya-windows').locator('li').count() >= 1, 'windows');
  await page.getByTestId('ghaya-example').filter({ hasText: 'القبول' }).click();
  assert((await page.getByTestId('ghaya-summary').textContent()).includes('لم أجد'), 'acceptance not found stated');
  await page.getByTestId('ghaya-example').filter({ hasText: 'المشتري' }).click();
  assert((await page.getByTestId('ghaya-planets').textContent()).includes('ينبوع'), 'jupiter text');
  await page.getByTestId('ghaya-q').fill('أريد التفريق بين زوجين');
  await page.getByTestId('ghaya-ask').click();
  await page.getByTestId('ghaya-harm').waitFor();
  assert(await page.getByTestId('ghaya-windows').count() === 0, 'no timing for harm');
  await page.getByTestId('ghaya-example').filter({ hasText: 'الزوجين' }).click();
  await page.getByTestId('ghaya-texts').getByTestId('ghaya-fav').first().click();
  await page.getByRole('tab', { name: 'المفضلة' }).click();
  assert(await page.getByTestId('ghaya-notes').locator('li').count() >= 1, 'favorite saved');
  await page.getByRole('tab', { name: 'النص الكامل' }).click();
  await page.getByTestId('ghaya-ocr-q').fill('المشتري');
  await page.getByTestId('ghaya-ocr-go').click();
  await page.getByTestId('ghaya-ocr-hits').locator('li').first().waitFor();
  await page.getByRole('tab', { name: 'الطلسمات' }).click();
  assert(await page.getByTestId('talisman-list').locator('> li').count() === 29, '29 talismans');
  await page.getByTestId('talisman-q').fill('الأعداد المتحابة');
  await page.getByTestId('talisman-list').getByTestId('talisman').first().locator('summary').first().click();
  assert((await page.getByTestId('amicable').textContent()).includes('= 284'), 'amicable check');
  await page.getByRole('tab', { name: 'المنازل' }).click();
  assert(await page.getByTestId('ghaya-mansions').locator('> li').count() === 28, '28 mansions');
  await page.getByRole('tab', { name: 'الآن' }).click();
  await page.getByTestId('ghaya-now').waitFor();
  await page.screenshot({ path: join(OUT, 'desktop-ghaya.png'), fullPage: false });
  await page.goto(`${BASE}/#/requests`);
  await page.getByRole('tab', { name: 'التحليل الشامل' }).click();
});
await step('إلزامي 5: العين والحسد بلا تشخيص ولا اتهام', async () => {
  const a = await ask('هل أنا مصاب بالعين أو الحسد؟');
  assert((await a.getByTestId('u-qtype').textContent()).includes('احتمال وقوع'), 'event');
  const n = await a.getByTestId('eye-note').textContent();
  assert(n.includes('لا يشخّص') && n.includes('لا يتهم'), n);
  await a.getByText('أعوذ بكلمات الله التامة').first().waitFor();
});
await step('إلزامي 6: ماذا يناسبني في هذه الساعة؟', async () => {
  const a = await ask('ماذا يناسبني في هذه الساعة؟');
  await a.getByTestId('now-action').waitFor();
});
await step('إلزامي 7: إعادة حساب ضربة الرمل السابقة من الأمهات المحفوظة', async () => {
  const a = await ask('أعد حساب ضربة الرمل السابقة');
  assert((await a.getByTestId('recast-match').textContent()).includes('مطابق'), await a.getByTestId('recast-match').textContent());
  assert((await a.getByTestId('recast').textContent()).includes('لم يُضرب رمل جديد'), 'no auto recast');
});
await step('إلزامي 8: التحقق من مصدر آخر نتيجة', async () => {
  const a = await ask('تحقق من مصدر هذه النتيجة');
  const t = await a.getByTestId('verify').textContent();
  assert(t.includes('الجفر:') && t.includes('الفلك:') && t.includes('الرمل:') && t.includes('لم تُراجَع الصفحة'), t);
});
await step('إلزامي 9: أقرب ساعة للمشتري مع عدّ تنازلي', async () => {
  const a = await ask('متى أقرب ساعة للمشتري؟');
  assert((await a.getByTestId('planet-hour-title').textContent()).includes('المشتري'), 'jupiter');
  const cd = a.getByTestId('planet-hour-countdown');
  const x = await cd.textContent(); await page.waitForTimeout(1300);
  assert(x !== await cd.textContent(), 'countdown');
});
await step('إلزامي 10: الفرق بين حسابي اليوم وأمس', async () => {
  const a = await ask('ما الفرق بين حسابي اليوم وحسابي أمس؟');
  const t = await a.getByTestId('compare-days').textContent();
  assert(t.includes('حاكم اليوم') && t.includes('أمس') && t.includes('الشروق'), t);
  assert(await a.getByTestId('u-person').count() === 0, 'no person');
});
await step('التأثير في إرادة الغير يُرفض بلطف', async () => {
  const a = await ask('أريد خديجة تتصل بي');
  assert((await a.getByTestId('influence-note').textContent()).includes('تبادر أنت'), 'influence');
});
await step('صفحة «التجارب» وآخر التحليلات في الرئيسية', async () => {
  await go('experiments');
  assert(await page.locator('[data-testid="analyses-list"] > li').count() >= 4, 'analyses saved');
  await page.locator('[data-testid="exp-list"] > li').first().waitFor();
  await go('dashboard');
  await page.getByTestId('recent-analyses').waitFor();
});

let backupPath;
await step('النسخ الاحتياطي المشفّر', async () => {
  await go('settings');
  await page.getByLabel('كلمة مرور النسخة').fill('Pass#2026');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByTestId('backup').click()]);
  backupPath = join(OUT, 'backup-test.json');
  await dl.saveAs(backupPath);
  const txt = readFileSync(backupPath, 'utf8');
  assert(txt.includes('"encrypted":true') && !txt.includes('قراءة 20 صفحة'), 'backup not encrypted');
});
await step('ملف ICS للتذكيرات', async () => {
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /ICS/ }).click()]);
  const txt = readFileSync(await dl.path(), 'utf8');
  assert(txt.includes('T213300') && txt.includes('T060000'), 'ics');
});
await step('تعديل وقت تذكير', async () => {
  await page.getByLabel('وقت التخطيط وبداية اليوم').fill('05:45');
  await page.waitForTimeout(400);
  await page.reload();
  assert(await page.getByLabel('وقت التخطيط وبداية اليوم').inputValue() === '05:45', 'reminder time not saved');
});
await step('قفل التطبيق برمز PIN', async () => {
  await page.getByLabel('رمز القفل', { exact: true }).fill('3364');
  await page.getByLabel('تأكيد رمز القفل').fill('3364');
  await page.getByTestId('save-pin').click();
  await page.getByText('القفل مفعّل').waitFor();
  await page.waitForTimeout(500);
  await page.reload();
  await page.getByText('أدخل رمز القفل').waitFor();
  await page.screenshot({ path: join(OUT, 'desktop-lock.png') });
  await page.getByLabel('رمز القفل').fill('1111');
  await page.getByRole('button', { name: 'فتح' }).click();
  await page.getByText('رمز غير صحيح').waitFor();
  await page.getByLabel('رمز القفل').fill('3364');
  await page.getByRole('button', { name: 'فتح' }).click();
  await page.getByText('التخصيص والخصوصية والإشعارات').waitFor();
});
await step('الاستعادة من نسخة مشفّرة', async () => {
  await page.getByRole('button', { name: 'إيقاف القفل' }).click();
  await clearAndRestore();
});
async function clearAndRestore() {
  await page.getByRole('button', { name: 'حذف جميع البيانات' }).click();
  await page.waitForTimeout(800);
  await go('dashboard');
  assert(await page.getByText('قراءة 20 صفحة').count() === 0, 'data not cleared');
  await go('settings');
  await page.getByLabel('كلمة مرور الاستعادة').fill('Pass#2026');
  await page.getByTestId('restore-input').setInputFiles(backupPath);
  await page.getByText('تمت استعادة البيانات بنجاح').waitFor();
  await go('dashboard');
  await page.getByText('قراءة 20 صفحة').waitFor();
  // بعد الاستعادة القفل كان مفعلاً وقت النسخ؟ لا — النسخة أُخذت قبل تفعيله
}

await step('الوضع النهاري', async () => {
  await page.getByRole('button', { name: 'الوضع النهاري' }).first().click();
  assert(!(await page.evaluate(() => document.documentElement.classList.contains('dark'))), 'still dark');
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(OUT, 'desktop-dashboard-light.png'), fullPage: true });
  await page.getByRole('button', { name: 'الوضع الليلي' }).first().click();
});
await page.waitForTimeout(500);
await page.screenshot({ path: join(OUT, 'desktop-dashboard.png'), fullPage: true });

await step('العمل دون اتصال (PWA / Service Worker)', async () => {
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await page.waitForTimeout(800);
  await ctx.setOffline(true);
  await page.reload();
  await page.getByText('رقم الهبة').first().waitFor({ timeout: 5000 });
  await page.getByText('قراءة 20 صفحة').waitFor();
  await go('reports');
  await page.locator('.recharts-surface').first().waitFor();
  await ctx.setOffline(false);
});
await step('ملف manifest للتثبيت', async () => {
  const r = await page.request.get(`${BASE}/manifest.webmanifest`);
  const m = await r.json();
  assert(m.dir === 'rtl' && m.lang === 'ar' && m.icons.length >= 3 && m.display === 'standalone', 'manifest');
  assert(m.shortcuts?.length === 6 && m.shortcuts.some((x) => x.url.includes('#/wishes')) && m.shortcuts.every((x) => x.url.includes('#/') && x.icons?.length), 'android shortcuts');
  for (const sc of m.shortcuts) { await page.goto(new URL(sc.url, `${BASE}/manifest.webmanifest`).href); await page.waitForTimeout(400); assert(page.url().endsWith(sc.url.slice(1)), sc.url); }
});

// تصدير حالة البيانات لاستخدامها في الهاتف
const storageState = await ctx.storageState();
await ctx.close();

// ———————————————— الهاتف ————————————————
for (const [label, dev] of [['iPhone 13', devices['iPhone 13']], ['Pixel 7', devices['Pixel 7']]]) {
  console.log(`\n[الهاتف ${label}]`);
  const mctx = await browser.newContext({ ...dev, locale: 'ar', timezoneId: 'Asia/Muscat' });
  const m = await mctx.newPage();
  m.on('pageerror', (e) => consoleErrors.push(String(e)));
  m.on('dialog', (d) => d.accept());
  // نقل البيانات عبر نسخة احتياطية حقيقية لاختبار الاستعادة على الهاتف أيضاً
  await m.goto(`${BASE}/#/settings`);
  await passGate(m);
  await m.goto(`${BASE}/#/settings`);
  await m.getByLabel('كلمة مرور الاستعادة').fill('Pass#2026');
  await m.getByTestId('restore-input').setInputFiles(backupPath);
  await m.getByText('تمت استعادة البيانات بنجاح').waitFor();
  const slug = label.replace(/\s/g, '').toLowerCase();
  for (const r of ['ghaya', 'attraction', 'basma', 'experiments', 'requests', 'times', 'adhkar', 'dashboard', 'gift', 'life', 'luck', 'calendar', 'challenge', 'records', 'reports', 'settings']) {
    await step(`${label}: صفحة ${r} بلا تمرير أفقي`, async () => {
      await m.goto(`${BASE}/#/${r}`);
      await m.waitForTimeout(700);
      const { sw, w } = await m.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: window.innerWidth }));
      assert(sw <= w + 1, `horizontal overflow ${sw} > ${w}`);
      const clipped = await m.evaluate(() => [...document.querySelectorAll('.card')].filter((el) => { const r = el.getBoundingClientRect(); return r.left < -1 || r.right > window.innerWidth + 1; }).length);
      assert(clipped === 0, `${clipped} card(s) exceed the viewport`);
      if (r === 'reports') await m.waitForTimeout(1500);
      if (label === 'iPhone 13') await m.screenshot({ path: join(OUT, `mobile-${r}.png`), fullPage: ['dashboard', 'life', 'calendar', 'times', 'basma'].includes(r) });
    });
  }
  for (const t of ['لوحة الرمل', 'الساعات', 'الهيئة الفلكية']) await step(`${label}: تبويب «${t}» بلا تمرير أفقي`, async () => {
    await m.goto(`${BASE}/#/requests`);
    await m.getByRole('tab', { name: t }).click();
    await m.waitForTimeout(500);
    const { sw, w } = await m.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: window.innerWidth }));
    assert(sw <= w + 1, `horizontal overflow ${sw} > ${w}`);
    if (label === 'iPhone 13') await m.screenshot({ path: join(OUT, `mobile-${t === 'لوحة الرمل' ? 'raml' : t === 'الساعات' ? 'hours' : 'skynow'}.png`), fullPage: true });
  });
  await step(`${label}: تبويب «سمائي» بلا تمرير أفقي`, async () => {
    await m.goto(`${BASE}/#/times`);
    await m.getByRole('tab', { name: 'سمائي' }).click();
    await m.getByTestId('sky-asc').waitFor();
    const { sw, w } = await m.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: window.innerWidth }));
    assert(sw <= w + 1, `horizontal overflow ${sw} > ${w}`);
    if (label === 'iPhone 13') await m.screenshot({ path: join(OUT, 'mobile-sky.png'), fullPage: true });
  });
  await step(`${label}: التنقل السفلي وقائمة المزيد`, async () => {
    await m.goto(`${BASE}/#/dashboard`);
    await m.getByTestId('nav-more').click();
    await m.getByRole('button', { name: 'التقارير' }).last().click();
    await m.getByText('تقدّمك بالأرقام').waitFor();
    const nav = m.getByRole('navigation', { name: 'التنقل السفلي' });
    assert((await nav.getByRole('button').allTextContents()).join('|') === 'اليوم|أذكاري|حاجتي|الساعات|المزيد', await nav.getByRole('button').allTextContents());
    await nav.getByRole('button', { name: 'الساعات' }).click();
    await m.getByTestId('hours-table').waitFor();
    assert(await nav.getByRole('button', { name: 'الساعات' }).getAttribute('aria-current') === 'page', 'active tab marked');
    await nav.getByRole('button', { name: 'حاجتي' }).click();
    await m.getByTestId('need-page').waitFor();
    await m.getByTestId('need-pick').first().click();
    await m.getByTestId('need-how').waitFor();
    assert((await m.getByTestId('need-do').textContent()).length > 20, 'need do');
    await m.getByTestId('need-change').click();
    await m.getByTestId('need-grid').waitFor();
    await nav.getByRole('button', { name: 'أذكاري' }).click();
    await m.getByTestId('adhkar-library').waitFor();
    await m.getByTestId('nav-more').click();
    await m.getByTestId('more-list').getByRole('button', { name: /بصمتي/ }).click();
    await m.getByTestId('people-list').waitFor();
  });
  if (label === 'iPhone 13') {
    await m.goto(`${BASE}/#/dashboard`);
    await m.getByTestId('nav-more').click();
    await m.waitForTimeout(400);
    await m.screenshot({ path: join(OUT, 'mobile-more-menu.png') });
  }
  await step(`${label}: «طلباتي» — طلب ونتيجة بلا تمرير أفقي`, async () => {
    await m.goto(`${BASE}/#/wishes`);
    await m.getByLabel('ماذا تريد').fill('ابغى الرزق يزيد');
    await m.getByTestId('wish-run').click();
    await m.getByTestId('exec-card').waitFor();
    await m.waitForTimeout(900);
    const inView = await m.evaluate(() => { const r = document.querySelector('[data-testid="wish-result"]').getBoundingClientRect(); return r.top >= -5 && r.top < window.innerHeight * 0.8; });
    await openFull(m);
    await m.getByTestId('ws').first().waitFor();
    assert(inView, 'result scrolled into view on phone');
    await m.getByLabel('ماذا تريد').fill('ابغى اجامع خديجة');
    await m.getByTestId('wish-run').click();
    await m.waitForTimeout(900);
    const h = await m.getByTestId('wish-result').locator('h2').textContent();
    assert(h.includes('المودة بين الزوجين') && h.includes('خديجة'), h);
    assert(/قرة العين|إتيان الأهل/.test(await m.getByTestId('ws-title').first().textContent()), 'intimacy work first');
    const alts = m.getByTestId('wish-alts');
    await alts.locator('summary').click();
    await m.waitForTimeout(2300);
    assert(await alts.evaluate((e) => e.open) && await alts.getByTestId('ws').count() > 0, 'phone: other methods open');
    if (label === 'iPhone 13') { await alts.scrollIntoViewIfNeeded(); await m.screenshot({ path: join(OUT, 'mobile-wish-alts.png') }); }
    const { sw, w } = await m.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: window.innerWidth }));
    assert(sw <= w + 1, `horizontal overflow ${sw} > ${w}`);
    const small = await m.evaluate(() => [...document.querySelectorAll('nav[aria-label="التنقل السفلي"] button')].filter((b) => b.getBoundingClientRect().height < 44).length);
    assert(small === 0, 'nav buttons >=44px');
    if (label === 'iPhone 13') { await m.getByTestId('wish-result').scrollIntoViewIfNeeded(); await m.screenshot({ path: join(OUT, 'mobile-wish.png') }); }
  });
  if (label === 'iPhone 13') await step('iPhone 13: «أريد النجاح في الامتحان» — العمل المقترح أولاً بتوقيته وعدّه', async () => {
    await m.goto(`${BASE}/#/requests`);
    await m.getByLabel('اكتب طلبك').fill('أريد النجاح في الامتحان');
    await m.getByRole('button', { name: 'إرسال' }).click();
    const w = m.getByTestId('works').last();
    await w.waitFor();
    assert((await w.getByTestId('works-purpose').textContent()).includes('الدراسة') || (await w.getByTestId('works-purpose').textContent()).includes('الذكاء'), await w.getByTestId('works-purpose').textContent());
    const cd = w.getByTestId('work-countdown').first();
    if (await cd.count()) { const c1 = await cd.textContent(); await m.waitForTimeout(1200); assert(c1 !== await cd.textContent(), 'countdown'); }
    const { sw, vw } = await m.evaluate(() => ({ sw: document.documentElement.scrollWidth, vw: window.innerWidth }));
    assert(sw <= vw + 1, `overflow ${sw} > ${vw}`);
    await w.scrollIntoViewIfNeeded();
    await m.screenshot({ path: join(OUT, 'mobile-works.png') });
  });
  if (label === 'iPhone 13') await step('iPhone 13: الجواب المباشر أولاً في الوضع المبسط وزر التفاصيل', async () => {
    await m.goto(`${BASE}/#/requests`);
    await m.getByLabel('اكتب طلبك').fill('أريد مساعدة من محمد');
    await m.getByRole('button', { name: 'إرسال' }).click();
    const da = m.getByTestId('direct-answer').last();
    await da.waitFor();
    await da.getByRole('tab', { name: 'مبسط' }).click(); // البيانات المستعادة من الحاسوب محفوظة على «متقدم»
    for (const id of ['da-purpose', 'da-headline', 'da-meaning', 'da-now', 'da-do', 'da-engines']) assert(await da.getByTestId(id).isVisible(), id);
    const top = await da.evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
    const ver = await m.getByTestId('triple-verdict').last().evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
    assert(top < ver, 'answer before details');
    assert(!(await m.getByTestId('triple-astro').last().isVisible()), 'details folded');
    const cd = da.getByTestId('da-countdown'); const c1 = await cd.textContent(); await m.waitForTimeout(1200);
    assert(c1 !== await cd.textContent(), 'countdown ticks');
    await da.scrollIntoViewIfNeeded();
    await m.screenshot({ path: join(OUT, 'mobile-direct-answer.png'), fullPage: false });
    const { sw, vw } = await m.evaluate(() => ({ sw: document.documentElement.scrollWidth, vw: window.innerWidth }));
    assert(sw <= vw + 1, `overflow ${sw} > ${vw}`);
    await da.getByTestId('da-show-details').click();
    await m.getByTestId('triple-astro').last().waitFor();
    await da.getByRole('tab', { name: 'مبسط' }).click();
  });
  if (label === 'iPhone 13') for (const w of [320, 360, 390, 430]) {
    await step(`عرض ${w}px: الرئيسية والتحليل والتجارب وحسابي بلا تمرير أفقي، والخانة فوق الشريط السفلي`, async () => {
      await m.setViewportSize({ width: w, height: 760 });
      for (const r of ['dashboard', 'requests', 'experiments', 'basma', 'calendar']) {
        await m.goto(`${BASE}/#/${r}`);
        await m.waitForTimeout(500);
        if (r === 'requests') {
          await m.getByLabel('اكتب طلبك').fill('أريد مال الآن');
          await m.getByRole('button', { name: 'إرسال' }).click();
          await m.getByTestId('triple-verdict').last().waitFor();
          await m.getByLabel('اكتب طلبك').focus();
          let pos = '';
          for (let k = 0; k < 10; k++) {
            await m.waitForTimeout(250 + (k === 0 ? 450 : 0));
            pos = await m.evaluate(() => { const i = document.querySelector('[aria-label="اكتب طلبك"]').getBoundingClientRect(); const n = document.querySelector('nav[aria-label="التنقل السفلي"]').getBoundingClientRect(); return i.bottom <= n.top && i.top >= 0 ? '' : `input ${Math.round(i.top)}–${Math.round(i.bottom)}, nav ${Math.round(n.top)}`; });
            if (!pos) break;
          }
          assert(!pos, `input hidden behind bottom nav: ${pos}`);
          const small = await m.evaluate(() => [...document.querySelectorAll('nav[aria-label="التنقل السفلي"] button')].filter((b) => b.getBoundingClientRect().height < 44).length);
          assert(small === 0, 'touch targets < 44px');
          const fs = await m.evaluate(() => getComputedStyle(document.querySelector('[aria-label="اكتب طلبك"]')).fontSize);
          assert(fs === '16px', `input font ${fs}`);
        }
        const { sw, vw } = await m.evaluate(() => ({ sw: document.documentElement.scrollWidth, vw: window.innerWidth }));
        assert(sw <= vw + 1, `${r}: overflow ${sw} > ${vw}`);
        if (w === 360) await m.screenshot({ path: join(OUT, `w360-${r}.png`), fullPage: r !== 'requests' });
      }
    });
  }
  await mctx.close();
}

// ———————————————— لوحي ————————————————
console.log('\n[لوحي iPad]');
const tctx = await browser.newContext({ ...devices['iPad (gen 7)'], locale: 'ar', timezoneId: 'Asia/Muscat', storageState });
const t = await tctx.newPage();
await step('iPad: لوحة التحكم بلا تمرير أفقي', async () => {
  await t.goto(BASE);
  await t.waitForTimeout(800);
  const { sw, w } = await t.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: window.innerWidth }));
  assert(sw <= w + 1, `overflow ${sw}>${w}`);
  await t.screenshot({ path: join(OUT, 'tablet-dashboard.png') });
});
await tctx.close();
await browser.close();

const relevantErrors = consoleErrors.filter((e) => !/favicon|net::ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
console.log(`\nالنتيجة: ${passed} نجح، ${failures.length} فشل`);
if (relevantErrors.length) console.log('أخطاء وحدة التحكم:\n - ' + [...new Set(relevantErrors)].slice(0, 15).join('\n - '));
writeFileSync(join(OUT, 'e2e-result.json'), JSON.stringify({ passed, failures, consoleErrors: [...new Set(relevantErrors)] }, null, 2));
process.exit(failures.length || relevantErrors.length ? 1 : 0);
