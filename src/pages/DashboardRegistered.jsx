import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { getCurrentSession } from '../lib/auth'
import { CheckCircle, Upload } from 'lucide-react'
import DashboardView from '../components/dashboard/DashboardView'

export default function DashboardRegistered() {
    const [user, setUser] = useState(null)
    const [transactions, setTransactions] = useState([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        async function loadData() {
            setLoading(true)
            const session = await getCurrentSession()
            if (session?.user) {
                setUser(session.user)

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

    if (loading) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center">
                <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
        )
    }

    return (
        <div className="w-full flex flex-col gap-6">
            {/* Greeting Section */}
            <div className="flex flex-col gap-1">
                <div className="text-3xl font-bold flex items-center gap-2 truncate text-slate-900 tracking-tight">
                    <span className='font-light text-slate-500'>Hi,</span> {user?.user_metadata?.full_name?.split(' ')[0] || 'User'}
                </div>
                <p className="text-slate-500 font-medium">Welcome back to your financial control center.</p>
            </div>

            {/* Main Dashboard View (Charts & Summary) */}
            <DashboardView transactions={transactions} />

            {/* Floating Action Button for Upload - Page specific */}
            <div className="fixed bottom-20 lg:bottom-10 lg:right-10 right-1/2 translate-x-1/2 lg:translate-x-0 z-40 pointer-events-none">
                <Link
                    to="/upload-registered"
                    className="pointer-events-auto flex items-center justify-center gap-3 px-6 py-4 lg:p-0 lg:w-16 lg:h-16 bg-indigo-600 text-white font-bold rounded-2xl lg:rounded-full shadow-2xl shadow-indigo-300 hover:bg-indigo-700 hover:shadow-indigo-400 hover:-translate-y-1 transition-all active:scale-[0.98] active:translate-y-0"
                    title="Upload Bank Statement"
                >
                    <Upload className="w-6 h-6" />
                    <span className="sm:inline lg:hidden whitespace-nowrap">Upload Bank Statement</span>
                </Link>
            </div>
        </div>
    )
}
