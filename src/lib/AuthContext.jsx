import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from './supabase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined) // undefined = cargando, null = sin sesión

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .catch(() => setSession(null))
    const { data: suscripcion } = supabase.auth.onAuthStateChange((_evento, nuevaSesion) => {
      setSession(nuevaSesion)
    })
    return () => suscripcion.subscription.unsubscribe()
  }, [])

  const value = {
    session,
    usuario: session?.user ?? null,
    cargando: session === undefined,
    iniciarSesion: (email, password) =>
      supabase.auth.signInWithPassword({ email, password }),
    cerrarSesion: () => supabase.auth.signOut(),
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>')
  return ctx
}

// Nombre corto para mostrar (parte antes del @ del correo)
export function nombreCorto(usuario) {
  if (!usuario?.email) return ''
  return usuario.email.split('@')[0]
}
