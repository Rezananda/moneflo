import { getCurrentSession, signOut } from '../lib/auth'
import { User, Mail, Shield, LogOut, Calendar } from 'lucide-react'
import { format } from 'date-fns'
import { useEffect, useState } from 'react'

export default function ProfileRegistered() {
    const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)
    const [loading, setLoading] = useState(false)
    const [user, setUser] = useState(null)

    useEffect(() => {
        async function loadProfile() {
            const session = await getCurrentSession()
            if (session?.user) {
                setUser(session.user)
            }
            setLoading(false)
        }
        loadProfile()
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
        <div className="mx-auto w-full flex flex-col gap-8 sm:gap-10 sm:pt-0">
            {/* Logout Confirmation Modal */}
            {showLogoutConfirm && (
                <div className="fixed inset-0 z-60 flex items-center justify-center p-4">
                    <div
                        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
                        onClick={() => setShowLogoutConfirm(false)}
                    />
                    <div className="relative bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl animate-in zoom-in-95 duration-200">
                        <div className="flex flex-col items-center text-center gap-4">
                            <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center">
                                <LogOut className="w-6 h-6" />
                            </div>
                            <div className="space-y-1">
                                <h3 className="text-lg font-bold text-slate-900 tracking-tight">Time to say goodbye?</h3>
                                <p className="text-slate-500 text-sm font-medium">Are you sure you want to log out from your account?</p>
                            </div>
                            <div className="grid grid-cols-2 gap-3 w-full mt-2">
                                <button
                                    onClick={() => setShowLogoutConfirm(false)}
                                    className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-all active:scale-95"
                                >
                                    Not Now
                                </button>
                                <button
                                    onClick={handleLogout}
                                    className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl transition-all shadow-lg shadow-rose-200 active:scale-95"
                                >
                                    Log Out
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}


            <div className="flex flex-col gap-6 sm:gap-8 w-full">
                {/* Account Details */}
                <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm space-y-4">
                    <h3 className="text-2xl font-bold text-slate-900 flex items-center">
                        Account Information
                    </h3>

                    <div className="grid gap-4">
                        <div className="flex flex-col gap-1 px-4 py-3 bg-slate-50 rounded-2xl border border-slate-100">
                            <span className="text-xs font-bold text-slate-400 uppercase">Full Name</span>
                            <span className=" sm:text-base font-bold text-slate-900">{user?.user_metadata?.full_name || 'MoneFlo User'}</span>
                        </div>
                        <div className="flex flex-col gap-1 px-4 py-3 bg-slate-50 rounded-2xl border border-slate-100">
                            <span className="text-xs font-bold text-slate-400 uppercase">Email Address</span>
                            <span className="sm:text-base font-bold text-slate-900 break-all">{user?.email}</span>
                        </div>
                        <div className="flex flex-col gap-1 px-4 py-3 bg-slate-50 rounded-2xl border border-slate-100">
                            <span className="text-xs font-bold text-slate-400 uppercase">Joined Since</span>
                            <div className="flex items-center gap-2 font-bold text-slate-900">
                                <Calendar className="w-4 h-4 text-slate-400" />
                                {user?.created_at && format(new Date(user.created_at), 'MMMM d, yyyy')}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Account Actions */}
                <div className="space-y-4">
                    <button
                        onClick={() => setShowLogoutConfirm(true)}
                        className="w-full flex items-center justify-center gap-3 px-6 py-4 bg-white text-rose-600 font-bold rounded-2xl hover:bg-rose-50 transition-all border border-slate-200 hover:border-rose-100 active:scale-[0.98] shadow-sm text-sm sm:text-base"
                    >
                        <LogOut className="w-5 h-5" />
                        Log Out from Device
                    </button>

                    <div className="flex flex-col items-center gap-2">
                        <p className="text-[10px] sm:text-[11px] font-bold text-slate-400 flex items-center gap-1.5 uppercase tracking-wider">
                            <Shield className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                            Secure End-to-End Encryption
                        </p>
                    </div>
                </div>
            </div>
        </div>
    )
}
