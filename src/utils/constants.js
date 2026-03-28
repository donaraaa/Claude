export const DEFAULT_CATEGORIES = [
  { id: 'cat_groceries', name: 'Groceries', color: '#10b981', icon: '🛒' },
  { id: 'cat_dining', name: 'Eating Out', color: '#f59e0b', icon: '🍽️' },
  { id: 'cat_transport', name: 'Transport', color: '#3b82f6', icon: '🚗' },
  { id: 'cat_housing', name: 'Housing', color: '#8b5cf6', icon: '🏠' },
  { id: 'cat_utilities', name: 'Utilities', color: '#6b7280', icon: '💡' },
  { id: 'cat_health', name: 'Health & Medical', color: '#ef4444', icon: '❤️' },
  { id: 'cat_entertainment', name: 'Entertainment', color: '#ec4899', icon: '🎭' },
  { id: 'cat_clothing', name: 'Clothing', color: '#f97316', icon: '👗' },
  { id: 'cat_subscriptions', name: 'Subscriptions', color: '#14b8a6', icon: '📱' },
  { id: 'cat_personal', name: 'Personal Care', color: '#a855f7', icon: '💆' },
  { id: 'cat_holidays', name: 'Holidays & Travel', color: '#0ea5e9', icon: '✈️' },
  { id: 'cat_education', name: 'Education', color: '#84cc16', icon: '📚' },
  { id: 'cat_gifts', name: 'Gifts & Charity', color: '#f43f5e', icon: '🎁' },
  { id: 'cat_salary', name: 'Salary', color: '#16a34a', icon: '💵' },
  { id: 'cat_freelance', name: 'Freelance / Side Income', color: '#15803d', icon: '💻' },
  { id: 'cat_investment_income', name: 'Investment Income', color: '#166534', icon: '📈' },
  { id: 'cat_other', name: 'Other', color: '#9ca3af', icon: '📦' },
]

export const ASSET_TYPES = [
  { value: 'property', label: 'Property', icon: '🏠', defaultGrowthRate: 3.5, isLiability: false },
  { value: 'vehicle', label: 'Vehicle', icon: '🚗', defaultGrowthRate: -15, isLiability: false },
  { value: 'investment', label: 'Investments / Stocks', icon: '📈', defaultGrowthRate: 7, isLiability: false },
  { value: 'pension', label: 'Pension / 401k / ISA', icon: '🏦', defaultGrowthRate: 6, isLiability: false },
  { value: 'crypto', label: 'Crypto', icon: '₿', defaultGrowthRate: 0, isLiability: false },
  { value: 'cash', label: 'Cash / Savings Account', icon: '💰', defaultGrowthRate: 3.5, isLiability: false },
  { value: 'business', label: 'Business / Other Asset', icon: '💼', defaultGrowthRate: 5, isLiability: false },
  { value: 'mortgage', label: 'Mortgage', icon: '🏦', defaultGrowthRate: 0, isLiability: true },
  { value: 'car_finance', label: 'Car Finance', icon: '🚗', defaultGrowthRate: 0, isLiability: true },
  { value: 'student_loan', label: 'Student Loan', icon: '🎓', defaultGrowthRate: 0, isLiability: true },
  { value: 'credit_card', label: 'Credit Card Debt', icon: '💳', defaultGrowthRate: 0, isLiability: true },
  { value: 'personal_loan', label: 'Personal Loan', icon: '📋', defaultGrowthRate: 0, isLiability: true },
  { value: 'other_debt', label: 'Other Debt', icon: '📉', defaultGrowthRate: 0, isLiability: true },
]

export const CURRENCIES = [
  { symbol: '£', code: 'GBP', label: 'British Pound (£)' },
  { symbol: '$', code: 'USD', label: 'US Dollar ($)' },
  { symbol: '€', code: 'EUR', label: 'Euro (€)' },
  { symbol: 'A$', code: 'AUD', label: 'Australian Dollar (A$)' },
  { symbol: 'C$', code: 'CAD', label: 'Canadian Dollar (C$)' },
]

export const RETURN_RATE_PRESETS = [
  { label: 'Conservative', value: 4, description: 'Bonds, savings, low-risk funds' },
  { label: 'Moderate', value: 7, description: 'Diversified global index funds' },
  { label: 'Aggressive', value: 10, description: 'High-growth equities' },
]

export const NUDGE_MESSAGES = [
  (amt, worth, years) => `That ${amt} could become ${worth} in ${years} years if invested instead.`,
  (amt, worth) => `Skipping this gets you ${worth} closer to financial freedom.`,
  (amt, worth, years) => `In ${years} years, this ${amt} is actually worth ${worth}.`,
]
