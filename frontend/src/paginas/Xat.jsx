import { API_URL } from '../config.js'
import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { io } from 'socket.io-client'
import { useSesion } from '../contexto/SesionContext.jsx'
import MessageInput from '../componentes/MessageInput.jsx'
import MessageList from '../componentes/MessageList.jsx'
import Users from '../componentes/Users.jsx'

// Decide cómo cambia la lista de mensajes según la acción que llegue
function reducerMensajes(mensajes, accion) {
  switch (accion.type) {
    case 'CARGAR':
      // Reemplazamos la lista por el historial que llega del servidor
      return accion.mensajes

    case 'AÑADIR':
      // Devolvemos una lista nueva con el mensaje al final
      return [...mensajes, accion.mensaje]

    case 'AÑADIR_HISTORIAL': {
      // Añadimos solo los mensajes que todavía no están en la lista, para no repetirlos
      const nuevos = accion.mensajes.filter(
        (mensaje) => !mensajes.some((existente) => existente._id === mensaje._id)
      )

      // Ordenamos todo por fecha para que salgan en orden
      return [...mensajes, ...nuevos].sort((a, b) => new Date(a.fecha) - new Date(b.fecha))
    }

    case 'VISTO_POR':
      // La otra persona ha visto nuestros mensajes privados: los marcamos como vistos
      return mensajes.map((mensaje) =>
        mensaje.autor === accion.yo && mensaje.destinatario === accion.por && !mensaje.visto
          ? { ...mensaje, visto: true }
          : mensaje
      )

    default:
      return mensajes
  }
}

