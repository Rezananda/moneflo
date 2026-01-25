import { useState, useMemo, useEffect } from 'react'
import { Link } from 'react-router-dom'
import IncomeExpenseAreaChart from '../charts/IncomeExpenseAreaChart'
import BalanceAreaChart from '../charts/BalanceAreaChart'
import CategoryPieChart from '../charts/CategoryPieChart'
import { startOfDay, startOfWeek, format, parseISO } from 'date-fns'
import { TrendingUp, TrendingDown, ArrowLeft, ArrowRight, ChevronDown } from 'lucide-react'

export default function DashboardView({ transactions = [] }) {
    // Chart State
    const [chartFilter, setChartFilter] = useState('ALL')
    const [timeView, setTimeView] = useState('day')
    const [balanceTimeView, setBalanceTimeView] = useState('day')

    // 1. Chart Data Preparation (Income/Expense)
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

    // 2. Balance Data Preparation
    const balanceData = useMemo(() => {
        if (transactions.length === 0) return []

        const grouped = transactions.reduce((acc, curr) => {
            let dateKey = curr.transaction_date
            const dateObj = parseISO(dateKey)

            if (balanceTimeView === 'week') {
                dateKey = format(startOfWeek(dateObj), 'yyyy-MM-dd')
            } else {
                dateKey = format(startOfDay(dateObj), 'yyyy-MM-dd')
            }

            // Take the latest balance for each date
            if (!acc[dateKey] || new Date(curr.transaction_date) > new Date(acc[dateKey].latestDate)) {
                acc[dateKey] = {
                    date: dateKey,
                    Balance: Number(curr.transaction_balance || 0),
                    latestDate: curr.transaction_date
                }
            }

            return acc
        }, {})

        return Object.values(grouped)
            .map(({ date, Balance }) => ({ date, Balance }))
            .sort((a, b) => new Date(a.date) - new Date(b.date))
    }, [transactions, balanceTimeView])

    // 3. Summary Totals & Data Period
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
        <div className="w-full flex flex-col gap-4 min-w-0">

            {/* 1. Summary Header & Period */}
            <div className="w-full flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-2">
                <div>
                    <p className="text-xl font-bold text-slate-900">Financial Summary</p>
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
                        <p className={`text-lg font-bold truncate ${totalIncome - totalExpense >= 0 ? 'text-emerald-900' : 'text-rose-900'
                            }`}>
                            {formatCurrency(totalIncome - totalExpense)}
                        </p>
                    </div>
                </div>
            </div>

            {/* Summary Cards Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-2 gap-4 w-full">
                {/* Total Income */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4 bg-emerald-50/80 p-4 rounded-2xl border border-emerald-100 min-w-0">
                    <div className="p-2.5 bg-emerald-100 text-emerald-600 rounded-xl shrink-0">
                        <TrendingUp className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                        <p className="text-xs font-semibold text-emerald-800 uppercase mb-0.5 truncate">Total Income</p>
                        <p className="text-lg font-bold text-emerald-700 truncate">{formatCurrency(totalIncome)}</p>
                    </div>
                </div>

                {/* Total Outcome */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4 bg-indigo-50/80 p-4 rounded-2xl border border-indigo-100 min-w-0">
                    <div className="p-2.5 bg-indigo-100 text-indigo-600 rounded-xl shrink-0">
                        <TrendingDown className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                        <p className="text-xs font-semibold text-indigo-800 uppercase mb-0.5 truncate">Total Outcome</p>
                        <p className="text-lg font-bold text-indigo-700 truncate">{formatCurrency(totalExpense)}</p>
                    </div>
                </div>
            </div>

            {/* 2. Categorization Analysis */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden min-w-0">
                <div className="p-4 sm:p-6 min-w-0 flex flex-col gap-2">
                    <div className="">
                        <p className="text-2xl font-bold text-slate-900 mb-1">Expense Categorization</p>
                        <p className="text-slate-500 font-medium text-sm">Where your money goes</p>
                    </div>
                </div>
                <div className="px-2 sm:px-6 pb-4">
                    <CategoryPieChart data={categoryData} />
                </div>
            </div>

            {/* 3. Trend Analysis Chart */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden min-w-0">
                <div className="p-4 sm:p-6 lg:p-8 min-w-0 flex flex-col gap-4">
                    <div className="">
                        <p className="text-2xl font-bold text-slate-900 mb-1">Cash Flow Insights</p>
                        <p className="text-slate-500 font-medium text-sm">Historical Trend Analysis</p>
                    </div>

                    {/* Filter Hierarchy */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        {/* Chart Type Filter */}
                        <div className="flex w-full sm:w-fit bg-slate-50 p-1 rounded-xl border border-slate-100">
                            {['ALL', 'INCOME', 'OUTCOME'].map(f => (
                                <button
                                    key={f}
                                    onClick={() => setChartFilter(f)}
                                    className={`px-6 py-2.5 text-xs font-bold transition-all rounded-lg w-full ${chartFilter === f
                                        ? 'bg-white text-indigo-600 shadow-sm border border-slate-100'
                                        : 'text-slate-400 hover:text-slate-600'
                                        }`}
                                >
                                    {f}
                                </button>
                            ))}
                        </div>

                        {/* Time View Filter */}
                        <div className="relative group w-full sm:w-40">
                            <select
                                value={timeView}
                                onChange={(e) => setTimeView(e.target.value)}
                                className="w-full appearance-none pl-4 pr-10 py-2.5 bg-white border border-slate-200 rounded-xs text-sm font-bold text-slate-700 cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all hover:bg-slate-50"
                            >
                                <option value="day">Daily View</option>
                                <option value="week">Weekly View</option>
                            </select>
                            <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                                <ChevronDown className="w-4 h-4" />
                            </div>
                        </div>
                    </div>
                </div>

                <div className="px-4 sm:px-6 lg:px-8 pb-8 sm:pb-10 overflow-x-auto no-scrollbar min-w-0">
                    <IncomeExpenseAreaChart data={chartData} timeView={timeView} chartFilter={chartFilter} />
                </div>
            </div>

            {/* 4. Balance Tracking Chart */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="p-4 sm:p-6 lg:p-8 min-w-0 flex flex-col gap-4">
                    <div className="">
                        <h2 className="text-2xl font-bold text-slate-900 mb-1">Balance Tracking</h2>
                        <p className="text-slate-500 font-medium text-sm">Your account balance over time</p>
                    </div>

                    {/* Time Filter */}
                    <div className="relative group w-full sm:w-40">
                        <select
                            value={balanceTimeView}
                            onChange={(e) => setBalanceTimeView(e.target.value)}
                            className="w-full appearance-none pl-4 pr-10 py-2.5 bg-white border border-slate-200 rounded-md text-xs font-semibold text-slate-700 cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all hover:bg-slate-50"
                        >
                            <option value="day">Daily View</option>
                            <option value="week">Weekly View</option>
                        </select>
                        <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                            <ChevronDown className="w-4 h-4" />
                        </div>
                    </div>
                    <div className="overflow-x-auto no-scrollbar min-w-0">
                        <BalanceAreaChart data={balanceData} timeView={balanceTimeView} />
                    </div>
                </div>
            </div>
        </div>
    )
}
