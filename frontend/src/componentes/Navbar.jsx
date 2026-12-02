import { useNavigate } from 'react-router-dom'
import { useSesion } from '../contexto/SesionContext.jsx'

function Logo() {
  return (
    <svg className="logo" width="28" height="28" viewBox="0 0 48 48" aria-hidden="true">
      <rect width="48" height="48" rx="12" fill="#16a34a" />
      <path
        d="M12 14h24a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4H23l-8 6v-6h-3a4 4 0 0 1-4-4V18a4 4 0 0 1 4-4z"
        fill="#ffffff"
      />
      <circle cx="19" cy="24" r="2.2" fill="#16a34a" />
      <circle cx="25" cy="24" r="2.2" fill="#16a34a" />
      <circle cx="31" cy="24" r="2.2" fill="#16a34a" />
    </svg>
  )
}

function Navbar() {
  // Sesión global: si hay nombre, mostramos la inicial del usuario a la derecha
  const { nombre, salir } = useSesion()

  // Función para cambiar de página
  const navigate = useNavigate()

  // Cierra la sesión y manda al usuario a la página de login
  function cerrarSesion() {
    salir()
    navigate('/login')
  }

  return (
    <header className="navbar">
      <div className="navbar-marca">
        <Logo />
        <span>ChatInterno</span>
      </div>

      {/* Inicial del usuario en verde, solo si hay sesión iniciada */}
      {nombre && (
        <div className="navbar-avatar" title={nombre}>
          {nombre.charAt(0).toUpperCase()}
        </div>
      )}

      {/* Botón a la derecha de la inicial, solo si hay sesión iniciada */}
      {nombre && (
        <button type="button" className="boton-cerrar-navbar" onClick={cerrarSesion}>
          Cerrar sesión
        </button>
      )}
    </header>
  )
}

export default Navbar
