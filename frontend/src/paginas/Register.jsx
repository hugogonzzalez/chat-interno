import { API_URL } from '../config.js'
import { useState, useEffect, useRef } from 'react'
import { useNavigate, Link } from 'react-router-dom'

function Register() {
  // Datos que escribe el usuario en el formulario
  const [nombre, setNombre] = useState('')
  const [password, setPassword] = useState('')

  // Mensaje de error si el registro falla
  const [error, setError] = useState('')

  // Mensaje de éxito si el registro sale bien
  const [mensaje, setMensaje] = useState('')

  // Referencia al campo de nombre, para poner el cursor ahí al cargar
  const nombreRef = useRef(null)

  // Función para cambiar de página
  const navigate = useNavigate()

  // Al cargar la página, ponemos el cursor en el campo de nombre
  useEffect(() => {
    nombreRef.current.focus()
  }, [])

  // Se ejecuta al pulsar el botón de registrarse
  async function handleSubmit(e) {
    // Evita que la página se recargue al enviar el formulario
    e.preventDefault()
    setError('')
    setMensaje('')

    try {
      // Pedimos al servidor que cree el usuario
      const respuesta = await fetch(`${API_URL}/api/registro`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre, password }),
      })

      const datos = await respuesta.json()

      // Si el servidor responde con error (por ejemplo, nombre repetido), lo mostramos
      if (!respuesta.ok) {
        setError(datos.error)
        return
      }

      // Registro correcto: avisamos y mandamos al login después de un momento
      setMensaje('Usuario registrado. Ahora puedes iniciar sesión.')
      setTimeout(() => navigate('/login'), 1500)
    } catch (err) {
      // Si no hay conexión con el servidor, avisamos
      setError('No se ha podido conectar con el servidor')
    }
  }

  return (
    <main>
      <h1>Registro</h1>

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

        <button type="submit">Registrarse</button>
      </form>

      {/* Mensaje de error, solo si hay alguno */}
      {error && <p>{error}</p>}

      {/* Mensaje de éxito, solo si el registro ha salido bien */}
      {mensaje && <p>{mensaje}</p>}

      <p>
        ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>
      </p>
    </main>
  )
}

export default Register