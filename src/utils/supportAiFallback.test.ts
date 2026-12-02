import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildIdleCheckInPrompt,
  buildInstantSupportAiReply,
  clearSupportAiCache,
  getSupportAiCacheSize,
} from './supportAiFallback';

test('buildInstantSupportAiReply categorizes wallet, birthdate privacy, archive, and escalates specialist requests cleanly', () => {
  clearSupportAiCache();
  const wallet = buildInstantSupportAiReply('چطور موجودی کیف پول را افزایش دهم؟', 'سارا');
  assert.equal(wallet.ok, true);
  assert.equal(wallet.category, 'کیف پول');
  assert.equal(wallet.escalateToHuman, false);
  assert.equal(wallet.reply.includes('مالک'), false);

  const bday = buildInstantSupportAiReply('تاریخ تولد و سن کجا مخفی میشه؟', 'سارا');
  assert.equal(bday.category, 'حریم خصوصی و پروفایل');

  const archive = buildInstantSupportAiReply('بایگانی چت‌ها و قفل الگو کجاست؟');
  assert.equal(archive.category, 'امنیت و حریم خصوصی');

  const human = buildInstantSupportAiReply('لطفاً من را به کارشناس زنده متصل کنید');
  assert.equal(human.escalateToHuman, true);
});

test('general mode delivers friendly greetings, accurate Iranian history, and structured big essays with LRU cache', () => {
  clearSupportAiCache();

  const greeting = buildInstantSupportAiReply('سلام خوبی چطوری؟', 'رضا', 'general');
  assert.equal(greeting.escalateToHuman, false);
  assert.ok(greeting.reply.includes('سلام'));

  const history = buildInstantSupportAiReply('درباره کوروش و هخامنشیان بگو', 'رضا', 'general');
  assert.equal(history.category, 'تاریخ ایران و جهان');
  assert.ok(history.reply.includes('کوروش'));
  assert.ok(history.reply.includes('تخت جمشید'));

  const essay = buildInstantSupportAiReply('یک انشا بزرگ درباره طبیعت بنویس', 'رضا', 'general');
  assert.equal(essay.escalateToHuman, false);
  assert.equal(essay.category, 'نگارش و انشا بزرگ');
  assert.ok(essay.reply.includes('مقدمه'));
  assert.ok(essay.reply.includes('نتیجه‌گیری'));
  assert.ok(essay.reply.length > 400);

  const idle = buildIdleCheckInPrompt('سارا', 'general', 'طبیعت');
  assert.ok(idle.text.includes('سارا'));
  assert.ok(idle.suggestedActions.length >= 2);

  const sizeBefore = getSupportAiCacheSize();
  const cachedEssay = buildInstantSupportAiReply('یک انشا بزرگ درباره طبیعت بنویس', 'رضا', 'general');
  assert.equal(cachedEssay.reply, essay.reply);
  assert.equal(getSupportAiCacheSize(), sizeBefore);
});

test('general mode gives exact answers for arithmetic, percentages, capitals, science, and coding questions', () => {
  clearSupportAiCache();

  const mathRes = buildInstantSupportAiReply('۲۵ * ۴ + ۱۵ چند میشه؟', 'رضا', 'general');
  assert.equal(mathRes.category, 'ریاضی و محاسبه دقیق');
  assert.ok(mathRes.reply.includes('۱۱۵'));

  const pctRes = buildInstantSupportAiReply('۲۰ درصد ۵۰۰ چقدره؟', 'رضا', 'general');
  assert.ok(pctRes.reply.includes('۱۰۰'));

  const sqrtRes = buildInstantSupportAiReply('جذر ۱۴۴ چند است؟', 'رضا', 'general');
  assert.ok(sqrtRes.reply.includes('۱۲'));

  const capitalRes = buildInstantSupportAiReply('پایتخت ژاپن کجاست؟', 'رضا', 'general');
  assert.ok(capitalRes.reply.includes('توکیو'));

  const scienceRes = buildInstantSupportAiReply('سرعت نور چقدر است؟', 'رضا', 'general');
  assert.ok(scienceRes.reply.includes('۲۹۹٬۷۹۲٬۴۵۸'));

  const solarRes = buildInstantSupportAiReply('منظومه شمسی چند سیاره دارد؟', 'رضا', 'general');
  assert.ok(solarRes.reply.includes('عطارد'));
  assert.ok(solarRes.reply.includes('نپتون'));

  const tsRes = buildInstantSupportAiReply('تفاوت TypeScript و JavaScript چیست؟', 'رضا', 'general');
  assert.ok(tsRes.reply.includes('Static Types'));

  const linearEq = buildInstantSupportAiReply('معادله 2x + 6 = 14 را حل کن', 'رضا', 'general');
  assert.equal(linearEq.category, 'حل معادله ریاضی');
  assert.ok(linearEq.reply.includes('۴'));

  const quadEq = buildInstantSupportAiReply('معادله x^2 - 5x + 6 = 0 را حل کن', 'رضا', 'general');
  assert.equal(quadEq.category, 'حل معادله درجه دو');
  assert.ok(quadEq.reply.includes('۳') && quadEq.reply.includes('۲'));

  const unitConv = buildInstantSupportAiReply('۵ کیلومتر چند متر است؟', 'رضا', 'general');
  assert.equal(unitConv.category, 'تبدیل واحد و ریاضی');
  assert.match(unitConv.reply, /۵[,٬]?۰۰۰/);

  const sillyPrompt = buildInstantSupportAiReply('چرا آسمان آبیه و مرغ پر نمیزنه؟', 'رضا', 'general');
  assert.equal(sillyPrompt.escalateToHuman, false);
  assert.equal(sillyPrompt.reply.includes('GEMINI_API_KEY'), false);
  assert.equal(sillyPrompt.reply.includes('آفلاین'), false);
});

