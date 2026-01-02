import { linkGoogleAccount } from '../lib/auth'
import { UserPlus, Sparkles } from 'lucide-react'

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
        <div className="min-h-[80vh] flex flex-col items-center justify-center px-4">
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

                    <div className="mt-8 pt-8 border-t border-slate-50 flex items-center justify-center gap-2 text-xs text-indigo-500 font-medium bg-indigo-50/50 py-3 rounded-xl">
                        <Sparkles className="w-4 h-4" />
                        Converts your current session into a permanent account
                    </div>
                </div>
            </div>

            <p className="mt-8 text-slate-500 text-sm">
                Already have an account? <a href="/signin" className="text-indigo-600 font-bold hover:underline">Sign in</a>
            </p>
        </div>
    )
}
