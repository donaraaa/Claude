import { useState } from 'react'
import Modal from './shared/Modal.jsx'
import { CURRENCIES, RETURN_RATE_PRESETS } from '../utils/constants.js'

function CategoryManager({ categories, addCategory, updateCategory, deleteCategory, resetCategories }) {
  const [showAdd, setShowAdd] = useState(false)
  const [editing, setEditing] = useState(null)
  const [confirmReset, setConfirmReset] = useState(false)

  const COLORS = ['#10b981','#f59e0b','#3b82f6','#8b5cf6','#6b7280','#ef4444','#ec4899','#f97316','#14b8a6','#a855f7','#0ea5e9','#84cc16','#f43f5e','#16a34a','#9ca3af']
  const ICONS = ['🛒','🍽️','🚗','🏠','💡','❤️','🎭','👗','📱','💆','✈️','📚','🎁','💵','💻','📈','💰','💼','🎮','☕','🍺','🐾','💊','🧴','📦']

  const CategoryForm = ({ initial, onSave, onClose }) => {
    const [form, setForm] = useState({ name: '', color: COLORS[0], icon: ICONS[0], ...initial })
    const handleSubmit = (e) => {
      e.preventDefault()
      if (!form.name) return
      onSave(form)
      onClose()
    }
    return (
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label">Name</label>
          <input type="text" className="input" placeholder="e.g. Coffee Shops" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
        </div>
        <div>
          <label className="label">Icon</label>
          <div className="grid grid-cols-9 gap-1.5 max-h-32 overflow-y-auto">
            {ICONS.map(icon => (
              <button
                type="button"
                key={icon}
                onClick={() => setForm(f => ({ ...f, icon }))}
                className={`w-9 h-9 text-xl rounded-lg border-2 flex items-center justify-center transition-colors ${form.icon === icon ? 'border-indigo-500 bg-indigo-50' : 'border-transparent hover:border-gray-200'}`}
              >
                {icon}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="label">Colour</label>
          <div className="flex flex-wrap gap-2">
            {COLORS.map(c => (
              <button
                type="button"
                key={c}
                onClick={() => setForm(f => ({ ...f, color: c }))}
                className={`w-7 h-7 rounded-full border-2 transition-all ${form.color === c ? 'border-gray-700 scale-110' : 'border-transparent'}`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>
        <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-xl">
          {initial ? 'Save changes' : 'Add category'}
        </button>
      </form>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-gray-700">Spending categories</h3>
        <div className="flex gap-2">
          <button onClick={() => setConfirmReset(true)} className="text-xs text-gray-400 hover:text-gray-600 underline">Reset to defaults</button>
          <button onClick={() => setShowAdd(true)} className="text-xs bg-indigo-600 text-white px-3 py-1.5 rounded-lg hover:bg-indigo-700">+ Add</button>
        </div>
      </div>
      <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
        {categories.map(cat => (
          <div key={cat.id} className="flex items-center gap-2 bg-white rounded-xl border border-gray-100 px-3 py-2">
            <span className="w-5 h-5 rounded-full flex-shrink-0" style={{ backgroundColor: cat.color }} />
            <span className="text-base">{cat.icon}</span>
            <span className="text-sm font-medium text-gray-800 flex-1 truncate">{cat.name}</span>
            <button onClick={() => setEditing(cat)} className="text-xs text-gray-400 hover:text-indigo-600 transition-colors">Edit</button>
            <button onClick={() => deleteCategory(cat.id)} className="text-xs text-gray-400 hover:text-red-500 transition-colors">Delete</button>
          </div>
        ))}
      </div>

      {showAdd && (
        <Modal title="Add category" onClose={() => setShowAdd(false)}>
          <CategoryForm onSave={addCategory} onClose={() => setShowAdd(false)} />
        </Modal>
      )}
      {editing && (
        <Modal title="Edit category" onClose={() => setEditing(null)}>
          <CategoryForm
            initial={editing}
            onSave={(data) => { updateCategory(editing.id, data); setEditing(null) }}
            onClose={() => setEditing(null)}
          />
        </Modal>
      )}
      {confirmReset && (
        <Modal title="Reset categories?" onClose={() => setConfirmReset(false)}>
          <p className="text-gray-600 mb-5">This will restore all default categories. Custom ones will be lost.</p>
          <div className="flex gap-3">
            <button onClick={() => setConfirmReset(false)} className="flex-1 border border-gray-300 text-gray-700 py-2.5 rounded-xl hover:bg-gray-50 font-medium">Cancel</button>
            <button onClick={() => { resetCategories(); setConfirmReset(false) }} className="flex-1 bg-amber-500 hover:bg-amber-600 text-white py-2.5 rounded-xl font-medium">Reset</button>
          </div>
        </Modal>
      )}
    </div>
  )
}

export default function Settings({ profile, updateProfile, categories, addCategory, updateCategory, deleteCategory, resetCategories, resetAll }) {
  const [confirmReset, setConfirmReset] = useState(false)
  const [saved, setSaved] = useState(false)

  const [form, setForm] = useState({
    name: profile?.name ?? '',
    age: profile?.age ?? '',
    targetAge: profile?.targetAge ?? '',
    currency: profile?.currency ?? '£',
    returnRate: profile?.returnRate ?? 7,
    inflationRate: profile?.inflationRate ?? 2.5,
  })

  const handleSave = () => {
    updateProfile({
      ...form,
      age: Number(form.age),
      targetAge: Number(form.targetAge),
      returnRate: Number(form.returnRate),
      inflationRate: Number(form.inflationRate),
    })
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const exportData = () => {
    const data = {
      profile,
      categories,
      exportedAt: new Date().toISOString(),
    }
    // Include all localStorage nwf_ keys
    Object.keys(localStorage)
      .filter(k => k.startsWith('nwf_'))
      .forEach(k => { data[k.replace('nwf_', '')] = JSON.parse(localStorage.getItem(k)) })
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `nwf-backup-${new Date().toISOString().split('T')[0]}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const importData = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target.result)
        ;['profile', 'categories', 'transactions', 'assets'].forEach(key => {
          if (data[key]) localStorage.setItem('nwf_' + key, JSON.stringify(data[key]))
        })
        window.location.reload()
      } catch {
        alert('Invalid backup file')
      }
    }
    reader.readAsText(file)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-sm text-gray-500">Manage your profile and preferences</p>
      </div>

      {/* Profile */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <h2 className="text-sm font-semibold text-gray-700 mb-4">Your profile</h2>
        <div className="space-y-4">
          <div>
            <label className="label">Name</label>
            <input type="text" className="input" placeholder="Optional" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Current age</label>
              <input type="number" min="16" max="100" className="input" value={form.age} onChange={e => setForm(f => ({ ...f, age: e.target.value }))} />
            </div>
            <div>
              <label className="label">Target retirement age</label>
              <input type="number" min="18" max="100" className="input" value={form.targetAge} onChange={e => setForm(f => ({ ...f, targetAge: e.target.value }))} />
            </div>
          </div>
          <div>
            <label className="label">Currency</label>
            <select className="input" value={form.currency} onChange={e => setForm(f => ({ ...f, currency: e.target.value }))}>
              {CURRENCIES.map(c => <option key={c.code} value={c.symbol}>{c.label}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Investment assumptions */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <h2 className="text-sm font-semibold text-gray-700 mb-4">Investment assumptions</h2>
        <div className="space-y-4">
          <div>
            <label className="label">Expected annual investment return</label>
            <div className="flex gap-2 mb-2">
              {RETURN_RATE_PRESETS.map(p => (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => setForm(f => ({ ...f, returnRate: p.value }))}
                  className={`flex-1 py-2 text-xs rounded-lg border transition-colors ${form.returnRate === p.value ? 'border-indigo-500 bg-indigo-50 text-indigo-700 font-semibold' : 'border-gray-200 text-gray-600 hover:border-gray-300'}`}
                >
                  {p.label}<br /><span className="font-bold">{p.value}%</span>
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <input type="number" min="0" max="30" step="0.1" className="input" value={form.returnRate} onChange={e => setForm(f => ({ ...f, returnRate: Number(e.target.value) }))} />
              <span className="text-sm text-gray-500 whitespace-nowrap">% per year</span>
            </div>
          </div>
        </div>
      </div>

      {/* Save button */}
      <button
        onClick={handleSave}
        className={`w-full py-3 rounded-xl font-semibold text-sm transition-colors ${saved ? 'bg-green-500 text-white' : 'bg-indigo-600 hover:bg-indigo-700 text-white'}`}
      >
        {saved ? '✓ Saved!' : 'Save changes'}
      </button>

      {/* Categories */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <CategoryManager
          categories={categories}
          addCategory={addCategory}
          updateCategory={updateCategory}
          deleteCategory={deleteCategory}
          resetCategories={resetCategories}
        />
      </div>

      {/* Data management */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <h2 className="text-sm font-semibold text-gray-700 mb-4">Data management</h2>
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4">
          <p className="text-xs text-amber-800">
            <strong>Reminder:</strong> Your data is stored only in this browser's localStorage.
            Export regularly to avoid losing your data if you clear your browser.
          </p>
        </div>
        <div className="space-y-2">
          <button
            onClick={exportData}
            className="w-full flex items-center justify-between px-4 py-3 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors text-sm font-medium text-gray-700"
          >
            <span>📥 Export backup (JSON)</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4 text-gray-400"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" strokeLinecap="round" /></svg>
          </button>
          <label className="w-full flex items-center justify-between px-4 py-3 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors text-sm font-medium text-gray-700 cursor-pointer">
            <span>📤 Import backup</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4 text-gray-400"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" strokeLinecap="round" /></svg>
            <input type="file" accept=".json" className="hidden" onChange={importData} />
          </label>
          <button
            onClick={() => setConfirmReset(true)}
            className="w-full flex items-center justify-between px-4 py-3 border border-red-200 rounded-xl hover:bg-red-50 transition-colors text-sm font-medium text-red-600"
          >
            <span>🗑️ Reset all data</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" strokeLinecap="round" /></svg>
          </button>
        </div>
      </div>

      {confirmReset && (
        <Modal title="Reset all data?" onClose={() => setConfirmReset(false)}>
          <p className="text-gray-600 mb-2">This will permanently delete <strong>all</strong> your transactions, assets, and profile data.</p>
          <p className="text-gray-600 mb-5">This cannot be undone. Export a backup first if you want to keep your data.</p>
          <div className="flex gap-3">
            <button onClick={() => setConfirmReset(false)} className="flex-1 border border-gray-300 text-gray-700 py-2.5 rounded-xl hover:bg-gray-50 font-medium">Cancel</button>
            <button onClick={() => { resetAll(); setConfirmReset(false) }} className="flex-1 bg-red-500 hover:bg-red-600 text-white py-2.5 rounded-xl font-medium">Delete everything</button>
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
