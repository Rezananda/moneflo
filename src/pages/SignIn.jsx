import { Link } from 'react-router-dom'
import { signInWithGoogle } from '../lib/auth'
import { LogIn, ChevronLeft } from 'lucide-react'

export default function SignIn() {
    const handleGoogleSignIn = async () => {
        try {
            await signInWithGoogle()
        } catch (error) {
            console.error('Failed to sign in:', error)
        }
    }

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center px-4 relative">
            {/* Back Button */}
            <Link
                to="/"
                className="absolute top-8 left-8 flex items-center gap-2 text-slate-500 hover:text-indigo-600 font-medium transition-colors"
            >
                <ChevronLeft className="w-5 h-5" />
                Back to Home
            </Link>



            <div className="w-full max-w-md bg-white rounded-3xl shadow-xl shadow-slate-200/60 border border-slate-100 p-8 sm:p-12 text-center">
                <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
                    <LogIn className="w-8 h-8" />
                </div>

                <h1 className="text-3xl font-extrabold text-slate-900 mb-2">Welcome Back</h1>
                <p className="text-slate-500 mb-10">Sign in to access your registered dashboard and synchronized reports.</p>

                <button
                    onClick={handleGoogleSignIn}
                    className="w-full flex items-center justify-center gap-3 px-6 py-4 bg-white border-2 border-slate-200 rounded-2xl font-bold text-slate-700 hover:bg-slate-50 hover:border-indigo-200 transition-all active:scale-[0.98] shadow-sm"
                >
                    <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-6 h-6" />
                    Continue with Google
                </button>
            </div>

            <p className="mt-8 text-slate-500 text-sm">
                Don't have an account? <Link to="/signup" className="text-indigo-600 font-bold hover:underline">Sign up for free</Link>
            </p>
        </div>
    )
}
