import { useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { AuthContext } from './AuthContext'

interface AuthProviderProps {
  children: ReactNode
}

export default function AuthProvider({
  children
}: AuthProviderProps) {

  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange(
      (_event, currentSession) => {

        setSession(
          currentSession?.user.is_anonymous
            ? null
            : currentSession
        )

        setLoading(false)
      }
    )

    return () => {
      subscription.unsubscribe()
    }

  }, [])

  async function signIn(
    email: string,
    password: string
  ) {

    const { error } =
      await supabase.auth.signInWithPassword({
        email,
        password
      })

    if (error) {
      throw error
    }
  }

  async function signOut() {

    const { error } = await supabase.auth.signOut({
      scope: 'local'
    })

    if (error) {
      throw error
    }
  }

  return (
    <AuthContext.Provider
      value={{
        session,
        loading,
        signIn,
        signOut
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}