import { useState } from 'react'
import { useAuth } from '../lib/AuthContext'

export default function Login() {
  const { iniciarSesion } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function manejarEnvio(e) {
    e.preventDefault()
    setError('')
    setEnviando(true)
    try {
      const limite = new Promise((_, rechazar) => setTimeout(() => rechazar(new Error('tiempo_agotado')), 12000))
      const { error } = await Promise.race([iniciarSesion(email.trim(), password), limite])
      if (error) setError('Correo o contraseña incorrectos.')
    } catch {
      setError('No se pudo conectar. Revisa tu conexión e intenta de nuevo.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <form onSubmit={manejarEnvio} className="glass-strong w-full max-w-sm rounded-3xl p-7">
        <div className="text-center mb-7">
          <div className="text-5xl mb-3 drop-shadow-[0_0_20px_rgba(255,200,87,0.5)]">🎉</div>
          <h1 className="font-display text-2xl font-bold text-fiesta-dorado tracking-tight">Arranca el 2027 con toda</h1>
          <p className="text-sm text-white/60 mt-1.5">Ingresa con tu cuenta de vendedor</p>
        </div>

        <label className="block text-sm mb-1.5 text-white/80">Correo</label>
        <input
          type="email"
          required
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="glass-input w-full mb-4 rounded-xl px-3.5 py-3 text-white outline-none transition-colors"
          placeholder="tucorreo@ejemplo.com"
        />

        <label className="block text-sm mb-1.5 text-white/80">Contraseña</label>
        <input
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="glass-input w-full mb-5 rounded-xl px-3.5 py-3 text-white outline-none transition-colors"
          placeholder="••••••••"
        />

        {error && <p className="text-fiesta-rojo text-sm mb-4">{error}</p>}

        <button
          type="submit"
          disabled={enviando}
          className="btn-gold w-full rounded-xl font-display font-semibold py-3 disabled:opacity-60 transition-transform"
        >
          {enviando ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </div>
  )
}
