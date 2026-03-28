import { useState, useCallback } from 'react'
import { storage } from '../utils/storage.js'
import { DEFAULT_CATEGORIES } from '../utils/constants.js'
import { today, uid } from '../utils/formatting.js'

export function useAppData() {
  const [profile, setProfile] = useState(() => storage.get('profile') ?? null)
  const [categories, setCategories] = useState(() => storage.get('categories') ?? DEFAULT_CATEGORIES)
  const [transactions, setTransactions] = useState(() => storage.get('transactions') ?? [])
  const [assets, setAssets] = useState(() => storage.get('assets') ?? [])

  // ---- Profile ----
  const updateProfile = useCallback((data) => {
    setProfile(prev => {
      const next = { ...prev, ...data }
      storage.set('profile', next)
      return next
    })
  }, [])

  // ---- Categories ----
  const addCategory = useCallback((cat) => {
    const newCat = { ...cat, id: uid() }
    setCategories(prev => {
      const next = [...prev, newCat]
      storage.set('categories', next)
      return next
    })
    return newCat
  }, [])

  const updateCategory = useCallback((id, data) => {
    setCategories(prev => {
      const next = prev.map(c => c.id === id ? { ...c, ...data } : c)
      storage.set('categories', next)
      return next
    })
  }, [])

  const deleteCategory = useCallback((id) => {
    setCategories(prev => {
      const next = prev.filter(c => c.id !== id)
      storage.set('categories', next)
      return next
    })
  }, [])

  const resetCategories = useCallback(() => {
    setCategories(DEFAULT_CATEGORIES)
    storage.set('categories', DEFAULT_CATEGORIES)
  }, [])

  // ---- Transactions ----
  const addTransaction = useCallback((txn) => {
    const newTxn = { ...txn, id: uid(), createdAt: new Date().toISOString() }
    setTransactions(prev => {
      const next = [newTxn, ...prev].sort((a, b) => b.date.localeCompare(a.date))
      storage.set('transactions', next)
      return next
    })
    return newTxn
  }, [])

  const updateTransaction = useCallback((id, data) => {
    setTransactions(prev => {
      const next = prev.map(t => t.id === id ? { ...t, ...data } : t)
        .sort((a, b) => b.date.localeCompare(a.date))
      storage.set('transactions', next)
      return next
    })
  }, [])

  const deleteTransaction = useCallback((id) => {
    setTransactions(prev => {
      const next = prev.filter(t => t.id !== id)
      storage.set('transactions', next)
      return next
    })
  }, [])

  // ---- Assets ----
  const addAsset = useCallback((formData) => {
    const { initialValue, initialDate, ...rest } = formData
    const newAsset = {
      ...rest,
      id: uid(),
      snapshots: [{ date: initialDate || today(), value: Number(initialValue) }],
      createdAt: new Date().toISOString(),
    }
    setAssets(prev => {
      const next = [...prev, newAsset]
      storage.set('assets', next)
      return next
    })
    return newAsset
  }, [])

  const updateAsset = useCallback((id, data) => {
    setAssets(prev => {
      const next = prev.map(a => a.id === id ? { ...a, ...data } : a)
      storage.set('assets', next)
      return next
    })
  }, [])

  const addSnapshot = useCallback((assetId, snapshot) => {
    setAssets(prev => {
      const next = prev.map(a => {
        if (a.id !== assetId) return a
        const snapshots = [...a.snapshots, snapshot]
          .sort((x, y) => x.date.localeCompare(y.date))
        return { ...a, snapshots }
      })
      storage.set('assets', next)
      return next
    })
  }, [])

  const deleteAsset = useCallback((id) => {
    setAssets(prev => {
      const next = prev.filter(a => a.id !== id)
      storage.set('assets', next)
      return next
    })
  }, [])

  const resetAll = useCallback(() => {
    storage.clear()
    setProfile(null)
    setCategories(DEFAULT_CATEGORIES)
    setTransactions([])
    setAssets([])
  }, [])

  return {
    profile, updateProfile,
    categories, addCategory, updateCategory, deleteCategory, resetCategories,
    transactions, addTransaction, updateTransaction, deleteTransaction,
    assets, addAsset, updateAsset, addSnapshot, deleteAsset,
    resetAll,
  }
}
