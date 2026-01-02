import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { getCurrentSession, signOut } from '../lib/auth'
import { User, LogOut, CheckCircle, Upload } from 'lucide-react'
import DashboardView from '../components/dashboard/DashboardView'

export default function DashboardRegistered() {
    const [user, setUser] = useState(null)
    const [transactions, setTransactions] = useState([])
    const [loading, setLoading] = useState(true)
    const navigate = useNavigate()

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

    const handleLogout = async () => {
        try {
            await signOut()
            window.location.href = '/'
        } catch (err) {
            console.error('Logout failed:', err)
        }
    }

    if (loading) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center">
                <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
        )
    }

    return (
        <div className="max-w-7xl mx-auto pb-24">
            {/* Header Section */}
            <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 p-6 sm:p-8 mb-8">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="flex items-center gap-6">
                        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 border border-indigo-100 overflow-hidden shrink-0">
                            {user?.user_metadata?.avatar_url ? (
                                <img src={user.user_metadata.avatar_url} alt="Profile" className="w-full h-full object-cover" />
                            ) : (
                                <User className="w-8 h-8 sm:w-10 sm:h-10" />
                            )}
                        </div>
                        <div>
                            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Welcome, {user?.user_metadata?.full_name || 'User'}!</h1>
                            <div className="flex items-center gap-2 mt-1 px-3 py-1 bg-emerald-50 text-emerald-600 rounded-full text-xs font-semibold w-fit">
                                <CheckCircle className="w-3 h-3" />
                                Verified Account
                            </div>
                        </div>
                    </div>

                    <button
                        onClick={handleLogout}
                        className="flex items-center justify-center gap-2 px-6 py-3 bg-white border border-slate-200 rounded-xl text-slate-600 font-bold hover:bg-slate-50 hover:text-red-600 hover:border-red-100 transition-all active:scale-[0.98] w-full md:w-auto"
                    >
                        <LogOut className="w-4 h-4" />
                        Log Out
                    </button>
                </div>
            </div>

            {/* Main Dashboard View (Charts & Table) */}
            <DashboardView transactions={transactions} showSignUpPrompt={false} />

            {/* Floating Action Button for Upload */}
            <div className="fixed bottom-6 left-0 right-0 flex justify-center px-4 z-40 pointer-events-none">
                <Link
                    to="/upload-registered"
                    className="pointer-events-auto flex items-center gap-3 px-8 py-4 bg-indigo-600 text-white font-bold rounded-2xl shadow-2xl shadow-indigo-300 hover:bg-indigo-700 hover:shadow-indigo-400 hover:-translate-y-1 transition-all active:scale-[0.98] active:translate-y-0"
                >
                    <Upload className="w-5 h-5" />
                    Upload Bank Statement
                </Link>
            </div>
        </div>
    )
}
