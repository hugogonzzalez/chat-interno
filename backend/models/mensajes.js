// Importamos mongoose para definir cómo es un mensaje en MongoDB
import mongoose from 'mongoose'

// Estructura de un mensaje: qué datos guardamos de cada uno
const mensajeSchema = new mongoose.Schema({
  // Texto del mensaje: obligatorio
  texto: { type: String, required: true },

  // Nombre de quien envía el mensaje: obligatorio
  autor: { type: String, required: true },

  // Nombre de la persona destinataria si es privado. Si es público, queda vacío (null)
  destinatario: { type: String, default: null },

  // Si un mensaje privado ya lo ha visto la persona destinataria
  visto: { type: Boolean, default: false },

  // Fecha de envío: se rellena sola con la fecha y hora actual
  fecha: { type: Date, default: Date.now },
})

// Exportamos el modelo para poder guardar y leer mensajes desde otros archivos
export default mongoose.model('Mensaje', mensajeSchema)
