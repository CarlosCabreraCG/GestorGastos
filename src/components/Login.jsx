import { useState } from 'react'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)

  const emailValido = /\S+@\S+\.\S+/.test(email)

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!emailValido) {
      setError('Ingresa un correo válido (debe contener @ y un dominio).')
      return
    }
    if (!password) {
      setError('Ingresa tu contraseña.')
      return
    }
    setCargando(true)
    try {
      await login(email, password)
    } catch (err) {
      setError(err.message || 'No se pudo iniciar sesión.')
    } finally {
      setCargando(false)
    }
  }

  return (
    <div className="login-wrap">
      <form className="login-card" onSubmit={onSubmit}>
        <h1>Control de Gastos</h1>
        <p className="sub">Ingresa con el correo y contraseña que te asignó tu empresa.</p>

        {error && <div className="error-msg">{error}</div>}

        <div className="field">
          <label>Correo</label>
          <input
            type="text"
            placeholder="nombre@empresa.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoFocus
          />
        </div>

        <div className="field">
          <label>Contraseña</label>
          <input
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={cargando}>
          {cargando ? 'Ingresando...' : 'Ingresar'}
        </button>
      </form>
    </div>
  )
}
