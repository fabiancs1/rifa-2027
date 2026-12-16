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
    <div className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-b from-fiesta-fondo to-fiesta-fondo2">
      <form
        onSubmit={manejarEnvio}
        className="w-full max-w-sm bg-white/5 backdrop-blur rounded-2xl p-6 border border-white/10 shadow-xl"
      >
        <div className="text-center mb-6">
          <div className="text-4xl mb-2">🎉</div>
          <h1 className="text-xl font-bold text-fiesta-dorado">Arranca el 2027 con toda</h1>
          <p className="text-sm text-white/60 mt-1">Ingresa con tu cuenta de vendedor</p>
        </div>

        <label className="block text-sm mb-1 text-white/80">Correo</label>
        <input
          type="email"
          required
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full mb-3 rounded-lg bg-white/10 border border-white/20 px-3 py-2.5 text-white outline-none focus:border-fiesta-dorado"
          placeholder="tucorreo@ejemplo.com"
        />

        <label className="block text-sm mb-1 text-white/80">Contraseña</label>
        <input
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full mb-4 rounded-lg bg-white/10 border border-white/20 px-3 py-2.5 text-white outline-none focus:border-fiesta-dorado"
          placeholder="••••••••"
        />

        {error && <p className="text-fiesta-rojo text-sm mb-3">{error}</p>}

        <button
          type="submit"
          disabled={enviando}
          className="w-full rounded-lg bg-fiesta-dorado text-fiesta-fondo font-bold py-2.5 disabled:opacity-60"
        >
          {enviando ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </div>
  )
}
