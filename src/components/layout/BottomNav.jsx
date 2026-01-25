import React from 'react'
import { Link, useLocation } from 'react-router-dom'
import { LayoutDashboard, ReceiptText, User } from 'lucide-react'

const navItems = [
    { name: 'Dashboard', path: '/dashboard-registered', icon: LayoutDashboard },
    { name: 'Transactions', path: '/transactions-registered', icon: ReceiptText },
    { name: 'Profile', path: '/profile-registered', icon: User },
]

export default function BottomNav() {
    const location = useLocation()

    return (
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-4 py-3 z-50 shadow-[0_-4px_12px_rgba(0,0,0,0.05)]">
            <div className="flex items-center justify-between max-w-lg mx-auto gap-1">
                {navItems.map((item) => {
                    const isActive = item.name === 'Dashboard'
                        ? (location.pathname === item.path || location.pathname === '/upload-registered')
                        : location.pathname === item.path
                    return (
                        <Link
                            key={item.name}
                            to={item.path}
                            className={`flex flex-1 flex-col items-center gap-1 transition-all ${isActive ? 'text-indigo-600 scale-110' : 'text-slate-400'
                                }`}
                        >
                            <item.icon className={`w-6 h-6 ${isActive ? 'fill-indigo-50' : ''}`} />
                            <span className={`text-sm font-semibold ${isActive ? 'opacity-100' : 'opacity-60'
                                }`}>
                                {item.name}
                            </span>
                        </Link>
                    )
                })}
            </div>
        </nav>
    )
}
