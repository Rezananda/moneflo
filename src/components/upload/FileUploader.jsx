import { useState, useRef } from 'react'
import { Upload } from 'lucide-react'
import { cn } from '../../lib/utils'

export default function FileUploader({ onFilesSelected, disabled = false }) {
    const [dragActive, setDragActive] = useState(false)
    const inputRef = useRef(null)

    const handleDrag = (e) => {
        e.preventDefault()
        e.stopPropagation()
        if (disabled) return
        if (e.type === 'dragenter' || e.type === 'dragover') {
            setDragActive(true)
        } else if (e.type === 'dragleave') {
            setDragActive(false)
        }
    }

    const handleDrop = (e) => {
        e.preventDefault()
        e.stopPropagation()
        setDragActive(false)
        if (disabled) return

        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            onFilesSelected(Array.from(e.dataTransfer.files))
        }
    }

    const handleChange = (e) => {
        e.preventDefault()
        if (disabled) return
        if (e.target.files && e.target.files.length > 0) {
            onFilesSelected(Array.from(e.target.files))
        }
        // Reset input so same files can be selected again if needed
        if (inputRef.current) inputRef.current.value = ''
    }

    return (
        <div
            className={cn(
                "relative border-2 border-dashed rounded-xl p-8 transition-all duration-200 ease-in-out text-center cursor-pointer",
                dragActive ? "border-indigo-500 bg-indigo-50" : "border-slate-300 hover:border-indigo-400 hover:bg-slate-50",
                disabled && "opacity-50 cursor-not-allowed hover:bg-transparent hover:border-slate-300"
            )}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => !disabled && inputRef.current?.click()}
        >
            <input
                ref={inputRef}
                type="file"
                className="hidden"
                onChange={handleChange}
                accept=".pdf"
                multiple
                disabled={disabled}
            />
            <div className="flex flex-col items-center gap-4">
                <div className={cn(
                    "w-12 h-12 rounded-full flex items-center justify-center text-indigo-600 transition-colors",
                    dragActive ? "bg-white" : "bg-indigo-100"
                )}>
                    <Upload className="w-6 h-6" />
                </div>
                <div>
                    <p className="text-lg font-medium text-slate-700">Click to upload or drag and drop</p>
                    <p className="text-sm text-slate-500 mt-1">Bank Statements (PDF)</p>
                </div>
            </div>
        </div>
    )
}
