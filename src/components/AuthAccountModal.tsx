import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LifeBuoy,
  Lock,
  LogIn,
  Phone,
  ShieldCheck,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import type {
  AppAccount,
  AuthModalTemplateId,
  BackupCodeEntry,
  DirectoryUser,
  SelfDeletedAccountRecord,
  TerminatedAccountRecord,
} from '../types/rubika';
import { consumeBackupCode } from '../utils/backupCodesLogic';
import {
  evaluatePasswordStrength,
  FREE_MAX_ACCOUNTS,
  generateUnique2FACode,
  getLoginLockoutRemainingMs,
  getMaxAllowedAccounts,
  isPhoneAlreadyRegistered,
  LOGIN_MAX_FAILURES,
  type LoginAttemptTracker,
  loginExistingAccount,
  normalizeOtpDigits,
  PREMIUM_MAX_ACCOUNTS,
  recordLoginFailure,
  recoverAccountTwoFactorPin,
  registerNewAccount,
  validateIranianMobileNumber,
  validateProfileUsername,
  verifyTwoFactorCode,
} from '../utils/moderationLogic';
import { toPersianDigits } from '../utils/chatLogic';
import { Avatar } from './Avatar';

interface AuthAccountModalProps {
  open: boolean;
  mode: 'login' | 'register' | 'verify_switch';
  accounts: AppAccount[];
  directoryUsers: DirectoryUser[];
  terminatedAccounts?: TerminatedAccountRecord[];
  selfDeletedAccounts?: SelfDeletedAccountRecord[];
  serverPhones?: string[];
  isPremiumActive?: boolean;
  authTemplateId?: AuthModalTemplateId;
  targetAccount?: AppAccount | null;
  canDismiss?: boolean;
  onClose: () => void;
  onChangeAuthTemplate?: (tpl: AuthModalTemplateId) => void;
  onConsumeBackupCode?: (accountId: string, nextCodes: BackupCodeEntry[]) => void;
  onCompleteRegister: (account: AppAccount, contactAlert?: string) => void;
  onCompleteSwitch: (accountId: string, updatedBackupCodes?: BackupCodeEntry[]) => void;
}

type LampGlowMode = 'amber' | 'rose' | 'dim';
type OtpStatus = 'idle' | 'error' | 'verified';

const OTP_BOX_LABELS = [
  'رقم اول کد تایید',
  'رقم دوم کد تایید',
  'رقم سوم کد تایید',
  'رقم چهارم کد تایید',
];

const CONFETTI_PARTICLES = [
  { tx: '-76px', ty: '-58px', rot: '-140deg', delay: '0ms', color: 'bg-emerald-400', size: 'w-2 h-2' },
  { tx: '-54px', ty: '-82px', rot: '110deg', delay: '30ms', color: 'bg-sky-400', size: 'w-1.5 h-1.5' },
  { tx: '-22px', ty: '-92px', rot: '-85deg', delay: '50ms', color: 'bg-emerald-300', size: 'w-2 h-2' },
  { tx: '24px', ty: '-90px', rot: '95deg', delay: '20ms', color: 'bg-sky-300', size: 'w-2 h-2' },
  { tx: '58px', ty: '-78px', rot: '-120deg', delay: '45ms', color: 'bg-emerald-400', size: 'w-1.5 h-1.5' },
  { tx: '80px', ty: '-48px', rot: '150deg', delay: '15ms', color: 'bg-teal-300', size: 'w-2 h-2' },
  { tx: '88px', ty: '-8px', rot: '-75deg', delay: '60ms', color: 'bg-sky-400', size: 'w-1.5 h-1.5' },
  { tx: '78px', ty: '36px', rot: '130deg', delay: '35ms', color: 'bg-emerald-400', size: 'w-2 h-2' },
  { tx: '46px', ty: '68px', rot: '-160deg', delay: '55ms', color: 'bg-sky-300', size: 'w-2 h-2' },
  { tx: '8px', ty: '78px', rot: '80deg', delay: '25ms', color: 'bg-emerald-300', size: 'w-1.5 h-1.5' },
  { tx: '-38px', ty: '72px', rot: '-115deg', delay: '40ms', color: 'bg-teal-400', size: 'w-2 h-2' },
  { tx: '-72px', ty: '44px', rot: '145deg', delay: '10ms', color: 'bg-sky-400', size: 'w-1.5 h-1.5' },
  { tx: '-88px', ty: '4px', rot: '-90deg', delay: '65ms', color: 'bg-emerald-400', size: 'w-2 h-2' },
  { tx: '-44px', ty: '-36px', rot: '70deg', delay: '75ms', color: 'bg-teal-200', size: 'w-1.5 h-1.5' },
  { tx: '42px', ty: '-38px', rot: '-65deg', delay: '70ms', color: 'bg-sky-200', size: 'w-1.5 h-1.5' },
  { tx: '0px', ty: '-68px', rot: '180deg', delay: '85ms', color: 'bg-emerald-200', size: 'w-1.5 h-1.5' },
];

function maskIdentifierForOtp(account?: AppAccount | null, fallbackHandle?: string): string {
  const phone = (account?.phone ?? '').trim();
  if (/^09\d{9}$/.test(phone)) {
    return `${phone.slice(0, 4)}•••••${phone.slice(9)}`;
  }
  const handle = (account?.username ?? fallbackHandle ?? '').trim();
  if (handle.length > 4) {
    return `${handle.slice(0, 3)}•••${handle.slice(-2)}`;
  }
  return handle || 'حساب کاربری روبی‌چت';
}

