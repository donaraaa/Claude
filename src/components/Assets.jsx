import { useState, useMemo } from 'react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import Modal from './shared/Modal.jsx'
import { ASSET_TYPES } from '../utils/constants.js'
import { getCurrentAssetValue, getTotalAssets, getTotalLiabilities, applyGrowth } from '../utils/calculations.js'
import { fmt, fmtDate, today, yearsBetween } from '../utils/formatting.js'

function AssetForm({ onSave, onClose, initial }) {
  const defaultType = ASSET_TYPES[0]
  const [form, setForm] = useState({
    name: '',
    type: defaultType.value,
    isLiability: defaultType.isLiability,
    annualGrowthRate: defaultType.defaultGrowthRate,
    notes: '',
    ...initial,
    initialValue: initial?.snapshots?.[0]?.value ?? '',
    initialDate: initial?.snapshots?.[0]?.date ?? today(),
  })
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleTypeChange = (typeVal) => {
    const t = ASSET_TYPES.find(x => x.value === typeVal)
    set('type', typeVal)
    set('isLiability', t?.isLiability ?? false)
    if (!initial) set('annualGrowthRate', t?.defaultGrowthRate ?? 0)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!form.name || !form.initialValue) return
    onSave({ ...form, initialValue: Number(form.initialValue), annualGrowthRate: Number(form.annualGrowthRate) })
    onClose()
  }

  const typeInfo = ASSET_TYPES.find(t => t.value === form.type)

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="label">Name</label>
        <input type="text" className="input" placeholder="e.g. My flat, ISA, Car" value={form.name} onChange={e => set('name', e.target.value)} required />
      </div>
      <div>
        <label className="label">Type</label>
        <select className="input" value={form.type} onChange={e => handleTypeChange(e.target.value)}>
          <optgroup label="Assets">
            {ASSET_TYPES.filter(t => !t.isLiability).map(t => (
              <option key={t.value} value={t.value}>{t.icon} {t.label}</option>
            ))}
          </optgroup>
          <optgroup label="Liabilities">
            {ASSET_TYPES.filter(t => t.isLiability).map(t => (
              <option key={t.value} value={t.value}>{t.icon} {t.label}</option>
            ))}
          </optgroup>
        </select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">{form.isLiability ? 'Amount owed' : 'Current value'}</label>
          <input type="number" min="0" step="0.01" className="input" placeholder="0.00" value={form.initialValue} onChange={e => set('initialValue', e.target.value)} required />
        </div>
        <div>
          <label className="label">As of date</label>
          <input type="date" className="input" value={form.initialDate} onChange={e => set('initialDate', e.target.value)} required />
        </div>
      </div>
      <div>
        <label className="label">
          Annual growth rate
          <span className="ml-1 text-xs text-gray-400 font-normal">
            {form.isLiability ? '(interest rate — enter as positive number)' : '(negative for depreciation)'}
          </span>
        </label>
        <div className="flex items-center gap-2">
          <input type="number" step="0.1" className="input" value={form.annualGrowthRate} onChange={e => set('annualGrowthRate', e.target.value)} />
          <span className="text-gray-500 text-sm font-medium whitespace-nowrap">% / year</span>
        </div>
        {typeInfo && (
          <p className="text-xs text-gray-400 mt-1">
            Suggested for {typeInfo.label}: <button type="button" className="text-indigo-600 hover:underline" onClick={() => set('annualGrowthRate', typeInfo.defaultGrowthRate)}>{typeInfo.defaultGrowthRate > 0 ? '+' : ''}{typeInfo.defaultGrowthRate}%</button>
          </p>
        )}
      </div>
      <div>
        <label className="label">Notes (optional)</label>
        <input type="text" className="input" placeholder="e.g. mortgage lender, account number" value={form.notes} onChange={e => set('notes', e.target.value)} />
      </div>
      <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-xl">
        {initial ? 'Save changes' : 'Add asset'}
      </button>
    </form>
  )
}

function SnapshotForm({ onSave, onClose }) {
  const [form, setForm] = useState({ date: today(), value: '' })
  const handleSubmit = (e) => {
    e.preventDefault()
    if (!form.value) return
    onSave({ date: form.date, value: Number(form.value) })
    onClose()
  }
  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <p className="text-sm text-gray-600">Add a new value snapshot to track how this asset is changing over time.</p>
      <div>
        <label className="label">Date</label>
        <input type="date" className="input" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} required />
      </div>
      <div>
        <label className="label">Current value</label>
        <input type="number" min="0" step="0.01" className="input" placeholder="0.00" value={form.value} onChange={e => setForm(f => ({ ...f, value: e.target.value }))} required />
      </div>
      <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-xl">Save snapshot</button>
    </form>
  )
}

const MiniTooltip = ({ active, payload, symbol }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-gray-200 rounded-lg px-2 py-1.5 shadow text-xs">
      <p className="font-medium">{fmt(payload[0].value, symbol)}</p>
      <p className="text-gray-400">{fmtDate(payload[0].payload.date)}</p>
    </div>
  )
}

