import type {
  AppAccount,
  Chat,
  DirectoryUser,
  GroupMember,
  ModerationReport,
  OwnerInspectChatThread,
  PremiumBadgeIcon,
  PremiumPlanId,
  ReportReason,
  RubinoPost,
  SelfDeletedAccountRecord,
  Story,
  TerminatedAccountRecord,
  UserProfile,
} from '../types/rubika';
import { getCurrentPersianTimeLabel, manageChatMember } from './chatLogic';
import { generateBackupCodes } from './backupCodesLogic';

export const FREE_MAX_ACCOUNTS = 3;
export const PREMIUM_MAX_ACCOUNTS = 6;
export const MAX_ACCOUNTS = PREMIUM_MAX_ACCOUNTS;

export function getMaxAllowedAccounts(
  accounts: Pick<AppAccount, 'isPremium'>[],
  isPremiumActive?: boolean
): number {
  const hasPremium =
    isPremiumActive !== undefined
      ? isPremiumActive
      : accounts.some((acc) => Boolean(acc.isPremium));
  return hasPremium ? PREMIUM_MAX_ACCOUNTS : FREE_MAX_ACCOUNTS;
}
export const BAN_DURATION_24H_MS = 24 * 60 * 60 * 1000;
export const PERMANENT_BAN_REASON_DEFAULT =
  'این اکانت به دلیل تخلف و نقض قوانین روبی‌چت برای همیشه پاک و مسدود شده است.';

export const OWNER_NAME = 'Reza';
export const OWNER_USERNAME = '@Reza';
export const OWNER_PHONE = '09023542281';
export const OWNER_PASSWORD = 'Reza1387fmk0';

export function isAppOwner(
  entity?: { isOwner?: boolean; username?: string; phone?: string } | null
): boolean {
  if (!entity) return false;
  if (entity.isOwner === true) return true;
  const normUser = (entity.username ?? '').trim().toLowerCase().replace(/^@/, '');
  const cleanPhone = (entity.phone ?? '').replace(/\s+/g, '');
  return normUser === 'reza' || cleanPhone === OWNER_PHONE;
}

export interface CreateReportInput {
  targetType: ModerationReport['targetType'];
  targetId: string;
  chatId?: string;
  chatTitle: string;
  reportedUserName: string;
  reportedUsername: string;
  contentPreview: string;
  reason: ReportReason;
  details?: string;
  reporterName: string;
  reporterUsername?: string;
}

export function inferReportSeverity(reason: ReportReason): 'low' | 'medium' | 'high' {
  if (reason === 'محتوای مستهجن' || reason === 'محتوای سیاسی') return 'high';
  if (reason === 'هرزنامه (اسپم)') return 'medium';
  return 'low';
}

