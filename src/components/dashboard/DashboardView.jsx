import { useState, useMemo, useEffect } from 'react'
import { Link } from 'react-router-dom'
import ExpenseChart from '../charts/ExpenseChart'
import { startOfDay, startOfWeek, startOfMonth, format, parseISO } from 'date-fns'
import { Wallet, Calendar, Filter, ArrowUpDown, Download, ArrowLeft, ArrowRight, X } from 'lucide-react'

export default function DashboardView({ transactions = [], showSignUpPrompt = false }) {
    // Filter/Sort State
    const [sortConfig, setSortConfig] = useState({ key: 'transaction_date', direction: 'desc' })
    const [filterBank, setFilterBank] = useState('ALL')
    const [timeView, setTimeView] = useState('day') // day, week, month

    // Pagination State
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)

    // Derived Data
    const filteredData = useMemo(() => {
        let data = [...transactions]

        // Filter
        if (filterBank !== 'ALL') {
            data = data.filter(t => t.transaction_bank?.toLowerCase().includes(filterBank.toLowerCase()))
        }

        // Sort
        data.sort((a, b) => {
            const aValue = a[sortConfig.key]
            const bValue = b[sortConfig.key]

            if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1
            if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1
            return 0
        })

        return data
    }, [transactions, filterBank, sortConfig])

    const paginatedData = useMemo(() => {
        const from = (page - 1) * pageSize
        const to = from + pageSize
        return filteredData.slice(from, to)
    }, [filteredData, page, pageSize])

    const totalExpense = useMemo(() => {
        return filteredData.reduce((sum, curr) => sum + Number(curr.transaction_amount || 0), 0)
    }, [filteredData])

    const chartData = useMemo(() => {
        if (transactions.length === 0) return []

        const grouped = transactions.reduce((acc, curr) => {
            let dateKey = curr.transaction_date
            const dateObj = parseISO(dateKey)

            if (timeView === 'week') {
                dateKey = format(startOfWeek(dateObj), 'yyyy-MM-dd')
            } else if (timeView === 'month') {
                dateKey = format(startOfMonth(dateObj), 'yyyy-MM-01')
            } else {
                dateKey = format(startOfDay(dateObj), 'yyyy-MM-dd')
            }

            if (!acc[dateKey]) acc[dateKey] = {}

            const bank = curr.transaction_bank?.toUpperCase() || 'UNKNOWN'
            if (!acc[dateKey][bank]) acc[dateKey][bank] = 0
            acc[dateKey][bank] += Number(curr.transaction_amount || 0)

            return acc
        }, {})

        return Object.keys(grouped).map(date => {
            const entry = { date, ...grouped[date] }
            // Add total for this interval
            entry.total = Object.values(grouped[date]).reduce((a, b) => a + b, 0)
            return entry
        }).sort((a, b) => new Date(a.date) - new Date(b.date))
    }, [transactions, timeView])

    // Reset page on filter change
    useEffect(() => {
        setPage(1)
    }, [filterBank])

    const handleDownload = () => {
        if (filteredData.length === 0) return

        // CSV Generation
        const headers = ['Date', 'Description', 'Bank', 'Amount']
        const csvRows = [headers.join(',')]

        filteredData.forEach(row => {
            csvRows.push([
                row.transaction_date,
                `"${(row.transaction_description || '').replace(/"/g, '""')}"`,
                row.transaction_bank,
                row.transaction_amount
            ].join(','))
        })

        const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' })
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `Monetor_Report_${format(new Date(), 'yyyy-MM-dd')}.csv`
        a.click()
        window.URL.revokeObjectURL(url)
    }

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(amount)
    }

    const toggleSort = (key) => {
        setSortConfig(current => ({
            key,
            direction: current.key === key && current.direction === 'desc' ? 'asc' : 'desc'
        }))
    }

    const handlePageChange = (newPage) => {
        setPage(newPage)
    }

    return (
        <div className="max-w-7xl mx-auto pb-24">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Financial Overview</h1>
                    <p className="text-slate-500 text-sm mt-1">
                        Summary account statement report
                    </p>
                    {showSignUpPrompt && (
                        <div className="mt-3">
                            <Link to="/signup" className="inline-flex items-center gap-2 px-4 py-1.5 border border-indigo-200 text-indigo-600 text-xs font-bold rounded-lg bg-indigo-50/50 hover:bg-indigo-50 transition-all">
                                Sign Up to Save Progress
                            </Link>
                        </div>
                    )}
                </div>
                <div className="flex items-center gap-2 bg-indigo-50 px-4 py-2 rounded-lg border border-indigo-100 w-fit">
                    <Wallet className="w-5 h-5 text-indigo-600" />
                    <span className="text-sm font-medium text-indigo-900">
                        Total (Filtered): <span className="text-lg font-bold">{formatCurrency(totalExpense)}</span>
                    </span>
                </div>
            </div>

            {/* Chart Section */}
            <div className="bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-slate-100 mb-8 overflow-hidden">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                    <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                        <Calendar className="w-5 h-5 text-indigo-500" />
                        Expense Trends
                    </h2>

                    <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200 overflow-x-auto no-scrollbar">
                        {['day', 'week', 'month'].map((view) => (
                            <button
                                key={view}
                                onClick={() => setTimeView(view)}
                                className={`px-3 sm:px-4 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all whitespace-nowrap ${timeView === view
                                    ? 'bg-white text-indigo-600 shadow-sm'
                                    : 'text-slate-500 hover:text-slate-800'
                                    }`}
                            >
                                {view}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="w-full overflow-x-auto no-scrollbar">
                    <div className="min-w-[600px] sm:min-w-0">
                        {chartData.length > 0 ? (
                            <ExpenseChart data={chartData} timeView={timeView} />
                        ) : (
                            <div className="h-64 flex items-center justify-center text-slate-400">
                                No data to display
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Transactions Control Bar */}
            <div className="bg-white rounded-t-2xl border-x border-t border-slate-100 p-4 flex flex-col sm:flex-row justify-between items-center gap-4">
                <div className="flex items-center gap-2 w-full sm:w-auto">
                    <div className="relative">
                        <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <select
                            value={filterBank}
                            onChange={(e) => setFilterBank(e.target.value)}
                            className="pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 appearance-none cursor-pointer"
                        >
                            <option value="ALL">All Banks</option>
                            <option value="BCA">BCA</option>
                            <option value="Mandiri">Mandiri</option>
                            <option value="BLU">BLU</option>
                        </select>
                    </div>
                    {filterBank !== 'ALL' && (
                        <button onClick={() => setFilterBank('ALL')} className="p-2 text-slate-400 hover:text-red-500">
                            <X className="w-4 h-4" />
                        </button>
                    )}
                </div>

                <button
                    onClick={handleDownload}
                    disabled={filteredData.length === 0}
                    className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed w-full sm:w-auto justify-center"
                >
                    <Download className="w-4 h-4" />
                    Download Report
                </button>
            </div>

            {/* Transactions Table */}
            <div className="bg-white rounded-b-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-100">
                            <tr>
                                <th className="px-6 py-4 cursor-pointer hover:bg-slate-100 transition-colors" onClick={() => toggleSort('transaction_date')}>
                                    <div className="flex items-center gap-1">
                                        Date
                                        <ArrowUpDown className="w-3 h-3" />
                                    </div>
                                </th>
                                <th className="px-6 py-4">Description</th>
                                <th className="px-6 py-4">Bank</th>
                                <th className="px-6 py-4 text-right cursor-pointer hover:bg-slate-100 transition-colors" onClick={() => toggleSort('transaction_amount')}>
                                    <div className="flex items-center justify-end gap-1">
                                        Amount
                                        <ArrowUpDown className="w-3 h-3" />
                                    </div>
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {paginatedData.length > 0 ? (
                                paginatedData.map((trx, index) => (
                                    <tr key={trx.id || index} className="hover:bg-slate-50 transition-colors">
                                        <td className="px-6 py-4 text-slate-600 whitespace-nowrap">
                                            {trx.transaction_date && format(parseISO(trx.transaction_date), 'MMM d, yyyy')}
                                        </td>
                                        <td className="px-6 py-4 text-slate-900 font-medium">
                                            {trx.transaction_description}
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-800 border border-slate-200 uppercase">
                                                {trx.transaction_bank}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right font-medium text-slate-900">
                                            {formatCurrency(trx.transaction_amount)}
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="4" className="px-6 py-12 text-center text-slate-400">
                                        {transactions.length === 0 ? 'No transactions available. Please upload a file.' : 'No transactions found satisfying filters.'}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination Footer */}
                <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between">
                    <div className="text-sm text-slate-500">
                        Showing <span className="font-medium">{filteredData.length > 0 ? (page - 1) * pageSize + 1 : 0}</span> to <span className="font-medium">{Math.min(page * pageSize, filteredData.length)}</span> of <span className="font-medium">{filteredData.length}</span> results
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                            <span className="text-xs text-slate-500 whitespace-nowrap">Rows per page:</span>
                            <select
                                value={pageSize}
                                onChange={(e) => {
                                    setPageSize(Number(e.target.value))
                                    setPage(1)
                                }}
                                className="text-xs py-1.5 pl-2 pr-6 border border-slate-200 rounded-lg bg-white text-slate-600 outline-none focus:ring-2 focus:ring-indigo-500 appearance-none cursor-pointer"
                            >
                                {[10, 25, 50, 100].map(size => (
                                    <option key={size} value={size}>{size}</option>
                                ))}
                            </select>
                        </div>
                        <div className="flex gap-2">
                            <button
                                onClick={() => handlePageChange(page - 1)}
                                disabled={page === 1}
                                className="p-2 border border-slate-200 rounded-lg text-slate-600 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50"
                            >
                                <ArrowLeft className="w-4 h-4" />
                            </button>
                            <button
                                onClick={() => handlePageChange(page + 1)}
                                disabled={page * pageSize >= filteredData.length}
                                className="p-2 border border-slate-200 rounded-lg text-slate-600 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50"
                            >
                                <ArrowRight className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
