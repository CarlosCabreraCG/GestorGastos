import { useMemo, useState } from 'react'
import PaymentItem from './PaymentItem'
import { formatMonto } from '../utils/dates'
import { esPeriodoEditable } from '../hooks/usePeriodos'

export default function PaymentList({
  pagos,
  fechaSeleccionada,
  anio,
  mesIndex0,
  mapaPeriodos,
  usuario,
  usuariosPorId,
  mostrarUsuario,
  onEditar,
  onEliminar,
}) {
  const [filtro, setFiltro] = useState('dia') // 'dia' | 'mes' | 'anio'

  const periodo = `${anio}-${String(mesIndex0 + 1).padStart(2, '0')}`

  const pagosFiltrados = useMemo(() => {
    let lista = pagos
    if (filtro === 'dia') {
      lista = pagos.filter((p) => p.fecha === fechaSeleccionada)
    } else if (filtro === 'mes') {
      lista = pagos.filter((p) => p.fecha.startsWith(periodo))
    } else {
      lista = pagos.filter((p) => p.fecha.startsWith(String(anio)))
    }
    return [...lista].sort((a, b) => (a.fecha < b.fecha ? 1 : -1))
  }, [pagos, filtro, fechaSeleccionada, periodo, anio])

  const total = pagosFiltrados.reduce((acc, p) => acc + Number(p.monto || 0), 0)

  return (
    <div>
      <div className="panel-header">
        <h2>Pagos</h2>
        <div className="filtros">
          <button className={filtro === 'dia' ? 'active' : ''} onClick={() => setFiltro('dia')}>Día</button>
          <button className={filtro === 'mes' ? 'active' : ''} onClick={() => setFiltro('mes')}>Mes</button>
          <button className={filtro === 'anio' ? 'active' : ''} onClick={() => setFiltro('anio')}>Año</button>
        </div>
      </div>

      {pagosFiltrados.length === 0 ? (
        <div className="empty-state">No hay pagos registrados para este {filtro === 'dia' ? 'día' : filtro === 'mes' ? 'mes' : 'año'}.</div>
      ) : (
        <div className="lista-pagos">
          {pagosFiltrados.map((p) => {
            const esDueño = p.usuarioId === usuario.id
            const editablePeriodo = esPeriodoEditable(p.periodo, mapaPeriodos, p.usuarioId)
            const puedeEditar = editablePeriodo && (esDueño || usuario.rol === 'admin')
            return (
              <PaymentItem
                key={p.id}
                pago={p}
                puedeEditar={puedeEditar}
                onEditar={onEditar}
                onEliminar={onEliminar}
                mostrarUsuario={mostrarUsuario}
                nombreUsuario={usuariosPorId?.[p.usuarioId]?.nombre}
              />
            )
          })}
        </div>
      )}

      <div className="total-lista">
        Total: <strong>{formatMonto(total)}</strong>
      </div>
    </div>
  )
}
