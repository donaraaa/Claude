import { useMemo } from 'react'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import {
  getCurrentNetWorth, getTotalAssets, getTotalLiabilities,
  getMonthStats, buildNetWorthHistory, calcSpendingScore, scoreGrade,
  opportunityCost, categoryTotals,
} from '../utils/calculations.js'
import { fmt, fmtDate, currentMonth, monthKey } from '../utils/formatting.js'

const StatCard = ({ label, value, sub, color = 'text-gray-900' }) => (
  <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
    <p className="text-xs text-gray-500 font-medium uppercase tracking-wide mb-1">{label}</p>
    <p className={`text-xl font-bold ${color}`}>{value}</p>
    {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
  </div>
)

const ChartTooltip = ({ active, payload, symbol }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-gray-200 rounded-lg px-3 py-2 shadow-lg text-sm">
      <p className="font-semibold text-gray-900">{fmt(payload[0].value, symbol)}</p>
      <p className="text-gray-500">{fmtDate(payload[0].payload.date)}</p>
    </div>
  )
}

export default function Dashboard({ profile, transactions, assets, categories, setPage }) {
  const symbol = profile?.currency ?? '£'
  const thisMonth = currentMonth()
  const yearsToRetirement = Math.max(0, (profile?.targetAge ?? 65) - (profile?.age ?? 30))

  const netWorth = useMemo(() => getCurrentNetWorth(assets), [assets])
  const totalAssets = useMemo(() => getTotalAssets(assets), [assets])
  const totalLiabilities = useMemo(() => getTotalLiabilities(assets), [assets])
  const monthStats = useMemo(() => getMonthStats(transactions, thisMonth), [transactions, thisMonth])
  const nwHistory = useMemo(() => buildNetWorthHistory(assets), [assets])
  const score = useMemo(() => calcSpendingScore(monthStats), [monthStats])
  const grade = scoreGrade(score)

  const recentTxns = useMemo(() =>
    transactions
      .filter(t => monthKey(t.date) === thisMonth)
      .slice(0, 8),
    [transactions, thisMonth]
  )

  const catData = useMemo(() =>
    categoryTotals(recentTxns, categories).slice(0, 4),
    [recentTxns, categories]
  )

  const unnecessaryOC = useMemo(() =>
    opportunityCost(monthStats.unnecessary, profile?.returnRate ?? 7, yearsToRetirement),
    [monthStats.unnecessary, profile?.returnRate, yearsToRetirement]
  )

  // Find top unnecessary transaction this month
  const topUnnecessary = useMemo(() =>
    transactions
      .filter(t => monthKey(t.date) === thisMonth && !t.isIncome && t.necessity === 'unnecessary')
      .sort((a, b) => b.amount - a.amount)[0],
    [transactions, thisMonth]
  )

  const topUnnecessaryOC = topUnnecessary
    ? opportunityCost(topUnnecessary.amount, profile?.returnRate ?? 7, yearsToRetirement)
    : 0

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          {profile?.name ? `${profile.name}'s Dashboard` : 'Dashboard'}
        </h1>
        <p className="text-gray-500 text-sm mt-0.5">Your financial snapshot</p>
      </div>

      {/* Net Worth Hero */}
      <div className="bg-gradient-to-br from-indigo-600 to-indigo-700 rounded-2xl p-5 text-white shadow-lg">
        <p className="text-indigo-200 text-sm font-medium mb-1">Current Net Worth</p>
        <p className={`text-4xl font-bold mb-1 ${netWorth < 0 ? 'text-red-300' : ''}`}>
          {netWorth < 0 ? '-' : ''}{fmt(Math.abs(netWorth), symbol)}
        </p>
        <div className="flex gap-4 text-sm text-indigo-200 mt-2">
          <span>Assets: <span className="text-white font-medium">{fmt(totalAssets, symbol)}</span></span>
          <span>Liabilities: <span className="text-white font-medium">{fmt(totalLiabilities, symbol)}</span></span>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard
          label="Income this month"
          value={fmt(monthStats.income, symbol)}
          color="text-green-600"
        />
        <StatCard
          label="Expenses this month"
          value={fmt(monthStats.expenses, symbol)}
          color="text-red-500"
        />
        <StatCard
          label="Surplus"
          value={fmt(monthStats.surplus, symbol)}
          color={monthStats.surplus >= 0 ? 'text-green-600' : 'text-red-500'}
        />
        <StatCard
          label="Spending score"
          value={
            <span className="flex items-center gap-2">
              <span className={`text-2xl font-black ${grade.text}`}>{grade.grade}</span>
              <span className="text-sm font-normal text-gray-500">{score}/100</span>
            </span>
          }
          sub={grade.label}
        />
      </div>

      {/* Net worth trend + category breakdown */}
      <div className="grid sm:grid-cols-2 gap-4">
        {/* Trend chart */}
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Net Worth History</h3>
          {nwHistory.length >= 2 ? (
            <ResponsiveContainer width="100%" height={150}>
              <AreaChart data={nwHistory}>
                <defs>
                  <linearGradient id="nwGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" hide />
                <YAxis hide />
                <Tooltip content={<ChartTooltip symbol={symbol} />} />
                <Area type="monotone" dataKey="netWorth" stroke="#6366f1" strokeWidth={2} fill="url(#nwGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-36 flex items-center justify-center text-center text-sm text-gray-400">
              <div>
                <p className="text-2xl mb-2">📊</p>
                <p>Add assets with regular snapshots<br/>to see your trend</p>
              </div>
            </div>
          )}
        </div>

        {/* Top categories */}
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Top spending this month</h3>
          {catData.length > 0 ? (
            <div className="space-y-2.5">
              {catData.map(cat => {
                const pct = monthStats.expenses > 0 ? (cat.total / monthStats.expenses) * 100 : 0
                return (
                  <div key={cat.id}>
                    <div className="flex justify-between text-sm mb-0.5">
                      <span className="text-gray-700">{cat.icon} {cat.name}</span>
                      <span className="font-medium text-gray-900">{fmt(cat.total, symbol)}</span>
                    </div>
                    <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: cat.color }} />
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="h-36 flex items-center justify-center text-center text-sm text-gray-400">
              <div>
                <p className="text-2xl mb-2">🧾</p>
                <p>No transactions this month yet</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Behavioral nudge */}
      {monthStats.unnecessary > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <span className="text-2xl">💡</span>
            <div className="flex-1">
              <p className="font-semibold text-amber-900 mb-1">
                {fmt(monthStats.unnecessary, symbol)} spent on non-essentials this month
              </p>
              {yearsToRetirement > 0 ? (
                <>
                  <p className="text-sm text-amber-800">
                    If you invested this instead, it would be worth{' '}
                    <strong>{fmt(unnecessaryOC, symbol)}</strong> at retirement
                    ({yearsToRetirement} years at {profile?.returnRate ?? 7}%).
                  </p>
                  {topUnnecessary && (
                    <p className="text-sm text-amber-700 mt-1">
                      Your biggest non-essential: <strong>{topUnnecessary.description}</strong> ({fmt(topUnnecessary.amount, symbol)})
                      {' '}— worth <strong>{fmt(topUnnecessaryOC, symbol)}</strong> at retirement.
                    </p>
                  )}
                </>
              ) : (
                <p className="text-sm text-amber-800">Set your retirement age in Settings to see the long-term impact.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Recent transactions */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
          <h3 className="text-sm font-semibold text-gray-700">Recent transactions</h3>
          <button onClick={() => setPage('spending')} className="text-xs text-indigo-600 hover:text-indigo-700 font-medium">
            View all →
          </button>
        </div>
        {recentTxns.length > 0 ? (
          <div className="divide-y divide-gray-50">
            {recentTxns.slice(0, 6).map(t => {
              const cat = categories.find(c => c.id === t.categoryId)
              return (
                <div key={t.id} className="flex items-center gap-3 px-4 py-3">
                  <span className="text-xl">{cat?.icon ?? '📦'}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{t.description || cat?.name || 'Transaction'}</p>
                    <p className="text-xs text-gray-400">{fmtDate(t.date)}</p>
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-semibold ${t.isIncome ? 'text-green-600' : 'text-gray-900'}`}>
                      {t.isIncome ? '+' : '-'}{fmt(t.amount, symbol)}
                    </p>
                    {!t.isIncome && t.necessity && (
                      <span className={`text-xs px-1.5 py-0.5 rounded-full ${t.necessity === 'unnecessary' ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700'}`}>
                        {t.necessity}
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="py-10 text-center text-sm text-gray-400">
            <p className="text-3xl mb-2">🧾</p>
            <p>No transactions yet</p>
            <button
              onClick={() => setPage('spending')}
              className="mt-3 text-indigo-600 hover:text-indigo-700 font-medium text-sm"
            >
              Add your first transaction →
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
