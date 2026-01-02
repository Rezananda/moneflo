import axios from 'axios'

const N8N_WEBHOOK_URL = import.meta.env.VITE_N8N_WEBHOOK_URL

export async function uploadFile(file, accessToken, onProgress, password) {
    if (!N8N_WEBHOOK_URL) {
        throw new Error('N8N Webhook URL is not configured')
    }

    const formData = new FormData()
    formData.append('file', file)
    if (password) {
        formData.append('password', password)
    }

    try {
        const response = await axios.post(N8N_WEBHOOK_URL, formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
                'Authorization': `Bearer ${accessToken}`,
                'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY
            },
            onUploadProgress: (progressEvent) => {
                if (onProgress && progressEvent.total) {
                    const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total)
                    onProgress(percentCompleted)
                }
            },
        })
        return response.data // Should return { transactions: [...] }
    } catch (error) {
        console.error('Upload failed:', error)
        throw error
    }
}
