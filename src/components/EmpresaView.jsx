import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { actualizarEmpresa, actualizarUsuario, crearUsuario } from '../hooks/useEmpresa'
import { limpiarRuc, validarRuc } from '../utils/ruc'
import { esUrlValida } from '../utils/comprobantes'

// Configuración de la empresa y gestión de usuarios (solo admins).
export default function EmpresaView({ usuarios }) {
  return (
    <div>
      <DatosEmpresa />
      <GestionUsuarios usuarios={usuarios} />
    </div>
  )
}

function DatosEmpresa() {
  const { empresa, empresaId } = useAuth()
  const [nombre, setNombre] = useState(empresa?.nombre || '')
  const [ruc, setRuc] = useState(empresa?.ruc || '')
  const [driveUrl, setDriveUrl] = useState(empresa?.driveUrl || '')
  const [mensaje, setMensaje] = useState(null)
  const [guardando, setGuardando] = useState(false)

  const guardar = async (e) => {
    e.preventDefault()
    setMensaje(null)
    if (!nombre.trim()) return setMensaje({ error: true, texto: 'El nombre es obligatorio.' })
    const rucLimpio = limpiarRuc(ruc)
    if (rucLimpio) {
      const v = validarRuc(rucLimpio)
      if (!v.valido) return setMensaje({ error: true, texto: v.motivo })
    }
    if (driveUrl.trim() && !esUrlValida(driveUrl.trim())) {
      return setMensaje({ error: true, texto: 'El enlace de la carpeta no es válido.' })
    }
    setGuardando(true)
    try {
      await actualizarEmpresa(empresaId, { nombre, ruc: rucLimpio, driveUrl: driveUrl.trim() })
      setMensaje({ error: false, texto: 'Datos de la empresa guardados.' })
    } catch (err) {
      setMensaje({ error: true, texto: err.message })
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form className="panel" onSubmit={guardar}>
      <div className="panel-header"><h2>Datos de la empresa</h2></div>
      {mensaje && <div className={mensaje.error ? 'error-msg' : 'info-msg'}>{mensaje.texto}</div>}
      <div className="form-row-2">
        <div className="field">
          <label>Nombre / razón social</label>
          <input type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} />
        </div>
        <div className="field">
          <label>RUC de la empresa</label>
          <input type="text" inputMode="numeric" maxLength={11} value={ruc} onChange={(e) => setRuc(limpiarRuc(e.target.value))} />
          <small className="hint">Es el RUC al que los trabajadores deben pedir que se emitan las facturas.</small>
        </div>
      </div>
      <div className="field">
        <label>Carpeta compartida de comprobantes (Google Drive, OneDrive, etc.) — opcional</label>
        <input type="url" placeholder="https://drive.google.com/drive/folders/..." value={driveUrl} onChange={(e) => setDriveUrl(e.target.value)} />
        <small className="hint">
          Se muestra a los trabajadores al registrar un gasto, para que suban ahí la foto y peguen el enlace. Si la
          subida directa (Firebase Storage) está habilitada, este campo es solo una alternativa.
        </small>
      </div>
      <button type="submit" className="btn btn-primary" disabled={guardando}>{guardando ? 'Guardando...' : 'Guardar'}</button>
    </form>
  )
}

