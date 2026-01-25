import { Link } from 'react-router-dom'
import { linkGoogleAccount } from '../lib/auth'
import { UserPlus, Sparkles, ChevronLeft } from 'lucide-react'

export default function SignUp() {
    const handleGoogleSignUp = async () => {
        try {
            // We use linkGoogleAccount to convert anonymous session to registered
            await linkGoogleAccount()
        } catch (error) {
            console.error('Failed to sign up:', error)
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

            {/* Logo Section */}
            {/* <div className="flex items-center gap-2 mb-8">
                <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-bold text-2xl shadow-lg shadow-indigo-200">
                    M
                </div>
                <span className="text-2xl font-bold text-slate-900 tracking-tight">MoneFlo</span>
            </div> */}

            <div className="w-full max-w-md bg-white rounded-3xl shadow-xl shadow-slate-200/60 border border-slate-100 p-8 sm:p-12 text-center relative overflow-hidden">
                <div className="absolute top-0 right-0 -mr-16 -mt-16 w-40 h-40 bg-indigo-50 rounded-full blur-3xl opacity-50"></div>

                <div className="relative z-10 text-center">
                    <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
                        <UserPlus className="w-8 h-8" />
                    </div>

                    <h1 className="text-3xl font-extrabold text-slate-900 mb-2">Create Account</h1>
                    <p className="text-slate-500 mb-10">Register now to save your reports permanently and access history from any device.</p>

                    <button
                        onClick={handleGoogleSignUp}
                        className="w-full flex items-center justify-center gap-3 px-6 py-4 bg-indigo-600 border-2 border-indigo-600 rounded-2xl font-bold text-white hover:bg-indigo-700 hover:border-indigo-700 transition-all active:scale-[0.98] shadow-lg shadow-indigo-100"
                    >
                        <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-6 h-6 contrast-0 brightness-200" />
                        Sign up with Google
                    </button>
                    <p className="text-xs text-center text-slate-400 mt-8 leading-relaxed">
                        By sign up, you agree to the{' '}
                        <Link to="/terms-and-conditions" className="text-indigo-600 hover:underline">
                            terms and conditions
                        </Link>.
                    </p>
                </div>
            </div>

            <p className="mt-8 text-slate-500 text-sm">
                Already have an account? <Link to="/signin" className="text-indigo-600 font-bold hover:underline">Sign in</Link>
            </p>
        </div>
    )
}
