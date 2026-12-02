import { useEffect, useRef } from 'react'

// Convierte la fecha del mensaje en hora, por ejemplo 09:14
function formatearHora(fecha) {
  return new Date(fecha).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
}

// Muestra la lista de mensajes y baja hasta el último cuando llega uno nuevo
// mensajes: la lista de mensajes que le pasa Xat
// yo: tu nombre, para saber qué mensajes son tuyos (se colocan a la derecha)
function MessageList({ mensajes, yo }) {
  // Referencia a un elemento vacío que está al final de la lista
  const finRef = useRef(null)

  // Cada vez que cambia la lista, bajamos hasta el final
  useEffect(() => {
    finRef.current.scrollIntoView({ behavior: 'smooth' })
  }, [mensajes])

  return (
    <div className="lista-mensajes">
      {mensajes.map((mensaje) => {
        // Si el autor eres tú, el mensaje va a la derecha
        const propio = mensaje.autor === yo

        return (
          <div key={mensaje._id} className={propio ? 'mensaje propio' : 'mensaje'}>
            {/* El nombre solo aparece en los mensajes de otras personas */}
            {!propio && <span className="mensaje-autor">{mensaje.autor}</span>}

            <div className="burbuja">{mensaje.texto}</div>

            <div className="mensaje-pie">
              <span>{formatearHora(mensaje.fecha)}</span>

              {/* Estado de visto: solo en mensajes privados que has enviado */}
              {mensaje.destinatario && propio && (
                <span className={mensaje.visto ? 'visto' : ''}>
                  {mensaje.visto ? ' · Visto' : ' · No visto'}
                </span>
              )}
            </div>
          </div>
        )
      })}

      {/* Elemento vacío al final: sirve de punto al que bajar */}
      <div ref={finRef} />
    </div>
  )
}

export default MessageList
