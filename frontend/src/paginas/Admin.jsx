import { API_URL } from '../config.js'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSesion } from '../contexto/SesionContext.jsx'

// Panel de administración: totales y actividad de cada usuario
function Admin() {
  // Token de la sesión, necesario para pedir el resumen al servidor
  const { token } = useSesion()

  // Función para volver al chat
  const navigate = useNavigate()

  // Datos del resumen y posible error
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState('')

  // Al abrir el panel, pedimos el resumen al servidor
  useEffect(() => {
    fetch(`${API_URL}/api/admin/resumen`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (respuesta) => {
        const resultado = await respuesta.json()
        if (!respuesta.ok) throw new Error(resultado.error)
        return resultado
      })
      .then((resultado) => setDatos(resultado))
      .catch((err) => setError(err.message))
  }, [token])

  return (
    <main>
      <h1>Panel de administración</h1>

      <button type="button" onClick={() => navigate('/')}>
        Volver al chat
      </button>

      {error && <p>{error}</p>}

      {datos && (
        <>
          <div className="tarjetas">
            <div className="tarjeta">
              <span>Usuarios</span>
              <strong>{datos.usuarios.length}</strong>
            </div>
            <div className="tarjeta">
              <span>Conectados ahora</span>
              <strong>{datos.conectados}</strong>
            </div>
            <div className="tarjeta">
              <span>Mensajes totales</span>
              <strong>{datos.totalMensajes}</strong>
            </div>
            <div className="tarjeta">
              <span>Mensajes privados</span>
              <strong>{datos.totalPrivados}</strong>
            </div>
          </div>

          <table className="tabla-admin">
            <thead>
              <tr>
                <th>Usuario</th>
                <th>Rol</th>
                <th>Estado</th>
                <th>Mensajes</th>
                <th>Privados</th>
              </tr>
            </thead>
            <tbody>
              {datos.usuarios.map((usuario) => (
                <tr key={usuario.nombre}>
                  <td>{usuario.nombre}</td>
                  <td className={usuario.rol === 'admin' ? 'rol-admin' : ''}>{usuario.rol}</td>
                  <td>{usuario.conectado ? 'Conectado' : 'Desconectado'}</td>
                  <td>{usuario.mensajes}</td>
                  <td>{usuario.privados}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </main>
  )
}

export default Admin
