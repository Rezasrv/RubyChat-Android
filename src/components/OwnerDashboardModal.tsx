import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  BarChart3,
  Check,
  Clock,
  ExternalLink,
  Filter,
  Headphones,
  History,
  KeyRound,
  LogIn,
  MessageSquare,
  Search,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  UserX,
  Users,
  X,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  Chat,
  DirectoryUser,
  ModerationReport,
  RubinoPost,
  Story,
  TerminatedAccountRecord,
} from '../types/rubika';
import { SEED_USER_AUDIT_THREADS } from '../data/seedData';
import { toPersianDigits } from '../utils/chatLogic';
import {
  buildOwnerAnalyticsData,
  buildOwnerModerationItems,
  buildUserActivityHistory,
  filterOwnerModerationItems,
  type OwnerModerationItem,
  type ViolationCategory,
} from '../utils/moderationLogic';

interface OwnerDashboardModalProps {
  open: boolean;
  reports: ModerationReport[];
  chats: Chat[];
  posts: RubinoPost[];
  stories?: Story[];
  directoryUsers: DirectoryUser[];
  terminatedAccounts: TerminatedAccountRecord[];
  onClose: () => void;
  onResolveReport: (reportId: string, action: 'ban_24h' | 'dismiss') => void;
  onOwnerOpenUserChat?: (target: { username: string; phone?: string; name?: string }) => void;
  onJumpToRubinoPost?: (postId: string) => void;
  onJumpToChat?: (chatId: string) => void;
  onImpersonateUser?: (target: { username: string; phone?: string; name?: string }) => void;
  onOwnerTerminateAccount?: (
    target: { username: string; phone?: string; name?: string },
    reason?: string
  ) => { ok: boolean; error?: string };
  onOpenSupportConsole?: () => void;
  supportWaitingCount?: number;
}

type DashboardFilter = ViolationCategory | 'pending';

const FILTER_TABS: { id: DashboardFilter; label: string }[] = [
  { id: 'all', label: 'همه گزارش‌ها' },
  { id: 'political', label: 'تخلفات سیاسی' },
  { id: 'spam', label: 'هرزنامه (اسپم)' },
  { id: 'phishing', label: 'فیشینگ و کلاهبرداری' },
  { id: 'pending', label: 'در انتظار بررسی' },
];

const STATUS_LABEL: Record<OwnerModerationItem['status'], string> = {
  pending: 'در انتظار بررسی',
  detected: 'شناسایی هوشمند',
  banned_24h: 'مسدود ۲۴ ساعته',
  dismissed: 'رد شده',
};

const ChartTooltipBox = ({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; color?: string }>;
  label?: string;
}) => {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-xl bg-slate-900 text-white border border-slate-700 px-3 py-2 text-xs shadow-xl space-y-1">
      {label && <p className="font-extrabold text-teal-300">{label}</p>}
      {payload.map((entry, idx) => (
        <p key={idx} className="flex items-center justify-between gap-3 tabular-nums">
          <span>{entry.name}:</span>
          <span className="font-bold">{toPersianDigits(entry.value ?? 0)}</span>
        </p>
      ))}
    </div>
  );
};

