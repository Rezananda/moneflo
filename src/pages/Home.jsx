import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getCurrentSession } from '../lib/auth'
import { uploadFile } from '../lib/api'
import { supabase } from '../lib/supabase'
import { useReport } from '../context/ReportContext'
import FileUploader from '../components/upload/FileUploader'
import {
    ExternalLink,
    ShieldCheck,
    AlertCircle,
    FileText,
    Trash2,
    CheckCircle,
    Loader2,
    Plus,
    RefreshCw,
    ChevronLeft,
    Lock,
    X,
    LogIn
} from 'lucide-react'
import { startOfDay, endOfDay } from 'date-fns'

export default function Home() {
    const [session, setSession] = useState(null)
    const [selectedFiles, setSelectedFiles] = useState([])
    const [isUploading, setIsUploading] = useState(false)
    const [uploadSuccess, setUploadSuccess] = useState(false)
    const [errorMsg, setErrorMsg] = useState(null)

    // Password Prompt State
    const [passwordPrompt, setPasswordPrompt] = useState({
        isOpen: false,
        fileId: null,
        filename: '',
        error: null
    })
    const [passwordInput, setPasswordInput] = useState('')

    // Generic Alert Modal State (for Daily Limit etc)
    const [alertModal, setAlertModal] = useState({
        isOpen: false,
        title: '',
        message: ''
    })

    // Store passwords for encrypted files: { fileId: password }
    const [filePasswords, setFilePasswords] = useState({})

    const { addTransactions, clearTransactions } = useReport()

    // Stats
    const [uploadCount, setUploadCount] = useState(0)
    const [dailyLimit, setDailyLimit] = useState(3) // Default to 3, can be overridden by config
    const [isLimitActive, setIsLimitActive] = useState(true)

    const navigate = useNavigate()

    useEffect(() => {
        // Clear any previous session data when landing on Home
        clearTransactions()

        async function initAuth() {
            const currentSession = await getCurrentSession()
            setSession(currentSession)
            if (currentSession?.user) {
                fetchUploadStats(currentSession.user.id)
            }
        }
        initAuth()
    }, [])

    const fetchUploadStats = async (userId) => {
        // 1. Fetch Config (Daily Limit)
        let limit = 3
        let active = true

        const { data: config, error: configError } = await supabase
            .from('app_config')
            .select('value, is_active')
            .eq('key', 'upload_limit_daily')
            .single()

        if (configError) {
            console.error("Error fetching config:", configError)
        }

        if (config) {
            limit = parseInt(config.value, 10)
            active = config.is_active !== false // Default to true if null
        }

        setDailyLimit(limit)
        setIsLimitActive(active)

        // 2. Fetch Usage (Today)
        const now = new Date()
        const start = startOfDay(now).toISOString()
        const end = endOfDay(now).toISOString()

        const { count, error: countError } = await supabase
            .from('upload_logs')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', userId)
            .gte('created_at', start)
            .lte('created_at', end)

        if (countError) {
            console.error("Error fetching upload logs:", countError)
        }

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

        // Local Duplication Check (Inside the current selection queue)
        const currentFilenames = selectedFiles.map(f => f.file.name)
        const localDuplicates = files.filter(f => currentFilenames.includes(f.name))

        if (localDuplicates.length > 0) {
            setErrorMsg(`Local duplicates removed: ${localDuplicates.map(f => f.name).join(', ')}. These files are already in your selection list.`)
        }

        let filteredFiles = files.filter(f => !currentFilenames.includes(f.name))
        if (filteredFiles.length === 0) return

        // 1. Force Refresh Stats to ensure we have the absolute latest usage data from DB
        const { count: freshCount, limit: freshLimit, active: freshActive } = await fetchUploadStats(session.user.id)

        // Calculate Pending slots (exclude already succeeded ones to avoid double counting with DB)
        // We only care about files currently in the list that HAVEN'T been counted in DB yet?
        // Wait, if we use freshCount, it includes ALL successful uploads from today.
        // If selectedFiles has 'success' items, they are likely IN freshCount. 
        // If selectedFiles has 'pending' items, they are NOT in freshCount.
        const pendingInList = selectedFiles.filter(f => f.status !== 'success').length
        const totalNew = filteredFiles.length

        // Validation: (Confirmed Usage) + (Planned Pending) + (New Incoming)
        const totalProjected = freshCount + pendingInList + totalNew

        if (freshActive && totalProjected > freshLimit) {
            setSelectedFiles([])
            setFilePasswords({})

            setAlertModal({
                isOpen: true,
                title: 'Daily Limit Reached',
                message: `You can only upload ${freshLimit} files per day. Current usage: ${freshCount}. Please select fewer files.`
            })
            // Reset input (if any) is handled by removing selectedFiles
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
        // also clean up password if exists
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
        setPasswordInput('') // Clear input
    }

    const closeAlertModal = () => {
        setAlertModal({ isOpen: false, title: '', message: '' })
    }

    const handlePasswordSubmit = (e) => {
        e.preventDefault()
        if (!passwordInput) return

        const { fileId } = passwordPrompt

        // Store password state
        setFilePasswords(prev => ({
            ...prev,
            [fileId]: passwordInput
        }))

        // Close modal
        setPasswordPrompt({ isOpen: false, fileId: null, filename: '', error: null })

        // Auto-Retry
        handleUploadAll({ [fileId]: passwordInput })
    }

    const handleUploadAll = async (passwordOverrides = {}) => {
        if (!session || selectedFiles.length === 0) return

        // 1. Pre-flight Limit Check (Double Safety)
        // Fetch fresh stats before we even start the batch
        const { count: preFlightCount, limit: preFlightLimit, active: preFlightActive } = await fetchUploadStats(session.user.id)

        // Count how many we are ABOUT to upload (pending inputs)
        // We only care about pending files in the list, as success ones are already counted in preFlightCount (if they were uploaded today)
        // or actually, selectedFiles includes success ones? 
        // Logic: uploading NEW files shouldn't exceed (Limit - Current).
        const pendingFilesCount = selectedFiles.filter(f => f.status === 'pending' || f.status === 'error').length

        if (preFlightActive && (preFlightCount + pendingFilesCount) > preFlightLimit) {
            setAlertModal({
                isOpen: true,
                title: 'Daily Limit Exceeded',
                message: `Unable to proceed. You have used ${preFlightCount}/${preFlightLimit} uploads today. You are trying to upload ${pendingFilesCount} more.`
            })
            return
        }

        setIsUploading(true)
        setErrorMsg(null)
        setUploadSuccess(false)

        try {
            // Only clear transactions if we are starting a FRESH batch
            // (i.e., no files in the current selection have already succeeded)
            const hasExistingSuccess = selectedFiles.some(f => f.status === 'success')
            if (!hasExistingSuccess) {
                clearTransactions()
            }

            let hasError = false

            for (let i = 0; i < selectedFiles.length; i++) {
                const item = selectedFiles[i]

                // If it already succeeded, skip
                if (item.status === 'success') continue;

                // Use override if provided, otherwise fallback to state
                const password = passwordOverrides[item.id] || filePasswords[item.id]

                updateFileStatus(item.id, 'uploading', 0)

                try {
                    const result = await uploadFile(item.file, session.access_token, (progress) => {
                        updateFileStatus(item.id, 'uploading', progress)
                    }, password)

                    const transactions = result.transactions
                    const summary = result.summary

                    if (transactions && transactions.length > 0) {
                        // Set default labels for anonymous dashboard
                        const transactionsWithLabels = transactions.map(t => ({
                            ...t,
                            transaction_label: t.transaction_label || (t.amount_type === 'credit' ? 'Income' : 'Other')
                        }))
                        addTransactions(transactionsWithLabels)
                    }

                    await supabase.from('upload_logs').insert([
                        {
                            user_id: session.user.id,
                            filename: item.file.name,
                            is_registered: false,
                            period: summary?.period,
                            initial_balance: summary?.initial_balance,
                            closing_balance: summary?.closing_balance,
                            incoming_transactions: summary?.incoming_transactions,
                            outgoing_transactions: summary?.outgoing_transactions
                        }
                    ])

                    updateFileStatus(item.id, 'success', 100)
                } catch (err) {
                    // Handle n8n response format { error: ... } or { message: ... }

                    const errorDetail = err.response?.data?.detail;
                    const errorCode = err.response?.data?.errorCode;
                    const errorMessage = err.response?.data?.errorMessage;

                    // Case 1: Password protected but no password provided (First attempt)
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

                    // Case 2: Wrong password provided (Retry attempt)
                    // Check for various error formats that indicate invalid password
                    if (
                        (errorCode === 400 && errorMessage === "Invalid password file") ||
                        (errorDetail && errorDetail.includes("Invalid password")) ||
                        (errorDetail === "incorrect password, please retry again") ||
                        (err.message && err.message.includes("400") && errorMessage === "Invalid password file")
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

                    updateFileStatus(item.id, 'error', 0)
                    hasError = true
                }
            }

            await fetchUploadStats(session.user.id)

            if (!hasError) {
                setUploadSuccess(true)
            } else {
                setErrorMsg("Some files failed to upload. You can retry or remove them.")
            }

        } catch (error) {
            console.error('Batch upload error', error)
            setErrorMsg("An unexpected error occurred during upload.")
        } finally {
            // Only turn off if we finished loop (didn't return early)
            setIsUploading(false)
        }
    }

    const updateFileStatus = (id, status, progress) => {
        setSelectedFiles(prev => prev.map(f =>
            f.id === id ? { ...f, status, progress } : f
        ))
    }

    const handleFinish = () => {
        navigate('/dashboard')
    }

    const handleReset = () => {
        setSelectedFiles([])
        setUploadSuccess(false)
        setErrorMsg(null)
        setFilePasswords({})
    }

    const effectiveLimit = isLimitActive ? dailyLimit : Infinity
    // Available slots for NEW selection
    const remainingSlots = effectiveLimit - uploadCount - selectedFiles.length

    // UI Logic: 
    // "the button of add more file will disappear when file is maximum of the limit, if < then show"
    // So if remainingSlots <= 0, hide button.

    const hasErrors = selectedFiles.some(f => f.status === 'error')
    const hasPending = selectedFiles.some(f => f.status === 'pending')

    return (
        <div className="max-w-3xl mx-auto relative">
            {/* Generic Alert Modal */}
            {alertModal.isOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm overflow-hidden scale-100 animate-in zoom-in-95 duration-200">
                        <div className="p-6 text-center">
                            <div className="w-12 h-12 bg-amber-100 text-amber-500 rounded-full flex items-center justify-center mx-auto mb-4">
                                <AlertCircle className="w-6 h-6" />
                            </div>
                            <h3 className="text-lg font-semibold text-slate-900 mb-2">{alertModal.title}</h3>
                            <p className="text-sm text-slate-600 mb-6">
                                {alertModal.message}
                            </p>
                            <button
                                onClick={closeAlertModal}
                                className="w-full py-2.5 bg-slate-900 text-white font-medium rounded-lg hover:bg-slate-800 transition-colors"
                            >
                                Understood
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Password Modal */}
            {passwordPrompt.isOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm overflow-hidden scale-100 animate-in zoom-in-95 duration-200">
                        <div className="p-6">
                            <h3 className="text-lg font-semibold text-slate-900 mb-2">Password Required</h3>
                            <p className="text-sm text-slate-600 mb-4">
                                The file <span className="font-medium text-slate-800">{passwordPrompt.filename}</span> requires a password.
                            </p>

                            <form onSubmit={handlePasswordSubmit}>
                                <input
                                    type="password"
                                    value={passwordInput}
                                    onChange={(e) => setPasswordInput(e.target.value)}
                                    className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                                    placeholder="Enter PDF password"
                                    autoFocus
                                />
                                {passwordPrompt.error && (
                                    <p className="text-red-500 text-xs mt-2 flex items-center gap-1">
                                        <AlertCircle className="w-3 h-3" />
                                        {passwordPrompt.error}
                                    </p>
                                )}

                                <div className="flex gap-3 mt-6">
                                    <button
                                        type="button"
                                        onClick={() => setPasswordPrompt({ isOpen: false, fileId: null, filename: '', error: null })}
                                        className="flex-1 py-2.5 bg-slate-100 text-slate-700 font-medium rounded-lg hover:bg-slate-200 transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={!passwordInput}
                                        className="flex-1 py-2.5 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        Save & Retry
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            <div className="text-center mb-4">
                <h1 className="text-4xl font-extrabold text-slate-900 mb-4">
                    Track Your Expenses <span className="text-indigo-600">Effortlessly</span>
                </h1>
                <p className="text-lg text-slate-600 max-w-2xl mx-auto">
                    Upload your bank statements.
                </p>
                <p className="text-sm text-slate-500 mt-2">
                    {isLimitActive ? (
                        <>Daily Limit: {uploadCount} / {dailyLimit} used</>
                    ) : (
                        <>No Daily Limit Active</>
                    )}
                </p>
            </div>

            <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-100 p-6 sm:p-12 relative overflow-hidden">
                <div className="absolute top-0 right-0 -mr-20 -mt-20 w-80 h-80 bg-indigo-50 rounded-full blur-3xl opacity-50 pointer-events-none"></div>

                <div className="relative z-10 w-full max-w-lg mx-auto">
                    <div className='flex items-center justify-center w-full'>
                        <h2 className="text-xl font-semibold text-slate-800 mb-6 flex items-center gap-2">
                            <ShieldCheck className="w-5 h-5 text-emerald-500" />
                            Secure File Upload
                        </h2>
                    </div>

                    {errorMsg && (
                        <div className="mb-4 p-4 bg-red-50 border border-red-100 rounded-lg flex items-center gap-2 text-red-700 text-sm animate-in fade-in slide-in-from-top-2">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            {errorMsg}
                        </div>
                    )}

                    {selectedFiles.length === 0 && !uploadSuccess && (
                        <FileUploader
                            onFilesSelected={handleFilesSelected}
                        />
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
                                                    {filePasswords[item.id] && (
                                                        <span className="text-[10px] bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded font-medium flex items-center gap-1">
                                                            <Lock className="w-3 h-3" /> Key Saved
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-3 shrink-0">
                                            {item.status === 'uploading' && (
                                                <div className="flex items-center gap-2 text-indigo-600 text-xs font-medium">
                                                    <Loader2 className="w-4 h-4 animate-spin" />
                                                    {item.progress}%
                                                </div>
                                            )}
                                            {item.status === 'success' && (
                                                <div className="bg-emerald-100 text-emerald-600 p-1.5 rounded-full">
                                                    <CheckCircle className="w-5 h-5" />
                                                </div>
                                            )}
                                            {item.status === 'error' && (
                                                <div className="text-red-500 text-xs font-medium">Failed</div>
                                            )}
                                            {((item.status === 'pending') || (item.status === 'error')) && (
                                                <div className="flex items-center gap-2">
                                                    {filePasswords[item.id] && (
                                                        <button
                                                            onClick={() => openPasswordModal(item.id, item.file.name)}
                                                            className="text-xs bg-emerald-50 text-emerald-600 px-2 py-1 rounded hover:bg-emerald-100 font-medium transition-colors"
                                                        >
                                                            Change PW
                                                        </button>
                                                    )}
                                                    <button
                                                        onClick={() => handleDelete(item.id)}
                                                        className="p-2 hover:bg-slate-200 rounded-full text-slate-400 hover:text-red-500 transition-colors"
                                                        title="Remove file"
                                                    >
                                                        <Trash2 className="w-5 h-5" />
                                                    </button>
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
                                                Add More Files ({remainingSlots} remaining)
                                                <input
                                                    type="file"
                                                    className="hidden"
                                                    multiple
                                                    accept=".pdf"
                                                    onChange={(e) => {
                                                        if (e.target.files?.length) handleFilesSelected(Array.from(e.target.files))
                                                        e.target.value = ''
                                                    }}
                                                />
                                            </label>
                                        </div>
                                    )}

                                    {(hasErrors || hasPending) && (
                                        <>
                                            <button
                                                onClick={handleUploadAll}
                                                className={`w-full py-3 text-white font-bold rounded-lg shadow-lg transition-all active:scale-[0.98] flex items-center justify-center gap-2 ${hasErrors ? 'bg-amber-500 hover:bg-amber-600 shadow-amber-200' : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200'}`}
                                            >
                                                {hasErrors ? <RefreshCw className="w-4 h-4" /> : <ShieldCheck className="w-5 h-5" />}
                                                {hasErrors ? 'Retry Failed Uploads' : `Upload ${selectedFiles.length} File${selectedFiles.length > 1 ? 's' : ''} to Process`}
                                            </button>

                                            <button
                                                onClick={handleReset}
                                                className="w-full py-3 bg-white border border-slate-200 text-slate-500 font-medium rounded-lg hover:bg-slate-50 transition-colors flex items-center justify-center gap-2"
                                            >
                                                <ChevronLeft className="w-4 h-4" />
                                                Reset & Back
                                            </button>
                                        </>
                                    )}
                                </div>
                            )}

                            {uploadSuccess && (
                                <div className="mt-8 animate-in fade-in slide-in-from-bottom-4">
                                    <button
                                        onClick={handleFinish}
                                        className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-lg shadow-emerald-200 transition-all flex items-center justify-center gap-2"
                                    >
                                        Check Summary Report
                                        <ExternalLink className="w-5 h-5" />
                                    </button>
                                    <p className="text-center text-sm text-slate-500 mt-4">
                                        All files have been processed successfully.
                                    </p>
                                </div>
                            )}
                        </div>
                    )}

                    <p className="text-xs text-center text-slate-400 mt-8 leading-relaxed">
                        By uploading your account statement file, you agree to the{' '}
                        <Link to="/terms-and-conditions" className="text-indigo-600 hover:underline">
                            terms and conditions
                        </Link>.
                    </p>
                </div>

                <div className="mt-8 text-center animate-in fade-in slide-in-from-bottom-2 duration-700 delay-300">
                    <p className="text-slate-500 text-sm mb-4">Want to save your history permanently?</p>
                    <Link
                        to="/signup"
                        className="inline-flex items-center gap-2 px-8 py-3 bg-indigo-600 text-white font-bold rounded-2xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 active:scale-[0.98]"
                    >
                        Sign Up for Free
                        <LogIn className="w-4 h-4 ml-1" />
                    </Link>
                </div>
            </div>
        </div>
    )
}
