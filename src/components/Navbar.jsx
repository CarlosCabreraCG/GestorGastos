import { useAuth } from '../context/AuthContext'

export default function Navbar({ tabs, tab, setTab }) {
  const { usuario, empresa, logout } = useAuth()

  return (
    <div className="navbar">
      <div className="navbar-left">
        <div className="brand">
          💸 Control de Gastos
          {empresa?.nombre && <span className="empresa-nombre">{empresa.nombre}</span>}
        </div>
        <div className="tabs">
          {tabs.map((t) => (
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
          <span className="rol">{usuario.rol === 'admin' ? 'admin' : 'usuario'}</span>
        </div>
        <button className="btn" onClick={logout}>Salir</button>
      </div>
    </div>
  )
}
