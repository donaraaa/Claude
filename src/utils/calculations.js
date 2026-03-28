import { yearsBetween, monthKey, addMonths, today } from './formatting.js'

export const applyGrowth = (value, annualRatePct, years) =>
  value * Math.pow(1 + annualRatePct / 100, years)

export const getCurrentAssetValue = (asset) => {
  if (!asset.snapshots?.length) return 0
  const latest = asset.snapshots[asset.snapshots.length - 1]
  const years = Math.max(0, yearsBetween(latest.date, today()))
  return applyGrowth(latest.value, asset.annualGrowthRate ?? 0, years)
}

export const getNetWorthAtDate = (assets, date) => {
  let total = 0
  for (const asset of assets) {
    if (!asset.snapshots?.length) continue
    const relevant = asset.snapshots.filter(s => s.date <= date)
    if (!relevant.length) continue
    const latest = relevant[relevant.length - 1]
    const years = Math.max(0, yearsBetween(latest.date, date))
    const val = applyGrowth(latest.value, asset.annualGrowthRate ?? 0, years)
    total += asset.isLiability ? -Math.abs(val) : val
  }
  return total
}

export const getCurrentNetWorth = (assets) =>
  assets.reduce((sum, a) => {
    const val = getCurrentAssetValue(a)
    return sum + (a.isLiability ? -Math.abs(val) : val)
  }, 0)

export const getTotalAssets = (assets) =>
  assets.filter(a => !a.isLiability).reduce((s, a) => s + getCurrentAssetValue(a), 0)

export const getTotalLiabilities = (assets) =>
  assets.filter(a => a.isLiability).reduce((s, a) => s + getCurrentAssetValue(a), 0)

// Returns { income, expenses, unnecessary, essential, surplus } for a given YYYY-MM
export const getMonthStats = (transactions, monthStr) => {
  const txns = transactions.filter(t => monthKey(t.date) === monthStr)
  const income = txns.filter(t => t.isIncome).reduce((s, t) => s + t.amount, 0)
  const expenses = txns.filter(t => !t.isIncome).reduce((s, t) => s + t.amount, 0)
  const unnecessary = txns.filter(t => !t.isIncome && t.necessity === 'unnecessary').reduce((s, t) => s + t.amount, 0)
  const essential = txns.filter(t => !t.isIncome && t.necessity === 'essential').reduce((s, t) => s + t.amount, 0)
  return { income, expenses, unnecessary, essential, surplus: income - expenses }
}

// Average over the last N complete months
export const getAvgMonthStats = (transactions, numMonths = 3) => {
  const now = new Date()
  const months = Array.from({ length: numMonths }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - i - 1, 1)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  })
  const stats = months.map(m => getMonthStats(transactions, m))
  const avg = (key) => stats.reduce((s, r) => s + r[key], 0) / numMonths
  return {
    income: avg('income'),
    expenses: avg('expenses'),
    unnecessary: avg('unnecessary'),
    essential: avg('essential'),
    surplus: avg('surplus'),
  }
}

// Count how many distinct months have any transactions
export const countTrackedMonths = (transactions) => {
  return new Set(transactions.map(t => monthKey(t.date))).size
}

// Opportunity cost: what X today is worth at retirement
export const opportunityCost = (amount, annualReturnPct, yearsToRetirement) =>
  applyGrowth(amount, annualReturnPct, yearsToRetirement)

// FIRE number = 25x annual expenses (4% rule)
export const calcFireNumber = (monthlyExpenses) => monthlyExpenses * 12 * 25

// Build net worth projection (month by month)
// Returns array of { month, age, netWorth } for current + optimistic scenario
export const buildForecast = (assets, transactions, profile) => {
  const { returnRate = 7, age = 30, targetAge = 65 } = profile
  const yearsToProject = Math.max(targetAge - age, 10) + 5
  const totalMonths = yearsToProject * 12

  const avg = getAvgMonthStats(transactions, 3)
  const currentSurplus = avg.surplus
  const optimisedSurplus = avg.income - avg.essential // cut unnecessary spend

  const points = []
  let investedCurrent = 0
  let investedOptimised = 0
  const monthlyRate = returnRate / 100 / 12

  for (let m = 0; m <= totalMonths; m++) {
    const date = addMonths(today(), m)
    const assetValue = getNetWorthAtDate(assets, date)

    investedCurrent = (investedCurrent + currentSurplus) * (1 + monthlyRate)
    investedOptimised = (investedOptimised + optimisedSurplus) * (1 + monthlyRate)

    points.push({
      month: m,
      age: +(age + m / 12).toFixed(1),
      date,
      current: Math.round(assetValue + Math.max(0, investedCurrent)),
      optimised: Math.round(assetValue + Math.max(0, investedOptimised)),
    })
  }
  return points
}

// Build net worth history from asset snapshots
export const buildNetWorthHistory = (assets) => {
  const allDates = new Set()
  assets.forEach(a => a.snapshots?.forEach(s => allDates.add(s.date)))
  return Array.from(allDates)
    .sort()
    .map(date => ({
      date,
      netWorth: Math.round(getNetWorthAtDate(assets, date)),
    }))
}

export const calcSpendingScore = (monthStats) => {
  if (monthStats.expenses === 0) return 100
  const ratio = monthStats.unnecessary / monthStats.expenses
  return Math.round((1 - ratio) * 100)
}

export const scoreGrade = (score) => {
  if (score >= 90) return { grade: 'A', label: 'Excellent', bg: 'bg-green-100', text: 'text-green-700', ring: 'ring-green-400' }
  if (score >= 75) return { grade: 'B', label: 'Good', bg: 'bg-blue-100', text: 'text-blue-700', ring: 'ring-blue-400' }
  if (score >= 60) return { grade: 'C', label: 'Fair', bg: 'bg-yellow-100', text: 'text-yellow-700', ring: 'ring-yellow-400' }
  if (score >= 40) return { grade: 'D', label: 'Needs Work', bg: 'bg-orange-100', text: 'text-orange-700', ring: 'ring-orange-400' }
  return { grade: 'F', label: 'Overspending', bg: 'bg-red-100', text: 'text-red-700', ring: 'ring-red-400' }
}

// Category totals for a set of transactions
export const categoryTotals = (transactions, categories) => {
  const map = {}
  transactions.filter(t => !t.isIncome).forEach(t => {
    map[t.categoryId] = (map[t.categoryId] || 0) + t.amount
  })
  return categories
    .map(c => ({ ...c, total: map[c.id] || 0 }))
    .filter(c => c.total > 0)
    .sort((a, b) => b.total - a.total)
}
