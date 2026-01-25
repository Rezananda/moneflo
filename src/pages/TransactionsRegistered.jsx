import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { getCurrentSession } from '../lib/auth'
import { ReceiptText, Plus } from 'lucide-react'
import TransactionLog from '../components/dashboard/TransactionLog'
import { format } from 'date-fns'

const CATEGORIES = [
    'Food & Beverage',
    'Transportation',
    'Shopping',
    'Entertainment',
    'Utilities',
    'Rent & Housing',
    'Medical & Health',
    'Education',
    'Income',
    'Other'
]

export default function TransactionsRegistered() {
    const [transactions, setTransactions] = useState([])
    const [loading, setLoading] = useState(true)
    const [editingTrx, setEditingTrx] = useState(null)
    const [isSaving, setIsSaving] = useState(false)

    useEffect(() => {
        async function loadData() {
            setLoading(true)
            const session = await getCurrentSession()
            if (session?.user) {
                // Fetch transactions from DB
                const { data, error } = await supabase
                    .from('transactions')
                    .select('*')
                    .eq('user_id', session.user.id)
                    .order('transaction_date', { ascending: false })

                if (error) {
                    console.error("Error fetching transactions:", error)
                } else {
                    setTransactions(data || [])
                }
            }
            setLoading(false)
        }
        loadData()
    }, [])

    const handleEditLabel = (trx) => {
        setEditingTrx({ ...trx })
    }

    const handleSaveLabel = async () => {
        if (!editingTrx || isSaving) return

        setIsSaving(true)
        try {
            const { error } = await supabase
                .from('transactions')
                .update({ transaction_label: editingTrx.transaction_label })
                .eq('id', editingTrx.id)

            if (error) throw error

            // Update local state
            setTransactions(prev => prev.map(t =>
                t.id === editingTrx.id ? { ...t, transaction_label: editingTrx.transaction_label } : t
            ))

            setEditingTrx(null)
        } catch (err) {
            console.error("Failed to update label:", err)
            alert("Failed to save changes. Please try again.")
        } finally {
            setIsSaving(false)
        }
    }

    const handleDownload = (data) => {
        if (!data || data.length === 0) return

        const headers = ['Date', 'Description', 'Bank', 'Type', 'Amount', 'Category']
        const csvRows = [
            headers.join(','),
            ...data.map(t => [
                t.transaction_date,
                `"${t.transaction_description.replace(/"/g, '""')}"`,
                t.transaction_bank,
                t.amount_type,
                t.transaction_amount,
                t.transaction_label || ''
            ].join(','))
        ]

        const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' })
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `transactions_${format(new Date(), 'yyyyMMdd')}.csv`
        a.click()
    }

    if (loading) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center">
                <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
        )
    }

    return (
        <div className="w-full">
            {/* Edit Label Modal */}
            {editingTrx && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden scale-100 animate-in zoom-in-95 duration-200">
                        <div className="p-6">
                            <h3 className="text-xl font-bold text-slate-900 mb-2">Edit Label</h3>
                            <p className="text-sm text-slate-500 mb-6 italic line-clamp-2">"{editingTrx.transaction_description}"</p>

                            <div className="space-y-4">
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Select Category</label>
                                    <select
                                        value={editingTrx.transaction_label || ''}
                                        onChange={(e) => setEditingTrx(prev => ({ ...prev, transaction_label: e.target.value }))}
                                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold text-slate-900 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all appearance-none"
                                        style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2364748b' stroke-width='2'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' d='M19 9l-7 7-7-7' /%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 1rem center', backgroundSize: '1.25rem' }}
                                    >
                                        <option value="">No Label</option>
                                        {CATEGORIES.map(cat => (
                                            <option key={cat} value={cat}>{cat}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="flex gap-3 pt-2">
                                    <button
                                        onClick={() => setEditingTrx(null)}
                                        disabled={isSaving}
                                        className="flex-1 py-3.5 bg-slate-100 text-slate-600 font-bold rounded-2xl hover:bg-slate-200 transition-all text-sm"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={handleSaveLabel}
                                        disabled={isSaving}
                                        className="flex-1 py-3.5 bg-indigo-600 text-white font-bold rounded-2xl hover:bg-indigo-700 shadow-xl shadow-indigo-100 transition-all text-sm flex items-center justify-center gap-2"
                                    >
                                        {isSaving ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : 'Save Changes'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                {transactions.length > 0 ? (
                    <TransactionLog
                        transactions={transactions}
                        showCategory={true}
                        onDownload={handleDownload}
                        onEditLabel={handleEditLabel}
                    />
                ) : (
                    <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
                        <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-6">
                            <ReceiptText className="w-10 h-10 text-slate-300" />
                        </div>
                        <h3 className="text-xl font-bold text-slate-900 mb-2">No transactions found</h3>
                        <p className="text-slate-500 max-w-sm mb-8">
                            You haven't uploaded any bank statements yet. Start by uploading your first statement to see your financial analytics here.
                        </p>
                        <Link
                            to="/upload-registered"
                            className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white font-bold rounded-xl shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all active:scale-[0.98]"
                        >
                            <Plus className="w-5 h-5" />
                            Upload Statement
                        </Link>
                    </div>
                )}
            </div>
        </div>
    )
}