function GestionUsuarios({ usuarios }) {
  const { usuario: yo, empresaId } = useAuth()
  const [editando, setEditando] = useState(null) // null | 'nuevo' | usuario

  const adminsActivos = usuarios.filter((u) => u.rol === 'admin' && u.activo !== false)
  const ordenados = [...usuarios].sort((a, b) => {
    if ((a.activo === false) !== (b.activo === false)) return a.activo === false ? 1 : -1
    return (a.nombre || a.email).localeCompare(b.nombre || b.email)
  })

  return (
    <div className="panel">
      <div className="panel-header">
        <h2>Usuarios de la empresa</h2>
        <button className="btn btn-primary" onClick={() => setEditando('nuevo')}>+ Nuevo usuario</button>
      </div>
      <div className="tabla-scroll">
        <table className="tabla-usuarios">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Correo</th>
              <th>Rol</th>
              <th>Estado</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {ordenados.map((u) => (
              <tr key={u.id} className={u.activo === false ? 'fila-inactiva' : ''}>
                <td>{u.nombre || '—'}{u.id === yo.id && <span className="sub-celda"> (tú)</span>}</td>
                <td>{u.email}</td>
                <td>{u.rol === 'admin' ? 'Administrador' : 'Usuario'}</td>
                <td>{u.activo === false ? 'Inactivo' : 'Activo'}</td>
                <td><button className="btn btn-small" onClick={() => setEditando(u)}>Editar</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="hint" style={{ marginTop: 12 }}>
        Los administradores revisan gastos, desbloquean meses y registran adelantos, reembolsos y devoluciones. Puede
        haber varios. Un usuario inactivo ya no puede ingresar, pero su historial se conserva.
      </p>

      {editando && (
        <UsuarioForm
          inicial={editando === 'nuevo' ? null : editando}
          esUltimoAdmin={editando !== 'nuevo' && editando.rol === 'admin' && editando.activo !== false && adminsActivos.length <= 1}
          esYo={editando !== 'nuevo' && editando.id === yo.id}
          onGuardar={async (datos) => {
            if (editando === 'nuevo') await crearUsuario(empresaId, datos)
            else await actualizarUsuario(editando.id, datos)
            setEditando(null)
          }}
          onCerrar={() => setEditando(null)}
        />
      )}
    </div>
  )
}

function UsuarioForm({ inicial, esUltimoAdmin, esYo, onGuardar, onCerrar }) {
  const esNuevo = !inicial
  const [nombre, setNombre] = useState(inicial?.nombre || '')
  const [email, setEmail] = useState(inicial?.email || '')
  const [password, setPassword] = useState('')
  const [rol, setRol] = useState(inicial?.rol || 'user')
  const [activo, setActivo] = useState(inicial ? inicial.activo !== false : true)
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!nombre.trim()) return setError('El nombre es obligatorio.')
    if (!/\S+@\S+\.\S+/.test(email)) return setError('Ingresa un correo válido.')
    if (esNuevo && password.length < 6) return setError('La contraseña debe tener al menos 6 caracteres.')
    if (!esNuevo && password && password.length < 6) return setError('La nueva contraseña debe tener al menos 6 caracteres.')
    if (esUltimoAdmin && (rol !== 'admin' || !activo)) {
      return setError('La empresa debe tener al menos un administrador activo. Nombra a otro admin primero.')
    }
    if (esYo && !activo) return setError('No puedes desactivar tu propio usuario.')
    setGuardando(true)
    try {
      await onGuardar({ nombre, email, password, rol, activo })
    } catch (err) {
      setError(err.message || 'No se pudo guardar.')
      setGuardando(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onCerrar}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <h2>{esNuevo ? 'Nuevo usuario' : 'Editar usuario'}</h2>
        {error && <div className="error-msg">{error}</div>}
        <form onSubmit={onSubmit}>
          <div className="field">
            <label>Nombre completo</label>
            <input type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} autoFocus />
          </div>
          <div className="field">
            <label>Correo (con este ingresa)</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="field">
            <label>{esNuevo ? 'Contraseña inicial' : 'Nueva contraseña (déjalo vacío para no cambiarla)'}</label>
            <input type="text" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
          </div>
          <div className="form-row-2">
            <div className="field">
              <label>Rol</label>
              <select value={rol} onChange={(e) => setRol(e.target.value)}>
                <option value="user">Usuario (trabajador)</option>
                <option value="admin">Administrador</option>
              </select>
            </div>
            {!esNuevo && (
              <div className="field">
                <label>Estado</label>
                <select value={activo ? 'si' : 'no'} onChange={(e) => setActivo(e.target.value === 'si')}>
                  <option value="si">Activo</option>
                  <option value="no">Inactivo (no puede ingresar)</option>
                </select>
              </div>
            )}
          </div>
          <div className="modal-actions">
            <button type="button" className="btn" onClick={onCerrar}>Cancelar</button>
            <button type="submit" className="btn btn-primary" disabled={guardando}>{guardando ? 'Guardando...' : 'Guardar'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}