export const AuthAccountModal: React.FC<AuthAccountModalProps> = ({
  open,
  mode,
  accounts,
  directoryUsers,
  terminatedAccounts = [],
  selfDeletedAccounts = [],
  serverPhones = [],
  isPremiumActive,
  targetAccount,
  canDismiss = true,
  onClose,
  onConsumeBackupCode,
  onCompleteRegister,
  onCompleteSwitch,
}) => {
  const [authTab, setAuthTab] = useState<'register' | 'login'>('register');
  const [step, setStep] = useState<'form' | 'two_factor'>('form');
  const [lampMode, setLampMode] = useState<LampGlowMode>('amber');
  const [cordAnimating, setCordAnimating] = useState(false);

  // Register fields
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [generatedPin, setGeneratedPin] = useState(() => generateUnique2FACode());
  const [isCheckingPhone, setIsCheckingPhone] = useState(false);

  // Login fields
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginTargetAccount, setLoginTargetAccount] = useState<AppAccount | null>(null);
  const [loginTracker, setLoginTracker] = useState<LoginAttemptTracker | undefined>(undefined);
  const [lockoutSeconds, setLockoutSeconds] = useState(0);

  // 2FA 4-digit Glassy OTP & Backup Code state
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '']);
  const [enteredCode, setEnteredCode] = useState('');
  const [useBackupCodeMode, setUseBackupCodeMode] = useState(false);
  const [otpStatus, setOtpStatus] = useState<OtpStatus>('idle');
  const [error, setError] = useState('');

  const [pendingAccount, setPendingAccount] = useState<AppAccount | null>(null);
  const [pendingAlert, setPendingAlert] = useState<string | undefined>(undefined);

  // Support 2FA recovery flow
  const [supportOpen, setSupportOpen] = useState(false);
  const [supportIdentifier, setSupportIdentifier] = useState('');
  const [supportReason, setSupportReason] = useState('');
  const [supportError, setSupportError] = useState('');
  const [recoveredPinResult, setRecoveredPinResult] = useState<{
    accountName: string;
    username: string;
    twoFactorPin: string;
  } | null>(null);

  const otpBoxRefs = useRef<Array<HTMLInputElement | null>>([null, null, null, null]);
  const verifyTimerRef = useRef<number | null>(null);
  const cordTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const remaining = getLoginLockoutRemainingMs(loginTracker);
    if (remaining <= 0) {
      setLockoutSeconds(0);
      return;
    }
    setLockoutSeconds(Math.ceil(remaining / 1000));
    const timer = window.setInterval(() => {
      const rem = getLoginLockoutRemainingMs(loginTracker);
      if (rem <= 0) {
        setLockoutSeconds(0);
        window.clearInterval(timer);
      } else {
        setLockoutSeconds(Math.ceil(rem / 1000));
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [loginTracker]);

  useEffect(() => {
    return () => {
      if (verifyTimerRef.current !== null) {
        window.clearTimeout(verifyTimerRef.current);
      }
      if (cordTimerRef.current !== null) {
        window.clearTimeout(cordTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!open) {
      if (verifyTimerRef.current !== null) {
        window.clearTimeout(verifyTimerRef.current);
        verifyTimerRef.current = null;
      }
      return;
    }
    setError('');
    setOtpDigits(['', '', '', '']);
    setEnteredCode('');
    setUseBackupCodeMode(false);
    setOtpStatus('idle');
    setPendingAccount(null);
    setPendingAlert(undefined);
    setLoginTargetAccount(null);
    setShowPass(false);
    setLampMode('amber');
    setSupportOpen(false);
    setSupportIdentifier(
      mode === 'verify_switch' && targetAccount ? targetAccount.username : ''
    );
    setSupportReason('');
    setSupportError('');
    setRecoveredPinResult(null);
    if (mode === 'verify_switch') {
      setStep('two_factor');
    } else {
      setAuthTab(mode === 'login' ? 'login' : 'register');
      setStep('form');
      setName('');
      setUsername('');
      setPhone('');
      setPassword('');
      setLoginIdentifier(accounts[0]?.username ?? '');
      setLoginPassword('');
      setGeneratedPin(generateUnique2FACode());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mode, targetAccount?.id]);

  // Autofocus first OTP box upon entering 2FA stage
  useEffect(() => {
    if (!open || step !== 'two_factor' || useBackupCodeMode || otpStatus === 'verified') return;
    const focusTimer = window.setTimeout(() => {
      otpBoxRefs.current[0]?.focus();
    }, 80);
    return () => window.clearTimeout(focusTimer);
  }, [open, step, useBackupCodeMode, otpStatus]);

  const active2faAccount =
    mode === 'verify_switch'
      ? targetAccount ?? null
      : loginTargetAccount ?? pendingAccount ?? null;

  const expected2FACode =
    mode === 'verify_switch'
      ? targetAccount?.twoFactorPin ?? ''
      : loginTargetAccount
        ? loginTargetAccount.twoFactorPin
        : pendingAccount?.twoFactorPin ?? generatedPin;

  const isFourDigitOtpExpected = useMemo(() => {
    const clean = normalizeOtpDigits(expected2FACode);
    return /^\d{4}$/.test(clean) || clean.length === 0;
  }, [expected2FACode]);

  if (!open) return null;

  const hasBackupCodes = Boolean(
    active2faAccount &&
      !pendingAccount &&
      (active2faAccount.twoFactorBackupCodes ?? []).some((c) => !c.used)
  );

  const allowedAccountsLimit = getMaxAllowedAccounts(accounts, isPremiumActive);
  const hasAnyPremiumAccount = allowedAccountsLimit >= PREMIUM_MAX_ACCOUNTS;
  const isMaxAccountsReached = accounts.length >= allowedAccountsLimit;
  const passwordStrength = evaluatePasswordStrength(password);

  const handlePullLampCord = () => {
    setCordAnimating(true);
    if (cordTimerRef.current !== null) {
      window.clearTimeout(cordTimerRef.current);
    }
    cordTimerRef.current = window.setTimeout(() => {
      setCordAnimating(false);
    }, 440);
    setLampMode((prev) => (prev === 'amber' ? 'rose' : prev === 'rose' ? 'dim' : 'amber'));
  };

  const handleOpenSupportRecovery = () => {
    const prefill =
      active2faAccount?.username ||
      loginIdentifier.trim() ||
      username.trim() ||
      phone.trim() ||
      '';
    if (prefill && !supportIdentifier.trim()) {
      setSupportIdentifier(prefill);
    }
    setSupportError('');
    setRecoveredPinResult(null);
    setSupportOpen(true);
  };

  const handleRecoverPinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = recoverAccountTwoFactorPin({
      accounts,
      identifier: supportIdentifier,
      reason: supportReason,
    });
    if (!res.ok || !res.twoFactorPin) {
      setSupportError(res.error ?? 'بازیابی کد تایید امکان‌پذیر نبود.');
      setRecoveredPinResult(null);
      return;
    }
    setSupportError('');
    setRecoveredPinResult({
      accountName: res.accountName || 'کاربر روبی‌چت',
      username: res.username || supportIdentifier,
      twoFactorPin: res.twoFactorPin,
    });
  };

  const applyRecoveredPinToOtp = (pin: string) => {
    const clean = normalizeOtpDigits(pin).replace(/\D/g, '');
    if (/^\d{4}$/.test(clean)) {
      setUseBackupCodeMode(false);
      setOtpDigits(clean.split(''));
      setOtpStatus('idle');
      setError('');
    } else {
      setEnteredCode(pin);
      setOtpStatus('idle');
      setError('');
    }
    setSupportOpen(false);
  };

  const finalizeVerificationSuccess = (backupUpdatedCodes?: BackupCodeEntry[]) => {
    if (otpStatus === 'verified') return;
    setError('');
    setOtpStatus('verified');

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const delayMs = prefersReducedMotion ? 120 : 750;

    verifyTimerRef.current = window.setTimeout(() => {
      verifyTimerRef.current = null;
      if (mode === 'verify_switch' && targetAccount) {
        onCompleteSwitch(targetAccount.id, backupUpdatedCodes);
        onClose();
        return;
      }
      if (loginTargetAccount) {
        onCompleteSwitch(loginTargetAccount.id, backupUpdatedCodes);
        onClose();
        return;
      }
      if (pendingAccount) {
        onCompleteRegister(pendingAccount, pendingAlert);
        onClose();
      }
    }, delayMs);
  };

  const handleRegisterFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isCheckingPhone) return;
    const freshPin = generateUnique2FACode();
    setGeneratedPin(freshPin);

    const res = registerNewAccount(
      accounts,
      directoryUsers,
      {
        name,
        username,
        phone,
        password,
        twoFactorEnabled: true,
        twoFactorPin: freshPin,
      },
      terminatedAccounts,
      isPremiumActive,
      {
        selfDeletedAccounts,
        serverPhones,
      }
    );
    if (!res.ok || !res.account) {
      setError(res.error ?? 'خطا در ثبت اطلاعات.');
      return;
    }

    // Server-side duplicate phone verification across sessions/devices
    setIsCheckingPhone(true);
    try {
      const checkRes = await fetch('/api/accounts/check-phone', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: res.account.phone }),
      });
      if (checkRes.ok) {
        const checkData = (await checkRes.json()) as {
          available?: boolean;
          error?: string;
        };
        if (checkData.available === false) {
          setError(
            checkData.error ??
              'این شماره موبایل قبلاً ثبت‌نام شده است و امکان ساخت حساب تکراری با آن وجود ندارد.'
          );
          return;
        }
      }
    } catch {
      // Offline/local fallback already checked above via registerNewAccount
    } finally {
      setIsCheckingPhone(false);
    }

    setError('');
    setPendingAccount(res.account);
    setPendingAlert(res.matchedContactAlert);
    setUseBackupCodeMode(false);
    setOtpDigits(['', '', '', '']);
    setEnteredCode('');
    setOtpStatus('idle');
    setStep('two_factor');
  };

  const handleLoginFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const remMs = getLoginLockoutRemainingMs(loginTracker);
    if (remMs > 0) {
      const secs = Math.ceil(remMs / 1000);
      setLockoutSeconds(secs);
      setError(
        `به دلیل ${toPersianDigits(LOGIN_MAX_FAILURES)} تلاش ناموفق، ورود موقتاً به مدت ${toPersianDigits(secs)} ثانیه مسدود شد.`
      );
      return;
    }

    const res = loginExistingAccount(
      accounts,
      loginIdentifier,
      loginPassword,
      terminatedAccounts,
      selfDeletedAccounts
    );
    if (!res.ok || !res.account) {
      const nextTracker = recordLoginFailure(loginTracker);
      setLoginTracker(nextTracker);
      const nextRem = getLoginLockoutRemainingMs(nextTracker);
      if (nextRem > 0) {
        const secs = Math.ceil(nextRem / 1000);
        setLockoutSeconds(secs);
        setError(
          `رمز عبور ${toPersianDigits(LOGIN_MAX_FAILURES)} بار اشتباه وارد شد. لطفاً ${toPersianDigits(secs)} ثانیه صبر کنید.`
        );
      } else {
        setError(res.error ?? 'اطلاعات ورود نادرست است.');
      }
      return;
    }

    setLoginTracker(undefined);
    setLockoutSeconds(0);
    setError('');
    if (res.account.twoFactorEnabled) {
      setLoginTargetAccount(res.account);
      setUseBackupCodeMode(false);
      setOtpDigits(['', '', '', '']);
      setEnteredCode('');
      setOtpStatus('idle');
      setStep('two_factor');
    } else {
      onCompleteSwitch(res.account.id);
      onClose();
    }
  };

  const attemptVerifyFourDigitCode = (candidate: string) => {
    if (otpStatus === 'verified') return;
    if (!verifyTwoFactorCode(expected2FACode, candidate)) {
      setOtpStatus('error');
      setError('کد ۴ رقمی تایید دو مرحله‌ای نادرست است. لطفاً دوباره وارد کنید.');
      setOtpDigits(['', '', '', '']);
      window.setTimeout(() => {
        otpBoxRefs.current[0]?.focus();
      }, 40);
      return;
    }
    finalizeVerificationSuccess();
  };

  const handleOtpBoxChange = (index: number, rawVal: string) => {
    if (otpStatus === 'verified') return;
    const normalized = normalizeOtpDigits(rawVal).replace(/\D/g, '');
    if (!normalized) {
      const next = [...otpDigits];
      next[index] = '';
      setOtpDigits(next);
      if (otpStatus === 'error') setOtpStatus('idle');
      if (error) setError('');
      return;
    }

    // Handle paste or autofill of multiple digits inside a single box
    if (normalized.length > 1) {
      const next = [...otpDigits];
      const chars = normalized.slice(0, 4 - index).split('');
      chars.forEach((ch, offset) => {
        next[index + offset] = ch;
      });
      setOtpDigits(next);
      setOtpStatus('idle');
      setError('');
      const lastFilled = Math.min(3, index + chars.length - 1);
      if (next.every((d) => /^\d$/.test(d))) {
        attemptVerifyFourDigitCode(next.join(''));
      } else {
        otpBoxRefs.current[Math.min(3, lastFilled + 1)]?.focus();
      }
      return;
    }

    const digit = normalized.slice(-1);
    const next = [...otpDigits];
    next[index] = digit;
    setOtpDigits(next);
    if (otpStatus === 'error') setOtpStatus('idle');
    if (error) setError('');

    if (next.every((d) => /^\d$/.test(d))) {
      attemptVerifyFourDigitCode(next.join(''));
    } else if (index < 3) {
      otpBoxRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpBoxKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (otpStatus === 'verified') return;
    if (e.key === 'Backspace') {
      if (otpDigits[index]) {
        const next = [...otpDigits];
        next[index] = '';
        setOtpDigits(next);
      } else if (index > 0) {
        const next = [...otpDigits];
        next[index - 1] = '';
        setOtpDigits(next);
        otpBoxRefs.current[index - 1]?.focus();
      }
      e.preventDefault();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      otpBoxRefs.current[index - 1]?.focus();
      e.preventDefault();
    } else if (e.key === 'ArrowRight' && index < 3) {
      otpBoxRefs.current[index + 1]?.focus();
      e.preventDefault();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    if (otpStatus === 'verified') return;
    const pasted = normalizeOtpDigits(e.clipboardData.getData('text')).replace(/\D/g, '');
    if (!pasted) return;
    e.preventDefault();
    const chars = pasted.slice(0, 4).split('');
    const next = ['', '', '', ''];
    chars.forEach((ch, idx) => {
      next[idx] = ch;
    });
    setOtpDigits(next);
    setOtpStatus('idle');
    setError('');
    if (next.every((d) => /^\d$/.test(d))) {
      attemptVerifyFourDigitCode(next.join(''));
    } else {
      otpBoxRefs.current[Math.min(3, chars.length)]?.focus();
    }
  };

  const handleVerify2FASubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (otpStatus === 'verified') return;

    if (useBackupCodeMode && active2faAccount) {
      const backupRes = consumeBackupCode(active2faAccount.twoFactorBackupCodes, enteredCode);
      if (!backupRes.valid) {
        setOtpStatus('error');
        setError('کلید پشتیبان واردشده معتبر نیست یا قبلاً استفاده شده است.');
        return;
      }
      onConsumeBackupCode?.(active2faAccount.id, backupRes.nextCodes);
      finalizeVerificationSuccess(backupRes.nextCodes);
      return;
    }

    if (isFourDigitOtpExpected) {
      const combined = otpDigits.join('');
      if (combined.length < 4) {
        setOtpStatus('error');
        setError('لطفاً هر ۴ رقم کد تایید دو مرحله‌ای را وارد کنید.');
        const firstEmpty = otpDigits.findIndex((d) => !d);
        otpBoxRefs.current[firstEmpty >= 0 ? firstEmpty : 0]?.focus();
        return;
      }
      attemptVerifyFourDigitCode(combined);
      return;
    }

    if (!verifyTwoFactorCode(expected2FACode, enteredCode)) {
      setOtpStatus('error');
      setError('کد تایید دو مرحله‌ای نادرست است. لطفاً دوباره بررسی کنید.');
      return;
    }
    finalizeVerificationSuccess();
  };

  // Visual theme tokens synced with Lamp state (Lamp login V5)
  const isLit = lampMode !== 'dim';
  const isRose = lampMode === 'rose';

  const cardSurfaceStyle =
    lampMode === 'amber'
      ? 'border-amber-200/35 bg-gradient-to-b from-white/[0.11] via-white/[0.06] to-slate-950/65 shadow-[0_28px_90px_rgba(0,0,0,0.75),0_0_80px_rgba(251,191,36,0.22),inset_0_1px_0_rgba(255,255,255,0.24)]'
      : lampMode === 'rose'
        ? 'border-rose-200/35 bg-gradient-to-b from-white/[0.11] via-white/[0.06] to-slate-950/65 shadow-[0_28px_90px_rgba(0,0,0,0.75),0_0_80px_rgba(251,113,133,0.24),inset_0_1px_0_rgba(255,255,255,0.22)]'
        : 'border-sky-300/25 bg-gradient-to-b from-white/[0.08] to-slate-950/75 shadow-[0_28px_90px_rgba(0,0,0,0.85),0_0_65px_rgba(56,189,248,0.14),inset_0_1px_0_rgba(255,255,255,0.16)]';

  const ctaButtonStyle =
    lampMode === 'amber'
      ? 'bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 text-slate-950 shadow-[0_12px_34px_rgba(245,158,11,0.42)] hover:brightness-105'
      : lampMode === 'rose'
        ? 'bg-gradient-to-r from-rose-200 via-rose-400 to-amber-300 text-slate-950 shadow-[0_12px_34px_rgba(244,63,94,0.42)] hover:brightness-105'
        : 'bg-gradient-to-r from-sky-300 to-cyan-300 hover:brightness-105 text-slate-950 shadow-[0_10px_28px_rgba(56,189,248,0.28)]';

  const inputFocusStyle =
    lampMode === 'amber'
      ? 'focus:border-amber-300/85 focus:ring-2 focus:ring-amber-300/30 focus:shadow-[0_0_18px_rgba(251,191,36,0.2)]'
      : lampMode === 'rose'
        ? 'focus:border-rose-300/85 focus:ring-2 focus:ring-rose-300/30 focus:shadow-[0_0_18px_rgba(251,113,133,0.2)]'
        : 'focus:border-sky-300/80 focus:ring-2 focus:ring-sky-400/25 focus:shadow-[0_0_18px_rgba(56,189,248,0.2)]';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      data-testid="auth-account-modal"
      data-auth-step={step}
      data-lamp-mode={lampMode}
      className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-[#06070a] text-white"
    >
      {/* Floating Dismiss Button when modal can be closed from Settings */}
      {canDismiss && (
        <button
          type="button"
          onClick={onClose}
          aria-label="بستن"
          className="fixed top-4 left-4 z-30 min-h-[44px] min-w-[44px] rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 backdrop-blur-md text-white flex items-center justify-center cursor-pointer transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      )}

      {step === 'form' ? (
        /* ================= STEP 1: LUMINOUS LAMP LOGIN ================= */
        <div className="relative min-h-full w-full flex items-start sm:items-center justify-center px-4 py-6 sm:px-8 sm:py-10 overflow-hidden bg-[#06070c]">
          {/* Radiant Volumetric Room Glow Backdrop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-500"
            style={{
              opacity: isLit ? 1 : 0.3,
              background: isRose
                ? 'radial-gradient(circle at 26% 36%, rgba(253,164,175,0.30) 0%, rgba(244,63,94,0.14) 35%, rgba(6,7,12,0) 70%), radial-gradient(circle at 75% 75%, rgba(251,191,36,0.10) 0%, transparent 55%)'
                : 'radial-gradient(circle at 26% 36%, rgba(254,240,138,0.32) 0%, rgba(245,158,11,0.14) 36%, rgba(6,7,12,0) 70%), radial-gradient(circle at 78% 72%, rgba(56,189,248,0.10) 0%, transparent 55%)',
            }}
          />

          <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 items-center gap-6 lg:gap-10">
            {/* Interactive Standing Lamp Column */}
            <div className="lg:col-span-5 flex flex-col items-center justify-center select-none relative">
              <div className="relative w-[220px] h-[195px] sm:w-[270px] sm:h-[240px] lg:w-[330px] lg:h-[430px] flex items-center justify-center">
                {/* Volumetric Cone Wash cast from lampshade toward floor & form */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-[26%] left-1/2 -translate-x-1/2 w-[300px] sm:w-[360px] lg:w-[440px] h-[210px] lg:h-[310px] transition-all duration-500 blur-2xl"
                  style={{
                    opacity: lampMode === 'dim' ? 0.08 : 0.85,
                    clipPath: 'polygon(36% 0%, 64% 0%, 100% 100%, 0% 100%)',
                    background: isRose
                      ? 'linear-gradient(180deg, rgba(253,164,175,0.45) 0%, rgba(244,63,94,0.18) 55%, rgba(6,7,10,0) 100%)'
                      : 'linear-gradient(180deg, rgba(254,240,138,0.46) 0%, rgba(245,158,11,0.18) 55%, rgba(6,7,10,0) 100%)',
                  }}
                />

                {/* Floor Light Pool */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 w-52 sm:w-64 h-10 rounded-full blur-xl transition-all duration-500"
                  style={{
                    opacity: isLit ? 0.65 : 0.12,
                    background: isRose
                      ? 'radial-gradient(ellipse at center, rgba(251,113,133,0.45), transparent 72%)'
                      : 'radial-gradient(ellipse at center, rgba(251,191,36,0.45), transparent 72%)',
                  }}
                />

                {/* Sculpted Pleated Vintage Lamp SVG */}
                <svg
                  viewBox="0 0 260 360"
                  className="relative z-10 w-full h-full drop-shadow-[0_18px_36px_rgba(0,0,0,0.85)]"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="lampShadeAmber" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#e5cfb0" />
                      <stop offset="55%" stopColor="#f5e6cf" />
                      <stop offset="100%" stopColor="#fff3dc" />
                    </linearGradient>
                    <linearGradient id="lampShadeRose" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#d99ca8" />
                      <stop offset="55%" stopColor="#f5c6d0" />
                      <stop offset="100%" stopColor="#ffe4ea" />
                    </linearGradient>
                    <linearGradient id="lampShadeDim" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#1b1f29" />
                      <stop offset="65%" stopColor="#262b38" />
                      <stop offset="100%" stopColor="#171a23" />
                    </linearGradient>
                    <linearGradient id="lampBrass" gradientUnits="userSpaceOnUse" x1="120" y1="0" x2="140" y2="0">
                      <stop offset="0%" stopColor={isLit ? '#6f563a' : '#2a2d36'} />
                      <stop offset="50%" stopColor={isLit ? '#d4ad75' : '#4a5061'} />
                      <stop offset="100%" stopColor={isLit ? '#5b452d' : '#23262e'} />
                    </linearGradient>
                    <linearGradient id="lampLegGrad" gradientUnits="userSpaceOnUse" x1="75" y1="200" x2="185" y2="335">
                      <stop offset="0%" stopColor={isLit ? '#b38d5c' : '#3a3f4b'} />
                      <stop offset="100%" stopColor={isLit ? '#5e472d' : '#242730'} />
                    </linearGradient>
                  </defs>

                  {/* Solid Brass Center Post + Collar + Tripod Legs */}
                  <rect
                    x="126.5"
                    y="128"
                    width="7"
                    height="190"
                    rx="3.5"
                    fill="url(#lampBrass)"
                  />
                  <rect
                    x="122"
                    y="132"
                    width="16"
                    height="10"
                    rx="4"
                    fill={isLit ? '#9b794d' : '#323743'}
                  />
                  <circle cx="130" cy="206" r="6" fill={isLit ? '#c29c6b' : '#3c414f'} />
                  <line x1="130" y1="206" x2="82" y2="330" stroke="url(#lampLegGrad)" strokeWidth="5.5" strokeLinecap="round" />
                  <line x1="130" y1="206" x2="178" y2="330" stroke="url(#lampLegGrad)" strokeWidth="5.5" strokeLinecap="round" />
                  <ellipse cx="130" cy="318" rx="16" ry="5" fill={isLit ? '#8a6b47' : '#2f333d'} />

                  {/* Inner Bulb Glow Underneath Shade */}
                  <ellipse
                    cx="130"
                    cy="132"
                    rx="52"
                    ry="10"
                    fill={
                      lampMode === 'amber'
                        ? '#fde68a'
                        : lampMode === 'rose'
                          ? '#fda4af'
                          : '#334155'
                    }
                    opacity={isLit ? 0.92 : 0.25}
                  />

                  {/* Tapered Lampshade */}
                  <path
                    d="M84 44 L176 44 L204 132 L56 132 Z"
                    fill={
                      lampMode === 'amber'
                        ? 'url(#lampShadeAmber)'
                        : lampMode === 'rose'
                          ? 'url(#lampShadeRose)'
                          : 'url(#lampShadeDim)'
                    }
                    stroke={isLit ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.1)'}
                    strokeWidth="1.5"
                  />

                  {/* Subtle Pleats on Lampshade */}
                  {[94, 108, 122, 138, 152, 166].map((topX, idx) => {
                    const bottomX = 72 + idx * 23;
                    return (
                      <line
                        key={topX}
                        x1={topX}
                        y1="46"
                        x2={bottomX}
                        y2="130"
                        stroke={isLit ? 'rgba(120,74,24,0.16)' : 'rgba(0,0,0,0.3)'}
                        strokeWidth="1.3"
                      />
                    );
                  })}

                  {/* Top Finial */}
                  <circle cx="130" cy="38" r="5" fill={isLit ? '#d4b07c' : '#3a3f4b'} />
                </svg>

                {/* Interactive Clickable Pull Cord (Matches Lamp login V5) */}
                <button
                  type="button"
                  data-testid="lamp-pull-cord"
                  onClick={handlePullLampCord}
                  aria-label="کشیدن بند چراغ برای تغییر روشنایی"
                  className={`group absolute z-20 left-[63%] sm:left-[64%] top-[36%] flex flex-col items-center min-w-[44px] min-h-[96px] pt-1 cursor-pointer focus:outline-none ${
                    cordAnimating ? 'animate-lamp-cord-pull' : ''
                  }`}
                >
                  <span
                    className={`w-[2px] h-14 sm:h-16 lg:h-24 transition-colors duration-300 ${
                      isLit ? 'bg-amber-200/75 group-hover:bg-white' : 'bg-slate-500/70 group-hover:bg-slate-300'
                    }`}
                  />
                  <span
                    className={`w-3.5 h-4 rounded-full border transition-all duration-300 group-hover:scale-110 ${
                      lampMode === 'amber'
                        ? 'bg-amber-300 border-amber-100 shadow-[0_0_12px_rgba(251,191,36,0.75)]'
                        : lampMode === 'rose'
                          ? 'bg-rose-300 border-rose-100 shadow-[0_0_12px_rgba(251,113,133,0.75)]'
                          : 'bg-slate-600 border-slate-400'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center gap-2 text-[11px] font-medium text-white/50 -mt-2 lg:mt-0">
                <span>بند چراغ را بکشید تا نور تغییر کند</span>
                <span aria-hidden="true">·</span>
                <span className="text-white/75 font-bold">
                  {lampMode === 'amber' ? 'طلایی گرم' : lampMode === 'rose' ? 'رز طلایی' : 'نور شب'}
                </span>
              </div>
            </div>

            {/* Frosted Luminous-Glass Form Card */}
            <div className="lg:col-span-7 flex justify-center w-full">
              <div
                className={`relative w-full max-w-[450px] rounded-[28px] border backdrop-blur-2xl p-5 sm:p-7 transition-all duration-500 overflow-hidden ${cardSurfaceStyle}`}
              >
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-10 top-0 h-[1.5px] bg-gradient-to-r from-transparent ${
                    isRose ? 'via-rose-200/70' : lampMode === 'amber' ? 'via-amber-200/75' : 'via-sky-300/55'
                  } to-transparent`}
                />
                {/* Brand & Headline */}
                <div className="space-y-1.5 mb-5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-2 text-xs font-extrabold tracking-wide text-amber-200/90">
                      <span
                        className={`w-2.5 h-2.5 rounded-full transition-colors duration-300 ${
                          lampMode === 'amber'
                            ? 'bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.9)]'
                            : lampMode === 'rose'
                              ? 'bg-rose-400 shadow-[0_0_10px_rgba(251,113,133,0.9)]'
                              : 'bg-slate-400'
                        }`}
                      />
                      <span>روبی‌چت</span>
                    </div>
                    <span className="text-[11px] font-semibold text-white/45">
                      ورود امن · تایید ۴ رقمی
                    </span>
                  </div>

                  <h3 id="auth-modal-title" className="text-xl sm:text-[22px] font-black text-white leading-snug">
                    {authTab === 'login'
                      ? 'خوش آمدید، چراغ شما روشن است'
                      : 'ساخت حساب کاربری روبی‌چت'}
                  </h3>
                  <p className="text-xs text-white/60 leading-relaxed">
                    {authTab === 'login'
                      ? 'نام کاربری یا شماره موبایل و رمز عبور خود را وارد کنید تا وارد مرحله تایید ۴ رقمی شوید.'
                      : `تا ${toPersianDigits(FREE_MAX_ACCOUNTS)} حساب رایگان (ارتقا به ${toPersianDigits(PREMIUM_MAX_ACCOUNTS)} حساب با پرمیوم · بزودی...)`}
                  </p>
                </div>

                {/* Clean Segmented Register / Login Switcher */}
                {mode !== 'verify_switch' && (
                  <div
                    role="tablist"
                    aria-label="انتخاب ورود یا ثبت‌نام"
                    className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-black/40 border border-white/10 mb-5"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={authTab === 'register'}
                      data-testid="auth-tab-register"
                      onClick={() => {
                        setAuthTab('register');
                        setError('');
                      }}
                      className={`min-h-[42px] px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-all ${
                        authTab === 'register'
                          ? 'bg-white text-slate-950 shadow-sm'
                          : 'text-white/75 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      <UserPlus className="w-4 h-4 shrink-0" />
                      <span>ثبت‌نام جدید</span>
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={authTab === 'login'}
                      data-testid="auth-tab-login"
                      onClick={() => {
                        setAuthTab('login');
                        setError('');
                      }}
                      className={`min-h-[42px] px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-all ${
                        authTab === 'login'
                          ? 'bg-white text-slate-950 shadow-sm'
                          : 'text-white/75 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      <LogIn className="w-4 h-4 shrink-0" />
                      <span>ورود به حساب</span>
                    </button>
                  </div>
                )}

                {authTab === 'login' ? (
                  <form onSubmit={handleLoginFormSubmit} className="space-y-4 min-w-0">
                    {accounts.length > 0 && (
                      <div className="space-y-2 min-w-0">
                        <span className="block text-[11px] font-semibold text-white/55">
                          حساب‌های ذخیره‌شده:
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {accounts.map((acc) => (
                            <button
                              key={acc.id}
                              type="button"
                              onClick={() => {
                                setLoginIdentifier(acc.username);
                                setLoginPassword('');
                                setError('');
                              }}
                              className="min-h-[40px] px-3 py-1.5 rounded-xl border border-white/15 bg-black/35 hover:bg-white/10 flex items-center gap-2 text-xs font-bold text-white cursor-pointer max-w-full transition-colors"
                            >
                              <Avatar initials={acc.avatarInitials} bgClass={acc.avatarBg} size="sm" />
                              <span className="truncate">{acc.name}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="min-w-0">
                      <label htmlFor="login-identifier" className="block text-xs font-semibold text-white/80 mb-1.5">
                        نام کاربری (@آیدی) یا شماره موبایل
                      </label>
                      <div className="relative flex items-center">
                        <User className="w-4 h-4 text-white/40 absolute right-3.5 pointer-events-none" />
                        <input
                          id="login-identifier"
                          type="text"
                          dir="ltr"
                          required
                          value={loginIdentifier}
                          onChange={(e) => {
                            setLoginIdentifier(e.target.value);
                            if (error) setError('');
                          }}
                          placeholder="@Reza یا 09023542281"
                          className={`w-full min-w-0 min-h-[46px] pr-10 pl-3.5 rounded-xl border border-white/15 bg-black/40 text-sm text-left text-white placeholder:text-white/30 focus:outline-none transition-all ${inputFocusStyle}`}
                        />
                      </div>
                    </div>

                    <div className="min-w-0">
                      <label htmlFor="login-password" className="block text-xs font-semibold text-white/80 mb-1.5">
                        رمز عبور حساب
                      </label>
                      <div className="relative flex items-center">
                        <Lock className="w-4 h-4 text-white/40 absolute right-3.5 pointer-events-none" />
                        <input
                          id="login-password"
                          type={showPass ? 'text' : 'password'}
                          dir="ltr"
                          required
                          value={loginPassword}
                          onChange={(e) => {
                            setLoginPassword(e.target.value);
                            if (error) setError('');
                          }}
                          placeholder="••••••••"
                          className={`w-full min-w-0 min-h-[46px] pr-10 pl-11 rounded-xl border border-white/15 bg-black/40 text-sm text-left text-white placeholder:text-white/30 focus:outline-none transition-all ${inputFocusStyle}`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPass((v) => !v)}
                          aria-label={showPass ? 'مخفی کردن رمز' : 'نمایش رمز'}
                          className="absolute left-1 min-w-[44px] min-h-[44px] flex items-center justify-center text-white/50 hover:text-white cursor-pointer"
                        >
                          {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {error && (
                      <p
                        role="alert"
                        className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/30 text-xs font-bold text-rose-200 leading-relaxed"
                      >
                        {error}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={lockoutSeconds > 0}
                      data-testid="auth-login-submit-btn"
                      className={`w-full min-h-[48px] rounded-xl text-sm font-black disabled:opacity-50 transition-all cursor-pointer ${ctaButtonStyle}`}
                    >
                      {lockoutSeconds > 0
                        ? `مسدود موقت (${toPersianDigits(lockoutSeconds)} ثانیه)`
                        : 'ادامه و تایید دو مرحله‌ای'}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleRegisterFormSubmit} className="space-y-3.5 min-w-0">
                    {isMaxAccountsReached && (
                      <div
                        data-testid="auth-max-accounts-notice"
                        className="p-3 rounded-xl bg-amber-500/15 border border-amber-400/35 text-xs font-semibold text-amber-200 leading-relaxed"
                      >
                        {hasAnyPremiumAccount
                          ? `سقف ${toPersianDigits(PREMIUM_MAX_ACCOUNTS)} حساب کاربری پرمیوم پر شده است. می‌توانید از تب «ورود به حساب» وارد اکانت‌های موجود شوید.`
                          : `سقف رایگان ${toPersianDigits(FREE_MAX_ACCOUNTS)} حساب پر شده است. ارتقا به ${toPersianDigits(PREMIUM_MAX_ACCOUNTS)} حساب با اشتراک پرمیوم به‌زودی فعال می‌شود؛ می‌توانید از تب «ورود به حساب» وارد شوید.`}
                      </div>
                    )}

                    <div className="min-w-0">
                      <label htmlFor="reg-name" className="block text-xs font-semibold text-white/80 mb-1.5">
                        نام و نام خانوادگی
                      </label>
                      <input
                        id="reg-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          if (error) setError('');
                        }}
                        placeholder="مثلاً: رضا کریمی"
                        className={`w-full min-w-0 min-h-[46px] px-3.5 rounded-xl border border-white/15 bg-black/40 text-sm text-white placeholder:text-white/30 focus:outline-none transition-all ${inputFocusStyle}`}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0">
                      <div className="min-w-0">
                        <label htmlFor="reg-username" className="block text-xs font-semibold text-white/80 mb-1.5">
                          نام کاربری (آیدی)
                        </label>
                        <input
                          id="reg-username"
                          type="text"
                          dir="ltr"
                          required
                          value={username}
                          onChange={(e) => {
                            setUsername(e.target.value);
                            if (error) setError('');
                          }}
                          placeholder="@reza_k"
                          className={`w-full min-w-0 min-h-[46px] px-3.5 rounded-xl border border-white/15 bg-black/40 text-sm text-left text-white placeholder:text-white/30 focus:outline-none transition-all ${inputFocusStyle}`}
                        />
                        {username.trim().length > 0 &&
                          (() => {
                            const liveCheck = validateProfileUsername(username, {
                              accounts,
                              directoryUsers,
                            });
                            if (liveCheck.ok) return null;
                            return (
                              <p
                                role="alert"
                                data-testid="reg-username-error"
                                className="mt-1.5 text-[11px] font-bold text-rose-300 leading-snug"
                              >
                                {liveCheck.error}
                              </p>
                            );
                          })()}
                      </div>

                      <div className="min-w-0">
                        <label htmlFor="reg-phone" className="block text-xs font-semibold text-white/80 mb-1.5">
                          شماره موبایل (ایران)
                        </label>
                        <div className="relative flex items-center">
                          <Phone className="w-4 h-4 text-white/40 absolute right-3 pointer-events-none" />
                          <input
                            id="reg-phone"
                            type="tel"
                            dir="ltr"
                            required
                            value={phone}
                            onChange={(e) => {
                              setPhone(e.target.value);
                              if (error) setError('');
                            }}
                            placeholder="09123456789"
                            className={`w-full min-w-0 min-h-[46px] pr-9 pl-3 rounded-xl border border-white/15 bg-black/40 text-sm text-left tabular-nums text-white placeholder:text-white/30 focus:outline-none transition-all ${inputFocusStyle}`}
                          />
                        </div>
                        {phone.trim().length > 0 &&
                          (() => {
                            const livePhoneCheck = validateIranianMobileNumber(phone);
                            if (!livePhoneCheck.ok) {
                              return (
                                <p
                                  role="alert"
                                  data-testid="reg-phone-error"
                                  className="mt-1.5 text-[11px] font-bold text-rose-300 leading-snug"
                                >
                                  {livePhoneCheck.error}
                                </p>
                              );
                            }
                            const isDuplicatePhone = isPhoneAlreadyRegistered(livePhoneCheck.normalized, {
                              accounts,
                              directoryUsers,
                              terminatedAccounts,
                              selfDeletedAccounts,
                              serverPhones,
                            });
                            if (isDuplicatePhone) {
                              return (
                                <p
                                  role="alert"
                                  data-testid="reg-phone-error"
                                  className="mt-1.5 text-[11px] font-bold text-rose-300 leading-snug"
                                >
                                  این شماره موبایل قبلاً ثبت‌نام شده است و امکان ساخت حساب تکراری با آن وجود ندارد.
                                </p>
                              );
                            }
                            return (
                              <p
                                data-testid="reg-phone-operator"
                                className="mt-1.5 text-[11px] font-bold text-emerald-300 flex items-center gap-1"
                              >
                                <Check className="w-3.5 h-3.5 shrink-0" />
                                <span>اپراتور تاییدشده: {livePhoneCheck.operatorName}</span>
                              </p>
                            );
                          })()}
                      </div>
                    </div>

                    <div className="space-y-1.5 min-w-0">
                      <label htmlFor="reg-password" className="block text-xs font-semibold text-white/80">
                        رمز عبور (حداقل ۶ کاراکتر)
                      </label>
                      <div className="relative flex items-center">
                        <Lock className="w-4 h-4 text-white/40 absolute right-3.5 pointer-events-none" />
                        <input
                          id="reg-password"
                          type={showPass ? 'text' : 'password'}
                          dir="ltr"
                          required
                          value={password}
                          onChange={(e) => {
                            setPassword(e.target.value);
                            if (error) setError('');
                          }}
                          placeholder="••••••••"
                          className={`w-full min-w-0 min-h-[46px] pr-10 pl-11 rounded-xl border border-white/15 bg-black/40 text-sm text-left text-white placeholder:text-white/30 focus:outline-none transition-all ${inputFocusStyle}`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPass((v) => !v)}
                          aria-label={showPass ? 'مخفی کردن رمز' : 'نمایش رمز'}
                          className="absolute left-1 min-w-[44px] min-h-[44px] flex items-center justify-center text-white/50 hover:text-white cursor-pointer"
                        >
                          {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>

                      {password.length > 0 && (
                        <div className="space-y-1 pt-0.5">
                          <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden flex gap-1">
                            {[1, 2, 3].map((lvl) => (
                              <div
                                key={lvl}
                                className={`flex-1 rounded-full transition-colors ${
                                  passwordStrength.score >= lvl
                                    ? passwordStrength.score === 1
                                      ? 'bg-rose-400'
                                      : passwordStrength.score === 2
                                        ? 'bg-amber-400'
                                        : 'bg-emerald-400'
                                    : 'bg-transparent'
                                }`}
                              />
                            ))}
                          </div>
                          <p className="text-[11px] font-medium text-white/60">
                            قدرت رمز عبور: {passwordStrength.label}
                          </p>
                        </div>
                      )}
                    </div>

                    {error && (
                      <p
                        role="alert"
                        className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/30 text-xs font-bold text-rose-200 leading-relaxed"
                      >
                        {error}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={isMaxAccountsReached || isCheckingPhone}
                      data-testid="auth-register-submit-btn"
                      className={`w-full min-h-[48px] rounded-xl text-sm font-black disabled:opacity-45 transition-all cursor-pointer mt-1 ${ctaButtonStyle}`}
                    >
                      {isCheckingPhone ? 'در حال بررسی شماره موبایل...' : 'ادامه و ورود کد ۴ رقمی'}
                    </button>
                  </form>
                )}

                <div className="mt-4 pt-3.5 border-t border-white/10 flex items-center justify-center">
                  <button
                    type="button"
                    data-testid="auth-2fa-support-btn"
                    onClick={handleOpenSupportRecovery}
                    className="inline-flex items-center gap-2 min-h-[38px] px-3.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs font-bold text-amber-200 hover:text-white transition-colors cursor-pointer"
                  >
                    <LifeBuoy className="w-4 h-4 shrink-0 text-amber-300" />
                    <span>پشتیبانی (بازیابی کد دو مرحله‌ای)</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ================= STEP 2: GLASSY OTP V4 ================= */
        <div
          data-testid="auth-glassy-otp-stage"
          className="relative min-h-full w-full flex items-start sm:items-center justify-center px-4 py-8 overflow-hidden bg-[#040814]"
        >
          {/* Sweeping Dark Glass Ribbon Curves (Matches Glassy OTP V4) */}
          <svg
            viewBox="0 0 1440 900"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full"
          >
            <defs>
              <radialGradient id="otpBgRadial" cx="50%" cy="45%" r="65%">
                <stop offset="0%" stopColor="#0f2342" stopOpacity="0.9" />
                <stop offset="55%" stopColor="#061021" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#030711" stopOpacity="1" />
              </radialGradient>
              <linearGradient id="otpRibbon1" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="rgba(56,189,248,0.12)" />
                <stop offset="50%" stopColor="rgba(15,23,42,0.55)" />
                <stop offset="100%" stopColor="rgba(14,165,233,0.06)" />
              </linearGradient>
              <linearGradient id="otpRibbon2" x1="100%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="rgba(99,102,241,0.14)" />
                <stop offset="50%" stopColor="rgba(15,23,42,0.45)" />
                <stop offset="100%" stopColor="rgba(56,189,248,0.04)" />
              </linearGradient>
            </defs>
            <rect width="1440" height="900" fill="url(#otpBgRadial)" />
            <path
              d="M-120,260 C280,110 520,540 940,390 C1210,295 1380,140 1560,210 L1560,520 C1290,410 1050,620 680,690 C320,760 80,530 -120,620 Z"
              fill="url(#otpRibbon1)"
              stroke="rgba(125,211,252,0.12)"
              strokeWidth="1.5"
            />
            <path
              d="M-80,760 C240,600 580,220 960,240 C1240,255 1390,430 1540,360 L1540,680 C1260,760 980,520 620,480 C340,450 110,720 -80,860 Z"
              fill="url(#otpRibbon2)"
              stroke="rgba(148,163,184,0.10)"
              strokeWidth="1.2"
            />
          </svg>

          {/* Centered Luminous Glassy OTP Card */}
          <div className="relative z-10 w-full max-w-[460px] rounded-[30px] border border-sky-300/35 bg-slate-900/70 backdrop-blur-2xl shadow-[0_28px_90px_rgba(2,6,23,0.9),0_0_85px_rgba(56,189,248,0.22),inset_0_1px_0_rgba(255,255,255,0.22)] px-6 py-8 sm:px-8 sm:py-9">
            {/* Luminous Top Rim Glint */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-10 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-sky-200/75 to-transparent"
            />

            {/* Top Circular/Rounded-Square Glass Icon Badge */}
            <div className="flex flex-col items-center text-center">
              <div
                className={`w-14 h-14 rounded-2xl border flex items-center justify-center mb-5 transition-all duration-300 ${
                  otpStatus === 'verified'
                    ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300 shadow-[0_0_28px_rgba(16,185,129,0.3)]'
                    : 'bg-slate-950/75 border-sky-400/35 text-sky-300 shadow-[0_0_26px_rgba(56,189,248,0.2)]'
                }`}
              >
                {otpStatus === 'verified' ? (
                  <CheckCircle2 className="w-7 h-7" />
                ) : (
                  <ShieldCheck className="w-7 h-7" />
                )}
              </div>

              <h3 id="auth-modal-title" className="text-xl sm:text-2xl font-black text-white tracking-tight">
                {otpStatus === 'verified' ? 'تایید با موفقیت انجام شد' : 'تایید کد امنیتی دو مرحله‌ای'}
              </h3>

              {(otpStatus === 'verified' || useBackupCodeMode) && (
                <p className="mt-2 text-xs sm:text-[13px] text-slate-300/80 leading-relaxed max-w-xs">
                  {otpStatus === 'verified'
                    ? 'هویت شما تایید شد. در حال ورود امن به روبی‌چت...'
                    : 'یکی از کلیدهای پشتیبان ۸ حرفی (RB-XXXX-XXXX) را وارد کنید.'}
                </p>
              )}
            </div>

            {otpStatus === 'verified' ? (
              /* Verified Emerald Glass Badge + Confetti Burst (Glassy OTP V4) */
              <div
                data-testid="auth-otp-verified-state"
                className="relative flex flex-col items-center justify-center py-10 mt-2"
              >
                <div className="relative flex items-center justify-center">
                  {CONFETTI_PARTICLES.map((p, i) => (
                    <span
                      key={i}
                      aria-hidden="true"
                      style={
                        {
                          '--tx': p.tx,
                          '--ty': p.ty,
                          '--rot': p.rot,
                          animationDelay: p.delay,
                        } as React.CSSProperties
                      }
                      className={`pointer-events-none absolute rounded-[3px] ${p.color} ${p.size} animate-otp-confetti`}
                    />
                  ))}
                  <div className="w-16 h-16 rounded-2xl border-2 border-emerald-400 bg-emerald-500/20 shadow-[0_0_36px_rgba(16,185,129,0.45)] flex items-center justify-center text-emerald-300 animate-otp-badge-pop">
                    <Check className="w-8 h-8 stroke-[2.75]" />
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleVerify2FASubmit} className="mt-6 space-y-5">
                {/* New Account Registration 4-Digit PIN & Backup Codes Info Strip */}
                {pendingAccount && !loginTargetAccount && mode !== 'verify_switch' && !useBackupCodeMode && (
                  <div
                    data-testid="auth-new-account-2fa-setup"
                    className="p-3.5 rounded-2xl bg-slate-950/65 border border-sky-400/25 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-300">
                        کد تایید ۴ رقمی اختصاصی شما:
                      </span>
                      <span
                        dir="ltr"
                        data-testid="auth-new-account-2fa-pin"
                        className="px-3 py-1 rounded-xl bg-sky-400/15 border border-sky-300/40 text-sky-200 font-black tracking-[0.22em] tabular-nums text-sm"
                      >
                        {pendingAccount.twoFactorPin}
                      </span>
                    </div>
                    {(pendingAccount.twoFactorBackupCodes ?? []).length > 0 && (
                      <div className="space-y-1.5 pt-1 border-t border-white/10">
                        <p className="text-[11px] font-medium text-slate-400">
                          ۸ کلید پشتیبان یک‌بارمصرف (برای بازیابی ذخیره کنید):
                        </p>
                        <div className="grid grid-cols-2 gap-1.5">
                          {(pendingAccount.twoFactorBackupCodes ?? []).map((entry, idx) => (
                            <span
                              key={entry.code}
                              dir="ltr"
                              data-testid={`auth-new-backup-code-${idx}`}
                              className="px-2 py-1 rounded-lg bg-white/[0.04] border border-white/10 text-[10px] font-mono font-bold text-slate-200 text-center"
                            >
                              {entry.code}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {!useBackupCodeMode && isFourDigitOtpExpected ? (
                  /* 4 Separate Glassy Digit Boxes (Glassy OTP V4) */
                  <div className="space-y-2">
                    <div
                      dir="ltr"
                      className={`flex items-center justify-center gap-3 sm:gap-3.5 ${
                        otpStatus === 'error' ? 'animate-otp-shake' : ''
                      }`}
                    >
                      {[0, 1, 2, 3].map((idx) => {
                        const val = otpDigits[idx] ?? '';
                        return (
                          <input
                            key={idx}
                            ref={(el) => {
                              otpBoxRefs.current[idx] = el;
                            }}
                            type="text"
                            inputMode="numeric"
                            autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                            aria-label={OTP_BOX_LABELS[idx]}
                            data-testid={`auth-otp-box-${idx}`}
                            value={val}
                            onChange={(e) => handleOtpBoxChange(idx, e.target.value)}
                            onKeyDown={(e) => handleOtpBoxKeyDown(idx, e)}
                            onPaste={handleOtpPaste}
                            className={`w-14 h-16 sm:w-16 sm:h-[70px] rounded-2xl border-2 text-center text-2xl font-black tabular-nums text-white bg-slate-950/70 transition-all focus:outline-none ${
                              otpStatus === 'error'
                                ? 'border-rose-400/85 shadow-[0_0_24px_rgba(244,63,94,0.36)]'
                                : val
                                  ? 'border-sky-300/85 shadow-[0_0_26px_rgba(56,189,248,0.38)]'
                                  : 'border-white/20 focus:border-sky-300 focus:shadow-[0_0_32px_rgba(56,189,248,0.52)]'
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  /* Backup Code or Legacy >4-char PIN Input */
                  <div>
                    <label
                      htmlFor="verify-2fa-input"
                      className="block text-xs font-semibold text-slate-300 mb-1.5"
                    >
                      {useBackupCodeMode ? 'کلید پشتیبان بازیابی (Backup Code)' : 'کد تایید دو مرحله‌ای'}
                    </label>
                    <input
                      id="verify-2fa-input"
                      data-testid={useBackupCodeMode ? 'auth-backup-code-input' : 'auth-2fa-pin-input'}
                      type="text"
                      dir="ltr"
                      required
                      value={enteredCode}
                      onChange={(e) => {
                        setEnteredCode(e.target.value);
                        if (error) setError('');
                        if (otpStatus === 'error') setOtpStatus('idle');
                      }}
                      placeholder={useBackupCodeMode ? 'RB-XXXX-XXXX' : 'کد امنیتی'}
                      className="w-full min-w-0 min-h-[48px] px-4 rounded-2xl border-2 border-white/15 bg-slate-950/70 text-center text-base font-bold tracking-widest tabular-nums text-white focus:outline-none focus:border-sky-400 focus:shadow-[0_0_20px_rgba(56,189,248,0.3)]"
                    />
                  </div>
                )}

                {error && (
                  <p
                    role="alert"
                    className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/30 text-xs font-bold text-rose-200 text-center leading-relaxed"
                  >
                    {error}
                  </p>
                )}

                {hasBackupCodes && (
                  <div className="text-center">
                    <button
                      type="button"
                      data-testid="auth-use-backup-code-toggle"
                      onClick={() => {
                        setUseBackupCodeMode((v) => !v);
                        setEnteredCode('');
                        setOtpDigits(['', '', '', '']);
                        setOtpStatus('idle');
                        setError('');
                      }}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 rounded-xl text-xs font-semibold text-sky-300 hover:text-sky-200 hover:bg-sky-400/10 transition-colors cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {useBackupCodeMode
                          ? 'بازگشت به ورود با کد ۴ رقمی'
                          : 'دسترسی ندارید؟ ورود با کلید پشتیبان'}
                      </span>
                    </button>
                  </div>
                )}

                <div className="flex items-center gap-2.5 pt-1">
                  {mode !== 'verify_switch' && (
                    <button
                      type="button"
                      onClick={() => {
                        setStep('form');
                        setError('');
                        setOtpStatus('idle');
                      }}
                      className="min-h-[46px] px-4 rounded-xl border border-white/15 bg-white/[0.04] hover:bg-white/10 text-xs font-bold text-slate-200 cursor-pointer transition-colors"
                    >
                      بازگشت
                    </button>
                  )}
                  <button
                    type="submit"
                    data-testid="auth-2fa-verify-btn"
                    className="flex-1 min-h-[46px] rounded-xl bg-gradient-to-r from-sky-400 to-cyan-300 hover:brightness-105 text-slate-950 text-sm font-black shadow-[0_10px_26px_rgba(56,189,248,0.28)] flex items-center justify-center gap-2 cursor-pointer transition-all"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>تایید و ورود به حساب</span>
                  </button>
                </div>

                {!pendingAccount && (
                  <div className="pt-1 flex justify-center">
                    <button
                      type="button"
                      data-testid="auth-otp-support-btn"
                      onClick={handleOpenSupportRecovery}
                      className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs font-bold text-sky-200 hover:text-white transition-colors cursor-pointer"
                    >
                      <LifeBuoy className="w-4 h-4 shrink-0 text-sky-300" />
                      <span>پشتیبانی (فراموشی کد دو مرحله‌ای)</span>
                    </button>
                  </div>
                )}
              </form>
            )}
          </div>
        </div>
      )}

      {/* Support 2FA Code Recovery Overlay */}
      {supportOpen && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="auth-2fa-recovery-modal"
          onClick={() => setSupportOpen(false)}
          className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-black/80 backdrop-blur-md p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md my-auto rounded-[28px] border border-sky-400/35 bg-slate-950/95 p-5 sm:p-6 shadow-[0_24px_80px_rgba(2,6,23,0.9),0_0_50px_rgba(56,189,248,0.2)] space-y-4 text-right"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-sky-500/15 border border-sky-400/35 text-sky-300 flex items-center justify-center">
                  <LifeBuoy className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-white">پشتیبانی و بازیابی کد دو مرحله‌ای</h4>
                  <p className="text-[11px] text-slate-400">
                    اطلاعات حساب و دلیل فراموشی را ثبت کنید تا کد تایید بازیابی شود
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSupportOpen(false)}
                aria-label="بستن پشتیبانی"
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleRecoverPinSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1.5">
                  نام کاربری (@آیدی) یا شماره موبایل
                </label>
                <input
                  type="text"
                  dir="ltr"
                  data-testid="auth-recovery-identifier-input"
                  value={supportIdentifier}
                  onChange={(e) => {
                    setSupportIdentifier(e.target.value);
                    if (supportError) setSupportError('');
                  }}
                  placeholder="@Reza یا 09023542281"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-black/50 border border-white/15 text-sm text-left text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1.5">
                  دلیل فراموشی یا گم شدن کد تایید
                </label>
                <textarea
                  rows={3}
                  data-testid="auth-recovery-reason-input"
                  value={supportReason}
                  onChange={(e) => {
                    setSupportReason(e.target.value);
                    if (supportError) setSupportError('');
                  }}
                  placeholder="مثلاً: کد ۴ رقمی را یادداشت نکرده بودم یا گوشی را عوض کردم..."
                  className="w-full p-3 rounded-xl bg-black/50 border border-white/15 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400 resize-none"
                />
              </div>

              {supportError && (
                <p
                  role="alert"
                  className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-400/30 text-xs font-bold text-rose-200"
                >
                  {supportError}
                </p>
              )}

              <button
                type="submit"
                data-testid="auth-recovery-submit-btn"
                className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-sky-400 to-cyan-300 text-slate-950 text-xs sm:text-sm font-black shadow-md hover:brightness-105 cursor-pointer"
              >
                دریافت کد تایید دو مرحله‌ای
              </button>
            </form>

            {recoveredPinResult && (
              <div
                data-testid="auth-recovery-result-card"
                className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 space-y-2.5 text-center"
              >
                <p className="text-xs font-bold text-emerald-200">
                  کد تایید حساب {recoveredPinResult.accountName} ({recoveredPinResult.username}) بازیابی شد:
                </p>
                <p
                  dir="ltr"
                  data-testid="auth-recovered-pin-value"
                  className="text-2xl font-black tracking-[0.3em] text-white tabular-nums"
                >
                  {recoveredPinResult.twoFactorPin}
                </p>
                {step === 'two_factor' && (
                  <button
                    type="button"
                    data-testid="auth-apply-recovered-pin-btn"
                    onClick={() => applyRecoveredPinToOtp(recoveredPinResult.twoFactorPin)}
                    className="w-full min-h-[38px] rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black cursor-pointer"
                  >
                    پر کردن خودکار کد در کادر تایید
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
