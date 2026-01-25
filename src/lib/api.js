import axios from 'axios'

const PDF_CONVERTER_URL = 'https://pdf-converter-moneflo.vercel.app/api/v1/convert'
const PDF_API_KEY = 'sb_publishable_X2L90VQ3xVM_3xU0Yn7t3g_PxrPHyW6'

export async function uploadFile(file, accessToken, onProgress, password) {
    const formData = new FormData()
    formData.append('file', file)
    if (password) {
        formData.append('password', password)
    }

    try {
        const response = await axios.post(PDF_CONVERTER_URL, formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
                'Authorization': `Bearer ${accessToken}`,
                'apikey': PDF_API_KEY
            },
            onUploadProgress: (progressEvent) => {
                if (onProgress && progressEvent.total) {
                    const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total)
                    onProgress(percentCompleted)
                }
            },
        })

        // Extract transactions robustly
        let transactions = []
        if (response.data && response.data.transactions) {
            transactions = response.data.transactions
        } else if (Array.isArray(response.data)) {
            transactions = response.data
        }

        // Return both transactions and summary data
        return {
            transactions: transactions,
            summary: {
                period: response.data?.period || null,
                initial_balance: response.data?.initial_balance || 0,
                closing_balance: response.data?.closing_balance || 0,
                incoming_transactions: response.data?.incoming_transactions || 0,
                outgoing_transactions: response.data?.outgoing_transactions || 0
            }
        }
    } catch (error) {
        console.error('Upload failed:', error)
        throw error
    }
}
