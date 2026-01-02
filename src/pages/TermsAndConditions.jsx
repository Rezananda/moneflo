import { Link } from 'react-router-dom'
import { ChevronLeft, FileText } from 'lucide-react'

export default function TermsAndConditions() {
    return (
        <div className="max-w-3xl mx-auto py-12 px-4">
            <Link to="/" className="inline-flex items-center text-sm text-slate-500 hover:text-indigo-600 mb-8 transition-colors">
                <ChevronLeft className="w-4 h-4 mr-1" />
                Back to Home
            </Link>

            <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-100 p-8 sm:p-12">
                <div className="flex items-center gap-4 mb-8 border-b border-slate-100 pb-8">
                    <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center">
                        <FileText className="w-6 h-6" />
                    </div>
                    <h1 className="text-2xl font-bold text-slate-900">Terms and Conditions</h1>
                </div>

                <div className="prose prose-slate max-w-none text-slate-600">
                    <p className="lead">
                        By using MoneFlo, you agree to the following terms and conditions.
                    </p>

                    <h3>1. Usage Agreement</h3>
                    <p>
                        By uploading your account statement files, you acknowledge that you have the right to process this data.
                        We process your files securely and do not store sensitive bank credentials.
                    </p>

                    <h3>2. Data Privacy</h3>
                    <p>
                        Your financial data is processed in-memory for the purpose of generating reports.
                        For anonymous users, we do not persist transaction data on our servers after the session ends.
                    </p>

                    <h3>3. Disclaimer</h3>
                    <p>
                        MoneFlo is provided "as is" without any warranties. We are not responsible for any inaccuracies
                        in the parsing of bank statements. Please verify your reports against your actual bank data.
                    </p>

                    <p className="mt-8 text-sm text-slate-400">
                        Last updated: December 2025
                    </p>
                </div>
            </div>
        </div>
    )
}
