import { useState } from 'react'
import { CURRENCIES, RETURN_RATE_PRESETS, DEFAULT_CATEGORIES } from '../utils/constants.js'

const steps = ['welcome', 'profile', 'assumptions', 'categories', 'done']

export default function Onboarding({ onComplete }) {
  const [step, setStep] = useState(0)
  const [form, setForm] = useState({
    name: '',
    age: '',
    targetAge: '65',
    currency: '£',
    returnRate: 7,
    inflationRate: 2.5,
  })
  const [selectedCats, setSelectedCats] = useState(new Set(DEFAULT_CATEGORIES.map(c => c.id)))

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const next = () => setStep(s => s + 1)
  const back = () => setStep(s => s - 1)

  const finish = () => {
    onComplete({
      ...form,
      age: Number(form.age) || 30,
      targetAge: Number(form.targetAge) || 65,
      returnRate: Number(form.returnRate),
      inflationRate: Number(form.inflationRate),
      selectedCategories: Array.from(selectedCats),
      onboardingComplete: true,
    })
  }

  const Progress = () => (
    <div className="flex gap-1.5 mb-8">
      {steps.map((_, i) => (
        <div key={i} className={`h-1 flex-1 rounded-full transition-colors ${i <= step ? 'bg-indigo-600' : 'bg-gray-200'}`} />
      ))}
    </div>
  )

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        {/* Step 0: Welcome */}
        {step === 0 && (
          <div className="text-center">
            <div className="text-6xl mb-6">📈</div>
            <h1 className="text-3xl font-bold text-gray-900 mb-3">Net Worth Forecaster</h1>
            <p className="text-gray-600 text-lg mb-8 leading-relaxed">
              Track your income, spending, and assets — then see exactly where you'll be in 10, 20, or 30 years.
            </p>
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-left mb-8">
              <p className="text-sm font-medium text-amber-800 mb-1">🔒 Privacy first</p>
              <p className="text-sm text-amber-700">
                All your data is stored <strong>only in your browser</strong> using localStorage. Nothing is sent to any server. Clearing your browser data will erase it, so export regularly.
              </p>
            </div>
            <button onClick={next} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3.5 px-6 rounded-xl transition-colors text-lg">
              Get Started
            </button>
          </div>
        )}

        {/* Step 1: Profile */}
        {step === 1 && (
          <div>
            <Progress />
            <h2 className="text-2xl font-bold text-gray-900 mb-1">About you</h2>
            <p className="text-gray-500 mb-6">This helps personalise your forecast. All fields optional.</p>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Your name (optional)</label>
                <input
                  className="input-field"
                  placeholder="e.g. Alex"
                  value={form.name}
                  onChange={e => set('name', e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Current age</label>
                  <input
                    type="number" min="16" max="100"
                    className="input-field"
                    placeholder="e.g. 30"
                    value={form.age}
                    onChange={e => set('age', e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Target retirement age</label>
                  <input
                    type="number" min="18" max="100"
                    className="input-field"
                    placeholder="e.g. 65"
                    value={form.targetAge}
                    onChange={e => set('targetAge', e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Currency</label>
                <select
                  className="input-field"
                  value={form.currency}
                  onChange={e => set('currency', e.target.value)}
                >
                  {CURRENCIES.map(c => (
                    <option key={c.code} value={c.symbol}>{c.label}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex gap-3 mt-8">
              <button onClick={back} className="flex-1 border border-gray-300 text-gray-700 font-medium py-3 rounded-xl hover:bg-gray-50">Back</button>
              <button onClick={next} className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-xl">Continue</button>
            </div>
          </div>
        )}

        {/* Step 2: Assumptions */}
        {step === 2 && (
          <div>
            <Progress />
            <h2 className="text-2xl font-bold text-gray-900 mb-1">Investment assumptions</h2>
            <p className="text-gray-500 mb-6">Used to project how your money grows. You can change these later.</p>
            <div className="space-y-3 mb-6">
              <label className="block text-sm font-medium text-gray-700">Expected annual investment return</label>
              {RETURN_RATE_PRESETS.map(p => (
                <button
                  key={p.value}
                  onClick={() => set('returnRate', p.value)}
                  className={`w-full text-left p-4 rounded-xl border-2 transition-colors ${form.returnRate === p.value ? 'border-indigo-600 bg-indigo-50' : 'border-gray-200 hover:border-gray-300'}`}
                >
                  <div className="flex justify-between items-center">
                    <div>
                      <div className="font-semibold text-gray-900">{p.label}</div>
                      <div className="text-sm text-gray-500">{p.description}</div>
                    </div>
                    <div className={`text-xl font-bold ${form.returnRate === p.value ? 'text-indigo-600' : 'text-gray-400'}`}>{p.value}%</div>
                  </div>
                </button>
              ))}
              <div>
                <label className="block text-sm font-medium text-gray-700 mt-4 mb-1">Or enter custom rate</label>
                <div className="flex items-center">
                  <input
                    type="number" min="0" max="30" step="0.1"
                    className="input-field"
                    value={form.returnRate}
                    onChange={e => set('returnRate', Number(e.target.value))}
                  />
                  <span className="ml-2 text-gray-500 font-medium">% / year</span>
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-8">
              <button onClick={back} className="flex-1 border border-gray-300 text-gray-700 font-medium py-3 rounded-xl hover:bg-gray-50">Back</button>
              <button onClick={next} className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-xl">Continue</button>
            </div>
          </div>
        )}

        {/* Step 3: Categories */}
        {step === 3 && (
          <div>
            <Progress />
            <h2 className="text-2xl font-bold text-gray-900 mb-1">Your spending categories</h2>
            <p className="text-gray-500 mb-4">Choose the ones that apply to you. You can add custom ones in Settings.</p>
            <div className="grid grid-cols-2 gap-2 max-h-80 overflow-y-auto pr-1">
              {DEFAULT_CATEGORIES.map(cat => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCats(prev => {
                    const next = new Set(prev)
                    next.has(cat.id) ? next.delete(cat.id) : next.add(cat.id)
                    return next
                  })}
                  className={`flex items-center gap-2 p-3 rounded-xl border-2 text-left transition-colors text-sm ${selectedCats.has(cat.id) ? 'border-indigo-500 bg-indigo-50' : 'border-gray-200 hover:border-gray-300 bg-white'}`}
                >
                  <span className="text-lg">{cat.icon}</span>
                  <span className="font-medium text-gray-800 truncate">{cat.name}</span>
                </button>
              ))}
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={back} className="flex-1 border border-gray-300 text-gray-700 font-medium py-3 rounded-xl hover:bg-gray-50">Back</button>
              <button onClick={next} className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-xl">Continue</button>
            </div>
          </div>
        )}

        {/* Step 4: Done */}
        {step === 4 && (
          <div className="text-center">
            <Progress />
            <div className="text-5xl mb-5">🎯</div>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">You're all set{form.name ? `, ${form.name}` : ''}!</h2>
            <p className="text-gray-600 mb-6 leading-relaxed">
              Start by logging some transactions and adding your assets. After a month of data, you'll unlock your personalised net worth forecast.
            </p>
            <div className="bg-indigo-50 rounded-xl p-4 text-left space-y-2 mb-8">
              <p className="text-sm text-indigo-800"><span className="font-semibold">Step 1:</span> Add your assets and liabilities (property, savings, debts, etc.)</p>
              <p className="text-sm text-indigo-800"><span className="font-semibold">Step 2:</span> Log your transactions daily or weekly</p>
              <p className="text-sm text-indigo-800"><span className="font-semibold">Step 3:</span> After 1 month, view your personalised forecast</p>
            </div>
            <button onClick={finish} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3.5 px-6 rounded-xl transition-colors text-lg">
              Start Tracking
            </button>
          </div>
        )}
      </div>
      <style>{`.input-field { @apply w-full border border-gray-300 rounded-xl px-4 py-3 text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent; }`}</style>
    </div>
  )
}
