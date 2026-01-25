import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getCurrentSession } from '../lib/auth'
import { uploadFile } from '../lib/api'
import { supabase } from '../lib/supabase'
import FileUploader from '../components/upload/FileUploader'
import {
    ShieldCheck,
    AlertCircle,
    FileText,
    Trash2,
    CheckCircle,
    Loader2,
    Plus,
    RefreshCw,
    ChevronLeft,
    Lock
} from 'lucide-react'
import { startOfDay, endOfDay } from 'date-fns'

export default function UploadRegistered() {
    const [session, setSession] = useState(null)
    const [selectedFiles, setSelectedFiles] = useState([])
    const [isUploading, setIsUploading] = useState(false)
    const [uploadSuccess, setUploadSuccess] = useState(false)
    const [errorMsg, setErrorMsg] = useState(null)
    const [currentStep, setCurrentStep] = useState('upload') // 'upload' | 'review'
    const [allParsedTransactions, setAllParsedTransactions] = useState([])
    const [isSubmitting, setIsSubmitting] = useState(false)

    const CATEGORIES = [
        'Food & Beverage',
        'Transportation',
        'Shopping',
        'Entertainment',
        'Utilities',
        'Rent & Housing',
        'Medical & Health',
        'Education',
        'Other'
    ]

    // Password Prompt State
    const [passwordPrompt, setPasswordPrompt] = useState({
        isOpen: false,
        fileId: null,
        filename: '',
        error: null
    })
    const [passwordInput, setPasswordInput] = useState('')

    // Generic Alert Modal State
    const [alertModal, setAlertModal] = useState({
        isOpen: false,
        title: '',
        message: ''
    })

    const [filePasswords, setFilePasswords] = useState({})
    const [uploadCount, setUploadCount] = useState(0)
    const [dailyLimit, setDailyLimit] = useState(5) // Default for registered
    const [isLimitActive, setIsLimitActive] = useState(true)

    const navigate = useNavigate()

    useEffect(() => {
        async function initAuth() {
            const currentSession = await getCurrentSession()
            setSession(currentSession)
            if (currentSession?.user) {
                fetchUploadStats(currentSession.user.id)
            } else {
                navigate('/signin') // Should be protected by Route anyway
            }
        }
        initAuth()
    }, [])

    const fetchUploadStats = async (userId) => {
        // 1. Fetch Registered Config
        let limit = 5
        let active = true

        const { data: config, error: configError } = await supabase
            .from('app_config')
            .select('value, is_active')
            .eq('key', 'upload_limit_daily_registered')
            .single()

        if (configError) {
            // Fallback or ignore if key missing yet
        }

        if (config) {
            limit = parseInt(config.value, 10)
            active = config.is_active !== false
        }

        setDailyLimit(limit)
        setIsLimitActive(active)

        // 2. Fetch Usage (Today) - REGISTERED ONLY
        const now = new Date()
        const start = startOfDay(now).toISOString()
        const end = endOfDay(now).toISOString()

        const { count, error: countError } = await supabase
            .from('upload_logs')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', userId)
            .eq('is_registered', true) // Only count registered uploads
            .gte('created_at', start)
            .lte('created_at', end)

        setUploadCount(count || 0)
        return { count: count || 0, limit, active }
    }

    const handleFilesSelected = async (files) => {
        setErrorMsg(null)

        const invalid = files.filter(f => f.type !== 'application/pdf')
        if (invalid.length > 0) {
            setErrorMsg("Some files were rejected. Only PDF files are allowed.")
            return
        }

        // 1. Local Duplication Check (Inside the current selection queue)
        const currentFilenames = selectedFiles.map(f => f.file.name)
        const localDuplicates = files.filter(f => currentFilenames.includes(f.name))

        if (localDuplicates.length > 0) {
            setErrorMsg(`Local duplicates removed: ${localDuplicates.map(f => f.name).join(', ')}. These files are already in your selection list.`)
        }

        let filteredFiles = files.filter(f => !currentFilenames.includes(f.name))
        if (filteredFiles.length === 0) return

        // 2. Server Duplication Check (Against database logs)
        const { data: existingLogs, error: logError } = await supabase
            .from('upload_logs')
            .select('filename')
            .eq('user_id', session.user.id)
            .in('filename', filteredFiles.map(f => f.name))

        if (logError) {
            console.error("Error checking server duplicate files:", logError)
        }

        if (existingLogs && existingLogs.length > 0) {
            const serverDuplicateNames = existingLogs.map(l => l.filename)
            setErrorMsg(`Previously uploaded files detected: ${serverDuplicateNames.join(', ')}. These statements already exist in your history.`)
            filteredFiles = filteredFiles.filter(f => !serverDuplicateNames.includes(f.name))
            if (filteredFiles.length === 0) return
        }

        const { count: freshCount, limit: freshLimit, active: freshActive } = await fetchUploadStats(session.user.id)

        const pendingInList = selectedFiles.filter(f => f.status !== 'success').length
        const totalNew = filteredFiles.length
        const totalProjected = freshCount + pendingInList + totalNew

        if (freshActive && totalProjected > freshLimit) {
            setSelectedFiles([])
            setFilePasswords({})

            setAlertModal({
                isOpen: true,
                title: 'Daily Limit Reached',
                message: `As a registered user, you can upload ${freshLimit} files per day. Current usage: ${freshCount}. Please select fewer files.`
            })
            return
        }

        const newFiles = []
        for (const f of filteredFiles) {
            newFiles.push({
                file: f,
                id: Math.random().toString(36).substring(7),
                status: 'pending',
                progress: 0,
            })
        }

        setSelectedFiles(prev => [...prev, ...newFiles])
    }

    const handleDelete = (id) => {
        setSelectedFiles(prev => prev.filter(f => f.id !== id))
        setFilePasswords(prev => {
            const next = { ...prev }
            delete next[id]
            return next
        })
        setErrorMsg(null)
    }

    const openPasswordModal = (fileId, filename, error = null) => {
        setPasswordPrompt({
            isOpen: true,
            fileId,
            filename,
            error
        })
        setPasswordInput('')
    }

    const closeAlertModal = () => {
        setAlertModal({ isOpen: false, title: '', message: '' })
    }

    const handlePasswordSubmit = (e) => {
        e.preventDefault()
        if (!passwordInput) return

        const { fileId } = passwordPrompt
        setFilePasswords(prev => ({
            ...prev,
            [fileId]: passwordInput
        }))
        setPasswordPrompt({ isOpen: false, fileId: null, filename: '', error: null })
        handleUploadAll({ [fileId]: passwordInput })
    }

    const handleUploadAll = async (passwordOverrides = {}) => {
        if (!session || selectedFiles.length === 0) return

        const { count: preFlightCount, limit: preFlightLimit, active: preFlightActive } = await fetchUploadStats(session.user.id)
        const pendingFilesCount = selectedFiles.filter(f => f.status === 'pending' || f.status === 'error').length

        if (preFlightActive && (preFlightCount + pendingFilesCount) > preFlightLimit) {
            setAlertModal({
                isOpen: true,
                title: 'Daily Limit Exceeded',
                message: `Unable to proceed. You have used ${preFlightCount}/${preFlightLimit} uploads today.`
            })
            return
        }

        setIsUploading(true)
        setErrorMsg(null)
        setUploadSuccess(false)

        try {
            let hasError = false

            for (let i = 0; i < selectedFiles.length; i++) {
                const item = selectedFiles[i]
                if (item.status === 'success') continue;

                const password = passwordOverrides[item.id] || filePasswords[item.id]

                updateFileStatus(item.id, 'uploading', 0)

                try {
                    // Upload to n8n (which handles saving to DB for registered users)
                    // Update: Now we handle saving to DB here because the API is stateless
                    const result = await uploadFile(item.file, session.access_token, (progress) => {
                        updateFileStatus(item.id, 'uploading', progress)
                    }, password)

                    const transactions = result.transactions
                    const summary = result.summary

                    if (transactions && transactions.length > 0) {
                        // Aggregate transactions for review
                        const withCategories = transactions.map(t => ({
                            ...t,
                            transaction_label: t.amount_type === 'debit' ? 'Other' : 'Income', // Default label: Other for expenses, Income for credits
                            id: Math.random().toString(36).substring(7) // Temp ID for list keys
                        }))
                        setAllParsedTransactions(prev => [...prev, ...withCategories])
                    }

                    updateFileStatus(item.id, 'success', 100, summary)
                } catch (err) {
                    const errorDetail = err.response?.data?.detail;
                    const errorCode = err.response?.data?.errorCode;
                    const errorMessage = err.response?.data?.errorMessage;

                    if (errorDetail === "This PDF is password protected. Please provide a password.") {
                        setIsUploading(false)
                        updateFileStatus(item.id, 'pending', 0)
                        setFilePasswords(prev => {
                            const next = { ...prev }
                            delete next[item.id]
                            return next
                        })

                        openPasswordModal(item.id, item.file.name, "Please provide a password for this file.")
                        return
                    }

                    // Fallback for old error format or other errors
                    if (
                        (errorCode === 400 && errorMessage === "Invalid password file") ||
                        (errorDetail && errorDetail.includes("Invalid password")) ||
                        (errorDetail === "incorrect password, please retry again")
                    ) {
                        setIsUploading(false)
                        updateFileStatus(item.id, 'pending', 0)
                        setFilePasswords(prev => {
                            const next = { ...prev }
                            delete next[item.id]
                            return next
                        })
                        openPasswordModal(item.id, item.file.name, "Incorrect password. Please try again.")
                        return
                    }

                    console.error("Upload error:", err)
                    updateFileStatus(item.id, 'error', 0)
                    hasError = true
                }
            }

            await fetchUploadStats(session.user.id)

            if (!hasError) {
                setUploadSuccess(true)
                // Switch to review step after parsing all files
                setTimeout(() => {
                    setCurrentStep('review')
                }, 1000)
            } else {
                setErrorMsg("Some files failed to upload. You can retry or remove them.")
            }

        } catch (error) {
            console.error('Batch upload error', error)
            setErrorMsg("An unexpected error occurred during upload.")
        } finally {
            setIsUploading(false)
        }
    }

    const updateFileStatus = (id, status, progress, metadata = null) => {
        setSelectedFiles(prev => prev.map(f =>
            f.id === id ? { ...f, status, progress, metadata: metadata || f.metadata } : f
        ))
    }

    const handleFinalSubmit = async () => {
        if (!session || allParsedTransactions.length === 0) return
        setIsSubmitting(true)
        setErrorMsg(null)

        try {
            // Prepare for DB Insert
            const dbPayload = allParsedTransactions.map(t => ({
                user_id: session.user.id,
                transaction_date: t.transaction_date,
                transaction_description: t.transaction_description,
                transaction_amount: t.transaction_amount,
                amount_type: t.amount_type,
                transaction_bank: t.transaction_bank,
                transaction_balance: t.transaction_balance,
                transaction_label: t.transaction_label
            }))

            const { error: dbError } = await supabase
                .from('transactions')
                .insert(dbPayload)

            if (dbError) throw dbError

            // Log successful batch
            await supabase.from('upload_logs').insert(
                selectedFiles.filter(f => f.status === 'success').map(f => ({
                    user_id: session.user.id,
                    filename: f.file.name,
                    is_registered: true,
                    period: f.metadata?.period,
                    initial_balance: f.metadata?.initial_balance,
                    closing_balance: f.metadata?.closing_balance,
                    incoming_transactions: f.metadata?.incoming_transactions,
                    outgoing_transactions: f.metadata?.outgoing_transactions
                }))
            )

            navigate('/dashboard-registered')
        } catch (err) {
            console.error("Final submit error:", err)
            setErrorMsg("Failed to save transactions. Please try again.")
        } finally {
            setIsSubmitting(false)
        }
    }

    const handleCategoryChange = (trId, newCategory) => {
        setAllParsedTransactions(prev => prev.map(t =>
            t.id === trId ? { ...t, transaction_label: newCategory } : t
        ))
    }

    const effectiveLimit = isLimitActive ? dailyLimit : Infinity
    const remainingSlots = effectiveLimit - uploadCount - selectedFiles.length
    const hasErrors = selectedFiles.some(f => f.status === 'error')
    const hasPending = selectedFiles.some(f => f.status === 'pending')

    return (
        <div className="max-w-3xl mx-auto relative pb-20">
            {/* Reusing Modals logic (alertModal, passwordPrompt) */}
            {alertModal.isOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm overflow-hidden scale-100 animate-in zoom-in-95 duration-200">
                        <div className="p-6 text-center">
                            <div className="w-12 h-12 bg-amber-100 text-amber-500 rounded-full flex items-center justify-center mx-auto mb-4">
                                <AlertCircle className="w-6 h-6" />
                            </div>
                            <h3 className="text-lg font-semibold text-slate-900 mb-2">{alertModal.title}</h3>
                            <p className="text-sm text-slate-600 mb-6">{alertModal.message}</p>
                            <button onClick={closeAlertModal} className="w-full py-2.5 bg-slate-900 text-white font-medium rounded-lg hover:bg-slate-800 transition-colors">Understood</button>
                        </div>
                    </div>
                </div>
            )}

            {passwordPrompt.isOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm overflow-hidden scale-100 animate-in zoom-in-95 duration-200">
                        <form onSubmit={handlePasswordSubmit} className="p-6">
                            <h3 className="text-lg font-semibold text-slate-900 mb-2">Password Required</h3>
                            <p className="text-sm text-slate-600 mb-4">The file <span className="font-medium text-slate-800">{passwordPrompt.filename}</span> requires a password.</p>
                            <input type="password" value={passwordInput} onChange={(e) => setPasswordInput(e.target.value)} className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500 outline-none mb-2" placeholder="Enter PDF password" autoFocus />
                            {passwordPrompt.error && <p className="text-red-500 text-xs mt-1">{passwordPrompt.error}</p>}
                            <div className="flex gap-3 mt-4">
                                <button type="button" onClick={() => setPasswordPrompt({ isOpen: false, fileId: null, filename: '', error: null })} className="flex-1 py-2 bg-slate-100 text-slate-700 rounded-lg">Cancel</button>
                                <button type="submit" disabled={!passwordInput} className="flex-1 py-2 bg-indigo-600 text-white rounded-lg">Save & Retry</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <div className="flex items-center gap-4 mb-8">
                <Link to="/dashboard-registered" className="p-2 -ml-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors">
                    <ChevronLeft className="w-6 h-6" />
                </Link>
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Upload Statements</h1>
                    <p className="text-slate-500 text-sm">
                        {isLimitActive ? <>Daily Limit: {uploadCount} / {dailyLimit} used</> : <>No Daily Limit Active</>}
                    </p>
                </div>
            </div>

            <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-100 p-4 sm:p-8 lg:p-12 relative overflow-hidden">
                {currentStep === 'upload' ? (
                    <div className="relative z-10 w-full max-w-lg mx-auto">
                        <div className='flex items-center justify-center w-full'>
                            <h2 className="text-xl font-semibold text-slate-800 mb-6 flex items-center gap-2">
                                <ShieldCheck className="w-5 h-5 text-emerald-500" />
                                Secure File Upload
                            </h2>
                        </div>

                        {errorMsg && (
                            <div className="mb-4 p-4 bg-red-50 border border-red-100 rounded-lg flex items-center gap-2 text-red-700 text-sm">
                                <AlertCircle className="w-4 h-4 shrink-0" />
                                {errorMsg}
                            </div>
                        )}

                        {selectedFiles.length === 0 && !uploadSuccess && (
                            <FileUploader onFilesSelected={handleFilesSelected} />
                        )}

                        {selectedFiles.length > 0 && (
                            <div className="space-y-4">
                                <ul className="space-y-3">
                                    {selectedFiles.map((item) => (
                                        <li key={item.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-200">
                                            <div className="flex items-center gap-3 overflow-hidden">
                                                <div className="w-10 h-10 rounded-lg bg-white border border-slate-100 flex items-center justify-center text-indigo-600 shrink-0">
                                                    <FileText className="w-5 h-5" />
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="font-medium text-slate-900 truncate">{item.file.name}</p>
                                                    <div className="flex items-center gap-2">
                                                        <p className="text-xs text-slate-500">{(item.file.size / 1024).toFixed(1)} KB</p>
                                                        {filePasswords[item.id] && <span className="text-[10px] bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded flex items-center gap-1"><Lock className="w-3 h-3" /> Key Saved</span>}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-3 shrink-0">
                                                {item.status === 'uploading' && <div className="text-indigo-600 text-xs font-medium flex gap-1"><Loader2 className="w-4 h-4 animate-spin" /> {item.progress}%</div>}
                                                {item.status === 'success' && <div className="bg-emerald-100 text-emerald-600 p-1.5 rounded-full"><CheckCircle className="w-5 h-5" /></div>}
                                                {item.status === 'error' && <div className="text-red-500 text-xs font-medium">Failed</div>}
                                                {((item.status === 'pending') || (item.status === 'error')) && (
                                                    <div className="flex items-center gap-2">
                                                        {filePasswords[item.id] && <button onClick={() => openPasswordModal(item.id, item.file.name)} className="text-xs bg-emerald-50 text-emerald-600 px-2 py-1 rounded">Change PW</button>}
                                                        <button onClick={() => handleDelete(item.id)} className="p-2 hover:bg-slate-200 rounded-full text-slate-400 hover:text-red-500"><Trash2 className="w-5 h-5" /></button>
                                                    </div>
                                                )}
                                            </div>
                                        </li>
                                    ))}
                                </ul>

                                {!isUploading && !uploadSuccess && (
                                    <div className="flex flex-col gap-3 mt-6">
                                        {remainingSlots > 0 && (
                                            <div className="relative group">
                                                <label className="flex items-center justify-center w-full py-3 border-2 border-dashed border-slate-300 rounded-lg text-slate-500 font-medium hover:border-indigo-400 hover:text-indigo-600 cursor-pointer transition-colors bg-white">
                                                    <Plus className="w-5 h-5 mr-2" />
                                                    Add More ({remainingSlots} left)
                                                    <input type="file" className="hidden" multiple accept=".pdf" onChange={(e) => { if (e.target.files?.length) handleFilesSelected(Array.from(e.target.files)); e.target.value = '' }} />
                                                </label>
                                            </div>
                                        )}

                                        {(hasErrors || hasPending) && (
                                            <>
                                                <button onClick={() => handleUploadAll()} className={`w-full py-3 text-white font-bold rounded-lg flex items-center justify-center gap-2 ${hasErrors ? 'bg-amber-500 hover:bg-amber-600' : 'bg-indigo-600 hover:bg-indigo-700'}`}>
                                                    {hasErrors ? <RefreshCw className="w-4 h-4" /> : <ShieldCheck className="w-5 h-5" />}
                                                    {hasErrors ? 'Retry Failed' : `Upload ${selectedFiles.length} File(s)`}
                                                </button>
                                            </>
                                        )}
                                    </div>
                                )}

                                {uploadSuccess && (
                                    <div className="mt-8">
                                        <div className="text-center text-emerald-600 font-bold mb-2 flex items-center justify-center gap-2">
                                            <Loader2 className="w-5 h-5 animate-spin" />
                                            Processing transactions...
                                        </div>
                                        <p className="text-center text-slate-500 text-sm">Preparing for review step</p>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="w-full">
                        <div className="flex items-center justify-between mb-8">
                            <div>
                                <h2 className="text-xl font-bold text-slate-900">Review Transactions</h2>
                                <p className="text-slate-500 text-sm">Categorize your expenses before saving</p>
                            </div>
                            <div className="bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full text-xs font-bold">
                                {allParsedTransactions.filter(t => t.amount_type === 'debit').length} Expenses
                            </div>
                        </div>

                        {errorMsg && (
                            <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-lg flex items-center gap-2 text-red-700 text-sm">
                                <AlertCircle className="w-4 h-4 shrink-0" />
                                {errorMsg}
                            </div>
                        )}

                        <div className="overflow-x-auto -mx-4 sm:-mx-8 lg:-mx-12 px-4 sm:px-8 lg:px-12 mb-8">
                            <table className="w-full border-collapse">
                                <thead>
                                    <tr className="border-b border-slate-100 bg-slate-50">
                                        <th className="px-4 py-3 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Date</th>
                                        <th className="px-4 py-3 text-left text-xs font-bold text-slate-400 uppercase tracking-wider min-w-[200px]">Description</th>
                                        <th className="px-4 py-3 text-right text-xs font-bold text-slate-400 uppercase tracking-wider">Amount</th>
                                        <th className="px-4 py-3 text-left text-xs font-bold text-slate-400 uppercase tracking-wider sticky right-0 bg-slate-50 z-10 w-[180px]">Category</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {allParsedTransactions.filter(t => t.amount_type === 'debit').map((trx) => (
                                        <tr key={trx.id} className="hover:bg-slate-50 transition-colors">
                                            <td className="px-4 py-4 whitespace-nowrap text-xs text-slate-500 font-medium">
                                                {trx.transaction_date}
                                            </td>
                                            <td className="px-4 py-4">
                                                <p className="text-sm font-semibold text-slate-900 leading-snug line-clamp-2">{trx.transaction_description}</p>
                                            </td>
                                            <td className={`px-4 py-4 text-right font-bold text-sm text-slate-900`}>
                                                -{new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(trx.transaction_amount)}
                                            </td>
                                            <td className="px-4 py-4 sticky right-0 bg-white group-hover:bg-slate-50 z-10">
                                                <select
                                                    value={trx.transaction_label}
                                                    onChange={(e) => handleCategoryChange(trx.id, e.target.value)}
                                                    className="w-full pl-3 pr-8 py-2 bg-slate-100 border border-transparent rounded-lg text-xs font-semibold text-slate-700 cursor-pointer focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500/30 transition-all appearance-none outline-none"
                                                    style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2364748b' stroke-width='2'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' d='M19 9l-7 7-7-7' /%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 0.75rem center', backgroundSize: '1rem' }}
                                                >
                                                    {CATEGORIES.map(cat => (
                                                        <option key={cat} value={cat}>{cat}</option>
                                                    ))}
                                                </select>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-4">
                            <button
                                onClick={() => setCurrentStep('upload')}
                                className="flex-1 py-4 bg-slate-100 text-slate-600 font-bold rounded-2xl hover:bg-slate-200 transition-all active:scale-[0.98]"
                            >
                                Back to Upload
                            </button>
                            <button
                                onClick={handleFinalSubmit}
                                disabled={isSubmitting}
                                className="flex-2 py-4 bg-indigo-600 text-white font-bold rounded-2xl shadow-xl shadow-indigo-200 hover:bg-indigo-700 hover:shadow-indigo-300 transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                {isSubmitting ? (
                                    <>
                                        <Loader2 className="w-5 h-5 animate-spin" />
                                        Saving Data...
                                    </>
                                ) : (
                                    <>
                                        <CheckCircle className="w-5 h-5" />
                                        Save All Transactions
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}
