import { useState } from 'react'
import { useAuth } from './context/AuthContext'
import Login from './components/Login'
import Navbar from './components/Navbar'
import CalendarView from './components/CalendarView'
import PaymentList from './components/PaymentList'
import PaymentForm from './components/PaymentForm'
import MonthLockPanel from './components/MonthLockPanel'
import EstadoCuenta from './components/EstadoCuenta'
import PersonalView from './components/PersonalView'
import ChartsView from './components/ChartsView'
import ReviewView from './components/ReviewView'
import EmpresaView from './components/EmpresaView'
import { useEmpresaPagos, crearPago, actualizarPago, eliminarPago } from './hooks/usePayments'
import { useUsuariosEmpresa } from './hooks/useUsuarios'
import { useMovimientos } from './hooks/useMovimientos'
import { esPeriodoEditable, useMapaPeriodos } from './hooks/usePeriodos'
import { todayStr } from './utils/dates'

export default function App() {
  const { usuario, esAdmin, cargandoSesion } = useAuth()
  const [tab, setTab] = useState('calendario')

  const tabs = [
    { id: 'calendario', label: 'Mis gastos' },
    ...(esAdmin ? [{ id: 'revision', label: 'Revisión' }] : []),
    { id: 'saldo', label: 'Mi saldo' },
    ...(esAdmin ? [{ id: 'personal', label: 'Personal' }] : []),
    { id: 'graficos', label: 'Gráficos' },
    ...(esAdmin ? [{ id: 'empresa', label: 'Empresa' }] : []),
  ]

  const tabActiva = tabs.some((t) => t.id === tab) ? tab : 'calendario'

  if (cargandoSesion) {
    return <div className="login-wrap"><p style={{ color: 'var(--text-dim)' }}>Cargando...</p></div>
  }

  if (!usuario) {
    return <Login />
  }

  return (
    <div className="app-shell">
      <Navbar tabs={tabs} tab={tabActiva} setTab={setTab} />
      <div className="main-content">
        {tabActiva === 'calendario' && <CalendarioTab usuario={usuario} esAdmin={esAdmin} />}
        {tabActiva === 'revision' && esAdmin && <RevisionTab />}
        {tabActiva === 'saldo' && <SaldoTab usuario={usuario} />}
        {tabActiva === 'personal' && esAdmin && <PersonalTab />}
        {tabActiva === 'empresa' && esAdmin && <EmpresaTab />}
        {tabActiva === 'graficos' && <GraficosTab usuario={usuario} esAdmin={esAdmin} />}
      </div>
    </div>
  )
}

