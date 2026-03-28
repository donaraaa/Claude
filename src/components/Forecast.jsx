import { useMemo, useState } from 'react'
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, Legend,
} from 'recharts'
import {
  buildForecast, getAvgMonthStats, calcFireNumber, opportunityCost,
  getCurrentNetWorth, countTrackedMonths,
} from '../utils/calculations.js'
import { fmt, currentMonth } from '../utils/formatting.js'

const FmtTooltip = ({ active, payload, symbol }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-3 shadow-lg text-sm">
      <p className="text-gray-500 mb-1">Age {payload[0]?.payload?.age?.toFixed(0)}</p>
      {payload.map((p, i) => (
        <p key={i} className="font-semibold" style={{ color: p.color }}>
          {p.name}: {fmt(p.value, symbol)}
        </p>
      ))}
    </div>
  )
}

const StatCard = ({ label, value, sub, color = 'text-gray-900', bg = 'bg-white' }) => (
  <div className={`${bg} rounded-xl p-4 shadow-sm border border-gray-100`}>
    <p className="text-xs text-gray-500 font-medium uppercase tracking-wide mb-1">{label}</p>
    <p className={`text-xl font-bold ${color}`}>{value}</p>
    {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
  </div>
)

export default function Forecast({ profile, transactions, assets }) {
  const symbol = profile?.currency ?? '£'
  const returnRate = profile?.returnRate ?? 7
  const yearsToRetirement = Math.max(0, (profile?.targetAge ?? 65) - (profile?.age ?? 30))
  const [showOptimised, setShowOptimised] = useState(true)

  const trackedMonths = useMemo(() => countTrackedMonths(transactions), [transactions])
  const hasEnoughData = trackedMonths >= 1

  const avgStats = useMemo(() => getAvgMonthStats(transactions, Math.max(trackedMonths, 1)), [transactions, trackedMonths])
  const netWorth = useMemo(() => getCurrentNetWorth(assets), [assets])

  const forecastData = useMemo(() => {
    if (!hasEnoughData && assets.length === 0) return []
    return buildForecast(assets, transactions, profile ?? { returnRate: 7, age: 30, targetAge: 65 })
  }, [assets, transactions, profile, hasEnoughData])

  // FIRE numbers
  const leanFire = calcFireNumber(avgStats.essential)
  const fullFire = calcFireNumber(avgStats.expenses)

  // Optimised FIRE (cutting unnecessary to 0)
  const optimisedExpenses = avgStats.essential
  const optimisedFire = calcFireNumber(optimisedExpenses)

  // Find when each trajectory crosses FIRE number
  const fireDate = useMemo(() => {
    const point = forecastData.find(p => p.current >= fullFire)
    return point ? point.age : null
  }, [forecastData, fullFire])

  const optimisedFireDate = useMemo(() => {
    const point = forecastData.find(p => p.optimised >= fullFire)
    return point ? point.age : null
  }, [forecastData, fullFire])

  const yearsSaved = fireDate && optimisedFireDate
    ? Math.max(0, fireDate - optimisedFireDate)
    : null

  // Monthly unnecessary spend opportunity cost
  const monthlyUnnecessaryOC = opportunityCost(avgStats.unnecessary, returnRate, yearsToRetirement)

  // Reduce chart data points for performance (every 6 months)
  const chartData = useMemo(() =>
    forecastData.filter((_, i) => i % 6 === 0),
    [forecastData]
  )

  if (!hasEnoughData && assets.length === 0) {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Forecast</h1>
          <p className="text-sm text-gray-500">Your personalised net worth projection</p>
        </div>
        <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center">
          <p className="text-4xl mb-4">🔮</p>
          <h2 className="text-lg font-semibold text-gray-800 mb-2">Not enough data yet</h2>
          <p className="text-gray-500 max-w-sm mx-auto text-sm leading-relaxed">
            Add at least one asset or a month of transactions to unlock your personalised forecast.
            The more data you track, the more accurate your projection will be.
          </p>
          <div className="grid grid-cols-2 gap-3 mt-6 max-w-xs mx-auto text-left">
            <div className="bg-indigo-50 rounded-xl p-3 text-sm text-indigo-800">
              <p className="font-semibold mb-0.5">Step 1</p>
              <p>Add your assets & liabilities</p>
            </div>
            <div className="bg-purple-50 rounded-xl p-3 text-sm text-purple-800">
              <p className="font-semibold mb-0.5">Step 2</p>
              <p>Log 1 month of transactions</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Forecast</h1>
        <p className="text-sm text-gray-500">Your net worth trajectory to age {profile?.targetAge ?? 65}</p>
        {trackedMonths < 3 && (
          <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5 mt-2 inline-block">
            ⚠️ Based on {trackedMonths} month{trackedMonths !== 1 ? 's' : ''} of data — add more for a more accurate forecast
          </p>
        )}
      </div>

      {/* Key stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard
          label="Current net worth"
          value={fmt(netWorth, symbol)}
          color={netWorth >= 0 ? 'text-indigo-700' : 'text-red-600'}
        />
        <StatCard
          label="Monthly surplus"
          value={fmt(avgStats.surplus, symbol)}
          sub="avg last 3 months"
          color={avgStats.surplus >= 0 ? 'text-green-600' : 'text-red-500'}
        />
        <StatCard
          label="Full FIRE number"
          value={fmt(fullFire, symbol)}
          sub="25× annual expenses"
        />
        <StatCard
          label="Lean FIRE number"
          value={fmt(leanFire, symbol)}
          sub="25× essential expenses"
        />
      </div>

      {/* FIRE targets */}
      <div className="grid sm:grid-cols-2 gap-3">
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <p className="text-xs text-gray-500 font-medium uppercase tracking-wide mb-2">Projected retirement age (Full FIRE)</p>
          <p className={`text-3xl font-bold ${fireDate ? 'text-indigo-700' : 'text-gray-400'}`}>
            {fireDate ? `Age ${fireDate.toFixed(0)}` : 'Not in range'}
          </p>
          {fireDate && <p className="text-sm text-gray-500 mt-1">in {Math.max(0, fireDate - (profile?.age ?? 30)).toFixed(1)} years at current trajectory</p>}
        </div>
        <div className="bg-green-50 rounded-xl p-4 border border-green-100">
          <p className="text-xs text-green-700 font-medium uppercase tracking-wide mb-2">If you cut unnecessary spend</p>
          <p className="text-3xl font-bold text-green-700">
            {optimisedFireDate ? `Age ${optimisedFireDate.toFixed(0)}` : 'Not in range'}
          </p>
          {yearsSaved !== null && yearsSaved > 0.1 && (
            <p className="text-sm text-green-600 mt-1 font-medium">🎉 {yearsSaved.toFixed(1)} years earlier than current trajectory</p>
          )}
          {yearsSaved !== null && yearsSaved <= 0.1 && (
            <p className="text-sm text-green-600 mt-1">Already optimised — great work!</p>
          )}
        </div>
      </div>

      {/* Main forecast chart */}
      <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-gray-700">Net Worth Projection</h3>
          <label className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer">
            <input
              type="checkbox"
              checked={showOptimised}
              onChange={e => setShowOptimised(e.target.checked)}
              className="rounded"
            />
            Show optimised path
          </label>
        </div>
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="gradCurrent" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.15} />
                <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="gradOpt" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.15} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="age"
              tickFormatter={v => `${Math.round(v)}`}
              tick={{ fontSize: 11, fill: '#9ca3af' }}
              axisLine={false}
              tickLine={false}
              label={{ value: 'Age', position: 'insideBottom', offset: -2, fontSize: 11, fill: '#9ca3af' }}
            />
            <YAxis
              tickFormatter={v => fmt(v, symbol)}
              tick={{ fontSize: 10, fill: '#9ca3af' }}
              axisLine={false}
              tickLine={false}
              width={70}
            />
            <Tooltip content={<FmtTooltip symbol={symbol} />} />
            <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />

            {/* FIRE reference lines */}
            {fullFire > 0 && (
              <ReferenceLine y={fullFire} stroke="#f59e0b" strokeDasharray="4 3" strokeWidth={1.5}
                label={{ value: 'Full FIRE', position: 'right', fontSize: 10, fill: '#f59e0b' }} />
            )}
            {leanFire > 0 && leanFire !== fullFire && (
              <ReferenceLine y={leanFire} stroke="#10b981" strokeDasharray="4 3" strokeWidth={1.5}
                label={{ value: 'Lean FIRE', position: 'right', fontSize: 10, fill: '#10b981' }} />
            )}

            <Area
              type="monotone"
              dataKey="current"
              name="Current path"
              stroke="#6366f1"
              strokeWidth={2}
              fill="url(#gradCurrent)"
            />
            {showOptimised && (
              <Area
                type="monotone"
                dataKey="optimised"
                name="Optimised (no unnecessary spend)"
                stroke="#10b981"
                strokeWidth={2}
                fill="url(#gradOpt)"
                strokeDasharray="5 3"
              />
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Behavioral nudging section */}
      <div className="space-y-3">
        <h3 className="text-base font-semibold text-gray-800">Behavioural insights</h3>

        {/* Monthly unnecessary spend nudge */}
        {avgStats.unnecessary > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
            <div className="flex gap-3">
              <span className="text-2xl">💡</span>
              <div>
                <p className="font-semibold text-amber-900">
                  You spend an average of {fmt(avgStats.unnecessary, symbol)}/month on non-essentials
                </p>
                <p className="text-sm text-amber-800 mt-1">
                  Over {yearsToRetirement} years, that's{' '}
                  <strong>{fmt(avgStats.unnecessary * 12 * yearsToRetirement, symbol)}</strong> spent.
                  If invested at {returnRate}% instead, it would be worth{' '}
                  <strong>{fmt(monthlyUnnecessaryOC * 12, symbol)}</strong>.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Years saved nudge */}
        {yearsSaved !== null && yearsSaved > 0.5 && (
          <div className="bg-green-50 border border-green-200 rounded-xl p-4">
            <div className="flex gap-3">
              <span className="text-2xl">🚀</span>
              <div>
                <p className="font-semibold text-green-900">
                  Eliminating unnecessary spending could retire you {yearsSaved.toFixed(1)} years earlier
                </p>
                <p className="text-sm text-green-800 mt-1">
                  By cutting {fmt(avgStats.unnecessary, symbol)}/month in non-essential spending,
                  your projected retirement age drops from{' '}
                  <strong>age {fireDate?.toFixed(0) ?? '?'}</strong> to{' '}
                  <strong>age {optimisedFireDate?.toFixed(0) ?? '?'}</strong>.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Surplus nudge */}
        {avgStats.surplus < 0 && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4">
            <div className="flex gap-3">
              <span className="text-2xl">⚠️</span>
              <div>
                <p className="font-semibold text-red-900">
                  You're spending more than you earn ({fmt(Math.abs(avgStats.surplus), symbol)}/month deficit)
                </p>
                <p className="text-sm text-red-800 mt-1">
                  This will erode your net worth over time. Focus on reducing unnecessary spend first —
                  you have <strong>{fmt(avgStats.unnecessary, symbol)}/month</strong> you could cut immediately.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Great job nudge */}
        {avgStats.surplus > 0 && avgStats.unnecessary === 0 && (
          <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4">
            <div className="flex gap-3">
              <span className="text-2xl">🌟</span>
              <div>
                <p className="font-semibold text-indigo-900">
                  You're on an excellent track — no unnecessary spending logged
                </p>
                <p className="text-sm text-indigo-800 mt-1">
                  Keep saving {fmt(avgStats.surplus, symbol)}/month and you're well on your way to financial freedom.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Monthly breakdown table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100">
          <h3 className="text-sm font-semibold text-gray-700">Average monthly breakdown</h3>
          <p className="text-xs text-gray-400">Based on your tracked data</p>
        </div>
        <div className="divide-y divide-gray-50">
          {[
            { label: 'Total income', value: avgStats.income, color: 'text-green-600', sign: '+' },
            { label: 'Essential expenses', value: avgStats.essential, color: 'text-gray-700', sign: '-' },
            { label: 'Unnecessary expenses', value: avgStats.unnecessary, color: 'text-amber-600', sign: '-', highlight: true },
            { label: 'Monthly surplus', value: avgStats.surplus, color: avgStats.surplus >= 0 ? 'text-blue-700' : 'text-red-600', sign: '' },
          ].map(row => (
            <div key={row.label} className={`flex justify-between items-center px-4 py-3 ${row.highlight ? 'bg-amber-50/50' : ''}`}>
              <span className={`text-sm ${row.highlight ? 'text-amber-800 font-medium' : 'text-gray-600'}`}>{row.label}</span>
              <span className={`text-sm font-semibold ${row.color}`}>
                {row.sign}{fmt(Math.abs(row.value), symbol)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
