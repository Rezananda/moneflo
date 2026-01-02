import { useState, useEffect } from 'react'
import { Link, Outlet } from 'react-router-dom'
import { getCurrentSession } from '../lib/auth'

export default function Layout() {
    const [session, setSession] = useState(null)

    useEffect(() => {
        getCurrentSession().then(setSession)
    }, [])

    // Check if user is anonymous
    const isAnonymous = session?.user?.is_anonymous

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
            <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
                    <Link to="/" className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold text-xl">
                            M
                        </div>
                        <span className="text-xl font-bold text-slate-900 tracking-tight">MoneFlo</span>
                    </Link>

                    <div className="flex items-center gap-6">
                        {!isAnonymous && session ? (
                            // Registered users have no nav links, they use the Dashboard hub
                            null
                        ) : (
                            <Link to="/signin" className="text-sm font-bold text-slate-600 hover:text-indigo-600 transition-colors">
                                Sign In
                            </Link>
                        )}
                    </div>
                </div>
            </nav>
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
                <Outlet />
            </main>
        </div>
    )
}