function AssetCard({ asset, symbol, onEdit, onDelete, onAddSnapshot, returnRate, yearsToRetirement }) {
  const [showHistory, setShowHistory] = useState(false)
  const typeInfo = ASSET_TYPES.find(t => t.value === asset.type)
  const currentValue = getCurrentAssetValue(asset)
  const latestSnapshot = asset.snapshots[asset.snapshots.length - 1]
  const firstSnapshot = asset.snapshots[0]

  const totalChange = currentValue - firstSnapshot.value
  const totalChangePct = firstSnapshot.value > 0 ? (totalChange / firstSnapshot.value) * 100 : 0

  const chartData = useMemo(() => {
    // Build monthly projected points from snapshots
    const points = asset.snapshots.map(s => ({ date: s.date, value: s.value }))
    // Add today if not already present
    if (points[points.length - 1]?.date !== today()) {
      points.push({ date: today(), value: currentValue })
    }
    return points
  }, [asset.snapshots, currentValue])

  return (
    <div className={`bg-white rounded-xl shadow-sm border ${asset.isLiability ? 'border-red-100' : 'border-gray-100'} overflow-hidden`}>
      <div className="p-4">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-2xl flex-shrink-0">{typeInfo?.icon ?? '📦'}</span>
            <div className="min-w-0">
              <p className="font-semibold text-gray-900 truncate">{asset.name}</p>
              <p className="text-xs text-gray-400">{typeInfo?.label}</p>
            </div>
          </div>
          <div className="text-right flex-shrink-0">
            <p className={`text-lg font-bold ${asset.isLiability ? 'text-red-600' : 'text-gray-900'}`}>
              {asset.isLiability ? '-' : ''}{fmt(currentValue, symbol)}
            </p>
            <div className={`text-xs font-medium flex items-center justify-end gap-0.5 ${totalChange >= 0 ? 'text-green-600' : 'text-red-500'}`}>
              <span>{totalChange >= 0 ? '▲' : '▼'}</span>
              <span>{fmt(Math.abs(totalChange), symbol)} ({totalChangePct > 0 ? '+' : ''}{totalChangePct.toFixed(1)}%)</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs text-gray-500 mb-3">
          <span>
            {asset.annualGrowthRate > 0 ? '+' : ''}{asset.annualGrowthRate}%/yr
            {asset.annualGrowthRate < 0 ? ' (depreciating)' : ''}
          </span>
          <span>Updated {fmtDate(latestSnapshot.date)}</span>
        </div>

        {/* Mini chart */}
        {chartData.length >= 2 && (
          <div className="mb-3 cursor-pointer" onClick={() => setShowHistory(!showHistory)}>
            <ResponsiveContainer width="100%" height={50}>
              <LineChart data={chartData}>
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke={asset.isLiability ? '#ef4444' : '#6366f1'}
                  strokeWidth={1.5}
                  dot={false}
                />
                <Tooltip content={<MiniTooltip symbol={symbol} />} />
              </LineChart>
            </ResponsiveContainer>
            <p className="text-xs text-center text-gray-400 mt-0.5">{showHistory ? 'Hide' : 'Show'} history</p>
          </div>
        )}

        {/* Snapshot history */}
        {showHistory && asset.snapshots.length > 0 && (
          <div className="mb-3 space-y-1 bg-gray-50 rounded-lg p-2">
            {[...asset.snapshots].reverse().map((s, i) => {
              const prev = [...asset.snapshots].reverse()[i + 1]
              const change = prev ? s.value - prev.value : null
              return (
                <div key={i} className="flex justify-between text-xs">
                  <span className="text-gray-500">{fmtDate(s.date)}</span>
                  <div className="flex items-center gap-2">
                    {change !== null && (
                      <span className={change >= 0 ? 'text-green-600' : 'text-red-500'}>
                        {change >= 0 ? '+' : ''}{fmt(change, symbol)}
                      </span>
                    )}
                    <span className="font-medium text-gray-700">{fmt(s.value, symbol)}</span>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2">
          <button
            onClick={onAddSnapshot}
            className="flex-1 text-xs text-indigo-600 border border-indigo-200 hover:bg-indigo-50 py-1.5 rounded-lg font-medium transition-colors"
          >
            Update value
          </button>
          <button
            onClick={onEdit}
            className="text-xs text-gray-500 border border-gray-200 hover:bg-gray-50 px-3 py-1.5 rounded-lg transition-colors"
          >
            Edit
          </button>
          <button
            onClick={onDelete}
            className="text-xs text-red-400 border border-red-100 hover:bg-red-50 px-3 py-1.5 rounded-lg transition-colors"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  )
}

export default function Assets({ profile, assets, addAsset, updateAsset, addSnapshot, deleteAsset }) {
  const symbol = profile?.currency ?? '£'
  const [showAdd, setShowAdd] = useState(false)
  const [editingAsset, setEditingAsset] = useState(null)
  const [snapshotTarget, setSnapshotTarget] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [tab, setTab] = useState('assets')

  const totalAssets = useMemo(() => getTotalAssets(assets), [assets])
  const totalLiabilities = useMemo(() => getTotalLiabilities(assets), [assets])
  const netWorth = totalAssets - totalLiabilities

  const assetList = assets.filter(a => !a.isLiability)
  const liabilityList = assets.filter(a => a.isLiability)
  const shown = tab === 'assets' ? assetList : liabilityList

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Assets & Liabilities</h1>
          <p className="text-sm text-gray-500">Your complete balance sheet</p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2.5 rounded-xl"
        >
          <span className="text-lg leading-none">+</span> Add
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-green-50 border border-green-100 rounded-xl p-3 text-center">
          <p className="text-xs text-green-700 font-medium mb-0.5">Total Assets</p>
          <p className="text-lg font-bold text-green-700">{fmt(totalAssets, symbol)}</p>
        </div>
        <div className="bg-red-50 border border-red-100 rounded-xl p-3 text-center">
          <p className="text-xs text-red-700 font-medium mb-0.5">Total Liabilities</p>
          <p className="text-lg font-bold text-red-600">{fmt(totalLiabilities, symbol)}</p>
        </div>
        <div className={`${netWorth >= 0 ? 'bg-indigo-50 border-indigo-100' : 'bg-red-50 border-red-100'} border rounded-xl p-3 text-center`}>
          <p className={`text-xs font-medium mb-0.5 ${netWorth >= 0 ? 'text-indigo-700' : 'text-red-700'}`}>Net Worth</p>
          <p className={`text-lg font-bold ${netWorth >= 0 ? 'text-indigo-700' : 'text-red-600'}`}>{netWorth < 0 ? '-' : ''}{fmt(Math.abs(netWorth), symbol)}</p>
        </div>
      </div>

      {/* Tab */}
      <div className="flex rounded-xl overflow-hidden border border-gray-200 bg-white">
        {[
          { id: 'assets', label: `Assets (${assetList.length})` },
          { id: 'liabilities', label: `Liabilities (${liabilityList.length})` },
        ].map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex-1 py-2.5 text-sm font-medium transition-colors ${tab === t.id ? 'bg-indigo-600 text-white' : 'text-gray-600 hover:bg-gray-50'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Cards */}
      {shown.length > 0 ? (
        <div className="grid sm:grid-cols-2 gap-4">
          {shown.map(asset => (
            <AssetCard
              key={asset.id}
              asset={asset}
              symbol={symbol}
              returnRate={profile?.returnRate ?? 7}
              yearsToRetirement={Math.max(0, (profile?.targetAge ?? 65) - (profile?.age ?? 30))}
              onEdit={() => setEditingAsset(asset)}
              onDelete={() => setConfirmDelete(asset.id)}
              onAddSnapshot={() => setSnapshotTarget(asset)}
            />
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm py-12 text-center">
          <p className="text-3xl mb-2">{tab === 'assets' ? '💰' : '📋'}</p>
          <p className="text-gray-500 font-medium">No {tab} yet</p>
          <button onClick={() => setShowAdd(true)} className="mt-3 text-indigo-600 hover:text-indigo-700 font-medium text-sm">
            Add your first {tab === 'assets' ? 'asset' : 'liability'} →
          </button>
        </div>
      )}

      {/* Modals */}
      {showAdd && (
        <Modal title="Add asset or liability" onClose={() => setShowAdd(false)}>
          <AssetForm onSave={addAsset} onClose={() => setShowAdd(false)} />
        </Modal>
      )}
      {editingAsset && (
        <Modal title="Edit asset" onClose={() => setEditingAsset(null)}>
          <AssetForm
            initial={editingAsset}
            onSave={(data) => {
              const { initialValue, initialDate, ...rest } = data
              updateAsset(editingAsset.id, rest)
              setEditingAsset(null)
            }}
            onClose={() => setEditingAsset(null)}
          />
        </Modal>
      )}
      {snapshotTarget && (
        <Modal title={`Update value: ${snapshotTarget.name}`} onClose={() => setSnapshotTarget(null)}>
          <SnapshotForm
            onSave={(snap) => { addSnapshot(snapshotTarget.id, snap); setSnapshotTarget(null) }}
            onClose={() => setSnapshotTarget(null)}
          />
        </Modal>
      )}
      {confirmDelete && (
        <Modal title="Delete asset?" onClose={() => setConfirmDelete(null)}>
          <p className="text-gray-600 mb-5">This will permanently delete this asset and all its history.</p>
          <div className="flex gap-3">
            <button onClick={() => setConfirmDelete(null)} className="flex-1 border border-gray-300 text-gray-700 py-2.5 rounded-xl hover:bg-gray-50 font-medium">Cancel</button>
            <button onClick={() => { deleteAsset(confirmDelete); setConfirmDelete(null) }} className="flex-1 bg-red-500 hover:bg-red-600 text-white py-2.5 rounded-xl font-medium">Delete</button>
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
