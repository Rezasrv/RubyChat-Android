export type AchaemenidSlideImageKey =
  | 'gate_doors'
  | 'persepolis_vista'
  | 'rock_inscription'
  | 'royal_statues'
  | 'cyrus_cylinder'
  | 'cyrus_emperor'
  | 'cyrus_portrait';

export type AchaemenidSlideLayout =
  | 'doors_portal'
  | 'hero_empire'
  | 'rock_cuneiform'
  | 'museum_statues'
  | 'royal_guardians'
  | 'empire_columns'
  | 'cyrus_chiaroscuro'
  | 'pasargadae_welcome';

export interface AchaemenidSlide {
  id: string;
  indexNumberFa: string;
  eraLabel: string;
  title: string;
  subtitle: string;
  body: string;
  secondaryBody?: string;
  highlights: Array<{ label: string; detail: string }>;
  imageKey: AchaemenidSlideImageKey;
  imageAlt: string;
  accentImageKey?: AchaemenidSlideImageKey;
  accentImageAlt?: string;
  layout: AchaemenidSlideLayout;
  durationMs: number;
  welcomeBanner?: string;
}

export const ACHAEMENID_SLIDES: AchaemenidSlide[] = [
  {
    id: 'doors_of_all_nations',
    indexNumberFa: '۰۱',
    eraLabel: 'دروازه ملل · پارسه',
    title: 'شکوه ایران باستان و هخامنشیان',
    subtitle: 'گشوده‌شدن دروازه‌های زرین تخت جمشید به روی تاریخ ۲۵۰۰ ساله',
    body: 'در سده ششم پیش از میلاد، در سرزمین پارس تمدنی بنا نهاده شد که نه با ویرانی، بلکه با هم‌زیستی ملت‌ها، خردورزی و قانون‌مداری جهان باستان را دگرگون ساخت.',
    highlights: [
      { label: 'بنیان‌گذار', detail: 'کوروش بزرگ (۵۵۹ ق.م)' },
      { label: 'پایتخت آیینی', detail: 'تخت جمشید و پاسارگاد' },
    ],
    imageKey: 'gate_doors',
    imageAlt: 'دروازه‌های برنزی و سنگی تخت جمشید با تندیس‌های گاو بالدار هخامنشی',
    layout: 'doors_portal',
    durationMs: 4200,
  },
  {
    id: 'ancient_persia_hero',
    indexNumberFa: '۰۲',
    eraLabel: 'فصل نخست · سرزمین نور و خرد',
    title: 'ایران باستان و شاهنشاهی هخامنشی',
    subtitle: 'از دشت مرودشت و پاسارگاد تا کرانه‌های نیل و سند',
    body: 'شاهنشاهی هخامنشی نخستین امپراتوری چندفرهنگی جهان بود که بیش از بیست‌وهشت ملت و سرزمین را زیر چتر امنیت، جاده‌های شاهی و احترام به آیین‌های بومی گرد آورد.',
    highlights: [
      { label: 'گستره قلمرو', detail: 'از دره سند تا مدیترانه' },
      { label: 'اصل بنیادین', detail: 'راستی، دادگری و پرهیز از دروغ' },
    ],
    imageKey: 'persepolis_vista',
    imageAlt: 'نمای سراسری تخت جمشید در نور طلایی غروب با ستون‌های آپادانا',
    accentImageKey: 'cyrus_portrait',
    accentImageAlt: 'چهره واقع‌گرایانه کوروش بزرگ هخامنشی',
    layout: 'hero_empire',
    durationMs: 4200,
  },
  {
    id: 'rock_cuneiform_inscriptions',
    indexNumberFa: '۰۳',
    eraLabel: 'خط میخی و صخره‌نگاره‌ها',
    title: 'کتیبه‌های صخره‌ای و خط میخی کوروش کبیر',
    subtitle: 'سخنان جاودان بر سینه کوه‌های ایران و استوانه‌های تاریخ',
    body: 'دبیران و سنگ‌تراشان هخامنشی با خط میخی پارسی باستان، فرمان‌های دادگسترانه و تاریخ سرزمین ایران را بر صخره‌های سترگ کوهستان‌ها و سنگ‌نبشته‌های پاسارگاد و بیستون جاودانه کردند.',
    secondaryBody:
      'واژه‌هایی که برای حفاظت از حقیقت تراشیده شدند: «منم کوروش، شاهِ جهان، شاهِ دادگر؛ آن‌گاه که به بابل گام نهادم، صلح و آزادی آیین‌ها را برقرار ساختم.»',
    highlights: [
      { label: 'دبیرخانه شاهی', detail: 'خط میخی پارسی باستان با ۳۶ نشانه آوایی' },
      { label: 'سند ماندگار', detail: 'منشور استوانه‌ای و سنگ‌نبشته‌های صخره‌ای' },
    ],
    imageKey: 'rock_inscription',
    imageAlt: 'کتیبه‌های خط میخی و نقش‌برجسته‌های صخره‌ای هخامنشی روی صخره سنگی',
    layout: 'rock_cuneiform',
    durationMs: 4500,
  },
  {
    id: 'achaemenid_royal_statues',
    indexNumberFa: '۰۴',
    eraLabel: 'گنجینه تندیس‌ها و نقش‌برجسته‌ها',
    title: 'مجسمه‌ها و تندیس‌های شاهنشاهی تخت جمشید',
    subtitle: 'پیکرتراشی سنگی و زرین در اوج ظرافت هنر ایرانی',
    body: 'هنرمندان پارسی با ترکیب سنگ آهک تراش‌خورده و فلزکاری زرین، پیکره‌هایی از شیر بالدار (نگهبان خرد)، سربازان جاویدان و سرستون‌های گاو بالدار آفریدند که نماد شکوه، پایداری و آرامش دربار بود.',
    highlights: [
      { label: 'گاو بالدار (لاماسو)', detail: 'نگهبان دروازه ملل و نماد توان و حفاظت' },
      { label: 'سپاه جاویدان', detail: 'ده هزار نگهبان نامدار در نقش‌برجسته‌های سنگی' },
    ],
    imageKey: 'royal_statues',
    imageAlt:
      'نمایش موزه‌ای مجسمه‌های واقعی هخامنشی شامل شیر بالدار، سرباز جاویدان و گاو بالدار زرین',
    layout: 'museum_statues',
    durationMs: 4200,
  },
  {
    id: 'persepolis_guardians',
    indexNumberFa: '۰۵',
    eraLabel: 'آیین مهر، خرد و نگهبانی',
    title: 'نگهبانان پارسه و نمادهای راستی',
    subtitle: 'هما، شیر بالدار و نیلوفر دوازده‌پر در هنر هخامنشی',
    body: 'در جهان‌بینی هخامنشی، هر نقش‌برجسته و تندیس پیامی اخلاقی داشت: نیلوفر دوازده‌پر نماد پاکی و نوزایی سال نو (نوروز) بود و هما و فروهر یادآور بلندهمتی، پندار نیک، گفتار نیک و کردار نیک بودند.',
    highlights: [
      { label: 'نیلوفر پارسه', detail: 'آرامش، نوزایی و آیین کهن نوروز' },
      { label: 'فروهر و هما', detail: 'پرواز اندیشه نیک و سربلندی ایران' },
    ],
    imageKey: 'royal_statues',
    imageAlt: 'تندیس سنگی و برنزی نگهبان بالدار هخامنشی',
    layout: 'royal_guardians',
    durationMs: 4200,
  },
  {
    id: 'how_persepolis_took_shape',
    indexNumberFa: '۰۶',
    eraLabel: 'معماری، راه و سازمان کشورداری',
    title: 'چگونه تخت جمشید و شاهنشاهی هخامنشی شکل گرفت',
    subtitle: 'مهندسی سترگ آپادانا، ۲۸ ساتراپی و شبکه سریع چاپار',
    body: 'ستون‌های ۲۰ متری تالار آپادانا بدون ملات و با محاسبه‌های دقیق مهندسی بر صخره کوه رحمت برپا شدند. هم‌زمان، شبکه «جاده شاهی» و ایستگاه‌های «چاپار» پیام‌ها را در چند روز از شوش تا اژه می‌رساندند.',
    secondaryBody:
      'در سرتاسر سرزمین، کارگران و استادکاران با دستمزد عادلانه و بیمه ثبت‌شده روی الواح گلی تخت جمشید کار می‌کردند — نشانه‌ای کم‌نظیر از عدالت اجتماعی در دنیای باستان.',
    highlights: [
      { label: 'جاده شاهی', detail: 'بیش از ۲٬۵۰۰ کیلومتر بزرگراه ایمن و چاپارخانه' },
      { label: 'الواح بارو', detail: 'اسناد حقوق برابر، مرخصی و دستمزد سازندگان پارسه' },
    ],
    imageKey: 'persepolis_vista',
    imageAlt: 'ستون‌های بلند آپادانا و پلکان تاریخی تخت جمشید',
    layout: 'empire_columns',
    durationMs: 4500,
  },
  {
    id: 'cyrus_the_great_portrait',
    indexNumberFa: '۰۷',
    eraLabel: 'بنیان‌گذار ایران یکپارچه',
    title: 'کوروش بزرگ · پیام‌آور آزادی و همبستگی',
    subtitle: '«سرزمین‌های گوناگون را نه با زور، بلکه با احترام و قانون گرد آوردم»',
    body: 'کوروش دوم، مشهور به کوروش کبیر، الگوی بی‌بدیل فرمانروایی اخلاق‌مدار در تاریخ جهان است. او با گشودن دروازه‌های شهرها بدون خونریزی، برده‌داری را لغو کرد و به تمام اقوام آزادی دین و فرهنگ بخشید.',
    highlights: [
      { label: 'پاسارگاد', detail: 'پایتخت نخستین و آرامگاه ساده و باشکوه کوروش' },
      { label: 'میراث جهانی', detail: 'نخستین منشور حقوق بشر ثبت‌شده در سازمان ملل' },
    ],
    imageKey: 'cyrus_emperor',
    imageAlt: 'پرتره باوقار و واقع‌گرایانه کوروش کبیر با تاج و ردای هخامنشی',
    layout: 'cyrus_chiaroscuro',
    durationMs: 4500,
  },
  {
    id: 'pasargadae_and_welcome',
    indexNumberFa: '۰۸',
    eraLabel: 'تداوم تمدن ایران تا عصر ارتباط هوشمند',
    title: 'میراث جاودان پاسارگاد و منشور کوروش',
    subtitle: 'از سنگ‌نبشته‌های کهن و جاده چاپار تا پیوند دل‌ها در دنیای امروز',
    body: 'همان‌گونه که هخامنشیان با جاده شاهی و چاپار سریع‌ترین شبکه ارتباطی جهان باستان را آفریدند، امروز نیز روح همدلی، صداقت، آفرینش هنری و گفتگوی سازنده ایرانیان در بستر فناوری مدرن زنده و پویاست.',
    secondaryBody:
      'آرامگاه شش‌پله پاسارگاد و منشور سفالی کوروش به ما یادآوری می‌کنند که شکوه هر تمدنی در احترام به انسان، پاسداشت فرهنگ و ساختن پیوندهای راستین میان دل‌هاست.',
    highlights: [
      { label: 'منشور کوروش', detail: 'نخستین سند آزادی، مدارا و کرامت انسانی' },
      { label: 'روح ایران', detail: 'همدلی، خردورزی و ارتباطی امن و ماندگار' },
    ],
    imageKey: 'cyrus_cylinder',
    imageAlt: 'استوانه سفالی منشور کوروش کبیر و آرامگاه باشکوه پاسارگاد در نور طلایی',
    layout: 'pasargadae_welcome',
    durationMs: 6000,
    welcomeBanner: 'به روبی‌چت خوش آمدید',
  },
];

export function clampAchaemenidSlideIndex(index: number, total = ACHAEMENID_SLIDES.length): number {
  if (total <= 0) return 0;
  if (!Number.isFinite(index)) return 0;
  return Math.max(0, Math.min(total - 1, Math.floor(index)));
}

export function getNextAchaemenidSlideIndex(
  currentIndex: number,
  total = ACHAEMENID_SLIDES.length
): { nextIndex: number; completed: boolean } {
  if (total <= 0) return { nextIndex: 0, completed: true };
  if (currentIndex >= total - 1) {
    return { nextIndex: total - 1, completed: true };
  }
  return { nextIndex: clampAchaemenidSlideIndex(currentIndex + 1, total), completed: false };
}

export function getPrevAchaemenidSlideIndex(
  currentIndex: number,
  total = ACHAEMENID_SLIDES.length
): number {
  return clampAchaemenidSlideIndex(currentIndex - 1, total);
}

export function computeAchaemenidProgressPercent(
  currentIndex: number,
  total = ACHAEMENID_SLIDES.length
): number {
  if (total <= 0) return 100;
  const safeIdx = clampAchaemenidSlideIndex(currentIndex, total);
  return Math.round(((safeIdx + 1) / total) * 100);
}
