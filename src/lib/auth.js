import { supabase } from './supabase'

export async function signInAnonymously() {
    const { data, error } = await supabase.auth.signInAnonymously()

    if (error) {
        console.error('Error signing in anonymously:', error)
        return null
    }

    return data.session
}

export async function getCurrentUser() {
    const { data: { session }, error } = await supabase.auth.getSession()

    if (error) {
        console.error('Error getting session:', error)
        return null
    }

    if (session) {
        return session.user
    }

    // If no session, try to sign in
    const newSession = await signInAnonymously()
    return newSession?.user ?? null
}

export async function getCurrentSession() {
    const { data: { session }, error } = await supabase.auth.getSession()
    if (error) {
        console.error('Error getting session:', error)
        return null
    }
    if (session) return session

    const newSession = await signInAnonymously()
    return newSession
}
export async function signInWithGoogle() {
    const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
            redirectTo: window.location.origin
        }
    })

    if (error) {
        console.error('Error signing in with Google:', error)
        throw error
    }

    return data
}

export async function linkGoogleAccount() {
    const { data, error } = await supabase.auth.linkIdentity({
        provider: 'google',
        options: {
            redirectTo: window.location.origin
        }
    })

    if (error) {
        console.error('Error linking Google account:', error)
        throw error
    }

    return data
}

export async function signOut() {
    const { error } = await supabase.auth.signOut()
    if (error) {
        console.error('Error signing out:', error)
        throw error
    }
}

export function isAnonymousUser(user) {
    return user?.is_anonymous ?? true
}
