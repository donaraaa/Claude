import { useState, useMemo } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie, Legend } from 'recharts'
import Modal from './shared/Modal.jsx'
import {
  getMonthStats, calcSpendingScore, scoreGrade, opportunityCost, categoryTotals,
} from '../utils/calculations.js'
import { fmt, fmtDate, today, currentMonth, prevMonth, nextMonth, fmtMonthYear, monthKey } from '../utils/formatting.js'

const NECESSITY_OPTS = [
  { value: 'essential', label: 'Essential', color: 'bg-green-100 text-green-700 border-green-200' },
  { value: 'unnecessary', label: 'Unnecessary', color: 'bg-amber-100 text-amber-700 border-amber-200' },
]

function TransactionForm({ categories, onSave, onClose, initial }) {
  const [form, setForm] = useState({
    date: today(),
    amount: '',
    description: '',
    categoryId: categories[0]?.id ?? '',
    isIncome: false,
    necessity: 'essential',
    ...initial,
  })
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!form.amount || !form.categoryId) return
    onSave({ ...form, amount: Math.abs(Number(form.amount)) })
    onClose()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Income / Expense toggle */}
      <div className="flex rounded-xl overflow-hidden border border-gray-200">
        {[{ v: false, label: 'Expense' }, { v: true, label: 'Income' }].map(opt => (
          <button
            type="button"
            key={String(opt.v)}
            onClick={() => set('isIncome', opt.v)}
            className={`flex-1 py-2.5 text-sm font-medium transition-colors ${form.isIncome === opt.v ? (opt.v ? 'bg-green-600 text-white' : 'bg-red-500 text-white') : 'bg-white text-gray-600 hover:bg-gray-50'}`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <div>
        <label className="label">Date</label>
        <input type="date" className="input" value={form.date} onChange={e => set('date', e.target.value)} required />
      </div>
      <div>
        <label className="label">Amount</label>
        <input type="number" min="0.01" step="0.01" className="input" placeholder="0.00" value={form.amount} onChange={e => set('amount', e.target.value)} required />
      </div>
      <div>
        <label className="label">Description (optional)</label>
        <input type="text" className="input" placeholder="e.g. Weekly shop, Coffee" value={form.description} onChange={e => set('description', e.target.value)} />
      </div>
      <div>
        <label className="label">Category</label>
        <select className="input" value={form.categoryId} onChange={e => set('categoryId', e.target.value)} required>
          <option value="">Select category</option>
          {categories.map(c => (
            <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
          ))}
        </select>
      </div>

      {!form.isIncome && (
        <div>
          <label className="label">Was this essential?</label>
          <div className="flex gap-2">
            {NECESSITY_OPTS.map(opt => (
              <button
                key={opt.value}
                type="button"
                onClick={() => set('necessity', opt.value)}
                className={`flex-1 py-2.5 text-sm font-medium rounded-xl border-2 transition-colors ${form.necessity === opt.value ? opt.color + ' border-current' : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'}`}
              >
                {opt.value === 'essential' ? '✅' : '⚠️'} {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-xl transition-colors">
        {initial ? 'Save changes' : 'Add transaction'}
      </button>
    </form>
  )
}

const CustomTooltip = ({ active, payload, symbol }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-gray-200 rounded-lg px-3 py-2 shadow text-sm">
      <p className="font-medium">{payload[0].name}: {fmt(payload[0].value, symbol)}</p>
    </div>
  )
}

export default function Spending({ profile, transactions, addTransaction, updateTransaction, deleteTransaction, categories }) {
  const symbol = profile?.currency ?? '£'
  const [month, setMonth] = useState(currentMonth())
  const [showAdd, setShowAdd] = useState(false)
  const [editing, setEditing] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)

  const yearsToRetirement = Math.max(0, (profile?.targetAge ?? 65) - (profile?.age ?? 30))

  const monthTxns = useMemo(() =>
    transactions.filter(t => monthKey(t.date) === month),
    [transactions, month]
  )
  const stats = useMemo(() => getMonthStats(transactions, month), [transactions, month])
  const score = calcSpendingScore(stats)
  const grade = scoreGrade(score)

  // Group by date
  const grouped = useMemo(() => {
    const map = {}
    monthTxns.forEach(t => {
      if (!map[t.date]) map[t.date] = []
      map[t.date].push(t)
    })
    return Object.entries(map).sort((a, b) => b[0].localeCompare(a[0]))
  }, [monthTxns])

  const catData = useMemo(() => categoryTotals(monthTxns, categories), [monthTxns, categories])

  const pieData = useMemo(() => {
    if (!stats.expenses) return []
    const data = []
    if (stats.essential > 0) data.push({ name: 'Essential', value: stats.essential, fill: '#10b981' })
    if (stats.unnecessary > 0) data.push({ name: 'Unnecessary', value: stats.unnecessary, fill: '#f59e0b' })
    return data
  }, [stats])

  const unnecessaryOC = opportunityCost(stats.unnecessary, profile?.returnRate ?? 7, yearsToRetirement)

  // Month that is in the future relative to today
  const isCurrentOrFuture = month >= currentMonth()

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Spending</h1>
          <p className="text-sm text-gray-500">Track every penny in and out</p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2.5 rounded-xl transition-colors"
        >
          <span className="text-lg leading-none">+</span> Add
        </button>
      </div>

      {/* Month selector */}
      <div className="flex items-center justify-between bg-white rounded-xl border border-gray-200 p-1">
        <button onClick={() => setMonth(prevMonth(month))} className="p-2 rounded-lg hover:bg-gray-100 text-gray-500">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><path d="M15 18l-6-6 6-6" strokeLinecap="round" /></svg>
        </button>
        <span className="text-sm font-semibold text-gray-900">{fmtMonthYear(month + '-01')}</span>
        <button
          onClick={() => setMonth(nextMonth(month))}
          disabled={isCurrentOrFuture}
          className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><path d="M9 18l6-6-6-6" strokeLinecap="round" /></svg>
        </button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-green-50 border border-green-100 rounded-xl p-3">
          <p className="text-xs text-green-700 font-medium mb-0.5">Income</p>
          <p className="text-lg font-bold text-green-700">{fmt(stats.income, symbol)}</p>
        </div>
        <div className="bg-red-50 border border-red-100 rounded-xl p-3">
          <p className="text-xs text-red-700 font-medium mb-0.5">Expenses</p>
          <p className="text-lg font-bold text-red-600">{fmt(stats.expenses, symbol)}</p>
        </div>
        <div className={`${stats.surplus >= 0 ? 'bg-blue-50 border-blue-100' : 'bg-red-50 border-red-100'} border rounded-xl p-3`}>
          <p className={`text-xs font-medium mb-0.5 ${stats.surplus >= 0 ? 'text-blue-700' : 'text-red-700'}`}>Surplus</p>
          <p className={`text-lg font-bold ${stats.surplus >= 0 ? 'text-blue-700' : 'text-red-600'}`}>{fmt(stats.surplus, symbol)}</p>
        </div>
        <div className={`${grade.bg} border rounded-xl p-3`} style={{ borderColor: 'transparent' }}>
          <p className={`text-xs font-medium mb-0.5 ${grade.text}`}>Score</p>
          <p className={`text-lg font-bold ${grade.text}`}>{grade.grade} · {score}/100</p>
        </div>
      </div>

      {/* Nudge card */}
      {stats.unnecessary > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
          <div className="flex gap-3">
            <span className="text-xl">⚠️</span>
            <div>
              <p className="font-semibold text-amber-900 text-sm">
                {fmt(stats.unnecessary, symbol)} in non-essential spending this month
              </p>
              {yearsToRetirement > 0 ? (
                <p className="text-sm text-amber-700 mt-0.5">
                  Invested at {profile?.returnRate ?? 7}% for {yearsToRetirement} years →{' '}
                  <strong>{fmt(unnecessaryOC, symbol)}</strong> at retirement.
                  That's <strong>{Math.round((unnecessaryOC / stats.unnecessary - 1) * 100)}%</strong> more than you spent.
                </p>
              ) : (
                <p className="text-sm text-amber-700 mt-0.5">Set your retirement age in Settings to see the long-term impact.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Charts + transactions */}
      <div className="grid sm:grid-cols-5 gap-4">
        {/* Transaction list */}
        <div className="sm:col-span-3 space-y-3">
          {grouped.length > 0 ? grouped.map(([date, txns]) => (
            <div key={date} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="px-4 py-2 bg-gray-50 border-b border-gray-100">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{fmtDate(date)}</p>
              </div>
              <div className="divide-y divide-gray-50">
                {txns.map(t => {
                  const cat = categories.find(c => c.id === t.categoryId)
                  const tOC = (!t.isIncome && t.necessity === 'unnecessary' && yearsToRetirement > 0)
                    ? opportunityCost(t.amount, profile?.returnRate ?? 7, yearsToRetirement)
                    : null
                  return (
                    <div key={t.id} className="flex items-center gap-3 px-4 py-3 group">
                      <span className="text-xl flex-shrink-0">{cat?.icon ?? '📦'}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">{t.description || cat?.name || 'Transaction'}</p>
                        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                          <span className="text-xs text-gray-400">{cat?.name}</span>
                          {!t.isIncome && t.necessity && (
                            <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${t.necessity === 'unnecessary' ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700'}`}>
                              {t.necessity}
                            </span>
                          )}
                          {tOC !== null && (
                            <span className="text-xs text-amber-600 font-medium">→ {fmt(tOC, symbol)} in {yearsToRetirement}y</span>
                          )}
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className={`text-sm font-bold ${t.isIncome ? 'text-green-600' : 'text-gray-900'}`}>
                          {t.isIncome ? '+' : '-'}{fmt(t.amount, symbol)}
                        </p>
                        <div className="flex gap-1 mt-1 justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => setEditing(t)}
                            className="text-xs text-gray-400 hover:text-indigo-600 transition-colors"
                          >Edit</button>
                          <span className="text-gray-300">·</span>
                          <button
                            onClick={() => setConfirmDelete(t.id)}
                            className="text-xs text-gray-400 hover:text-red-500 transition-colors"
                          >Delete</button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )) : (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 py-12 text-center text-sm text-gray-400">
              <p className="text-3xl mb-2">🧾</p>
              <p className="font-medium text-gray-500">No transactions this month</p>
              <button onClick={() => setShowAdd(true)} className="mt-3 text-indigo-600 hover:text-indigo-700 font-medium">Add one →</button>
            </div>
          )}
        </div>

        {/* Charts */}
        <div className="sm:col-span-2 space-y-4">
          {/* Category breakdown */}
          {catData.length > 0 && (
            <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">By category</h3>
              <div className="space-y-2">
                {catData.slice(0, 6).map(c => {
                  const pct = stats.expenses > 0 ? (c.total / stats.expenses) * 100 : 0
                  return (
                    <div key={c.id}>
                      <div className="flex justify-between text-xs mb-0.5">
                        <span className="text-gray-700 truncate">{c.icon} {c.name}</span>
                        <span className="font-medium text-gray-900 ml-2 flex-shrink-0">{fmt(c.total, symbol)}</span>
                      </div>
                      <div className="h-1.5 bg-gray-100 rounded-full">
                        <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: c.color }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Essential vs Unnecessary pie */}
          {pieData.length > 0 && (
            <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Necessity split</h3>
              <ResponsiveContainer width="100%" height={140}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={35} outerRadius={55} paddingAngle={3} dataKey="value">
                    {pieData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                  </Pie>
                  <Tooltip formatter={(v) => fmt(v, symbol)} />
                  <Legend iconSize={8} iconType="circle" wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      {showAdd && (
        <Modal title="Add transaction" onClose={() => setShowAdd(false)}>
          <TransactionForm categories={categories} onSave={addTransaction} onClose={() => setShowAdd(false)} />
        </Modal>
      )}
      {editing && (
        <Modal title="Edit transaction" onClose={() => setEditing(null)}>
          <TransactionForm
            categories={categories}
            initial={editing}
            onSave={(data) => { updateTransaction(editing.id, data); setEditing(null) }}
            onClose={() => setEditing(null)}
          />
        </Modal>
      )}
      {confirmDelete && (
        <Modal title="Delete transaction?" onClose={() => setConfirmDelete(null)}>
          <p className="text-gray-600 mb-5">This action cannot be undone.</p>
          <div className="flex gap-3">
            <button onClick={() => setConfirmDelete(null)} className="flex-1 border border-gray-300 text-gray-700 py-2.5 rounded-xl hover:bg-gray-50 font-medium">Cancel</button>
            <button onClick={() => { deleteTransaction(confirmDelete); setConfirmDelete(null) }} className="flex-1 bg-red-500 hover:bg-red-600 text-white py-2.5 rounded-xl font-medium">Delete</button>
          </div>
        </Modal>
      )}

      <style>{`
        .label { @apply block text-sm font-medium text-gray-700 mb-1; }
        .input { @apply w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent; }
      `}</style>
    </div>
  )
}