export function createModerationReport(
  reports: ModerationReport[],
  input: CreateReportInput
): ModerationReport[] {
  const report: ModerationReport = {
    id: `rep-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    targetType: input.targetType,
    targetId: input.targetId,
    chatId: input.chatId,
    chatTitle: input.chatTitle,
    reportedUserName: input.reportedUserName,
    reportedUsername: input.reportedUsername,
    contentPreview: input.contentPreview,
    reason: input.reason,
    details: input.details?.trim() || undefined,
    reporterName: input.reporterName,
    reporterUsername: input.reporterUsername,
    severity: inferReportSeverity(input.reason),
    createdAt: `امروز · ${getCurrentPersianTimeLabel()}`,
    status: 'pending',
  };
  return [report, ...reports];
}

export function resolveModerationReport(
  reports: ModerationReport[],
  directoryUsers: DirectoryUser[],
  accounts: AppAccount[],
  reportId: string,
  action: 'ban_24h' | 'dismiss',
  nowMs: number = Date.now()
): {
  reports: ModerationReport[];
  directoryUsers: DirectoryUser[];
  accounts: AppAccount[];
} {
  const targetReport = reports.find((r) => r.id === reportId);
  if (!targetReport) {
    return { reports, directoryUsers, accounts };
  }

  const nextStatus: ModerationReport['status'] = action === 'ban_24h' ? 'banned_24h' : 'dismissed';
  const nextReports = reports.map((r) => (r.id === reportId ? { ...r, status: nextStatus } : r));

  if (action === 'dismiss') {
    return { reports: nextReports, directoryUsers, accounts };
  }

  const bannedUntil = nowMs + BAN_DURATION_24H_MS;
  const targetHandle = targetReport.reportedUsername.toLowerCase();

  const nextUsers = directoryUsers.map((u) =>
    u.username.toLowerCase() === targetHandle || u.name === targetReport.reportedUserName
      ? { ...u, bannedUntil }
      : u
  );

  const nextAccounts = accounts.map((a) =>
    a.username.toLowerCase() === targetHandle || a.name === targetReport.reportedUserName
      ? { ...a, bannedUntil }
      : a
  );

  return {
    reports: nextReports,
    directoryUsers: nextUsers,
    accounts: nextAccounts,
  };
}

export function isUserCurrentlyBanned(
  entity: { bannedUntil?: number } | undefined,
  nowMs: number = Date.now()
): boolean {
  if (!entity?.bannedUntil) return false;
  return entity.bannedUntil > nowMs;
}

export interface RegisterAccountInput {
  name: string;
  username: string;
  phone: string;
  password: string;
  twoFactorEnabled: boolean;
  twoFactorPin: string;
}

export interface RegisterAccountResult {
  ok: boolean;
  error?: string;
  account?: AppAccount;
  accounts: AppAccount[];
  matchedContactAlert?: string;
}

export const RESERVED_CREATOR_HANDLES = [
  '@firoozeh_isfahan',
  '@shiraz_frames',
  '@digistudio_ir',
] as const;

export function normalizeUsername(raw: string): string {
  const trimmed = raw.trim().replace(/\s+/g, '_').toLowerCase();
  if (!trimmed) return '';
  return trimmed.startsWith('@') ? trimmed : `@${trimmed}`;
}

export function validateProfileUsername(
  candidateRaw: string,
  params: {
    currentAccountId?: string;
    currentOwnUsername?: string;
    accounts: AppAccount[];
    directoryUsers: DirectoryUser[];
  }
): { ok: true; normalized: string } | { ok: false; error: string } {
  const normalized = normalizeUsername(candidateRaw);
  if (!/^@[a-z0-9_]{3,24}$/.test(normalized)) {
    return {
      ok: false,
      error: 'آیدی (نام کاربری) باید با حروف انگلیسی و حداقل ۳ کاراکتر باشد (مثلاً @ali_reza).',
    };
  }

  const ownNorm = params.currentOwnUsername
    ? normalizeUsername(params.currentOwnUsername)
    : '';

  if (ownNorm && normalized === ownNorm) {
    return { ok: true, normalized };
  }

  const takenInAccounts = params.accounts.some(
    (a) =>
      a.id !== params.currentAccountId &&
      normalizeUsername(a.username) === normalized
  );

  const takenInDirectory = params.directoryUsers.some(
    (u) =>
      u.id !== params.currentAccountId &&
      normalizeUsername(u.username) === normalized
  );

  const takenReserved = (RESERVED_CREATOR_HANDLES as readonly string[]).includes(
    normalized
  );

  if (takenInAccounts || takenInDirectory || takenReserved) {
    return {
      ok: false,
      error:
        'این آیدی (نام کاربری) قبلاً توسط کاربر دیگری انتخاب شده و تکراری است؛ لطفاً یک آیدی دیگر وارد کنید.',
    };
  }

  return { ok: true, normalized };
}

export interface IranianPhoneValidationResult {
  ok: boolean;
  normalized: string;
  operatorName?: string;
  error?: string;
}

const IRAN_OPERATOR_RULES: Array<{ prefix: RegExp; operator: string }> = [
  { prefix: /^09(?:1[0-9]|9[0-4]|96)/, operator: 'همراه اول' },
  { prefix: /^09(?:0[1-5]|30|33|3[5-9])/, operator: 'ایرانسل' },
  { prefix: /^092[0-3]/, operator: 'رایتل' },
  { prefix: /^0998/, operator: 'شاتل موبایل' },
  { prefix: /^0999/, operator: 'سامانتل / آپتل' },
  { prefix: /^0932/, operator: 'تالیا' },
];

export function validateIranianMobileNumber(rawPhone: string): IranianPhoneValidationResult {
  const persianZero = '۰'.charCodeAt(0);
  const arabicZero = '٠'.charCodeAt(0);
  const ascii = rawPhone
    .trim()
    .replace(/[۰-۹]/g, (ch) => String(ch.charCodeAt(0) - persianZero))
    .replace(/[٠-٩]/g, (ch) => String(ch.charCodeAt(0) - arabicZero))
    .replace(/[\s\-()]/g, '');

  if (!ascii) {
    return {
      ok: false,
      normalized: '',
      error: 'لطفاً شماره موبایل معتبر ایران (۱۱ رقمی با ۰۹) را وارد کنید.',
    };
  }

  let normalized = ascii;
  if (normalized.startsWith('+98')) {
    normalized = `0${normalized.slice(3)}`;
  } else if (normalized.startsWith('0098')) {
    normalized = `0${normalized.slice(4)}`;
  } else if (/^989\d{9}$/.test(normalized)) {
    normalized = `0${normalized.slice(2)}`;
  } else if (/^9\d{9}$/.test(normalized)) {
    normalized = `0${normalized}`;
  } else if (normalized.startsWith('+') || normalized.startsWith('00')) {
    return {
      ok: false,
      normalized,
      error: 'تنها شماره‌های واقعی اپراتورهای ایران (+98 / 09) مجاز هستند.',
    };
  }

  if (!/^09\d{9}$/.test(normalized)) {
    return {
      ok: false,
      normalized,
      error: 'شماره موبایل باید ۱۱ رقم و با پیش‌شماره واقعی ایران (09...) باشد.',
    };
  }

  const matchedRule = IRAN_OPERATOR_RULES.find((rule) => rule.prefix.test(normalized));
  if (!matchedRule) {
    return {
      ok: false,
      normalized,
      error: 'پیش‌شماره واردشده متعلق به اپراتورهای رسمی ایران (همراه اول، ایرانسل، رایتل و...) نیست.',
    };
  }

  // Reject clearly fake numbers whose all 7 last digits are identical (e.g. 09120000000)
  const tail7 = normalized.slice(4);
  if (/^(\d)\1{6}$/.test(tail7)) {
    return {
      ok: false,
      normalized,
      error: 'لطفاً یک شماره موبایل واقعی ایران وارد کنید (شماره نمایشی یا تکراری مجاز نیست).',
    };
  }

  return {
    ok: true,
    normalized,
    operatorName: matchedRule.operator,
  };
}

export function normalizePhoneForDuplicateCheck(rawPhone: string): string {
  const checked = validateIranianMobileNumber(rawPhone);
  if (checked.normalized && /^09\d{9}$/.test(checked.normalized)) {
    return checked.normalized;
  }
  const persianZero = '۰'.charCodeAt(0);
  const arabicZero = '٠'.charCodeAt(0);
  return rawPhone
    .trim()
    .replace(/[۰-۹]/g, (ch) => String(ch.charCodeAt(0) - persianZero))
    .replace(/[٠-٩]/g, (ch) => String(ch.charCodeAt(0) - arabicZero))
    .replace(/[\s\-()]/g, '');
}

export function isPhoneAlreadyRegistered(
  rawPhone: string,
  params: {
    accounts: AppAccount[];
    directoryUsers: DirectoryUser[];
    terminatedAccounts?: TerminatedAccountRecord[];
    selfDeletedAccounts?: SelfDeletedAccountRecord[];
    serverPhones?: string[];
  }
): boolean {
  const cleanPhone = normalizePhoneForDuplicateCheck(rawPhone);
  if (!cleanPhone) return false;

  if (params.accounts.some((a) => normalizePhoneForDuplicateCheck(a.phone) === cleanPhone)) {
    return true;
  }
  if (params.directoryUsers.some((u) => normalizePhoneForDuplicateCheck(u.phone) === cleanPhone)) {
    return true;
  }
  if (
    params.terminatedAccounts?.some((t) => normalizePhoneForDuplicateCheck(t.phone) === cleanPhone)
  ) {
    return true;
  }
  if (
    params.selfDeletedAccounts?.some((s) => normalizePhoneForDuplicateCheck(s.phone) === cleanPhone)
  ) {
    return true;
  }
  if (params.serverPhones?.some((p) => normalizePhoneForDuplicateCheck(p) === cleanPhone)) {
    return true;
  }
  return false;
}

export function registerNewAccount(
  accounts: AppAccount[],
  directoryUsers: DirectoryUser[],
  input: RegisterAccountInput,
  terminatedAccounts: TerminatedAccountRecord[] = [],
  isPremiumActive?: boolean,
  options?: {
    selfDeletedAccounts?: SelfDeletedAccountRecord[];
    serverPhones?: string[];
  }
): RegisterAccountResult {
  const allowedLimit = getMaxAllowedAccounts(accounts, isPremiumActive);
  if (accounts.length >= allowedLimit) {
    const errorMsg =
      allowedLimit < PREMIUM_MAX_ACCOUNTS
        ? `سقف رایگان ساخت حساب کاربری (${FREE_MAX_ACCOUNTS} حساب) تکمیل شده است. برای ساخت تا ${PREMIUM_MAX_ACCOUNTS} حساب هم‌زمان، اشتراک پریمیوم روبی‌چت را فعال کنید.`
        : `حداکثر ${PREMIUM_MAX_ACCOUNTS} حساب کاربری هم‌زمان در پلن پریمیوم مجاز است.`;
    return {
      ok: false,
      error: errorMsg,
      accounts,
    };
  }

  const phoneCheck = validateIranianMobileNumber(input.phone);
  const normalizedCheckUser = normalizeUsername(input.username);
  const cleanCheckPhone = phoneCheck.normalized || input.phone.replace(/\s+/g, '');
  if (
    isCredentialTerminated(terminatedAccounts, {
      username: normalizedCheckUser,
      phone: cleanCheckPhone,
      password: input.password,
    })
  ) {
    return {
      ok: false,
      error:
        'این شماره موبایل، نام کاربری یا رمز عبور به علت تخلف توسط مالک برنامه برای همیشه مسدود شده و امکان ثبت‌نام مجدد ندارد.',
      accounts,
    };
  }

  if (
    isSelfDeletedAccount(options?.selfDeletedAccounts, {
      username: normalizedCheckUser,
      phone: cleanCheckPhone,
    })
  ) {
    return {
      ok: false,
      error:
        'این شماره موبایل یا نام کاربری متعلق به یک حساب حذف‌شده است و امکان ثبت‌نام مجدد با آن وجود ندارد.',
      accounts,
    };
  }

  const cleanName = input.name.trim();
  if (cleanName.length < 2) {
    return {
      ok: false,
      error: 'نام و نام خانوادگی باید حداقل ۲ حرف باشد.',
      accounts,
    };
  }

  const usernameCheck = validateProfileUsername(input.username, {
    accounts,
    directoryUsers,
  });
  if (!usernameCheck.ok) {
    return {
      ok: false,
      error: usernameCheck.error,
      accounts,
    };
  }
  const normalizedUser = usernameCheck.normalized;

  if (!phoneCheck.ok) {
    return {
      ok: false,
      error: phoneCheck.error ?? 'شماره موبایل معتبر ایران وارد کنید.',
      accounts,
    };
  }
  const cleanPhone = phoneCheck.normalized;

  if (
    isPhoneAlreadyRegistered(cleanPhone, {
      accounts,
      directoryUsers,
      terminatedAccounts,
      selfDeletedAccounts: options?.selfDeletedAccounts,
      serverPhones: options?.serverPhones,
    })
  ) {
    return {
      ok: false,
      error: 'این شماره موبایل قبلاً ثبت‌نام شده است و امکان ساخت حساب تکراری با آن وجود ندارد.',
      accounts,
    };
  }

  if (input.password.length < 6) {
    return {
      ok: false,
      error: 'رمز عبور باید حداقل ۶ کاراکتر باشد.',
      accounts,
    };
  }

  if (input.twoFactorEnabled && input.twoFactorPin.trim().length > 0 && input.twoFactorPin.trim().length < 4) {
    return {
      ok: false,
      error: 'رمز تایید دو مرحله‌ای باید حداقل ۴ کاراکتر باشد.',
      accounts,
    };
  }

  const initials = cleanName
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('');

  const resolvedTwoFactorCode =
    input.twoFactorPin.trim() || generateUnique2FACode();

  const bgChoices = ['bg-teal-600', 'bg-sky-600', 'bg-indigo-600'];
  const newAccount: AppAccount = {
    id: `acc-${Date.now()}`,
    name: cleanName,
    username: normalizedUser,
    phone: cleanPhone,
    password: input.password,
    twoFactorEnabled: input.twoFactorEnabled,
    twoFactorPin: resolvedTwoFactorCode,
    twoFactorBackupCodes: generateBackupCodes(8),
    bio: 'عضو جدید روبی‌چت',
    avatarInitials: initials || 'ک',
    avatarBg: bgChoices[accounts.length % bgChoices.length],
    followersCount: 0,
    followingCount: 0,
    isPrivateRubino: false,
    disableIncomingMessages: false,
    isOwner: false,
  };

  const matchedContactAlert = `حساب جدید «${cleanName}» ساخته شد و به مخاطبین شما اعلان پیوستن به روبی‌چت ارسال گردید.`;

  return {
    ok: true,
    account: newAccount,
    accounts: [...accounts, newAccount],
    matchedContactAlert,
  };
}

export function normalizeOtpDigits(raw: string): string {
  return raw
    .trim()
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

export function generateUnique2FACode(): string {
  const blocked = new Set([
    '2468',
    '1234',
    '4321',
    '0000',
    '1111',
    '2222',
    '3333',
    '4444',
    '5555',
    '6666',
    '7777',
    '8888',
    '9999',
  ]);
  for (let attempt = 0; attempt < 25; attempt += 1) {
    let num = 0;
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const buf = new Uint32Array(1);
      crypto.getRandomValues(buf);
      num = 1000 + (buf[0] % 9000);
    } else {
      num = 1000 + Math.floor(Math.random() * 9000);
    }
    const candidate = String(num);
    if (!blocked.has(candidate) && new Set(candidate.split('')).size >= 3) {
      return candidate;
    }
  }
  return '4839';
}

export function buildContactJoinNotification(
  newAccount: Pick<AppAccount, 'name' | 'phone' | 'username'>,
  directoryUsers: DirectoryUser[]
): { hasDirectContact: boolean; title: string; body: string } {
  const cleanPhone = newAccount.phone.replace(/\s+/g, '');
  const matched = directoryUsers.find((u) => u.phone.replace(/\s+/g, '') === cleanPhone);
  if (matched) {
    return {
      hasDirectContact: true,
      title: 'مخاطب جدید به روبی‌چت پیوست',
      body: `«${newAccount.name}» (${newAccount.username}) با شماره ${cleanPhone} هم‌اکنون در روبی‌چت عضو شد.`,
    };
  }
  return {
    hasDirectContact: false,
    title: 'عضویت جدید ثبت شد',
    body: `حساب «${newAccount.name}» (${newAccount.username}) فعال شد و به مخاطبین اطلاع‌رسانی گردید.`,
  };
}

export function verifyTwoFactorCode(expectedCode: string, enteredCode: string): boolean {
  const normExpected = normalizeOtpDigits(expectedCode);
  const normEntered = normalizeOtpDigits(enteredCode);
  return normExpected !== '' && normExpected === normEntered;
}

export function evaluatePasswordStrength(password: string): {
  score: 1 | 2 | 3;
  label: string;
  barClass: string;
  textClass: string;
} {
  const p = password;
  let points = 0;
  if (p.length >= 6) points += 1;
  if (p.length >= 8 && /[A-Za-z]/.test(p) && /\d/.test(p)) points += 1;
  if (/[^A-Za-z0-9]/.test(p) || (p.length >= 10 && /[A-Z]/.test(p))) points += 1;

  if (points >= 3) {
    return {
      score: 3,
      label: 'بسیار قوی و امن',
      barClass: 'bg-emerald-500 w-full',
      textClass: 'text-emerald-600 dark:text-emerald-400',
    };
  }
  if (points === 2) {
    return {
      score: 2,
      label: 'متوسط (پیشنهاد: افزودن کاراکتر ویژه)',
      barClass: 'bg-amber-500 w-2/3',
      textClass: 'text-amber-600 dark:text-amber-400',
    };
  }
  return {
    score: 1,
    label: 'ضعیف (حداقل ۶ کاراکتر با حرف و عدد)',
    barClass: 'bg-rose-500 w-1/3',
    textClass: 'text-rose-600 dark:text-rose-400',
  };
}

export function loginExistingAccount(
  accounts: AppAccount[],
  identifier: string,
  password: string,
  terminatedAccounts: TerminatedAccountRecord[] = [],
  selfDeletedAccounts: SelfDeletedAccountRecord[] = []
): {
  ok: boolean;
  error?: string;
  account?: AppAccount;
  requires2FA?: boolean;
} {
  const raw = identifier.trim().toLowerCase();
  if (!raw) {
    return { ok: false, error: 'لطفاً نام کاربری یا شماره موبایل خود را وارد کنید.' };
  }
  const normalizedUser = raw.startsWith('@') ? raw : `@${raw}`;

  if (
    isCredentialTerminated(terminatedAccounts, {
      identifier: raw,
      password,
    })
  ) {
    return {
      ok: false,
      error:
        'این حساب کاربری به دلیل تخلف توسط مالک برنامه برای همیشه پاک و مسدود شده است و با این شماره، نام کاربری یا رمز عبور امکان ورود وجود ندارد.',
    };
  }

  if (
    isSelfDeletedAccount(selfDeletedAccounts, {
      identifier: raw,
    })
  ) {
    return {
      ok: false,
      error: 'این حساب کاربری قبلاً توسط خود کاربر برای همیشه حذف شده است.',
    };
  }

  const matched = accounts.find(
    (a) =>
      a.username.toLowerCase() === normalizedUser ||
      a.username.toLowerCase() === raw ||
      a.phone.replace(/\s+/g, '') === raw.replace(/\s+/g, '')
  );

  if (!matched) {
    return {
      ok: false,
      error: 'حسابی با این نام کاربری یا شماره موبایل یافت نشد. می‌توانید ثبت‌نام کنید.',
    };
  }

  if (matched.password !== password) {
    return {
      ok: false,
      error: 'رمز عبور واردشده اشتباه است.',
    };
  }

  return {
    ok: true,
    account: matched,
    requires2FA: matched.twoFactorEnabled,
  };
}

export interface OwnerLookupResult {
  key: string;
  id: string;
  name: string;
  username: string;
  phone: string;
  avatarInitials: string;
  avatarBg: string;
  isOnline: boolean;
  isOwner: boolean;
  isPremium: boolean;
  premiumBadgeIcon?: PremiumBadgeIcon;
  isAccountMember: boolean;
  isPermanentlyBanned: boolean;
  banReasonText?: string;
  directoryUser?: DirectoryUser;
  account?: AppAccount;
}

export function isCredentialTerminated(
  terminatedAccounts: TerminatedAccountRecord[],
  probe: { identifier?: string; username?: string; phone?: string; password?: string }
): boolean {
  if (!terminatedAccounts || terminatedAccounts.length === 0) return false;
  const idClean = probe.identifier?.trim().toLowerCase() ?? '';
  const idHandle = idClean ? (idClean.startsWith('@') ? idClean : `@${idClean}`) : '';
  const idPhone = idClean.replace(/\s+/g, '');
  const uHandle = probe.username ? normalizeUsername(probe.username) : '';
  const cleanPhone = probe.phone?.replace(/\s+/g, '') ?? '';

  return terminatedAccounts.some((rec) => {
    const recHandle = rec.username.toLowerCase();
    const recPhone = rec.phone.replace(/\s+/g, '');
    const handleMatch =
      (idHandle !== '' && recHandle === idHandle) ||
      (uHandle !== '' && recHandle === uHandle);
    const phoneMatch =
      (idPhone !== '' && recPhone === idPhone) ||
      (cleanPhone !== '' && recPhone === cleanPhone);
    const passwordMatch =
      Boolean(probe.password) &&
      rec.password !== '' &&
      rec.password === probe.password;
    return handleMatch || phoneMatch || passwordMatch;
  });
}

export function searchUsersForOwnerBlueKey(
  accounts: AppAccount[],
  directoryUsers: DirectoryUser[],
  terminatedAccounts: TerminatedAccountRecord[],
  query: string
): OwnerLookupResult[] {
  const q = query.trim().toLowerCase();
  const qCleanPhone = q.replace(/\s+/g, '');
  const qNoAt = q.replace(/^@/, '');

  const byHandle = new Map<string, OwnerLookupResult>();

  for (const user of directoryUsers) {
    const handle = user.username.toLowerCase();
    byHandle.set(handle, {
      key: handle,
      id: user.id,
      name: user.name,
      username: user.username,
      phone: user.phone,
      avatarInitials: user.avatarInitials,
      avatarBg: user.avatarBg,
      isOnline: user.isOnline,
      isOwner: isAppOwner(user),
      isPremium: Boolean(user.isPremium),
      premiumBadgeIcon: user.premiumBadgeIcon,
      isAccountMember: false,
      isPermanentlyBanned: Boolean(user.isPermanentlyBanned),
      banReasonText: user.banReasonText,
      directoryUser: user,
    });
  }

  for (const acc of accounts) {
    const handle = acc.username.toLowerCase();
    const existing = byHandle.get(handle);
    byHandle.set(handle, {
      key: handle,
      id: existing?.id ?? acc.id,
      name: acc.name,
      username: acc.username,
      phone: acc.phone,
      avatarInitials: acc.avatarInitials,
      avatarBg: acc.avatarBg,
      isOnline: existing?.isOnline ?? true,
      isOwner: isAppOwner(acc),
      isPremium: Boolean(acc.isPremium ?? existing?.isPremium),
      premiumBadgeIcon: acc.premiumBadgeIcon ?? existing?.premiumBadgeIcon,
      isAccountMember: true,
      isPermanentlyBanned: existing?.isPermanentlyBanned ?? false,
      banReasonText: existing?.banReasonText,
      directoryUser: existing?.directoryUser,
      account: acc,
    });
  }

  for (const term of terminatedAccounts) {
    const handle = term.username.toLowerCase();
    const existing = byHandle.get(handle);
    byHandle.set(handle, {
      key: handle,
      id: existing?.id ?? term.id,
      name: term.name,
      username: term.username,
      phone: term.phone,
      avatarInitials: existing?.avatarInitials ?? (term.name.slice(0, 2) || 'تخ'),
      avatarBg: 'bg-rose-700',
      isOnline: false,
      isOwner: false,
      isPremium: false,
      isAccountMember: false,
      isPermanentlyBanned: true,
      banReasonText: term.reason,
      directoryUser: existing?.directoryUser,
    });
  }

  const all = Array.from(byHandle.values());
  if (!q) return all;

  return all.filter((item) => {
    const handleNoAt = item.username.toLowerCase().replace(/^@/, '');
    const phoneClean = item.phone.replace(/\s+/g, '').toLowerCase();
    return (
      handleNoAt.includes(qNoAt) ||
      item.username.toLowerCase().includes(q) ||
      phoneClean.includes(qCleanPhone) ||
      item.name.toLowerCase().includes(q)
    );
  });
}

export function permanentlyTerminateAccount(params: {
  accounts: AppAccount[];
  directoryUsers: DirectoryUser[];
  chats: Chat[];
  reports: ModerationReport[];
  terminatedAccounts: TerminatedAccountRecord[];
  activeAccountId: string;
  target: {
    username: string;
    phone?: string;
    name?: string;
  };
  reason?: string;
}): {
  ok: boolean;
  error?: string;
  accounts: AppAccount[];
  directoryUsers: DirectoryUser[];
  chats: Chat[];
  reports: ModerationReport[];
  terminatedAccounts: TerminatedAccountRecord[];
  record?: TerminatedAccountRecord;
} {
  const targetHandle = normalizeUsername(params.target.username);
  const matchedAccount = params.accounts.find(
    (a) =>
      a.username.toLowerCase() === targetHandle ||
      (params.target.phone &&
        a.phone.replace(/\s+/g, '') === params.target.phone.replace(/\s+/g, ''))
  );

  if (
    isAppOwner({ username: targetHandle, phone: params.target.phone }) ||
    (matchedAccount && (matchedAccount.id === params.activeAccountId || isAppOwner(matchedAccount)))
  ) {
    return {
      ok: false,
      error: 'امکان حذف حساب کاربری مالک اصلی برنامه (Reza) وجود ندارد.',
      accounts: params.accounts,
      directoryUsers: params.directoryUsers,
      chats: params.chats,
      reports: params.reports,
      terminatedAccounts: params.terminatedAccounts,
    };
  }

  const matchedDir = params.directoryUsers.find(
    (u) =>
      u.username.toLowerCase() === targetHandle ||
      (params.target.phone &&
        u.phone.replace(/\s+/g, '') === params.target.phone.replace(/\s+/g, ''))
  );

  const reasonText = params.reason?.trim() || PERMANENT_BAN_REASON_DEFAULT;
  const resolvedPhone =
    matchedAccount?.phone ?? matchedDir?.phone ?? params.target.phone ?? '';
  const resolvedName =
    matchedAccount?.name ?? matchedDir?.name ?? params.target.name ?? targetHandle;
  const resolvedPassword = matchedAccount?.password ?? '';

  const record: TerminatedAccountRecord = {
    id: `term-${Date.now()}`,
    name: resolvedName,
    username: targetHandle,
    phone: resolvedPhone,
    password: resolvedPassword,
    reason: reasonText,
    terminatedAt: `امروز · ${getCurrentPersianTimeLabel()}`,
  };

  const nextAccounts = params.accounts.filter(
    (a) =>
      a.username.toLowerCase() !== targetHandle &&
      (!resolvedPhone || a.phone.replace(/\s+/g, '') !== resolvedPhone.replace(/\s+/g, ''))
  );

  const nextDirectoryUsers = params.directoryUsers.map((u) => {
    const isMatch =
      u.username.toLowerCase() === targetHandle ||
      (resolvedPhone && u.phone.replace(/\s+/g, '') === resolvedPhone.replace(/\s+/g, ''));
    if (!isMatch) return u;
    return {
      ...u,
      isOnline: false,
      disableIncomingMessages: true,
      isPermanentlyBanned: true,
      banReasonText: reasonText,
    };
  });

  const nextChats = params.chats.map((c) => {
    if (c.kind !== 'direct') return c;
    const isMatch =
      c.peerUsername?.toLowerCase() === targetHandle ||
      (resolvedPhone &&
        c.peerPhone?.replace(/\s+/g, '') === resolvedPhone.replace(/\s+/g, '')) ||
      c.title === resolvedName;
    if (!isMatch) return c;
    return {
      ...c,
      isOnline: false,
      lastSeenText: 'حساب پاک‌شده (متخلف)',
      isPermanentlyBanned: true,
      banReasonText: reasonText,
    };
  });

  const nextReports = params.reports.map((r) =>
    r.reportedUsername.toLowerCase() === targetHandle
      ? { ...r, status: 'banned_24h' as const }
      : r
  );

  const nextTerminated = [
    record,
    ...params.terminatedAccounts.filter(
      (t) =>
        t.username.toLowerCase() !== targetHandle &&
        (!resolvedPhone || t.phone.replace(/\s+/g, '') !== resolvedPhone.replace(/\s+/g, ''))
    ),
  ];

  return {
    ok: true,
    accounts: nextAccounts,
    directoryUsers: nextDirectoryUsers,
    chats: nextChats,
    reports: nextReports,
    terminatedAccounts: nextTerminated,
    record,
  };
}

const SUSPICIOUS_KEYWORD_RULES: { keywords: string[]; reason: string }[] = [
  {
    keywords: ['سیاسی', 'تجمع', 'اعتراض', 'تحریم', 'شورش', 'حزب', 'براندازی', 'شعار'],
    reason: 'فعالیت یا فراخوان سیاسی مشکوک',
  },
  {
    keywords: ['فیشینگ', 'رمز کارت', 'cvv2', 'کلاهبرداری', 'درگاه جعلی', 'هک', 'اکانت دزدی'],
    reason: 'لینک فیشینگ یا کلاهبرداری مالی',
  },
  {
    keywords: ['هرزنامه', 'اسپم', 'تبلیغ فوری', 'شرط‌بندی', 'سود تضمینی', 'کلیک کن'],
    reason: 'اسپم و تبلیغات مشکوک غیرمجاز',
  },
];

export function detectSuspiciousOrPoliticalContent(text: string): {
  suspicious: boolean;
  reason?: string;
  matchedKeywords: string[];
} {
  const clean = text.trim().toLowerCase();
  if (!clean) return { suspicious: false, matchedKeywords: [] };

  const matchedKeywords: string[] = [];
  let firstReason: string | undefined;

  for (const rule of SUSPICIOUS_KEYWORD_RULES) {
    for (const kw of rule.keywords) {
      if (clean.includes(kw.toLowerCase())) {
        matchedKeywords.push(kw);
        if (!firstReason) firstReason = rule.reason;
      }
    }
  }

  return {
    suspicious: matchedKeywords.length > 0,
    reason: firstReason,
    matchedKeywords,
  };
}

export interface ChatSuspiciousItem {
  messageId: string;
  senderId: string;
  senderName: string;
  senderUsername?: string;
  text: string;
  timestamp: string;
  reason: string;
  matchedKeywords: string[];
}

export function scanChatForSuspiciousItems(chat: Chat): ChatSuspiciousItem[] {
  const items: ChatSuspiciousItem[] = [];
  for (const msg of chat.messages) {
    if (!msg.text) continue;
    const analysis = detectSuspiciousOrPoliticalContent(msg.text);
    if (!analysis.suspicious) continue;
    const member = chat.members?.find(
      (m) => m.id === msg.senderId || m.name === msg.senderName
    );
    items.push({
      messageId: msg.id,
      senderId: msg.senderId,
      senderName: msg.senderName,
      senderUsername: member?.username,
      text: msg.text,
      timestamp: msg.timestamp,
      reason: analysis.reason ?? 'محتوای مشکوک',
      matchedKeywords: analysis.matchedKeywords,
    });
  }
  return items;
}

export function blockAdminSuspiciousMemberOrMessage(params: {
  chats: Chat[];
  reports: ModerationReport[];
  chatId: string;
  targetName: string;
  targetUsername?: string;
  messageId?: string;
  reason?: string;
  reporterName: string;
}): {
  chats: Chat[];
  reports: ModerationReport[];
} {
  const targetChat = params.chats.find((c) => c.id === params.chatId);
  if (!targetChat) {
    return { chats: params.chats, reports: params.reports };
  }

  const matchedMember: GroupMember | undefined = targetChat.members?.find(
    (m) =>
      (params.targetUsername &&
        m.username.toLowerCase() === normalizeUsername(params.targetUsername)) ||
      m.name === params.targetName
  );

  let nextChats = params.chats;
  if (matchedMember && matchedMember.role !== 'owner') {
    nextChats = manageChatMember(nextChats, params.chatId, 'remove', matchedMember);
  }

  if (params.messageId) {
    nextChats = nextChats.map((c) => {
      if (c.id !== params.chatId) return c;
      const filteredMsgs = c.messages.filter((m) => m.id !== params.messageId);
      return {
        ...c,
        messages: filteredMsgs,
      };
    });
  }

  const resolvedReason = params.reason?.trim() || 'محتوای مشکوک و نقض قوانین گروه/کانال';
  const nextReports = createModerationReport(params.reports, {
    targetType: targetChat.kind === 'channel' ? 'channel' : 'group',
    targetId: params.messageId ?? targetChat.id,
    chatId: targetChat.id,
    chatTitle: targetChat.title,
    reportedUserName: matchedMember?.name ?? params.targetName,
    reportedUsername:
      matchedMember?.username ??
      (params.targetUsername ? normalizeUsername(params.targetUsername) : `@${params.targetName}`),
    contentPreview: resolvedReason,
    reason: 'سایر موارد',
    details: 'بلاک آنی توسط مدیر در مودال اطلاعات گفتگو',
    reporterName: params.reporterName,
  });

  return {
    chats: nextChats,
    reports: nextReports,
  };
}

export function buildUserAuditConversations(
  target: { username: string; phone?: string; name?: string },
  liveChats: Chat[],
  seedThreads: OwnerInspectChatThread[]
): OwnerInspectChatThread[] {
  const targetHandle = normalizeUsername(target.username);
  const cleanPhone = target.phone?.replace(/\s+/g, '') ?? '';
  const targetName = target.name?.trim() || targetHandle;

  const threads: OwnerInspectChatThread[] = [];

  for (const seed of seedThreads) {
    if (normalizeUsername(seed.targetUsername) === targetHandle) {
      const enrichedMsgs = seed.messages.map((m) => {
        const check = detectSuspiciousOrPoliticalContent(m.text);
        return {
          ...m,
          isFlaggedSuspicious: Boolean(m.isFlaggedSuspicious || check.suspicious),
          flagReason: m.flagReason ?? check.reason,
        };
      });
      const flagged = enrichedMsgs.find((m) => m.isFlaggedSuspicious);
      threads.push({
        ...seed,
        messages: enrichedMsgs,
        hasSuspiciousContent: Boolean(seed.hasSuspiciousContent || flagged),
        suspiciousSummary: seed.suspiciousSummary ?? flagged?.flagReason,
      });
    }
  }

  // Also include any live chats with or involving the searched user
  for (const chat of liveChats) {
    const matchesDirect =
      chat.kind === 'direct' &&
      (normalizeUsername(chat.peerUsername ?? '') === targetHandle ||
        (cleanPhone !== '' && chat.peerPhone?.replace(/\s+/g, '') === cleanPhone) ||
        chat.title === targetName);

    const matchesMember =
      (chat.kind === 'group' || chat.kind === 'channel') &&
      Boolean(
        chat.members?.some((m) => normalizeUsername(m.username) === targetHandle) ||
          chat.messages.some((m) => m.senderName === targetName)
      );

    if (!matchesDirect && !matchesMember) continue;

    const alreadyIncluded = threads.some((t) => t.id === `live-${chat.id}`);
    if (alreadyIncluded) continue;

    const mappedMsgs = chat.messages.slice(-12).map((m) => {
      const check = detectSuspiciousOrPoliticalContent(m.text);
      const isTargetSender = !m.isMe && (matchesDirect || m.senderName === targetName);
      return {
        id: m.id,
        senderName: m.senderName,
        senderHandle: isTargetSender ? targetHandle : '@Reza',
        isTargetUser: isTargetSender,
        text: m.text || m.gifTitle || m.stickerTitle || 'رسانه',
        timestamp: m.timestamp,
        isFlaggedSuspicious: check.suspicious,
        flagReason: check.reason,
      };
    });

    const flagged = mappedMsgs.find((m) => m.isFlaggedSuspicious);
    threads.unshift({
      id: `live-${chat.id}`,
      targetUsername: targetHandle,
      peerName: chat.kind === 'direct' ? 'گفتگو با مالک (Reza)' : chat.title,
      peerUsername: chat.kind === 'direct' ? '@Reza' : chat.handle ?? `@${chat.id}`,
      peerPhone: chat.peerPhone,
      peerAvatarInitials: chat.avatarInitials,
      peerAvatarBg: chat.avatarBg,
      directionLabel:
        chat.kind === 'direct' ? 'گفتگوی مستقیم ثبت‌شده' : `فعالیت در ${chat.kind === 'channel' ? 'کانال' : 'گروه'}`,
      unreadCount: chat.unreadCount,
      hasSuspiciousContent: Boolean(flagged),
      suspiciousSummary: flagged?.flagReason,
      messages: mappedMsgs,
    });
  }

  return threads;
}

export function toggleUserPremiumAccess(params: {
  accounts: AppAccount[];
  directoryUsers: DirectoryUser[];
  profile: UserProfile;
  activeAccountId: string;
  target: { username: string; phone?: string };
  enable: boolean;
  planId?: PremiumPlanId;
  badgeIcon?: PremiumBadgeIcon;
  nowMs?: number;
}): {
  accounts: AppAccount[];
  directoryUsers: DirectoryUser[];
  profile: UserProfile;
} {
  const targetHandle = normalizeUsername(params.target.username);
  const cleanPhone = params.target.phone?.replace(/\s+/g, '') ?? '';
  const now = params.nowMs ?? Date.now();
  const planId = params.planId ?? 'quarterly';
  const badge = params.badgeIcon ?? 'blue_tick';
  const durationDays = planId === 'annual' ? 365 : planId === 'quarterly' ? 90 : 30;
  const expiresAt = now + durationDays * 24 * 60 * 60 * 1000;

  const isTargetMatch = (item: { username: string; phone?: string }) =>
    normalizeUsername(item.username) === targetHandle ||
    (cleanPhone !== '' && (item.phone ?? '').replace(/\s+/g, '') === cleanPhone);

  const nextAccounts = params.accounts.map((acc) => {
    if (!isTargetMatch(acc)) return acc;
    if (!params.enable) {
      return {
        ...acc,
        isPremium: false,
        premiumPlan: undefined,
        premiumExpiresAt: undefined,
        premiumExpiresLabel: undefined,
      };
    }
    return {
      ...acc,
      isPremium: true,
      premiumPlan: planId,
      premiumBadgeIcon: badge,
      premiumExpiresAt: expiresAt,
    };
  });

  const nextDirectoryUsers = params.directoryUsers.map((u) => {
    if (!isTargetMatch(u)) return u;
    return {
      ...u,
      isPremium: params.enable,
      premiumBadgeIcon: params.enable ? badge : undefined,
    };
  });

  let nextProfile = params.profile;
  const activeMatches = isTargetMatch(params.profile);
  if (activeMatches) {
    nextProfile = params.enable
      ? {
          ...params.profile,
          isPremium: true,
          premiumPlan: planId,
          premiumBadgeIcon: badge,
          premiumPurchasedAt: now,
          premiumExpiresAt: expiresAt,
        }
      : {
          ...params.profile,
          isPremium: false,
          premiumPlan: undefined,
          premiumExpiresAt: undefined,
        };
  }

  return {
    accounts: nextAccounts,
    directoryUsers: nextDirectoryUsers,
    profile: nextProfile,
  };
}

export function enrollInOfficialChannels(
  chats: Chat[],
  member: GroupMember
): { chats: Chat[]; joinedTitles: string[] } {
  const cleanHandle = normalizeUsername(member.username);
  const joinedTitles: string[] = [];

  const nextChats = chats.map((chat) => {
    if (chat.kind !== 'channel' || !chat.isOfficial) return chat;
    const currentMembers = chat.members ?? [];
    const alreadyMember = currentMembers.some(
      (m) => m.id === member.id || normalizeUsername(m.username) === cleanHandle
    );
    if (alreadyMember) return chat;

    joinedTitles.push(chat.title);
    return {
      ...chat,
      members: [...currentMembers, { ...member, role: 'member' as const }],
      membersCount: (chat.membersCount ?? currentMembers.length) + 1,
    };
  });

  return { chats: nextChats, joinedTitles };
}

export function broadcastToOfficialChannels(
  chats: Chat[],
  senderName: string,
  messageText: string
): { chats: Chat[]; deliveredCount: number } {
  const cleanText = messageText.trim();
  if (!cleanText) return { chats, deliveredCount: 0 };

  let deliveredCount = 0;
  const nowLabel = getCurrentPersianTimeLabel();

  const nextChats = chats.map((chat) => {
    if (chat.kind !== 'channel' || !chat.isOfficial) return chat;
    deliveredCount += 1;
    const newMsg = {
      id: `m-official-${Date.now()}-${deliveredCount}`,
      senderId: chat.id,
      senderName,
      isMe: false,
      kind: 'text' as const,
      text: cleanText,
      timestamp: nowLabel,
      status: 'read' as const,
      viewsCount: 1,
    };
    return {
      ...chat,
      messages: [...chat.messages, newMsg],
    };
  });

  return { chats: nextChats, deliveredCount };
}

export type ViolationCategory = 'all' | 'political' | 'spam' | 'phishing' | 'other';

export interface OwnerModerationItem {
  id: string;
  source: 'report' | 'chat_scan' | 'audit_thread' | 'rubino_post';
  reportId?: string;
  chatId?: string;
  chatTitle: string;
  reporterName?: string;
  targetPostId?: string;
  targetMessageId?: string;
  targetName: string;
  targetUsername: string;
  contentPreview: string;
  category: Exclude<ViolationCategory, 'all'>;
  categoryLabel: string;
  reasonLabel: string;
  status: 'pending' | 'banned_24h' | 'dismissed' | 'detected';
  severity: 'high' | 'medium';
  createdAt: string;
  matchedKeywords: string[];
}

export function classifyViolationCategory(
  text: string,
  reason?: ReportReason | string
): { category: Exclude<ViolationCategory, 'all'>; label: string } {
  const combined = `${text} ${reason ?? ''}`.toLowerCase();
  if (
    reason === 'محتوای سیاسی' ||
    ['سیاسی', 'تجمع', 'اعتراض', 'تحریم', 'شورش', 'حزب', 'براندازی', 'شعار'].some((kw) =>
      combined.includes(kw)
    )
  ) {
    return { category: 'political', label: 'تخلف سیاسی' };
  }
  if (
    ['فیشینگ', 'رمز کارت', 'cvv2', 'کلاهبرداری', 'درگاه جعلی', 'هک', 'اکانت دزدی'].some((kw) =>
      combined.includes(kw)
    )
  ) {
    return { category: 'phishing', label: 'فیشینگ و کلاهبرداری' };
  }
  if (
    reason === 'هرزنامه (اسپم)' ||
    ['هرزنامه', 'اسپم', 'تبلیغ', 'شرط‌بندی', 'سود تضمینی', 'کلیک کن', 'رگباری'].some((kw) =>
      combined.includes(kw)
    )
  ) {
    return { category: 'spam', label: 'هرزنامه (اسپم)' };
  }
  return { category: 'other', label: 'سایر تخلفات' };
}

export function buildOwnerModerationItems(params: {
  reports: ModerationReport[];
  chats: Chat[];
  posts: RubinoPost[];
  auditThreads: OwnerInspectChatThread[];
}): OwnerModerationItem[] {
  const items: OwnerModerationItem[] = [];
  const seenKeys = new Set<string>();

  for (const r of params.reports) {
    const cls = classifyViolationCategory(
      `${r.contentPreview} ${r.details ?? ''}`,
      r.reason
    );
    const analysis = detectSuspiciousOrPoliticalContent(`${r.contentPreview} ${r.details ?? ''}`);
    const key = `rep:${r.id}`;
    seenKeys.add(key);
    items.push({
      id: `mod-rep-${r.id}`,
      source: 'report',
      reportId: r.id,
      chatId: r.chatId,
      chatTitle: r.chatTitle,
      reporterName: r.reporterName,
      targetPostId: r.targetType === 'post' ? r.targetId : undefined,
      targetMessageId: r.targetType === 'message' ? r.targetId : undefined,
      targetName: r.reportedUserName,
      targetUsername: r.reportedUsername,
      contentPreview: r.contentPreview,
      category: cls.category,
      categoryLabel: cls.label,
      reasonLabel: r.reason,
      status: r.status,
      severity: cls.category === 'political' || cls.category === 'phishing' ? 'high' : 'medium',
      createdAt: r.createdAt,
      matchedKeywords: analysis.matchedKeywords,
    });
  }

  for (const chat of params.chats) {
    const hits = scanChatForSuspiciousItems(chat);
    for (const hit of hits) {
      const cls = classifyViolationCategory(hit.text, hit.reason);
      const dedupeKey = `${normalizeUsername(hit.senderUsername ?? `@${hit.senderId}`)}::${hit.text.slice(0, 32)}`;
      if (seenKeys.has(dedupeKey)) continue;
      seenKeys.add(dedupeKey);
      items.push({
        id: `mod-chat-${chat.id}-${hit.messageId}`,
        source: 'chat_scan',
        chatId: chat.id,
        chatTitle: chat.title,
        reporterName: 'پایشگر خودکار چت',
        targetMessageId: hit.messageId,
        targetName: hit.senderName,
        targetUsername: hit.senderUsername ?? `@${hit.senderId}`,
        contentPreview: hit.text,
        category: cls.category,
        categoryLabel: cls.label,
        reasonLabel: hit.reason,
        status: 'detected',
        severity: cls.category === 'political' || cls.category === 'phishing' ? 'high' : 'medium',
        createdAt: hit.timestamp,
        matchedKeywords: hit.matchedKeywords,
      });
    }
  }

  for (const thread of params.auditThreads) {
    for (const msg of thread.messages) {
      const analysis = detectSuspiciousOrPoliticalContent(msg.text);
      if (!msg.isFlaggedSuspicious && !analysis.suspicious) continue;
      const cls = classifyViolationCategory(msg.text, msg.flagReason);
      const dedupeKey = `${normalizeUsername(msg.senderHandle)}::${msg.text.slice(0, 32)}`;
      if (seenKeys.has(dedupeKey)) continue;
      seenKeys.add(dedupeKey);
      items.push({
        id: `mod-audit-${thread.id}-${msg.id}`,
        source: 'audit_thread',
        chatTitle: `گفتگوی خصوصی (${thread.peerName})`,
        reporterName: 'ممیزی خودکار پیوی',
        targetMessageId: msg.id,
        targetName: msg.senderName,
        targetUsername: msg.senderHandle,
        contentPreview: msg.text,
        category: cls.category,
        categoryLabel: cls.label,
        reasonLabel: msg.flagReason ?? analysis.reason ?? cls.label,
        status: 'detected',
        severity: cls.category === 'political' || cls.category === 'phishing' ? 'high' : 'medium',
        createdAt: msg.timestamp,
        matchedKeywords: analysis.matchedKeywords,
      });
    }
  }

  for (const post of params.posts) {
    const analysis = detectSuspiciousOrPoliticalContent(post.caption);
    if (!analysis.suspicious) continue;
    const cls = classifyViolationCategory(post.caption, analysis.reason);
    items.push({
      id: `mod-post-${post.id}`,
      source: 'rubino_post',
      chatTitle: 'فید روبینو',
      reporterName: 'پایشگر روبینو',
      targetPostId: post.id,
      targetName: post.authorName,
      targetUsername: post.authorHandle,
      contentPreview: post.caption,
      category: cls.category,
      categoryLabel: cls.label,
      reasonLabel: analysis.reason ?? cls.label,
      status: 'detected',
      severity: cls.category === 'political' || cls.category === 'phishing' ? 'high' : 'medium',
      createdAt: post.createdAt,
      matchedKeywords: analysis.matchedKeywords,
    });
  }

  return items;
}

export function filterOwnerModerationItems(
  items: OwnerModerationItem[],
  filter: ViolationCategory | 'pending',
  query: string
): OwnerModerationItem[] {
  const q = query.trim().toLowerCase();
  return items.filter((item) => {
    if (filter === 'pending') {
      if (item.status !== 'pending' && item.status !== 'detected') return false;
    } else if (filter !== 'all') {
      if (item.category !== filter) return false;
    }
    if (!q) return true;
    return (
      item.targetName.toLowerCase().includes(q) ||
      item.targetUsername.toLowerCase().includes(q) ||
      item.contentPreview.toLowerCase().includes(q) ||
      item.chatTitle.toLowerCase().includes(q) ||
      item.categoryLabel.toLowerCase().includes(q)
    );
  });
}

export interface OwnerAnalyticsSummary {
  totalItems: number;
  pendingCount: number;
  politicalCount: number;
  spamCount: number;
  phishingCount: number;
  otherCount: number;
  terminatedCount: number;
  activeUsersCount: number;
  categoryChart: { name: string; count: number; fill: string }[];
  dailyTrendChart: { day: string; political: number; spam: number; phishing: number }[];
}

export function buildOwnerAnalyticsData(
  items: OwnerModerationItem[],
  directoryUsers: DirectoryUser[],
  terminatedAccounts: TerminatedAccountRecord[]
): OwnerAnalyticsSummary {
  const politicalCount = items.filter((i) => i.category === 'political').length;
  const spamCount = items.filter((i) => i.category === 'spam').length;
  const phishingCount = items.filter((i) => i.category === 'phishing').length;
  const otherCount = items.filter((i) => i.category === 'other').length;
  const pendingCount = items.filter(
    (i) => i.status === 'pending' || i.status === 'detected'
  ).length;

  return {
    totalItems: items.length,
    pendingCount,
    politicalCount,
    spamCount,
    phishingCount,
    otherCount,
    terminatedCount: terminatedAccounts.length,
    activeUsersCount: directoryUsers.filter((u) => !u.isPermanentlyBanned).length,
    categoryChart: [
      { name: 'تخلف سیاسی', count: politicalCount, fill: '#e11d48' },
      { name: 'هرزنامه (اسپم)', count: spamCount, fill: '#d97706' },
      { name: 'فیشینگ', count: phishingCount, fill: '#7c3aed' },
      { name: 'سایر موارد', count: otherCount, fill: '#0284c7' },
    ],
    dailyTrendChart: [
      { day: 'شنبه', political: 2, spam: 4, phishing: 1 },
      { day: 'یکشنبه', political: 1, spam: 6, phishing: 2 },
      { day: 'دوشنبه', political: 3, spam: 5, phishing: 2 },
      { day: 'سه‌شنبه', political: 2, spam: 7, phishing: 1 },
      { day: 'چهارشنبه', political: 4, spam: 8, phishing: 3 },
      { day: 'پنجشنبه', political: 3, spam: 6, phishing: 2 },
      {
        day: 'امروز',
        political: Math.max(1, politicalCount),
        spam: Math.max(1, spamCount),
        phishing: Math.max(1, phishingCount),
      },
    ],
  };
}

export function logoutAccountFromList(
  accounts: AppAccount[],
  activeAccountId: string
): {
  accounts: AppAccount[];
  nextActiveAccount: AppAccount | null;
  loggedOut: boolean;
} {
  const remaining = accounts.filter((acc) => acc.id !== activeAccountId);
  if (remaining.length === 0) {
    return {
      accounts: [],
      nextActiveAccount: null,
      loggedOut: true,
    };
  }
  return {
    accounts: remaining,
    nextActiveAccount: remaining[0],
    loggedOut: false,
  };
}

export function logoutSessionPreserveData(
  accounts: AppAccount[],
  _activeAccountId: string
): {
  accounts: AppAccount[];
  activeAccountId: string;
  isLoggedOut: true;
} {
  return {
    accounts: [...accounts],
    activeAccountId: '',
    isLoggedOut: true,
  };
}

export function issueAccountDeletionSupportCode(): string {
  const blocked = new Set(['2468', '1234', '123456', '654321', '000000', '111111', '987654']);
  for (let attempt = 0; attempt < 25; attempt += 1) {
    let num = 0;
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const buf = new Uint32Array(1);
      crypto.getRandomValues(buf);
      num = 100000 + (buf[0] % 900000);
    } else {
      num = 100000 + Math.floor(Math.random() * 900000);
    }
    const candidate = String(num);
    if (!blocked.has(candidate) && new Set(candidate.split('')).size >= 3) {
      return candidate;
    }
  }
  return '739418';
}

export function isSelfDeletedAccount(
  records: SelfDeletedAccountRecord[] | undefined,
  probe: { identifier?: string; username?: string; phone?: string }
): boolean {
  if (!records || records.length === 0) return false;
  const idClean = probe.identifier?.trim().toLowerCase() ?? '';
  const idHandle = idClean ? (idClean.startsWith('@') ? idClean : `@${idClean}`) : '';
  const idPhone = idClean.replace(/\s+/g, '');
  const uHandle = probe.username ? normalizeUsername(probe.username) : '';
  const cleanPhone = probe.phone?.replace(/\s+/g, '') ?? '';

  return records.some((rec) => {
    const recHandle = rec.username.toLowerCase();
    const recPhone = rec.phone.replace(/\s+/g, '');
    const handleMatch =
      (idHandle !== '' && recHandle === idHandle) ||
      (uHandle !== '' && recHandle === uHandle);
    const phoneMatch =
      (idPhone !== '' && recPhone === idPhone) ||
      (cleanPhone !== '' && recPhone === cleanPhone);
    return handleMatch || phoneMatch;
  });
}

export function verifyAndSelfDeleteAccount(params: {
  accounts: AppAccount[];
  directoryUsers: DirectoryUser[];
  chats: Chat[];
  selfDeletedAccounts: SelfDeletedAccountRecord[];
  activeAccountId: string;
  expectedSupportCode: string;
  enteredSupportCode: string;
  nowMs?: number;
}): {
  ok: boolean;
  error?: string;
  accounts: AppAccount[];
  directoryUsers: DirectoryUser[];
  chats: Chat[];
  selfDeletedAccounts: SelfDeletedAccountRecord[];
  activeAccountId: string;
  isLoggedOut: boolean;
  deletedRecord?: SelfDeletedAccountRecord;
} {
  const expected = params.expectedSupportCode.trim();
  const entered = params.enteredSupportCode.trim();
  if (!expected || expected !== entered) {
    return {
      ok: false,
      error: 'کد تایید پشتیبانی اشتباه است یا هنوز صادر نشده است.',
      accounts: params.accounts,
      directoryUsers: params.directoryUsers,
      chats: params.chats,
      selfDeletedAccounts: params.selfDeletedAccounts,
      activeAccountId: params.activeAccountId,
      isLoggedOut: false,
    };
  }

  const targetAccount = params.accounts.find((a) => a.id === params.activeAccountId);
  if (!targetAccount) {
    return {
      ok: false,
      error: 'حساب کاربری فعالی برای حذف یافت نشد.',
      accounts: params.accounts,
      directoryUsers: params.directoryUsers,
      chats: params.chats,
      selfDeletedAccounts: params.selfDeletedAccounts,
      activeAccountId: params.activeAccountId,
      isLoggedOut: false,
    };
  }

  if (isAppOwner(targetAccount)) {
    return {
      ok: false,
      error: 'حساب مالک اصلی روبی‌چت قابل حذف خودکار نیست.',
      accounts: params.accounts,
      directoryUsers: params.directoryUsers,
      chats: params.chats,
      selfDeletedAccounts: params.selfDeletedAccounts,
      activeAccountId: params.activeAccountId,
      isLoggedOut: false,
    };
  }

  const targetHandle = normalizeUsername(targetAccount.username);
  const cleanPhone = targetAccount.phone.replace(/\s+/g, '');

  const deletedRecord: SelfDeletedAccountRecord = {
    id: `self-del-${params.nowMs ?? Date.now()}`,
    username: targetHandle,
    phone: cleanPhone,
    name: targetAccount.name,
    deletedAt: new Date(params.nowMs ?? Date.now()).toISOString(),
  };

  const nextAccounts = params.accounts.filter((a) => a.id !== targetAccount.id);

  const isMatchedEntity = (u: { username?: string; phone?: string }) =>
    (u.username ? normalizeUsername(u.username) === targetHandle : false) ||
    (cleanPhone !== '' && (u.phone ?? '').replace(/\s+/g, '') === cleanPhone);

  let foundDirMatch = false;
  let nextDirectoryUsers = params.directoryUsers.map((user) => {
    if (!isMatchedEntity(user)) return user;
    foundDirMatch = true;
    return {
      ...user,
      name: 'این کاربر حذف شده',
      bio: 'این کاربر حذف شده',
      isOnline: false,
      isDeletedByUser: true,
      disableIncomingMessages: true,
    };
  });

  if (!foundDirMatch) {
    nextDirectoryUsers = [
      ...nextDirectoryUsers,
      {
        id: `deleted-dir-${targetAccount.id}`,
        name: 'این کاربر حذف شده',
        username: targetHandle,
        phone: cleanPhone,
        avatarInitials: 'حذ',
        avatarBg: 'bg-slate-500',
        isOnline: false,
        isFollowing: false,
        followersCount: 0,
        bio: 'این کاربر حذف شده',
        isPrivateRubino: true,
        disableIncomingMessages: true,
        isDeletedByUser: true,
      },
    ];
  }

  const nextChats = params.chats.map((chat) => {
    if (chat.kind !== 'direct') return chat;
    if (!isMatchedEntity({ username: chat.peerUsername, phone: chat.peerPhone })) {
      return chat;
    }
    return {
      ...chat,
      title: 'این کاربر حذف شده',
      isOnline: false,
      isDeletedByUser: true,
      lastSeenText: 'این کاربر حذف شده',
    };
  });

  return {
    ok: true,
    accounts: nextAccounts,
    directoryUsers: nextDirectoryUsers,
    chats: nextChats,
    selfDeletedAccounts: [deletedRecord, ...params.selfDeletedAccounts],
    activeAccountId: '',
    isLoggedOut: true,
    deletedRecord,
  };
}

export interface LoginAttemptTracker {
  failures: number;
  lockedUntilMs: number;
}

export const LOGIN_MAX_FAILURES = 5;
export const LOGIN_LOCKOUT_MS = 30_000;

export function getLoginLockoutRemainingMs(
  tracker: LoginAttemptTracker | undefined,
  nowMs = Date.now()
): number {
  if (!tracker || tracker.lockedUntilMs <= nowMs) return 0;
  return tracker.lockedUntilMs - nowMs;
}

export function recordLoginFailure(
  tracker: LoginAttemptTracker | undefined,
  nowMs = Date.now()
): LoginAttemptTracker {
  const baseFailures =
    tracker && tracker.lockedUntilMs > 0 && tracker.lockedUntilMs <= nowMs
      ? 0
      : tracker?.failures ?? 0;
  const failures = baseFailures + 1;
  const lockedUntilMs = failures >= LOGIN_MAX_FAILURES ? nowMs + LOGIN_LOCKOUT_MS : 0;
  return { failures, lockedUntilMs };
}

export interface UserActivityHistoryItem {
  id: string;
  kind: 'message' | 'post' | 'story' | 'report';
  kindLabel: string;
  title: string;
  detail: string;
  timestamp: string;
  chatId?: string;
}

export function buildUserActivityHistory(params: {
  targetUsername: string;
  targetName?: string;
  chats: Chat[];
  posts: RubinoPost[];
  reports: ModerationReport[];
  stories?: Story[];
}): UserActivityHistoryItem[] {
  const handle = normalizeUsername(params.targetUsername);
  const nameClean = (params.targetName ?? '').trim().toLowerCase();
  const events: UserActivityHistoryItem[] = [];

  for (const chat of params.chats) {
    const isDirectPeer =
      chat.kind === 'direct' &&
      (normalizeUsername(chat.peerUsername ?? '') === handle ||
        (nameClean !== '' && chat.title.trim().toLowerCase() === nameClean));
    const memberIds = new Set(
      (chat.members ?? [])
        .filter(
          (m) =>
            normalizeUsername(m.username) === handle ||
            (nameClean !== '' && m.name.trim().toLowerCase() === nameClean)
        )
        .map((m) => m.id)
    );

    for (const msg of chat.messages) {
      const fromTarget =
        (!msg.isMe && isDirectPeer) ||
        memberIds.has(msg.senderId) ||
        (nameClean !== '' && msg.senderName.trim().toLowerCase() === nameClean);
      if (!fromTarget) continue;
      events.push({
        id: `hist-msg-${chat.id}-${msg.id}`,
        kind: 'message',
        kindLabel: 'پیام',
        title: `در ${chat.title}`,
        detail: msg.text || msg.fileName || msg.gifTitle || msg.stickerTitle || 'رسانه ارسالی',
        timestamp: msg.timestamp,
        chatId: chat.id,
      });
    }
  }

  for (const post of params.posts) {
    if (
      normalizeUsername(post.authorHandle) === handle ||
      (nameClean !== '' && post.authorName.trim().toLowerCase() === nameClean)
    ) {
      events.push({
        id: `hist-post-${post.id}`,
        kind: 'post',
        kindLabel: 'پست روبینو',
        title: post.category,
        detail: post.caption,
        timestamp: post.createdAt,
      });
    }
  }

  for (const story of params.stories ?? []) {
    if (
      (nameClean !== '' && story.authorName.trim().toLowerCase() === nameClean) ||
      story.authorId.toLowerCase().includes(handle.replace(/^@/, ''))
    ) {
      events.push({
        id: `hist-story-${story.id}`,
        kind: 'story',
        kindLabel: 'استوری',
        title: story.authorName,
        detail: story.caption || 'استوری رسانه‌ای',
        timestamp: story.postedAt,
      });
    }
  }

  for (const report of params.reports) {
    if (
      normalizeUsername(report.reportedUsername) === handle ||
      (nameClean !== '' && report.reportedUserName.trim().toLowerCase() === nameClean)
    ) {
      events.push({
        id: `hist-rep-${report.id}`,
        kind: 'report',
        kindLabel: 'گزارش تخلف',
        title: `${report.reason} · ${report.chatTitle}`,
        detail: report.contentPreview,
        timestamp: report.createdAt,
        chatId: report.chatId,
      });
    }
  }

  return events;
}

export interface TwoFactorRecoveryResult {
  ok: boolean;
  error?: string;
  accountName?: string;
  username?: string;
  twoFactorEnabled?: boolean;
  twoFactorPin?: string;
}

function normalizeRecoveryPhone(raw: string): string {
  const digits = raw
    .trim()
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[\s-]+/g, '');
  if (/^(?:\+98|0098)9\d{9}$/.test(digits)) {
    return `0${digits.replace(/^(?:\+98|0098)/, '')}`;
  }
  if (/^9\d{9}$/.test(digits)) {
    return `0${digits}`;
  }
  return digits;
}

export function recoverAccountTwoFactorPin(params: {
  accounts: AppAccount[];
  identifier: string;
  reason: string;
}): TwoFactorRecoveryResult {
  const cleanId = params.identifier.trim();
  const cleanReason = params.reason.trim().replace(/\s+/g, ' ');

  if (!cleanId) {
    return {
      ok: false,
      error: 'لطفاً آیدی (@username) یا شماره موبایل حساب خود را وارد کنید.',
    };
  }
  if (cleanReason.length < 5) {
    return {
      ok: false,
      error: 'لطفاً دلیل فراموشی یا گم شدن کد تایید دو مرحله‌ای را واضح توضیح دهید.',
    };
  }

  const normalizedHandle = normalizeUsername(cleanId);
  const normalizedPhone = normalizeRecoveryPhone(cleanId);

  const matched = params.accounts.find(
    (acc) =>
      normalizeUsername(acc.username) === normalizedHandle ||
      (normalizedPhone !== '' && normalizeRecoveryPhone(acc.phone) === normalizedPhone)
  );

  if (!matched) {
    return {
      ok: false,
      error: 'حساب کاربری با این آیدی یا شماره موبایل در دستگاه یافت نشد.',
    };
  }

  if (!matched.twoFactorEnabled || !matched.twoFactorPin) {
    return {
      ok: false,
      error: 'برای این حساب کد تایید دو مرحله‌ای فعالی ثبت نشده است.',
    };
  }

  return {
    ok: true,
    accountName: matched.name,
    username: matched.username,
    twoFactorEnabled: true,
    twoFactorPin: matched.twoFactorPin,
  };
}