export const OwnerDashboardModal: React.FC<OwnerDashboardModalProps> = ({
  open,
  reports,
  chats,
  posts,
  stories = [],
  directoryUsers,
  terminatedAccounts,
  onClose,
  onResolveReport,
  onOwnerOpenUserChat,
  onJumpToRubinoPost,
  onJumpToChat,
  onImpersonateUser,
  onOwnerTerminateAccount,
  onOpenSupportConsole,
  supportWaitingCount = 0,
}) => {
  const [filter, setFilter] = useState<DashboardFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [historyTarget, setHistoryTarget] = useState<{
    username: string;
    name: string;
  } | null>(null);

  const allItems = useMemo(
    () =>
      buildOwnerModerationItems({
        reports,
        chats,
        posts,
        auditThreads: SEED_USER_AUDIT_THREADS,
      }),
    [reports, chats, posts]
  );

  const analytics = useMemo(
    () => buildOwnerAnalyticsData(allItems, directoryUsers, terminatedAccounts),
    [allItems, directoryUsers, terminatedAccounts]
  );

  const filteredItems = useMemo(
    () => filterOwnerModerationItems(allItems, filter, searchQuery),
    [allItems, filter, searchQuery]
  );

  const selectedUserHistory = useMemo(() => {
    if (!historyTarget) return [];
    return buildUserActivityHistory({
      targetUsername: historyTarget.username,
      targetName: historyTarget.name,
      chats,
      posts,
      reports,
      stories,
    });
  }, [historyTarget, chats, posts, reports, stories]);

  if (!open) return null;

  const handleInspect = (item: OwnerModerationItem) => {
    onClose();
    if (item.targetPostId && onJumpToRubinoPost) {
      onJumpToRubinoPost(item.targetPostId);
      return;
    }
    if (item.chatId && onJumpToChat) {
      onJumpToChat(item.chatId);
      return;
    }
    onOwnerOpenUserChat?.({
      username: item.targetUsername,
      name: item.targetName,
    });
  };

  const handleTerminate = (item: OwnerModerationItem) => {
    if (!onOwnerTerminateAccount) return;
    const res = onOwnerTerminateAccount(
      { username: item.targetUsername, name: item.targetName },
      `مسدودی دائم به علت ${item.categoryLabel}: ${item.reasonLabel}`
    );
    setNotice(
      res.ok
        ? `حساب ${item.targetName} (${item.targetUsername}) برای همیشه مسدود و پاک شد.`
        : res.error ?? 'امکان حذف این حساب وجود ندارد.'
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="owner-dashboard-title"
      data-testid="owner-fullscreen-dashboard"
      className="fixed inset-0 z-[65] bg-[#0b101b] text-slate-100 flex flex-col overflow-hidden"
    >
      {/* Ambient radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(56,189,248,0.12),transparent_42%),radial-gradient(circle_at_bottom_left,rgba(99,102,241,0.12),transparent_46%)]"
      />

      {/* Top Glass Header */}
      <header className="relative z-10 px-4 sm:px-6 py-3.5 bg-[#101726]/90 backdrop-blur-xl border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-sky-400 to-cyan-500 text-slate-950 flex items-center justify-center shrink-0 shadow-[0_0_18px_rgba(56,189,248,0.4)]">
            <KeyRound className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2
              id="owner-dashboard-title"
              className="text-sm sm:text-base font-black text-white truncate"
            >
              داشبورد فرماندهی مالک و پایش هوشمند (Reza)
            </h2>
            <p className="text-[11px] text-slate-400 truncate">
              تحلیل آماری تخلفات سیاسی، هرزنامه و فیشینگ · مدیریت مستقیم حساب‌ها و گزارش‌ها
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onOpenSupportConsole && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSupportConsole();
              }}
              className="min-h-[40px] px-3.5 rounded-xl bg-gradient-to-r from-sky-400 to-cyan-300 hover:brightness-105 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 shadow-[0_0_16px_rgba(56,189,248,0.3)]"
            >
              <Headphones className="w-4 h-4" />
              <span className="hidden sm:inline">پشتیبانی زنده</span>
              {supportWaitingCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-slate-950 text-sky-300 text-[10px] font-black tabular-nums">
                  {toPersianDigits(supportWaitingCount)}
                </span>
              )}
            </button>
          )}
          <button
            type="button"
            data-testid="owner-dashboard-close-btn"
            onClick={onClose}
            aria-label="بستن داشبورد مالک"
            className="min-h-[40px] px-3.5 rounded-xl border border-white/15 bg-white/5 text-xs font-bold text-slate-200 hover:bg-white/10 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <X className="w-4 h-4" />
            <span>بستن</span>
          </button>
        </div>
      </header>

      {/* Main Scrollable Workspace */}
      <div className="relative z-10 flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-5 max-w-7xl w-full mx-auto">
        {notice && (
          <div
            role="status"
            className="p-3.5 rounded-2xl bg-sky-500/15 border border-sky-400/35 text-xs font-bold text-sky-200 flex items-center justify-between gap-2 backdrop-blur-md"
          >
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="بستن اعلان"
              className="text-sky-300 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Glowing Midnight Glass KPI Cards */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
          <div className="p-4 rounded-2xl bg-[#131b2e]/90 border border-rose-500/25 shadow-[0_8px_28px_rgba(244,63,94,0.08)]">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>تخلفات سیاسی</span>
              <span className="w-7 h-7 rounded-lg bg-rose-500/15 text-rose-400 flex items-center justify-center">
                <ShieldAlert className="w-4 h-4" />
              </span>
            </div>
            <p className="text-2xl font-black text-rose-400 mt-2 tabular-nums">
              {toPersianDigits(analytics.politicalCount)}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              نیازمند پایش اولویت‌دار
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#131b2e]/90 border border-amber-500/25 shadow-[0_8px_28px_rgba(245,158,11,0.08)]">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>هرزنامه و تبلیغات</span>
              <span className="w-7 h-7 rounded-lg bg-amber-500/15 text-amber-400 flex items-center justify-center">
                <AlertTriangle className="w-4 h-4" />
              </span>
            </div>
            <p className="text-2xl font-black text-amber-400 mt-2 tabular-nums">
              {toPersianDigits(analytics.spamCount)}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              پیام‌های اسپم و رگباری
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#131b2e]/90 border border-sky-400/25 shadow-[0_8px_28px_rgba(56,189,248,0.1)]">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>در صف بررسی مالک</span>
              <span className="w-7 h-7 rounded-lg bg-sky-500/15 text-sky-400 flex items-center justify-center">
                <BarChart3 className="w-4 h-4" />
              </span>
            </div>
            <p className="text-2xl font-black text-sky-400 mt-2 tabular-nums">
              {toPersianDigits(analytics.pendingCount)}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              از مجموع {toPersianDigits(analytics.totalItems)} مورد ثبت‌شده
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#131b2e]/90 border border-emerald-500/25 shadow-[0_8px_28px_rgba(16,185,129,0.08)]">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>کاربران فعال · حذف‌شده</span>
              <span className="w-7 h-7 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
                <Users className="w-4 h-4" />
              </span>
            </div>
            <p className="text-xl sm:text-2xl font-black text-white mt-2 tabular-nums flex items-baseline gap-2">
              <span>
                {toPersianDigits(analytics.activeUsersCount)}{' '}
                <span className="text-xs font-bold text-slate-400">فعال</span>
              </span>
              <span className="text-slate-600 text-base">/</span>
              <span className="text-rose-400">
                {toPersianDigits(analytics.terminatedCount)}{' '}
                <span className="text-xs font-bold">حذف‌شده</span>
              </span>
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              وضعیت لحظه‌ای حساب‌های شبکه
            </p>
          </div>
        </section>

        {/* Recharts Row */}
        <section
          data-testid="owner-dashboard-charts"
          className="grid grid-cols-1 lg:grid-cols-12 gap-4"
        >
          {/* Trend Area Chart */}
          <div className="lg:col-span-5 p-4 rounded-2xl bg-[#131b2e]/90 border border-white/10 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs sm:text-sm font-extrabold text-white flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-sky-400" />
                <span>روند ۷ روزه تخلفات شناسایی‌شده</span>
              </h3>
              <span className="text-[11px] text-slate-400">هفته جاری</span>
            </div>
            <div className="h-56 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%" minWidth={200} minHeight={200}>
                <AreaChart data={analytics.dailyTrendChart}>
                  <defs>
                    <linearGradient id="polGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="spamGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.45} />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} width={28} />
                  <Tooltip content={<ChartTooltipBox />} />
                  <Area
                    type="monotone"
                    dataKey="political"
                    name="سیاسی"
                    stroke="#f43f5e"
                    strokeWidth={2.2}
                    fill="url(#polGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="spam"
                    name="هرزنامه"
                    stroke="#38bdf8"
                    strokeWidth={2.2}
                    fill="url(#spamGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Category Bar Chart */}
          <div className="lg:col-span-4 p-4 rounded-2xl bg-[#131b2e]/90 border border-white/10 space-y-3">
            <h3 className="text-xs sm:text-sm font-extrabold text-white">
              تفکیک دسته‌بندی تخلفات
            </h3>
            <div className="h-56 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%" minWidth={200} minHeight={200}>
                <BarChart data={analytics.categoryChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.45} />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} width={28} allowDecimals={false} />
                  <Tooltip content={<ChartTooltipBox />} />
                  <Bar dataKey="count" name="تعداد" radius={[8, 8, 0, 0]}>
                    {analytics.categoryChart.map((entry, idx) => (
                      <Cell key={idx} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Share Pie Chart */}
          <div className="lg:col-span-3 p-4 rounded-2xl bg-[#131b2e]/90 border border-white/10 space-y-3">
            <h3 className="text-xs sm:text-sm font-extrabold text-white">
              سهم نوع تخلف
            </h3>
            <div className="h-44 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%" minWidth={180} minHeight={160}>
                <PieChart>
                  <Pie
                    data={analytics.categoryChart.filter((c) => c.count > 0)}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={38}
                    outerRadius={62}
                    paddingAngle={3}
                    isAnimationActive={false}
                  >
                    {analytics.categoryChart
                      .filter((c) => c.count > 0)
                      .map((entry, idx) => (
                        <Cell key={idx} fill={entry.fill} />
                      ))}
                  </Pie>
                  <Tooltip content={<ChartTooltipBox />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              {analytics.categoryChart.map((c) => (
                <div key={c.name} className="flex items-center gap-1.5 text-slate-300">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: c.fill }} />
                  <span className="truncate">{c.name}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Moderation Reports Structured Table */}
        <section className="rounded-2xl bg-[#131b2e]/90 border border-white/10 p-4 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-extrabold text-slate-200 flex items-center gap-1 ml-1">
                <Filter className="w-3.5 h-3.5 text-sky-400" />
                <span>فیلتر تخلف:</span>
              </span>
              {FILTER_TABS.map((tab) => {
                const active = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    data-testid={`owner-filter-${tab.id}`}
                    onClick={() => setFilter(tab.id)}
                    className={`min-h-[36px] px-3 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                      active
                        ? 'bg-sky-400 text-slate-950 font-black shadow-[0_0_12px_rgba(56,189,248,0.35)]'
                        : 'bg-white/5 text-slate-300 hover:bg-white/10 border border-white/10'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full lg:w-72 flex items-center">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 pointer-events-none" />
              <input
                type="search"
                data-testid="owner-dashboard-search-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="جستجوی نام، @آیدی یا متن تخلف..."
                className="w-full min-h-[40px] pr-9 pl-3 rounded-xl bg-[#0b101b] border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>
          </div>

          {filteredItems.length === 0 ? (
            <div className="py-10 text-center space-y-1.5">
              <ShieldCheck className="w-8 h-8 text-emerald-400 mx-auto" />
              <p className="text-xs font-bold text-slate-300">
                موردی مطابق این فیلتر یافت نشد.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-white/10">
              <table
                data-testid="owner-moderation-table"
                className="w-full text-right text-xs border-collapse min-w-[820px]"
              >
                <thead className="bg-[#0e1424] text-slate-200 border-b border-white/10">
                  <tr>
                    <th className="py-3 px-3 font-extrabold">کاربر متخلف</th>
                    <th className="py-3 px-3 font-extrabold">گزارش‌دهنده / منبع</th>
                    <th className="py-3 px-3 font-extrabold">دلیل گزارش و محتوا</th>
                    <th className="py-3 px-3 font-extrabold">زمان و محل</th>
                    <th className="py-3 px-3 font-extrabold">وضعیت</th>
                    <th className="py-3 px-3 font-extrabold">عملیات سریع</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {filteredItems.map((item) => (
                    <tr
                      key={item.id}
                      data-testid={`owner-mod-item-${item.id}`}
                      data-violation-category={item.category}
                      className="bg-[#11192b]/75 hover:bg-[#17223a] align-top transition-colors"
                    >
                      <td className="py-3 px-3 whitespace-nowrap">
                        <p className="font-extrabold text-white">
                          {item.targetName}
                        </p>
                        <p dir="ltr" className="text-[11px] font-semibold text-sky-400 text-right">
                          {item.targetUsername}
                        </p>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <p className="font-bold text-slate-200">
                          {item.reporterName ?? 'گزارش مردمی'}
                        </p>
                        <span
                          className={`inline-block mt-1 text-[10px] font-extrabold ${
                            item.category === 'political'
                              ? 'text-rose-400'
                              : item.category === 'phishing'
                                ? 'text-violet-400'
                                : 'text-amber-400'
                          }`}
                        >
                          {item.categoryLabel}
                        </span>
                      </td>

                      <td className="py-3 px-3 max-w-xs">
                        <p className="font-bold text-slate-100">
                          {item.reasonLabel}
                        </p>
                        <p className="text-[11px] text-slate-300 mt-1 line-clamp-2 bg-[#0b101b] rounded-lg p-2 border border-white/10">
                          {item.contentPreview}
                        </p>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap text-slate-300">
                        <p className="font-semibold flex items-center gap-1">
                          <Clock className="w-3 h-3 text-slate-400" />
                          <span>{item.createdAt}</span>
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {item.chatTitle}
                        </p>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-full text-[10px] font-extrabold ${
                            item.status === 'banned_24h'
                              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                              : item.status === 'dismissed'
                                ? 'bg-white/10 text-slate-400'
                                : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          }`}
                        >
                          {STATUS_LABEL[item.status]}
                        </span>
                      </td>

                      <td className="py-3 px-3">
                        <div className="flex flex-wrap items-center gap-1.5 min-w-[260px]">
                          <button
                            type="button"
                            onClick={() => handleInspect(item)}
                            className="min-h-[32px] px-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-[11px] font-extrabold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>مشاهده محتوای مستقیم</span>
                          </button>

                          <button
                            type="button"
                            data-testid={`owner-history-btn-${item.id}`}
                            onClick={() =>
                              setHistoryTarget({
                                username: item.targetUsername,
                                name: item.targetName,
                              })
                            }
                            className="min-h-[32px] px-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-slate-100 text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                          >
                            <History className="w-3 h-3" />
                            <span>تاریخچه فعالیت</span>
                          </button>

                          {item.reportId && item.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                onClick={() => onResolveReport(item.reportId!, 'ban_24h')}
                                className="min-h-[32px] px-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-extrabold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                              >
                                <Ban className="w-3 h-3" />
                                <span>بررسی سریع ۲۴ ساعته</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onResolveReport(item.reportId!, 'dismiss')}
                                className="min-h-[32px] px-2.5 rounded-lg border border-white/15 text-slate-200 text-[11px] font-bold flex items-center gap-1 hover:bg-white/10 cursor-pointer whitespace-nowrap"
                              >
                                <Check className="w-3 h-3" />
                                <span>رد گزارش</span>
                              </button>
                            </>
                          )}

                          {onImpersonateUser && (
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onImpersonateUser({
                                  username: item.targetUsername,
                                  name: item.targetName,
                                });
                              }}
                              className="min-h-[32px] px-2.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                            >
                              <LogIn className="w-3 h-3" />
                              <span>ورود به حساب</span>
                            </button>
                          )}

                          {onOwnerTerminateAccount && (
                            <button
                              type="button"
                              onClick={() => handleTerminate(item)}
                              className="min-h-[32px] px-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                            >
                              <UserX className="w-3 h-3" />
                              <span>حذف دائم</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* User Activity History Drawer/Modal */}
      {historyTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="تاریخچه فعالیت کاربر"
          data-testid="owner-user-history-modal"
          className="fixed inset-0 z-[75] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-2xl max-h-[82vh] bg-[#101726] text-slate-100 rounded-2xl border border-white/15 shadow-2xl flex flex-col overflow-hidden">
            <header className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <History className="w-5 h-5 text-sky-400 shrink-0" />
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold text-white truncate">
                    تاریخچه کامل فعالیت: {historyTarget.name}
                  </h3>
                  <p dir="ltr" className="text-[11px] text-sky-400 text-right">
                    {historyTarget.username} · {toPersianDigits(selectedUserHistory.length)} رویداد ثبت‌شده
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHistoryTarget(null)}
                aria-label="بستن تاریخچه فعالیت"
                className="p-2 rounded-xl text-slate-400 hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </header>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {selectedUserHistory.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  فعالیت ثبت‌شده‌ای برای این کاربر یافت نشد.
                </div>
              ) : (
                selectedUserHistory.map((ev) => (
                  <div
                    key={ev.id}
                    className="p-3 rounded-xl bg-[#0b101b] border border-white/10 flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                            ev.kind === 'report'
                              ? 'bg-rose-500/20 text-rose-300'
                              : ev.kind === 'post'
                                ? 'bg-indigo-500/20 text-indigo-300'
                                : ev.kind === 'story'
                                  ? 'bg-amber-500/20 text-amber-300'
                                  : 'bg-sky-500/20 text-sky-300'
                          }`}
                        >
                          {ev.kindLabel}
                        </span>
                        <span className="text-xs font-bold text-white truncate">
                          {ev.title}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed break-words">
                        {ev.detail}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <span className="text-[10px] text-slate-400">
                        {ev.timestamp}
                      </span>
                      {ev.chatId && onJumpToChat && (
                        <button
                          type="button"
                          onClick={() => {
                            setHistoryTarget(null);
                            onClose();
                            onJumpToChat(ev.chatId!);
                          }}
                          className="text-[11px] font-bold text-sky-400 hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <MessageSquare className="w-3 h-3" />
                          <span>رفتن به چت</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};


