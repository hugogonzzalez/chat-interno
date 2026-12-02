import { API_URL } from '../config.js'
import { useState, useEffect, useRef } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useSesion } from '../contexto/SesionContext.jsx'

function Login() {
  // Datos que escribe el usuario en el formulario
  const [nombre, setNombre] = useState('')
  const [password, setPassword] = useState('')

  // Mensaje de error que mostramos si el login falla
  const [error, setError] = useState('')

  // Referencia al campo de nombre, para poner el cursor ahí al cargar
  const nombreRef = useRef(null)

  // Función para cambiar de página
  const navigate = useNavigate()

  // Sesión global: la función entrar guarda el token en toda la app
  const { entrar } = useSesion()

  // Al cargar la página, ponemos el cursor en el campo de nombre
  useEffect(() => {
    nombreRef.current.focus()
  }, [])

  // Se ejecuta al pulsar el botón de enviar
  async function handleSubmit(e) {
    // Evita que la página se recargue al enviar el formulario
    e.preventDefault()
    setError('')

    try {
      // Pedimos el login al servidor
      const respuesta = await fetch(`${API_URL}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre, password }),
      })

      const datos = await respuesta.json()

      // Si el servidor responde con error, mostramos su mensaje
      if (!respuesta.ok) {
        setError(datos.error)
        return
      }

      // Login correcto: guardamos la sesión y vamos al chat
      entrar(datos.token, datos.nombre, datos.rol)
      navigate('/')
    } catch (err) {
      // Si no hay conexión con el servidor, avisamos
      setError('No se ha podido conectar con el servidor')
    }
  }

  return (
    <main>
      <h1>Iniciar sesión</h1>

      <form onSubmit={handleSubmit}>
        <input
          ref={nombreRef}
          type="text"
          placeholder="Nombre de usuario"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
        />

        <input
          type="password"
          placeholder="Contraseña"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <button type="submit">Entrar</button>
      </form>

      {/* Mensaje de error, solo si hay alguno */}
      {error && <p>{error}</p>}

      <p>
        ¿No tienes cuenta? <Link to="/registro">Regístrate</Link>
      </p>
    </main>
  )
}

export default Login