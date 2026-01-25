import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, LabelList } from 'recharts'
import { useState, useEffect } from 'react'
import { format, parseISO } from 'date-fns'

export default function ExpenseChart({ data, timeView }) {
    // data is expected to be array of { date: 'YYYY-MM-DD', [BANK_NAME]: number, total: number }

    if (!data || data.length === 0) {
        return (
            <div className="h-[350px] w-full flex items-center justify-center bg-slate-50 rounded-lg border border-slate-100 text-slate-400">
                No data available for chart
            </div>
        )
    }

    // Get all unique bank keys from data (excluding 'date' and 'total')
    const banks = Array.from(
        new Set(
            data.flatMap(entry =>
                Object.keys(entry).filter(key => key !== 'date' && key !== 'total')
            )
        )
    )

    const colors = [
        '#4f46e5', // Indigo
        '#10b981', // Emerald
        '#f59e0b', // Amber
        '#ef4444', // Red
        '#8b5cf6', // Violet
        '#ec4899', // Pink
    ]

    const CustomTooltip = ({ active, payload, label }) => {
        if (active && payload && payload.length) {
            const dateObj = parseISO(label)
            let dateLabel = format(dateObj, 'MMM d, yyyy')
            if (timeView === 'week') dateLabel = `Week of ${format(dateObj, 'MMM d')}`
            if (timeView === 'month') dateLabel = format(dateObj, 'MMMM yyyy')

            return (
                <div className="bg-white p-4 border border-slate-100 shadow-xl rounded-xl">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">{dateLabel}</p>
                    <div className="space-y-1.5">
                        {payload.map((entry, index) => (
                            <div key={index} className="flex items-center justify-between gap-8">
                                <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }}></div>
                                    <span className="text-sm text-slate-600">{entry.name}</span>
                                </div>
                                <span className="text-sm font-bold text-slate-900">
                                    {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(entry.value)}
                                </span>
                            </div>
                        ))}
                        <div className="pt-2 mt-2 border-t border-slate-100 flex items-center justify-between gap-8">
                            <span className="text-sm font-bold text-slate-900">Total</span>
                            <span className="text-sm font-extrabold text-indigo-600">
                                {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(
                                    payload.reduce((sum, p) => sum + p.value, 0)
                                )}
                            </span>
                        </div>
                    </div>
                </div>
            )
        }
        return null
    }

    const formatXAxis = (tickItem) => {
        const date = parseISO(tickItem)
        if (timeView === 'month') return format(date, 'MMM')
        if (timeView === 'week') return `W${format(date, 'w')}`
        return format(date, 'd')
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

    return (
        <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
                <LineChart
                    data={data}
                    margin={{
                        top: 5,
                        right: 5,
                        left: -20, // Move YAxis closer
                        bottom: 5,
                    }}
                >
                    <CartesianGrid strokeDasharray="3 3" vertical={true} horizontal={true} stroke="#f1f5f9" />
                    <XAxis
                        dataKey="date"
                        tickFormatter={formatXAxis}
                        stroke="#94a3b8"
                        fontSize={11}
                        fontWeight={500}
                        tickLine={false}
                        axisLine={false}
                        dy={10}
                    />
                    <YAxis
                        stroke="#94a3b8"
                        fontSize={11}
                        fontWeight={500}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(value) => {
                            if (value >= 1000000) return `${(value / 1000000).toFixed(1).replace(/\.0$/, '')} jt`
                            if (value >= 1000) return `${(value / 1000).toFixed(0)} rb`
                            return value
                        }}
                        dx={-10}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend
                        iconType="circle"
                        wrapperStyle={{ paddingTop: '20px', fontSize: '12px', fontWeight: 600 }}
                    />
                    {banks.map((bank, index) => (
                        <Line
                            key={bank}
                            type="monotone"
                            dataKey={bank}
                            name={bank}
                            stroke={colors[index % colors.length]}
                            strokeWidth={3}
                            dot={{ fill: colors[index % colors.length], strokeWidth: 2, r: 4, stroke: '#fff' }}
                            activeDot={{ r: 6, strokeWidth: 0 }}
                            animationDuration={1000}
                            connectNulls={true}
                        >
                            {isMobile && (
                                <LabelList
                                    dataKey={bank}
                                    position="top"
                                    offset={10}
                                    formatter={formatLabelValue}
                                    style={{ fontSize: '10px', fontWeight: 'bold', fill: colors[index % colors.length] }}
                                />
                            )}
                        </Line>
                    ))}
                </LineChart>
            </ResponsiveContainer>
        </div>
    )
}
