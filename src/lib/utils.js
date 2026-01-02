import { clsx } from "clsx"
import { twMerge } from "tailwind-merge"
import { supabase } from "./supabase"

export function cn(...inputs) {
    return twMerge(clsx(inputs))
}

export const STORAGE_KEY = 'monetor_user_token'

export function generateToken() {
    return crypto.randomUUID()
}

export function getUserToken() {
    return localStorage.getItem(STORAGE_KEY)
}

export async function initializeUserToken() {
    let token = getUserToken()

    if (!token) {
        token = generateToken()
        localStorage.setItem(STORAGE_KEY, token)

        // Save to Supabase
        try {
            const { error } = await supabase
                .from('tokens')
                .insert([{ token: token }])

            if (error) {
                console.error('Error saving token to Supabase:', error)
                // If error (e.g. connectivity), we might want to retry later or just rely on local for now,
                // but for this app content, we proceed.
            }
        } catch (err) {
            console.error('Failed to initialize token:', err)
        }
    }

    return token
}
