import { createContext, useContext, useEffect, useState } from 'react'

const ReportContext = createContext()

const STORAGE_KEY = 'monetor_transactions'

export function ReportProvider({ children }) {
    const [transactions, setTransactions] = useState(() => {
        try {
            const saved = localStorage.getItem(STORAGE_KEY)
            return saved ? JSON.parse(saved) : []
        } catch (e) {
            console.error("Failed to load transactions from storage", e)
            return []
        }
    })

    // Persist changes
    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions))
        } catch (e) {
            console.error("Failed to save transactions to storage", e)
        }
    }, [transactions])

    const addTransactions = (newData) => {
        setTransactions(prev => [...prev, ...newData])
    }

    const clearTransactions = () => {
        setTransactions([])
        localStorage.removeItem(STORAGE_KEY)
    }

    const value = {
        transactions,
        addTransactions,
        clearTransactions
    }

    return (
        <ReportContext.Provider value={value}>
            {children}
        </ReportContext.Provider>
    )
}

export function useReport() {
    const context = useContext(ReportContext)
    if (context === undefined) {
        throw new Error('useReport must be used within a ReportProvider')
    }
    return context
}
