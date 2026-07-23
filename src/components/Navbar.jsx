import { useAuth } from '../context/AuthContext'

const TABS = [
  { id: 'calendario', label: 'Calendario' },
  { id: 'usuarios', label: 'Usuarios' },
  { id: 'graficos', label: 'Gráficos' },
]

export default function Navbar({ tab, setTab }) {
  const { usuario, logout } = useAuth()

  return (
    <div className="navbar">
      <div className="navbar-left">
        <div className="brand">💸 Control de Gastos</div>
        <div className="tabs">
          {TABS.map((t) => (
            <button
              key={t.id}
              className={`tab-btn ${tab === t.id ? 'active' : ''}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <div className="navbar-right">
        <div className="user-pill">
          <span className="nombre">{usuario.nombre || usuario.email}</span>
          <span className="rol">{usuario.rol}</span>
        </div>
        <button className="btn" onClick={logout}>Salir</button>
      </div>
    </div>
  )
}