test('multi-turn history context enables accurate follow-ups without repeating the entity', () => {
  clearSupportAiCache();

  const historyJapan = [
    { sender: 'user', text: 'پایتخت ژاپن کجاست؟' },
    { sender: 'ai', text: 'پایتخت کشور ژاپن، شهر توکیو است.' },
  ];
  const japanPop = buildInstantSupportAiReply('جمعیتش چقدره؟', 'رضا', 'general', historyJapan);
  assert.ok(japanPop.reply.includes('ژاپن') || japanPop.reply.includes('توکیو'));
  assert.ok(japanPop.reply.includes('۱۲۴ میلیون'));

  const historyFrance = [
    { sender: 'user', text: 'پایتخت فرانسه کجاست؟' },
    { sender: 'ai', text: 'پایتخت کشور فرانسه، شهر پاریس است.' },
  ];
  const francePop = buildInstantSupportAiReply('جمعیتش چقدره؟', 'رضا', 'general', historyFrance);
  assert.ok(francePop.reply.includes('فرانسه'));
  assert.ok(francePop.reply.includes('۶۸ میلیون'));

  const historyReact = [
    { sender: 'user', text: 'React چیست؟' },
    { sender: 'ai', text: 'React کتابخانه ساخت رابط کاربری است.' },
  ];
  const reactExample = buildInstantSupportAiReply('یک مثال بزن', 'رضا', 'general', historyReact);
  assert.ok(reactExample.reply.includes('useState'));

  const essay = buildInstantSupportAiReply('یک انشا بزرگ درباره طبیعت بنویس', 'رضا', 'general');
  const summary = buildInstantSupportAiReply('خلاصه کن', 'رضا', 'general', [
    { sender: 'user', text: 'یک انشا بزرگ درباره طبیعت بنویس' },
    { sender: 'ai', text: essay.reply },
  ]);
  assert.equal(summary.category, 'خلاصه‌سازی هوشمند');
  assert.ok(summary.reply.includes('خلاصه سریع'));
});

test('Gemini-grade upgrade provides structured Markdown headings, code blocks, physics, and analytical comparisons', () => {
  clearSupportAiCache();

  const asyncReply = buildInstantSupportAiReply(
    'تفاوت async/await و Promise در جاوااسکریپت چیه؟',
    'رضا',
    'general'
  );
  assert.equal(asyncReply.escalateToHuman, false);
  assert.ok(asyncReply.reply.includes('```javascript'));
  assert.ok(asyncReply.reply.includes('###'));

  const blackHole = buildInstantSupportAiReply('سیاهچاله چیست؟', 'رضا', 'general');
  assert.ok(blackHole.reply.includes('افق رویداد'));

  const algo = buildInstantSupportAiReply('الگوریتم جستجوی دودویی و Big O چیست؟', 'رضا', 'general');
  assert.ok(algo.reply.includes('```typescript'));
  assert.ok(algo.reply.includes('O(log n)'));

  const compareFallback = buildInstantSupportAiReply('تفاوت عکاسی آنالوگ و دیجیتال چیست؟', 'رضا', 'general');
  assert.equal(compareFallback.category, 'تحلیل و مقایسه هوشمند');
  assert.ok(compareFallback.reply.includes('### تحلیل و مقایسه'));
});

test('casual greetings stay concise (1-2 lines) and math follow-ups remember previous result', () => {
  clearSupportAiCache();

  const shortGreet = buildInstantSupportAiReply('سلام', 'رضا', 'general');
  assert.ok(shortGreet.reply.includes('سلام'));
  assert.ok(shortGreet.reply.length < 140);
  assert.equal(shortGreet.reply.includes('برنامه‌نویسی'), false);

  const thanks = buildInstantSupportAiReply('مرسی', 'رضا', 'general');
  assert.ok(thanks.reply.length < 110);

  const doubled = buildInstantSupportAiReply('دو برابرش کن', 'رضا', 'general', [
    { sender: 'user', text: '۲۵ * ۴ چند میشه؟' },
    { sender: 'ai', text: 'نتیجه دقیق برابر است با ۱۰۰.' },
  ]);
  assert.ok(doubled.reply.includes('۲۰۰'));

  const calc = buildInstantSupportAiReply('مشتق و انتگرال چیست؟', 'رضا', 'general');
  assert.ok(calc.reply.includes('مشتق'));
  assert.ok(calc.reply.includes('انتگرال'));

  const sec = buildInstantSupportAiReply('کد خطا 404 و HTTPS چیست؟', 'رضا', 'general');
  assert.ok(sec.reply.includes('404'));
  assert.ok(sec.reply.includes('TLS'));

  const hw = buildInstantSupportAiReply('تفاوت RAM و CPU چیه؟', 'رضا', 'general');
  assert.ok(hw.reply.includes('CPU') && hw.reply.includes('RAM'));
});


