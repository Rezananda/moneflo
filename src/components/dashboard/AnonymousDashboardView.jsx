import { useMemo, useState } from 'react'
import TransactionLog from './TransactionLog'
import { ArrowLeft, ArrowRight, ChevronDown, LogIn, TrendingDown, TrendingUp } from 'lucide-react'
import { Link } from 'react-router-dom'
import IncomeExpenseAreaChart from '../charts/IncomeExpenseAreaChart'
import { format, parseISO, startOfDay, startOfWeek } from 'date-fns'

export default function AnonymousDashboardView({ transactions = [] }) {
    // Chart State
    const [chartFilter, setChartFilter] = useState('ALL')
    const [timeView, setTimeView] = useState('day')

    // 1. Chart Data Preparation
    const chartData = useMemo(() => {
        if (transactions.length === 0) return []

        const grouped = transactions.reduce((acc, curr) => {
            let dateKey = curr.transaction_date
            const dateObj = parseISO(dateKey)

            if (timeView === 'week') {
                dateKey = format(startOfWeek(dateObj), 'yyyy-MM-dd')
            } else {
                dateKey = format(startOfDay(dateObj), 'yyyy-MM-dd')
            }

            if (!acc[dateKey]) acc[dateKey] = { date: dateKey, Income: 0, Expense: 0 }

            const amount = Number(curr.transaction_amount || 0)
            const isCredit = curr.amount_type === 'credit'

            if (isCredit) {
                acc[dateKey].Income += amount
            } else {
                acc[dateKey].Expense += amount
            }

            return acc
        }, {})

        return Object.values(grouped)
            .sort((a, b) => new Date(a.date) - new Date(b.date))
    }, [transactions, timeView])

    // 2. Summary Totals & Data Period
    const { totalIncome, totalExpense, largestTrx, smallestTrx, dateRange } = useMemo(() => {
        if (transactions.length === 0) return {
            totalIncome: 0,
            totalExpense: 0,
            largestTrx: 0,
            smallestTrx: 0,
            dateRange: null
        }

        let totalIncome = 0
        let totalExpense = 0
        let largestTrx = 0
        let smallestTrx = Infinity
        let minDate = transactions[0].transaction_date
        let maxDate = transactions[0].transaction_date

        transactions.forEach(curr => {
            const amount = Number(curr.transaction_amount || 0)
            if (curr.amount_type === 'credit') {
                totalIncome += amount
            } else {
                totalExpense += amount
            }

            if (amount > largestTrx) largestTrx = amount
            if (amount > 0 && amount < smallestTrx) smallestTrx = amount

            if (new Date(curr.transaction_date) < new Date(minDate)) minDate = curr.transaction_date
            if (new Date(curr.transaction_date) > new Date(maxDate)) maxDate = curr.transaction_date
        })

        return {
            totalIncome,
            totalExpense,
            netCashflow: totalIncome - totalExpense,
            largestTrx,
            smallestTrx: smallestTrx === Infinity ? 0 : smallestTrx,
            dateRange: { min: minDate, max: maxDate }
        }
    }, [transactions])

    // 4. Category Data (Expense only)
    const categoryData = useMemo(() => {
        if (transactions.length === 0) return []

        const expenses = transactions.filter(t => t.amount_type === 'debit')
        const grouped = expenses.reduce((acc, curr) => {
            const label = curr.transaction_label || 'Other'
            const amount = Number(curr.transaction_amount || 0)
            acc[label] = (acc[label] || 0) + amount
            return acc
        }, {})

        return Object.entries(grouped)
            .map(([name, value]) => ({ name, value }))
            .sort((a, b) => b.value - a.value)
    }, [transactions])

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(amount)
    }

    return (
        <div className="max-w-7xl mx-auto">

            {/* 1. Header & Dynamic Sign Up Alert */}
            <div className="flex flex-col gap-4">
                <div className="relative group overflow-hidden bg-white rounded-2xl border border-indigo-100 p-1 transition-all">
                    <div className="absolute inset-0 bg-linear-to-r from-indigo-500/5 to-purple-500/5" />
                    <div className="relative flex flex-col sm:flex-row items-center justify-between gap-4 p-4 sm:px-6 lg:px-8">
                        <div className="flex items-center gap-4">
                            <div className="p-2 bg-indigo-600 text-white rounded-xl">
                                <LogIn className="w-5 h-5" />
                            </div>
                            <div>
                                <h4 className="font-bold text-slate-900 leading-tight">Create Account Now!</h4>
                                <p className="text-sm text-slate-500 font-medium">Explore More Insightful Dashboard & more limit upload</p>
                            </div>
                        </div>
                        <Link
                            to="/signup"
                            className="w-full sm:w-auto px-5 py-2 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                        >
                            Sign Up for Free
                            <ArrowRight className="w-4 h-4" />
                        </Link>
                    </div>
                </div>

                <div className="flex flex-col gap-2">
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-2">
                        <div className="space-y-1">
                            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Financial Overview</h1>
                            {dateRange && (
                                <p className="text-xs font-semibold text-slate-500 mt-1">
                                    Period: {format(parseISO(dateRange.min), 'dd MMM yyyy')} - {format(parseISO(dateRange.max), 'dd MMM yyyy')}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* 1. Net Cashflow Feature Card */}
                    <div className={`p-4 rounded-2xl border transition-all ${totalIncome - totalExpense >= 0
                        ? 'bg-emerald-50/50 border-emerald-100'
                        : 'bg-rose-50/50 border-rose-100'
                        }`}>
                        <div className="flex flex-row items-center gap-4">
                            <div className={`p-2.5 rounded-xl shrink-0 ${totalIncome - totalExpense >= 0
                                ? 'bg-emerald-500 text-white shadow-md shadow-emerald-200'
                                : 'bg-rose-500 text-white shadow-md shadow-rose-200'
                                }`}>
                                {totalIncome - totalExpense >= 0 ? <TrendingUp className="w-5 h-5" /> : <TrendingDown className="w-5 h-5" />}
                            </div>
                            <div className="flex flex-col min-w-0">
                                <p className={`text-xs font-semibold uppercase mb-0.5 ${totalIncome - totalExpense >= 0 ? 'text-emerald-600' : 'text-rose-600'
                                    }`}>
                                    Total Net Cashflow
                                </p>
                                <h3 className={`text-lg font-bold truncate ${totalIncome - totalExpense >= 0 ? 'text-emerald-900' : 'text-rose-900'
                                    }`}>
                                    {formatCurrency(totalIncome - totalExpense)}
                                </h3>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 w-full">
                        {/* Total Income */}
                        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4 bg-emerald-50/80 p-4 rounded-2xl border border-emerald-100 min-w-0">
                            <div className="p-2.5 bg-emerald-100 text-emerald-600 rounded-xl shrink-0">
                                <TrendingUp className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider mb-0.5 truncate">Total Income</p>
                                <p className="text-lg font-bold text-emerald-700 truncate">{formatCurrency(totalIncome)}</p>
                            </div>
                        </div>

                        {/* Total Outcome */}
                        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4 bg-indigo-50/80 p-4 rounded-2xl border border-indigo-100 min-w-0">
                            <div className="p-2.5 bg-indigo-100 text-indigo-600 rounded-xl shrink-0">
                                <TrendingDown className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-[10px] font-bold text-indigo-800 uppercase tracking-wider mb-0.5 truncate">Total Outcome</p>
                                <p className="text-lg font-bold text-indigo-700 truncate">{formatCurrency(totalExpense)}</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 3. Chart Section (Cash Flow) */}
                <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
                    <div className="p-4 sm:px-6 lg:px-6 flex flex-col gap-4">
                        <div>
                            <p className="text-2xl font-bold text-slate-900 mb-1">Cash Flow Insights</p>
                            <p className="text-slate-500 font-medium text-sm">Historical Trend Analysis</p>
                        </div>
                        {/* Filter Hierarchy */}
                        <div className="flex lg:flex-row lg:items-center lg:justify-between flex-col gap-4">

                            {/* 1. All/Income/Outcome Filter */}
                            <div className="flex w-full sm:w-fit bg-slate-50 p-1 rounded-xl border border-slate-100">
                                {['ALL', 'INCOME', 'OUTCOME'].map(f => (
                                    <button
                                        key={f}
                                        onClick={() => setChartFilter(f)}
                                        className={`px-4 py-2.5 w-full text-xs font-semibold rounded-lg ${chartFilter === f
                                            ? 'bg-white text-indigo-600 shadow-sm border border-slate-100'
                                            : 'text-slate-400 hover:text-slate-600'
                                            }`}
                                    >
                                        {f}
                                    </button>
                                ))}
                            </div>

                            {/* 2. Days/Weeks Dropdown Filter */}
                            <div className="relative group w-full sm:w-40">
                                <select
                                    value={timeView}
                                    onChange={(e) => setTimeView(e.target.value)}
                                    className="w-full appearance-none pl-4 pr-10 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-500 uppercase cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500/20 hover:bg-slate-50"
                                >
                                    <option value="day">Daily View</option>
                                    <option value="week">Weekly View</option>
                                </select>
                                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                                    <ChevronDown className="w-4 h-4" />
                                </div>
                            </div>
                        </div>
                        <div className="">
                            <IncomeExpenseAreaChart data={chartData} timeView={timeView} chartFilter={chartFilter} />
                        </div>
                    </div>
                </div>
                {/* 4. Enhanced Transaction List */}
                <TransactionLog transactions={transactions} showCategory={false} />
            </div>
        </div>
    )
}
