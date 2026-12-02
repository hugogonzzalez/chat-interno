import { useState } from 'react'

// Formulario para escribir y enviar un mensaje
// onEnviar: función que le pasa Xat y que recibe el texto a enviar
// placeholder: texto de ayuda dentro del campo
function MessageInput({ onEnviar, placeholder = 'Escribe un mensaje...' }) {
  // Texto que está escribiendo el usuario
  const [texto, setTexto] = useState('')

  // Se ejecuta al enviar el formulario
  function handleSubmit(e) {
    // Evita que la página se recargue al enviar
    e.preventDefault()

    // Quitamos los espacios de los extremos y no enviamos nada si queda vacío
    const textoLimpio = texto.trim()
    if (textoLimpio === '') return

    // Pasamos el texto a Xat para que lo envíe por Socket.io
    onEnviar(textoLimpio)

    // Vaciamos el campo para escribir el siguiente mensaje
    setTexto('')
  }

  return (
    <form onSubmit={handleSubmit}>
      <input
        type="text"
        placeholder={placeholder}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
      />
      <button type="submit">Enviar</button>
    </form>
  )
}

export default MessageInput
