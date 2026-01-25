import { useState, useMemo } from 'react'
import { format, parseISO } from 'date-fns'
import { ArrowUpDown, Download, Search, ChevronLeft, ChevronRight, ChevronDown, Pencil } from 'lucide-react'

export default function TransactionLog({
    transactions = [],
    showCategory = true,
    onDownload = null,
    onEditLabel = null
}) {
    const [searchTerm, setSearchTerm] = useState('')
    const [listFilter, setListFilter] = useState('ALL')
    const [currentPage, setCurrentPage] = useState(1)
    const [sortConfig, setSortConfig] = useState({ key: 'transaction_date', direction: 'desc' })
    const itemsPerPage = 10

    const handleSort = (key) => {
        setSortConfig(prev => ({
            key,
            direction: prev.key === key && prev.direction === 'desc' ? 'asc' : 'desc'
        }))
    }

    const sortedList = useMemo(() => {
        let result = [...transactions]

        if (listFilter === 'INCOME') result = result.filter(t => t.amount_type === 'credit')
        if (listFilter === 'OUTCOME') result = result.filter(t => t.amount_type === 'debit')

        if (searchTerm) {
            const lowerSearch = searchTerm.toLowerCase()
            result = result.filter(t =>
                t.transaction_description?.toLowerCase().includes(lowerSearch) ||
                t.transaction_amount?.toString().includes(lowerSearch) ||
                t.transaction_bank?.toLowerCase().includes(lowerSearch)
            )
        }

        result.sort((a, b) => {
            let valA = a[sortConfig.key]
            let valB = b[sortConfig.key]

            if (sortConfig.key === 'transaction_date') {
                valA = new Date(valA).getTime()
                valB = new Date(valB).getTime()
            }

            if (sortConfig.key === 'transaction_amount') {
                valA = Number(valA)
                valB = Number(valB)
            }

            if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1
            if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1
            return 0
        })

        return result
    }, [transactions, listFilter, searchTerm, sortConfig])

    const totalPages = Math.ceil(sortedList.length / itemsPerPage)
    const paginatedList = useMemo(() => {
        const start = (currentPage - 1) * itemsPerPage
        return sortedList.slice(start, start + itemsPerPage)
    }, [sortedList, currentPage])

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(amount)
    }

    return (
        <div className="w-full bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden min-w-0">
            <div className="p-4 bg-white min-w-0">
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                    <div className="flex items-center justify-between w-full xl:w-auto">
                        <div>
                            <p className="text-2xl font-bold text-slate-900">Transaction History</p>
                            <p className="text-sm text-slate-500 mt-1">Found {sortedList.length} items</p>
                        </div>

                        {onDownload && (
                            <button
                                onClick={() => onDownload(sortedList)}
                                disabled={sortedList.length === 0}
                                className="xl:hidden p-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                title="Download"
                            >
                                <Download className="w-5 h-5" />
                            </button>
                        )}
                    </div>

                    <div className="flex lg:flex-row lg:items-center lg:justify-between flex-col gap-4 w-full xl:w-auto">
                        <div className="flex w-full sm:w-fit bg-slate-50 p-1 rounded-xl border border-slate-100">
                            {['ALL', 'INCOME', 'OUTCOME'].map(f => (
                                <button
                                    key={f}
                                    onClick={() => {
                                        setListFilter(f)
                                        setCurrentPage(1)
                                    }}
                                    className={`px-3 sm:px-4 py-2 w-full text-xs font-semibold rounded-lg ${listFilter === f
                                        ? 'bg-white text-indigo-600 shadow-sm border border-slate-100'
                                        : 'text-slate-400 hover:text-slate-600'
                                        }`}
                                >
                                    {f}
                                </button>
                            ))}
                        </div>
                        <div className="flex-1 sm:max-w-md relative">
                            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Search..."
                                value={searchTerm}
                                onChange={(e) => {
                                    setSearchTerm(e.target.value)
                                    setCurrentPage(1)
                                }}
                                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                            />
                        </div>

                        {onDownload && (
                            <button
                                onClick={() => onDownload(sortedList)}
                                disabled={sortedList.length === 0}
                                className="hidden xl:flex items-center gap-2 px-4 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                            >
                                <Download className="w-4 h-4" />
                                Download
                            </button>
                        )}
                    </div>
                </div>
            </div>

            <div className="overflow-x-auto no-scrollbar min-w-0 px-4">
                <table className="w-full text-left">
                    <thead>
                        <tr className="bg-slate-50 text-xs font-semibold text-slate-400 uppercase border-b border-slate-100">
                            <th
                                className="px-4 sm:px-6 lg:px-8 py-4 cursor-pointer hover:text-indigo-600 transition-colors w-[120px]"
                                onClick={() => handleSort('transaction_date')}
                            >
                                <div className="flex items-center gap-2">
                                    Date
                                    <ArrowUpDown className={`w-3 h-3 ${sortConfig.key === 'transaction_date' ? 'text-indigo-600' : 'text-slate-300'}`} />
                                </div>
                            </th>
                            <th className="px-4 py-4 min-w-[200px] sm:min-w-[320px]">Description</th>
                            {showCategory && <th className="px-4 py-4 uppercase tracking-wider text-[10px] font-bold text-slate-400">Category</th>}
                            <th className="px-4 py-4 w-[100px]">Bank</th>
                            <th
                                className="px-4 sm:px-6 lg:px-8 py-4 text-right cursor-pointer hover:text-indigo-600 transition-colors"
                                onClick={() => handleSort('transaction_amount')}
                            >
                                <div className="flex items-center justify-end gap-2">
                                    Amount
                                    <ArrowUpDown className={`w-3 h-3 ${sortConfig.key === 'transaction_amount' ? 'text-indigo-600' : 'text-slate-300'}`} />
                                </div>
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                        {paginatedList.map((trx, index) => {
                            const isCredit = trx.amount_type === 'credit'
                            return (
                                <tr key={trx.id || index} className="hover:bg-slate-50 transition-colors">
                                    <td className="px-4 sm:px-6 lg:px-8 py-5 whitespace-nowrap text-xs text-slate-500 font-medium">
                                        {trx.transaction_date && format(parseISO(trx.transaction_date), 'd MMM yy')}
                                    </td>
                                    <td className="px-4 py-5">
                                        <p className="text-sm font-bold text-slate-900 wrap-break-word leading-relaxed">{trx.transaction_description}</p>
                                    </td>
                                    {showCategory && (
                                        <td className="px-4 py-5 whitespace-nowrap">
                                            <div className="flex items-center gap-2">
                                                <span className={`text-[11px] font-bold px-2 py-1 rounded-md ${trx.transaction_label
                                                    ? 'bg-indigo-50 text-indigo-700 border border-indigo-100/50'
                                                    : 'text-slate-400 font-medium'}`}>
                                                    {trx.transaction_label || '-'}
                                                </span>
                                                {onEditLabel && !isCredit && (
                                                    <button
                                                        onClick={() => onEditLabel(trx)}
                                                        className="inline-flex items-center gap-1.5 px-2 py-1 text-indigo-600 hover:bg-indigo-50 rounded-md transition-colors border border-transparent hover:border-indigo-100"
                                                    >
                                                        <Pencil className="w-3.5 h-3.5" />
                                                        <span className="hidden sm:inline text-[10px] font-bold uppercase tracking-wider">Edit</span>
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    )}
                                    <td className="px-4 py-5 whitespace-nowrap">
                                        <span className="px-2 py-1 bg-slate-100 text-slate-600 rounded-md text-[10px] font-bold uppercase tracking-tight">
                                            {trx.transaction_bank}
                                        </span>
                                    </td>
                                    <td className={`px-4 sm:px-6 lg:px-8 py-5 text-right font-bold tabular-nums whitespace-nowrap ${isCredit ? 'text-emerald-600' : 'text-red-500'}`}>
                                        <div className="inline-flex items-center gap-1.5">
                                            <span className="text-sm">{isCredit ? '+' : '-'}</span>
                                            <span className="text-sm">{formatCurrency(trx.transaction_amount).replace('Rp', '').trim()}</span>
                                        </div>
                                    </td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            </div>

            {totalPages > 1 && (
                <div className="px-4 sm:px-6 lg:px-8 py-6 border-t border-slate-100 flex items-center justify-between">
                    <p className="text-[10px] font-bold text-slate-400 italic">Page {currentPage} of {totalPages}</p>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                            disabled={currentPage === 1}
                            className="p-2 bg-white border border-slate-200 rounded-lg disabled:opacity-30"
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                            disabled={currentPage === totalPages}
                            className="p-2 bg-white border border-slate-200 rounded-lg disabled:opacity-30"
                        >
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    )
}
