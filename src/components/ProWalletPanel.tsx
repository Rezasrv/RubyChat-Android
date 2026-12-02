import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  FileText,
  Plus,
  Receipt,
  Search,
  Send,
  ShieldCheck,
  Smartphone,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { DirectoryUser, WalletTransaction } from '../types/rubika';
import type { WalletOperationInput } from '../utils/superAppLogic';
import { formatToman, toPersianDigits } from '../utils/chatLogic';

interface ProWalletPanelProps {
  balance: number;
  transactions: WalletTransaction[];
  ownerName: string;
  ownerPhone: string;
  isPremium?: boolean;
  directoryUsers: DirectoryUser[];
  onWalletOp: (input: WalletOperationInput) => { ok: boolean; error?: string };
}

type WalletActionModal = 'topup' | 'transfer' | 'mobile' | 'bill' | null;

export const ProWalletPanel: React.FC<ProWalletPanelProps> = ({
  balance,
  transactions,
  ownerName,
  ownerPhone,
  isPremium,
  directoryUsers,
  onWalletOp,
}) => {
  const [actionModal, setActionModal] = useState<WalletActionModal>(null);
  const [amountInput, setAmountInput] = useState('250000');
  const [targetInput, setTargetInput] = useState('۰۹۱۲۳۴۵۶۷۸۹');
  const [selectedContactHandle, setSelectedContactHandle] = useState(
    directoryUsers[0]?.username || '@sara_design'
  );
  const [noteInput, setNoteInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [instantSuccessMsg, setInstantSuccessMsg] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCat, setFilterCat] = useState<'all' | WalletTransaction['category']>('all');
  const [selectedReceipt, setSelectedReceipt] = useState<WalletTransaction | null>(null);

  const INSTANT_TOPUP_PRESETS = [100000, 250000, 500000, 1000000];

  const handleInstantTopUp = (presetAmount: number) => {
    const res = onWalletOp({
      mode: 'credit',
      amount: presetAmount,
      title: 'شارژ آنی کیف پول روبی‌پی',
      subtitle: 'درگاه مستقیم شاپرک · شارژ فوری',
      category: 'topup',
    });
    if (res.ok) {
      setErrorMsg('');
      setInstantSuccessMsg(`${formatToman(presetAmount)} به موجودی کیف پول اضافه شد.`);
      window.setTimeout(() => setInstantSuccessMsg(null), 3500);
    } else {
      setErrorMsg(res.error || 'شارژ آنی انجام نشد.');
    }
  };

  const stats = useMemo(() => {
    let totalIn = 0;
    let totalOut = 0;
    for (const tx of transactions) {
      if (tx.amount >= 0) totalIn += tx.amount;
      else totalOut += Math.abs(tx.amount);
    }
    return { totalIn, totalOut };
  }, [transactions]);

  const chartData = useMemo(() => {
    const recent = [...transactions].slice(0, 6).reverse();
    if (recent.length === 0) {
      return [
        { name: 'شنبه', inAmount: 500, outAmount: 120 },
        { name: 'یکشنبه', inAmount: 900, outAmount: 240 },
        { name: 'امروز', inAmount: 1500, outAmount: 233 },
      ];
    }
    return recent.map((tx, idx) => ({
      name: toPersianDigits(`${idx + 1}`),
      inAmount: tx.amount > 0 ? Math.round(tx.amount / 1000) : 0,
      outAmount: tx.amount < 0 ? Math.round(Math.abs(tx.amount) / 1000) : 0,
    }));
  }, [transactions]);

  const filteredTx = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (filterCat !== 'all' && tx.category !== filterCat) return false;
      if (!q) return true;
      return (
        tx.title.toLowerCase().includes(q) ||
        tx.subtitle.toLowerCase().includes(q)
      );
    });
  }, [transactions, searchQuery, filterCat]);

  const handleSubmitOp = () => {
    const num = Number(amountInput.replace(/[^\d]/g, ''));
    if (!Number.isFinite(num) || num <= 0) {
      setErrorMsg('لطفاً مبلغ معتبر به تومان وارد کنید.');
      return;
    }

    let op: WalletOperationInput;
    if (actionModal === 'topup') {
      op = {
        mode: 'credit',
        amount: num,
        title: 'افزایش موجودی کیف پول روبی‌پی',
        subtitle: `کارت بانکی · ${noteInput.trim() || '۶۰۳۷-۹۹۷۴'}`,
        category: 'topup',
      };
    } else if (actionModal === 'transfer') {
      const peer = directoryUsers.find((u) => u.username === selectedContactHandle);
      op = {
        mode: 'debit',
        amount: num,
        title: `انتقال وجه به ${peer?.name || selectedContactHandle}`,
        subtitle: `${selectedContactHandle}${noteInput.trim() ? ` · ${noteInput.trim()}` : ''}`,
        category: 'transfer',
      };
    } else if (actionModal === 'mobile') {
      op = {
        mode: 'debit',
        amount: num,
        title: 'خرید شارژ و بسته اینترنت',
        subtitle: targetInput.trim() || ownerPhone,
        category: 'mobile',
      };
    } else {
      op = {
        mode: 'debit',
        amount: num,
        title: 'پرداخت قبض خدماتی',
        subtitle: `شناسه ${targetInput.trim() || '۸۴۹۲۰۱۱۵'}`,
        category: 'bill',
      };
    }

    const res = onWalletOp(op);
    if (!res.ok) {
      setErrorMsg(res.error || 'تراکنش انجام نشد.');
      return;
    }
    setErrorMsg('');
    setNoteInput('');
    setActionModal(null);
  };

  return (
    <div data-testid="wallet-coming-soon-panel" className="space-y-4">
      <div
        data-testid="wallet-coming-soon-banner"
        className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-center justify-between gap-3"
      >
        <div className="space-y-0.5">
          <p className="text-xs sm:text-sm font-extrabold text-amber-900 dark:text-amber-200">
            کیف پول هوشمند روبی‌پی به‌زودی فعال می‌شود
          </p>
          <p className="text-[11px] text-amber-700 dark:text-amber-300">
            درگاه پرداخت، شارژ آنی، انتقال وجه و پرداخت قبض موقتاً غیرفعال است.
          </p>
        </div>
        <span className="px-3 py-1 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold shrink-0">
          بزودی...
        </span>
      </div>

      {/* Virtual Glass Bank Card */}
      <div className="relative overflow-hidden rounded-3xl p-5 text-white bg-gradient-to-br from-slate-900 via-teal-900 to-emerald-700 shadow-xl opacity-90">
        <div className="absolute -left-10 -top-10 w-40 h-40 rounded-full bg-teal-400/20 blur-2xl pointer-events-none" />
        <div className="absolute -right-8 -bottom-10 w-36 h-36 rounded-full bg-amber-400/15 blur-2xl pointer-events-none" />

        <div className="relative flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs text-teal-200 font-semibold">
              <Wallet className="w-4 h-4" />
              کیف پول هوشمند روبی‌پی
              <span className="px-2 py-0.5 rounded-lg bg-amber-400 text-slate-950 text-[10px] font-extrabold">
                بزودی...
              </span>
            </div>
            <div className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums">
              {formatToman(balance)}
            </div>
            <div className="mt-1 text-[11px] text-slate-200/85 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
              شبا و درگاه امن شاپرک · {ownerName}
            </div>
          </div>

          <div className="flex flex-col items-end gap-2">
            <span className="px-2.5 py-1 rounded-xl bg-white/15 backdrop-blur text-[11px] font-bold">
              {isPremium ? 'کارت ویژه VIP' : 'کارت استاندارد'}
            </span>
            <span dir="ltr" className="text-[11px] font-mono text-teal-100/90">
              6037 •••• •••• {toPersianDigits(ownerPhone.slice(-4) || '2281')}
            </span>
          </div>
        </div>

        {/* Income / Expense mini metrics */}
        <div className="relative mt-4 pt-3 border-t border-white/15 grid grid-cols-2 gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-xl bg-emerald-500/25 flex items-center justify-center">
              <ArrowDownLeft className="w-4 h-4 text-emerald-300" />
            </span>
            <div>
              <div className="text-[10px] text-slate-300">کل واریزی‌ها</div>
              <div className="font-bold tabular-nums">{formatToman(stats.totalIn)}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-xl bg-rose-500/25 flex items-center justify-center">
              <ArrowUpRight className="w-4 h-4 text-rose-300" />
            </span>
            <div>
              <div className="text-[10px] text-slate-300">کل پرداخت‌ها</div>
              <div className="font-bold tabular-nums">{formatToman(stats.totalOut)}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions (Disabled - Coming Soon) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 opacity-60">
        <button
          type="button"
          disabled
          data-testid="wallet-action-topup-disabled"
          className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex flex-col items-center gap-1.5 cursor-not-allowed"
        >
          <Plus className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          <span className="text-xs font-bold text-slate-800 dark:text-slate-100">شارژ کیف پول</span>
          <span className="text-[10px] font-extrabold text-amber-700 dark:text-amber-300">بزودی...</span>
        </button>

        <button
          type="button"
          disabled
          data-testid="wallet-action-transfer-disabled"
          className="p-3 rounded-2xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 flex flex-col items-center gap-1.5 cursor-not-allowed"
        >
          <Send className="w-5 h-5 text-sky-600 dark:text-sky-400" />
          <span className="text-xs font-bold text-slate-800 dark:text-slate-100">انتقال به مخاطب</span>
          <span className="text-[10px] font-extrabold text-amber-700 dark:text-amber-300">بزودی...</span>
        </button>

        <button
          type="button"
          disabled
          data-testid="wallet-action-mobile-disabled"
          className="p-3 rounded-2xl bg-violet-50 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-800 flex flex-col items-center gap-1.5 cursor-not-allowed"
        >
          <Smartphone className="w-5 h-5 text-violet-600 dark:text-violet-400" />
          <span className="text-xs font-bold text-slate-800 dark:text-slate-100">شارژ و بسته</span>
          <span className="text-[10px] font-extrabold text-amber-700 dark:text-amber-300">بزودی...</span>
        </button>

        <button
          type="button"
          disabled
          data-testid="wallet-action-bill-disabled"
          className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex flex-col items-center gap-1.5 cursor-not-allowed"
        >
          <FileText className="w-5 h-5 text-amber-600 dark:text-amber-400" />
          <span className="text-xs font-bold text-slate-800 dark:text-slate-100">پرداخت قبض</span>
          <span className="text-[10px] font-extrabold text-amber-700 dark:text-amber-300">بزودی...</span>
        </button>
      </div>

      {/* Instant 1-Click Top-Up Presets (Disabled - Coming Soon) */}
      <div
        data-testid="wallet-instant-topup-section"
        className="p-3.5 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-800/70 space-y-2.5 opacity-60"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>دکمه‌های شارژ آنی کیف پول</span>
          </span>
          <span className="text-[10px] font-extrabold text-amber-700 dark:text-amber-300">
            بزودی...
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {INSTANT_TOPUP_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              disabled
              data-testid={`wallet-instant-topup-${preset}`}
              className="min-h-[38px] px-2.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-700 text-[11px] font-extrabold text-emerald-800 dark:text-emerald-200 cursor-not-allowed tabular-nums"
            >
              +{toPersianDigits(preset.toLocaleString('en-US'))} تومان
            </button>
          ))}
        </div>
      </div>

      {/* Action Form Drawer */}
      {actionModal && (
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-teal-300 dark:border-teal-700 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-900 dark:text-white">
              {actionModal === 'topup'
                ? 'افزایش موجودی کیف پول'
                : actionModal === 'transfer'
                ? 'انتقال مستقیم به کاربر روبی‌چت'
                : actionModal === 'mobile'
                ? 'خرید شارژ و بسته اینترنت'
                : 'پرداخت آنلاین قبض'}
            </h4>
            <button
              type="button"
              onClick={() => setActionModal(null)}
              className="text-xs text-slate-500 hover:text-slate-700 dark:hover:text-slate-200"
            >
              انصراف
            </button>
          </div>

          {actionModal === 'transfer' && (
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                انتخاب گیرنده
              </label>
              <select
                value={selectedContactHandle}
                onChange={(e) => setSelectedContactHandle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100"
              >
                {directoryUsers.map((u) => (
                  <option key={u.id} value={u.username}>
                    {u.name} ({u.username})
                  </option>
                ))}
              </select>
            </div>
          )}

          {(actionModal === 'mobile' || actionModal === 'bill') && (
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {actionModal === 'mobile' ? 'شماره موبایل' : 'شناسه قبض'}
              </label>
              <input
                type="text"
                dir="ltr"
                value={targetInput}
                onChange={(e) => setTargetInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                مبلغ (تومان)
              </label>
              <input
                type="number"
                dir="ltr"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                توضیح / یادداشت
              </label>
              <input
                type="text"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="اختیاری"
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs font-semibold text-rose-600">{errorMsg}</p>
          )}

          <button
            type="button"
            onClick={handleSubmitOp}
            className="w-full py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-950 text-xs font-bold transition-colors cursor-pointer"
          >
            تایید و ثبت تراکنش
          </button>
        </div>
      )}

      {/* Analytics Recharts */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">
            نمودار جریان مالی کیف پول (هزار تومان)
          </h4>
          <span className="text-[11px] text-teal-600 dark:text-teal-400 font-semibold">
            {toPersianDigits(transactions.length)} تراکنش ثبت‌شده
          </span>
        </div>
        <div className="h-36 w-full min-w-[200px]" dir="ltr">
          <ResponsiveContainer width="100%" height={144} minWidth={200} minHeight={144}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="walletInGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0d9488" stopOpacity={0.45} />
                  <stop offset="95%" stopColor="#0d9488" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="name" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} width={34} />
              <Tooltip />
              <Area
                type="monotone"
                dataKey="inAmount"
                name="واریزی"
                stroke="#0d9488"
                fill="url(#walletInGrad)"
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="outAmount"
                name="برداشت"
                stroke="#e11d48"
                fillOpacity={0.12}
                fill="#e11d48"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Ledger Search + Filter */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="جستجو در تراکنش‌ها..."
              className="w-full pr-9 pl-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 outline-none"
            />
          </div>
          <select
            value={filterCat}
            onChange={(e) => setFilterCat(e.target.value as 'all' | WalletTransaction['category'])}
            className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none"
          >
            <option value="all">همه دسته‌ها</option>
            <option value="topup">واریز</option>
            <option value="transfer">انتقال وجه</option>
            <option value="mobile">شارژ</option>
            <option value="bill">قبض</option>
            <option value="premium">پرمیوم</option>
          </select>
        </div>

        <div className="space-y-2 max-h-64 overflow-y-auto">
          {filteredTx.map((tx) => {
            const isCredit = tx.amount >= 0;
            return (
              <button
                key={tx.id}
                type="button"
                onClick={() => setSelectedReceipt(tx)}
                className="w-full p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-3 text-right transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      isCredit
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                    }`}
                  >
                    {isCredit ? (
                      <ArrowDownLeft className="w-4 h-4" />
                    ) : (
                      <ArrowUpRight className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {tx.title}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {tx.subtitle} · {tx.createdAt}
                    </div>
                  </div>
                </div>
                <div className="text-left shrink-0">
                  <div
                    className={`text-xs font-extrabold tabular-nums ${
                      isCredit ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {isCredit ? '+' : '-'}
                    {formatToman(Math.abs(tx.amount))}
                  </div>
                  <div className="text-[10px] text-slate-400 flex items-center justify-end gap-1 mt-0.5">
                    <Receipt className="w-3 h-3" />
                    رسید
                  </div>
                </div>
              </button>
            );
          })}
          {filteredTx.length === 0 && (
            <div className="text-center py-6 text-xs text-slate-400">
              تراکنشی با این مشخصات یافت نشد.
            </div>
          )}
        </div>
      </div>

      {/* Receipt preview */}
      {selectedReceipt && (
        <div className="p-4 rounded-2xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-bold text-teal-800 dark:text-teal-200">
              <CheckCircle2 className="w-4 h-4 text-teal-600" />
              رسید رسمی تراکنش روبی‌پی
            </div>
            <button
              type="button"
              onClick={() => setSelectedReceipt(null)}
              className="text-[11px] text-slate-500 hover:underline"
            >
              بستن
            </button>
          </div>
          <div className="text-xs text-slate-700 dark:text-slate-200 flex justify-between">
            <span>عنوان:</span>
            <span className="font-bold">{selectedReceipt.title}</span>
          </div>
          <div className="text-xs text-slate-700 dark:text-slate-200 flex justify-between">
            <span>مبلغ:</span>
            <span className="font-bold tabular-nums">
              {formatToman(Math.abs(selectedReceipt.amount))}
            </span>
          </div>
          <div className="text-xs text-slate-700 dark:text-slate-200 flex justify-between">
            <span>زمان و مرجع:</span>
            <span>{selectedReceipt.createdAt} · {selectedReceipt.subtitle}</span>
          </div>
        </div>
      )}
    </div>
  );
};