function Xat() {
  // Sesión global: nombre, rol y token
  const { nombre, rol, token } = useSesion()

  // Función para cambiar de página
  const navigate = useNavigate()

  // Lista de mensajes del chat (públicos y privados). Empieza vacía
  const [mensajes, dispatch] = useReducer(reducerMensajes, [])

  // Lista de usuarios conectados. Empieza vacía
  const [usuarios, setUsuarios] = useState([])

  // Con quién estamos chateando en privado. null = chat general
  const [conCon, setConCon] = useState(null)

  // Mensajes privados no leídos de cada persona: { nombre: cantidad }
  const [noLeidos, setNoLeidos] = useState({})

  // Guarda la conexión con el servidor. Cambiarla no vuelve a dibujar la página
  const socketRef = useRef(null)

  // Copia de 'conCon' para usarla dentro de la conexión de Socket.io
  const conConRef = useRef(null)

  // Mantenemos la copia al día cada vez que cambia la conversación
  useEffect(() => {
    conConRef.current = conCon
  }, [conCon])

  // Al entrar en el chat, pedimos el historial de mensajes públicos
  useEffect(() => {
    fetch(`${API_URL}/api/mensajes`)
      .then((respuesta) => respuesta.json())
      .then((datos) => {
        // Guardamos el historial en la lista de mensajes
        dispatch({ type: 'CARGAR', mensajes: datos })
      })
      .catch(() => {
        console.log('No se ha podido cargar el historial')
      })
  }, [])

  // Abre la conexión con el servidor al entrar en el chat
  useEffect(() => {
    // Creamos la conexión y le enviamos el token para identificar al usuario
    const socket = io(API_URL, {
      auth: { token },
    })

    // Guardamos la conexión para poder usarla al enviar mensajes
    socketRef.current = socket

    // Se ejecuta cuando la conexión con el servidor se ha establecido
    socket.on('connect', () => {
      console.log('Conectado al chat')
    })

    // Se ejecuta cada vez que llega un mensaje nuevo desde el servidor
    socket.on('mensaje:nuevo', (mensaje) => {
      dispatch({ type: 'AÑADIR', mensaje })

      // Solo nos interesan los privados que nos envían a nosotros
      const esPrivadoParaMi = mensaje.destinatario === nombre && mensaje.autor !== nombre
      if (!esPrivadoParaMi) return

      if (conConRef.current === mensaje.autor) {
        // Tenemos abierta esa conversación: lo marcamos como visto enseguida
        socket.emit('privado:marcar-visto', mensaje.autor)
      } else {
        // Si no, sumamos uno a los no leídos de esa persona
        setNoLeidos((actual) => ({
          ...actual,
          [mensaje.autor]: (actual[mensaje.autor] || 0) + 1,
        }))
      }
    })

    // Se ejecuta cuando llega el historial de una conversación privada
    socket.on('privado:historial', ({ mensajes: historial }) => {
      dispatch({ type: 'AÑADIR_HISTORIAL', mensajes: historial })
    })

    // Se ejecuta cuando la otra persona ha visto nuestros mensajes privados
    socket.on('privado:visto', ({ por }) => {
      dispatch({ type: 'VISTO_POR', por, yo: nombre })
    })

    // Se ejecuta al conectarnos: cuántos mensajes privados no hemos leído
    socket.on('privado:noleidos', (conteo) => {
      setNoLeidos(conteo)
    })

    // Se ejecuta cada vez que el servidor envía la lista de conectados
    socket.on('usuarios:lista', (lista) => {
      // Reemplazamos la lista anterior por la nueva
      setUsuarios(lista)
    })

    // Al salir de la página, cerramos la conexión
    return () => {
      socket.disconnect()
    }
  }, [token, nombre])

  // Solo mostramos los mensajes de la conversación que estamos viendo
  const mensajesVisibles = useMemo(() => {
    // Chat general: los mensajes que no tienen destinatario
    if (conCon === null) {
      return mensajes.filter((mensaje) => !mensaje.destinatario)
    }

    // Chat privado: los mensajes entre tú y la otra persona, en los dos sentidos
    return mensajes.filter(
      (mensaje) =>
        (mensaje.autor === nombre && mensaje.destinatario === conCon) ||
        (mensaje.autor === conCon && mensaje.destinatario === nombre)
    )
  }, [mensajes, conCon, nombre])

  // Al elegir a alguien de la lista, abrimos el chat privado y pedimos su historial
  function seleccionarUsuario(otra) {
    setConCon(otra)

    // Al abrir la conversación, sus mensajes dejan de contar como no leídos
    setNoLeidos((actual) => ({ ...actual, [otra]: 0 }))

    socketRef.current.emit('privado:historial', otra)
  }

  // Vuelve al chat general
  function volverAlGeneral() {
    setConCon(null)
  }

  // Envía el texto al servidor: con destinatario si es privado, sin él si es general
  function enviarMensaje(texto) {
    socketRef.current.emit('mensaje:enviar', { texto, destinatario: conCon })
  }

  // Abre el panel de administración
  function irAlPanel() {
    navigate('/admin')
  }

  // Número de personas conectadas (incluida tú)
  const numeroConectados = usuarios.length

  return (
    <div className="app-chat">
      {/* Columna izquierda: tú, canal general, mensajes directos y acciones */}
      <aside className="barra-lateral">
        <div className="barra-yo">
          <div className="avatar">
            {nombre.charAt(0).toUpperCase()}
            <span className="punto" />
          </div>
          <div>
            <strong>{nombre}</strong>
            <span>En línea</span>
          </div>
        </div>

        <p className="etiqueta">Canales</p>
        <button
          type="button"
          className={conCon === null ? 'canal activo' : 'canal'}
          onClick={volverAlGeneral}
        >
          <span className="canal-icono">#</span>
          <span>General</span>
          <span className="canal-info">{numeroConectados} en línea</span>
        </button>

        <p className="etiqueta">Mensajes directos</p>
        <Users
          usuarios={usuarios}
          yo={nombre}
          seleccionado={conCon}
          noLeidos={noLeidos}
          onSeleccionar={seleccionarUsuario}
        />

        <div className="barra-pie">
          {/* Solo los administradores ven este botón */}
          {rol === 'admin' && (
            <button type="button" className="boton-secundario" onClick={irAlPanel}>
              Panel de administración
            </button>
          )}
        </div>
      </aside>

      {/* Columna central: cabecera, mensajes y escritura */}
      <section className="area-chat">
        <header className="cabecera-chat">
          <div>
            <h1>{conCon === null ? '# General' : conCon}</h1>
            <p>
              {conCon === null
                ? `Canal de toda la empresa · ${numeroConectados} en línea`
                : 'Mensaje privado'}
            </p>
          </div>
        </header>

        <MessageList mensajes={mensajesVisibles} yo={nombre} />

        <MessageInput
          onEnviar={enviarMensaje}
          placeholder={
            conCon === null ? 'Escribe un mensaje en #general' : `Escribe a ${conCon}`
          }
        />
      </section>
    </div>
  )
}

export default Xat