function CalendarioTab({ usuario, esAdmin }) {
  const { empresaId, empresa } = useAuth()
  const hoy = new Date()
  const [anio, setAnio] = useState(hoy.getFullYear())
  const [mesIndex0, setMesIndex0] = useState(hoy.getMonth())
  const [fechaSeleccionada, setFechaSeleccionada] = useState(todayStr())
  const [modalAbierto, setModalAbierto] = useState(false)
  const [pagoEditando, setPagoEditando] = useState(null)

  const { pagos: pagosUsuario, cargando } = useEmpresaPagos(usuario.id)
  const mapaPeriodos = useMapaPeriodos()

  const validarFecha = (fecha) => {
    if (fecha > todayStr()) return 'No puedes registrar gastos con fecha futura.'
    if (!esPeriodoEditable(fecha.slice(0, 7), mapaPeriodos, usuario.id)) {
      return 'Ese mes está cerrado. Solo se pueden registrar gastos del mes actual (o de un mes que un administrador haya desbloqueado).'
    }
    return ''
  }

  const periodoActualVisto = `${anio}-${String(mesIndex0 + 1).padStart(2, '0')}`
  const editablePeriodoActual = esPeriodoEditable(periodoActualVisto, mapaPeriodos, usuario.id)

  const cambiarMes = (delta) => {
    let m = mesIndex0 + delta
    let a = anio
    if (m < 0) { m = 11; a -= 1 }
    if (m > 11) { m = 0; a += 1 }
    setMesIndex0(m)
    setAnio(a)
  }

  const abrirNuevo = () => {
    setPagoEditando(null)
    setModalAbierto(true)
  }

  const abrirEdicion = (pago) => {
    setPagoEditando(pago)
    setModalAbierto(true)
  }

  const guardarPago = async (datos) => {
    if (pagoEditando) {
      await actualizarPago(pagoEditando.id, datos)
    } else {
      await crearPago({ empresaId, usuarioId: usuario.id, ...datos })
    }
    setModalAbierto(false)
  }

  const onEliminar = async (pago) => {
    if (confirm('¿Seguro que quieres eliminar este pago? Esta acción no se puede deshacer.')) {
      await eliminarPago(pago.id)
    }
  }

  return (
    <div>
      <MonthLockPanel periodo={periodoActualVisto} esAdmin={esAdmin} mapaPeriodos={mapaPeriodos} />

      <div className="grid-2">
        <div className="panel" style={{ margin: 0 }}>
          <CalendarView
            pagos={pagosUsuario}
            anio={anio}
            mesIndex0={mesIndex0}
            onCambiarMes={cambiarMes}
            fechaSeleccionada={fechaSeleccionada}
            onSeleccionarFecha={setFechaSeleccionada}
          />
        </div>
        <div className="panel" style={{ margin: 0 }}>
          {cargando ? (
            <p style={{ color: 'var(--text-dim)' }}>Cargando pagos...</p>
          ) : (
            <PaymentList
              pagos={pagosUsuario}
              fechaSeleccionada={fechaSeleccionada}
              anio={anio}
              mesIndex0={mesIndex0}
              mapaPeriodos={mapaPeriodos}
              usuario={usuario}
              onEditar={abrirEdicion}
              onEliminar={onEliminar}
            />
          )}
        </div>
      </div>

      <button
        className="fab"
        title={editablePeriodoActual ? 'Registrar nuevo pago' : 'Este mes está cerrado, no se pueden agregar pagos'}
        onClick={abrirNuevo}
        disabled={!editablePeriodoActual}
      >
        +
      </button>

      {modalAbierto && (
        <PaymentForm
          pagoInicial={pagoEditando}
          fechaPorDefecto={validarFecha(fechaSeleccionada) ? todayStr() : fechaSeleccionada}
          onGuardar={guardarPago}
          validarFecha={validarFecha}
          contextoSubida={{ empresaId, usuarioId: usuario.id }}
          carpetaDriveUrl={empresa?.driveUrl}
          onCerrar={() => setModalAbierto(false)}
        />
      )}
    </div>
  )
}

function RevisionTab() {
  const { pagos, cargando: cargandoPagos } = useEmpresaPagos()
  const { usuarios, cargando: cargandoUsuarios } = useUsuariosEmpresa()
  const mapaPeriodos = useMapaPeriodos()
  if (cargandoPagos || cargandoUsuarios) return <p style={{ color: 'var(--text-dim)' }}>Cargando...</p>
  return <ReviewView pagos={pagos} usuarios={usuarios} mapaPeriodos={mapaPeriodos} />
}

function SaldoTab({ usuario }) {
  const { pagos, cargando: cargandoPagos } = useEmpresaPagos(usuario.id)
  const { movimientos, cargando: cargandoMovs } = useMovimientos(usuario.id)
  if (cargandoPagos || cargandoMovs) return <p style={{ color: 'var(--text-dim)' }}>Cargando...</p>
  return (
    <div className="panel">
      <EstadoCuenta gastos={pagos} movimientos={movimientos} />
      <p className="hint" style={{ marginTop: 12 }}>
        Tus gastos cuentan para el saldo cuando un administrador los aprueba. Los adelantos, reembolsos y devoluciones
        los registra un administrador.
      </p>
    </div>
  )
}

function PersonalTab() {
  const { pagos, cargando: cargandoPagos } = useEmpresaPagos()
  const { usuarios, cargando: cargandoUsuarios } = useUsuariosEmpresa()
  const { movimientos, cargando: cargandoMovs } = useMovimientos()
  if (cargandoPagos || cargandoUsuarios || cargandoMovs) return <p style={{ color: 'var(--text-dim)' }}>Cargando...</p>
  return <PersonalView usuarios={usuarios} pagos={pagos} movimientos={movimientos} />
}

function EmpresaTab() {
  const { usuarios, cargando } = useUsuariosEmpresa()
  if (cargando) return <p style={{ color: 'var(--text-dim)' }}>Cargando...</p>
  return <EmpresaView usuarios={usuarios} />
}

function GraficosTab({ usuario, esAdmin }) {
  const { pagos, cargando: cargandoPagos } = useEmpresaPagos(esAdmin ? null : usuario.id)
  const { usuarios, cargando: cargandoUsuarios } = useUsuariosEmpresa()
  if (cargandoPagos || cargandoUsuarios) return <p style={{ color: 'var(--text-dim)' }}>Cargando...</p>
  return (
    <div className="panel">
      <ChartsView pagos={pagos} usuarios={usuarios} usuario={usuario} esAdmin={esAdmin} />
    </div>
  )
}
