import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { COLORES_TIPO, labelTipo, TIPOS_PAGO } from '../utils/constants'
import { formatMonto, nombreMes, periodoActual } from '../utils/dates'

export default function ChartsView({ pagos, usuarios, usuario, esAdmin }) {
  const periodosDisponibles = useMemo(() => {
    const set = new Set(pagos.map((p) => p.periodo))
    set.add(periodoActual())
    return [...set].sort().reverse()
  }, [pagos])

  const [periodo, setPeriodo] = useState(periodoActual())

  // Un usuario normal solo ve SUS gastos. El admin ve el consolidado de la empresa.
  // Los gastos rechazados no se consideran gasto real de la empresa.
  const pagosBase = (esAdmin ? pagos : pagos.filter((p) => p.usuarioId === usuario.id)).filter(
    (p) => p.estadoRevision !== 'rechazado'
  )
  const pagosDelMes = pagosBase.filter((p) => p.periodo === periodo)

  const totalMes = pagosDelMes.reduce((acc, p) => acc + Number(p.monto || 0), 0)
  const cantidadPagos = pagosDelMes.length

  const porTipo = useMemo(() => {
    return TIPOS_PAGO.map((t) => ({
      tipo: t.label,
      key: t.value,
      monto: pagosDelMes.filter((p) => p.tipo === t.value).reduce((a, p) => a + Number(p.monto || 0), 0),
    })).filter((x) => x.monto > 0)
  }, [pagosDelMes])

  const porUsuario = useMemo(() => {
    if (!esAdmin) return []
    const mapaNombres = Object.fromEntries(usuarios.map((u) => [u.id, u.nombre || u.email]))
    const acumulado = {}
    pagosDelMes.forEach((p) => {
      acumulado[p.usuarioId] = (acumulado[p.usuarioId] || 0) + Number(p.monto || 0)
    })
    return Object.entries(acumulado)
      .map(([usuarioId, monto]) => ({ nombre: mapaNombres[usuarioId] || 'Desconocido', monto }))
      .sort((a, b) => b.monto - a.monto)
  }, [pagosDelMes, usuarios, esAdmin])

  return (
    <div>
      <div className="panel-header">
        <h2>{esAdmin ? 'Gastos de toda la empresa' : 'Mis gastos'}</h2>
        <select className="select-mes" value={periodo} onChange={(e) => setPeriodo(e.target.value)}>
          {periodosDisponibles.map((p) => (
            <option key={p} value={p}>{nombreMes(p)}</option>
          ))}
        </select>
      </div>

      <div className="kpi-row">
        <div className="kpi-card">
          <div className="label">Total {esAdmin ? 'de la empresa' : 'gastado'} en {nombreMes(periodo)}</div>
          <div className="value">{formatMonto(totalMes)}</div>
        </div>
        <div className="kpi-card">
          <div className="label">Cantidad de pagos</div>
          <div className="value">{cantidadPagos}</div>
        </div>
        {esAdmin && (
          <div className="kpi-card">
            <div className="label">Usuarios con gastos este mes</div>
            <div className="value">{porUsuario.length}</div>
          </div>
        )}
      </div>

      {cantidadPagos === 0 ? (
        <div className="empty-state">No hay gastos registrados en {nombreMes(periodo)}.</div>
      ) : (
        <div className="charts-grid">
          <div className="panel" style={{ margin: 0 }}>
            <div className="panel-header"><h2>Gasto por tipo</h2></div>
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={porTipo} dataKey="monto" nameKey="tipo" outerRadius={95} label={(d) => formatMonto(d.monto)}>
                  {porTipo.map((entry) => (
                    <Cell key={entry.key} fill={COLORES_TIPO[entry.key] || '#6366f1'} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => formatMonto(v)} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {esAdmin ? (
            <div className="panel" style={{ margin: 0 }}>
              <div className="panel-header"><h2>Gasto por usuario</h2></div>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={porUsuario} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2a3348" />
                  <XAxis type="number" stroke="#97a1b8" tickFormatter={(v) => `S/${v}`} />
                  <YAxis type="category" dataKey="nombre" stroke="#97a1b8" width={100} />
                  <Tooltip formatter={(v) => formatMonto(v)} contentStyle={{ background: '#161d2e', border: '1px solid #2a3348' }} />
                  <Bar dataKey="monto" fill="#6366f1" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="panel" style={{ margin: 0 }}>
              <div className="panel-header"><h2>Detalle por tipo</h2></div>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={porTipo}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2a3348" />
                  <XAxis dataKey="tipo" stroke="#97a1b8" tick={false} />
                  <YAxis stroke="#97a1b8" tickFormatter={(v) => `S/${v}`} />
                  <Tooltip formatter={(v) => formatMonto(v)} contentStyle={{ background: '#161d2e', border: '1px solid #2a3348' }} />
                  <Bar dataKey="monto" radius={[6, 6, 0, 0]}>
                    {porTipo.map((entry) => (
                      <Cell key={entry.key} fill={COLORES_TIPO[entry.key] || '#6366f1'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}

      {!esAdmin && (
        <p style={{ color: 'var(--text-dim)', fontSize: 12, marginTop: 16 }}>
          Solo puedes ver tus propios gastos aquí. El consolidado de toda la empresa solo lo puede ver un administrador.
        </p>
      )}
    </div>
  )
}
