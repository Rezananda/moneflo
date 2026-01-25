import { useState, useEffect } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { getCurrentSession, signOut } from '../lib/auth'
import { LogOut, X } from 'lucide-react'
import Sidebar from '../components/layout/Sidebar'
import BottomNav from '../components/layout/BottomNav'

export default function Layout() {
    const [session, setSession] = useState(null)
    const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)
    const location = useLocation()

    useEffect(() => {
        getCurrentSession().then(setSession)
    }, [location.pathname]) // Refresh session on navigation

    // Check if user is registered
    const isRegistered = session && !session.user?.is_anonymous
    const isAuthPage = ['/signin', '/signup'].includes(location.pathname)
    const isDashboardArea = location.pathname.includes('/dashboard-registered') ||
        location.pathname.includes('/transactions-registered') ||
        location.pathname.includes('/profile-registered') ||
        location.pathname.includes('/upload-registered')

    const handleLogout = async () => {
        try {
            await signOut()
            window.location.href = '/'
        } catch (err) {
            console.error('Logout failed:', err)
        }
    }

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col">
            {/* Top Navigation */}
            <nav className="bg-white border-b border-slate-200 sticky top-0 z-50 h-16 shrink-0">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between">
                    <Link to="/" className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold text-xl">
                            M
                        </div>
                        <span className="text-xl font-bold text-slate-900 tracking-tight">MoneFlo</span>
                    </Link>

                    <div className="flex items-center gap-6">
                        {!isRegistered && !isAuthPage && (
                            <Link to="/signin" className="text-sm font-bold text-slate-600 hover:text-indigo-600 transition-colors">
                                Sign In
                            </Link>
                        )}
                    </div>
                </div>
            </nav>

            {/* Main Content Area */}
            <div className={`flex flex-1 ${isRegistered && isDashboardArea ? 'lg:flex-row' : 'flex-col'}`}>
                {/* Registered Navigation */}
                {isRegistered && isDashboardArea && (
                    <>
                        <Sidebar onLogout={() => setShowLogoutConfirm(true)} />
                        <BottomNav />
                    </>
                )}

                <main className={`flex-1 overflow-y-auto ${isRegistered && isDashboardArea
                    ? 'p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8' // Extra bottom padding for BottomNav
                    : 'max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-4'
                    }`}>
                    <Outlet />
                </main>
            </div>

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
        </div>
    )
}
