import { createContext, useContext, useEffect, useReducer } from 'react'

// La "caja" donde guardaremos la sesión del usuario
const SesionContext = createContext(null)

// Estado inicial: si ya había una sesión guardada, la recuperamos
const estadoInicial = {
  token: localStorage.getItem('token'),
  nombre: localStorage.getItem('nombre'),
  rol: localStorage.getItem('rol'),
}

// Decide cómo cambia el estado según la acción que llegue
function reducer(estado, accion) {
  switch (accion.type) {
    case 'ENTRAR':
      // Guardamos el token, el nombre y el rol que nos ha devuelto el servidor
      return { token: accion.token, nombre: accion.nombre, rol: accion.rol }

    case 'SALIR':
      // Borramos la sesión
      return { token: null, nombre: null, rol: null }

    default:
      // Si la acción no es ninguna de estas, dejamos el estado igual
      return estado
  }
}

// Componente que envuelve la app y da la sesión a todas las páginas
export function SesionProvider({ children }) {
  const [estado, dispatch] = useReducer(reducer, estadoInicial)

  // Cada vez que cambia la sesión, la guardamos o la borramos de localStorage
  useEffect(() => {
    if (estado.token) {
      localStorage.setItem('token', estado.token)
      localStorage.setItem('nombre', estado.nombre)
      localStorage.setItem('rol', estado.rol || 'usuario')
    } else {
      localStorage.removeItem('token')
      localStorage.removeItem('nombre')
      localStorage.removeItem('rol')
    }
  }, [estado])

  // Funciones que usarán las páginas para entrar y salir
  function entrar(token, nombre, rol) {
    dispatch({ type: 'ENTRAR', token, nombre, rol })
  }

  function salir() {
    dispatch({ type: 'SALIR' })
  }

  return (
    <SesionContext.Provider
      value={{ token: estado.token, nombre: estado.nombre, rol: estado.rol, entrar, salir }}
    >
      {children}
    </SesionContext.Provider>
  )
}

// Hook para leer la sesión desde cualquier componente
export function useSesion() {
  return useContext(SesionContext)
}
