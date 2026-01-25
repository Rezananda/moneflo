import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, LabelList } from 'recharts'
import { useState, useEffect } from 'react'
import { format, parseISO } from 'date-fns'

export default function IncomeExpenseAreaChart({ data, timeView, chartFilter = 'ALL' }) {
    if (!data || data.length === 0) {
        return (
            <div className="h-[350px] w-full flex items-center justify-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-slate-400">
                No data available for chart
            </div>
        )
    }

    const CustomTooltip = ({ active, payload, label }) => {
        if (active && payload && payload.length) {
            const dateObj = parseISO(label)
            let dateLabel = format(dateObj, 'MMM d, yyyy')
            if (timeView === 'week') dateLabel = `Week of ${format(dateObj, 'MMM d')}`

            return (
                <div className="bg-white p-4 border border-slate-100 shadow-xl rounded-2xl">
                    <p className="text-xs font-bold text-slate-400 uppercase mb-3">{dateLabel}</p>
                    <div className="space-y-2">
                        {payload.map((entry, index) => (
                            <div key={index} className="flex items-center justify-between gap-8">
                                <div className="flex items-center gap-2.5">
                                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color }}></div>
                                    <span className="text-sm font-medium text-slate-600">{entry.name}</span>
                                </div>
                                <span className="text-sm font-bold text-slate-900">
                                    {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(entry.value)}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            )
        }
        return null
    }

    const formatXAxis = (tickItem) => {
        const date = parseISO(tickItem)
        if (timeView === 'week') return `W${format(date, 'w')}`
        return format(date, 'dd/MM')
    }

    const [isMobile, setIsMobile] = useState(false)

    useEffect(() => {
        const mediaQuery = window.matchMedia('(max-width: 640px)')
        setIsMobile(mediaQuery.matches)

        const handler = (e) => setIsMobile(e.matches)
        mediaQuery.addEventListener('change', handler)
        return () => mediaQuery.removeEventListener('change', handler)
    }, [])

    const formatLabelValue = (value) => {
        if (value >= 1000000) return `${(value / 1000000).toFixed(1).replace(/\.0$/, '')}jt`
        if (value >= 1000) return `${(value / 1000).toFixed(0)}rb`
        return value
    }

    // Dynamic width based on data length to enable horizontal scroll
    const minWidth = data.length * 60

    return (
        <div className="overflow-x-auto no-scrollbar -mx-4 px-4 text-left">
            <div style={{ minWidth: `${Math.max(minWidth, 350)}px`, height: '350px' }}>
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                        data={data}
                        margin={{ top: 20, right: 30, left: -10, bottom: 0 }}
                    >
                        <defs>
                            <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                            </linearGradient>
                            <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={true} horizontal={true} stroke="#f1f5f9" />
                        <XAxis
                            dataKey="date"
                            tickFormatter={formatXAxis}
                            stroke="#94a3b8"
                            fontSize={10}
                            fontWeight={600}
                            tickLine={false}
                            axisLine={false}
                            dy={5}
                            height={40}
                        />
                        <YAxis
                            stroke="#94a3b8"
                            fontSize={11}
                            fontWeight={600}
                            tickLine={false}
                            axisLine={false}
                            tickFormatter={(value) => {
                                if (value >= 1000000) return `${(value / 1000000).toFixed(1).replace(/\.0$/, '')}jt`
                                if (value >= 1000) return `${(value / 1000).toFixed(0)}rb`
                                return value
                            }}
                        />
                        <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#f1f5f9', strokeWidth: 2 }} />
                        <Legend
                            verticalAlign="bottom"
                            align="left"
                            iconType="circle"
                            wrapperStyle={{ fontSize: '12px', fontWeight: 600, paddingLeft: '30px' }}
                        />
                        {(chartFilter === 'ALL' || chartFilter === 'INCOME') && (
                            <Area
                                type="monotone"
                                dataKey="Income"
                                name="Income"
                                stroke="#10b981"
                                strokeWidth={3}
                                fillOpacity={1}
                                fill="url(#colorIncome)"
                                connectNulls
                            >
                                {isMobile && (
                                    <LabelList
                                        dataKey="Income"
                                        position="top"
                                        offset={10}
                                        formatter={formatLabelValue}
                                        style={{ fontSize: '10px', fontWeight: 'bold', fill: '#10b981' }}
                                    />
                                )}
                            </Area>
                        )}
                        {(chartFilter === 'ALL' || chartFilter === 'OUTCOME') && (
                            <Area
                                type="monotone"
                                dataKey="Expense"
                                name="Outcome"
                                stroke="#6366f1"
                                strokeWidth={3}
                                fillOpacity={1}
                                fill="url(#colorExpense)"
                                connectNulls
                            >
                                {isMobile && (
                                    <LabelList
                                        dataKey="Expense"
                                        position="top"
                                        offset={10}
                                        formatter={formatLabelValue}
                                        style={{ fontSize: '10px', fontWeight: 'bold', fill: '#6366f1' }}
                                    />
                                )}
                            </Area>
                        )}
                    </AreaChart>
                </ResponsiveContainer>
            </div>
            <div className="mt-4 text-center sm:hidden">
                <p className="text-[10px] text-slate-400 font-medium">Swipe horizontally to see more data →</p>
            </div>
        </div>
    )
}
