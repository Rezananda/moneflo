import React from 'react'
import { Link, useLocation } from 'react-router-dom'
import { LayoutDashboard, ReceiptText, User, LogOut, ChevronRight } from 'lucide-react'

const navItems = [
    { name: 'Dashboard', path: '/dashboard-registered', icon: LayoutDashboard },
    { name: 'Transactions', path: '/transactions-registered', icon: ReceiptText },
    { name: 'Profile', path: '/profile-registered', icon: User },
]

export default function Sidebar({ onLogout }) {
    const location = useLocation()

    return (
        <aside className="hidden lg:flex flex-col w-72 bg-white border-r border-slate-200 h-[calc(100vh-64px)] sticky top-16">
            <div className="flex-1 py-8 px-4 space-y-2">
                {navItems.map((item) => {
                    const isActive = item.name === 'Dashboard'
                        ? (location.pathname === item.path || location.pathname === '/upload-registered')
                        : location.pathname === item.path
                    return (
                        <Link
                            key={item.name}
                            to={item.path}
                            className={`flex items-center justify-between px-4 py-3.5 rounded-xl transition-all group ${isActive
                                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200'
                                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
                                }`}
                        >
                            <div className="flex items-center gap-3">
                                <item.icon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-indigo-600'}`} />
                                <span className="font-bold text-sm tracking-tight">{item.name}</span>
                            </div>
                            {isActive && <ChevronRight className="w-4 h-4 text-white/70" />}
                        </Link>
                    )
                })}
            </div>

            <div className="p-4 border-t border-slate-100">
                <button
                    onClick={onLogout}
                    className="w-full flex items-center gap-3 px-4 py-3.5 text-slate-500 font-bold text-sm rounded-xl hover:bg-rose-50 hover:text-rose-600 transition-all group"
                >
                    <LogOut className="w-5 h-5 text-slate-400 group-hover:text-rose-500" />
                    Logout
                </button>
            </div>
        </aside>
    )
}
