// Importamos mongoose, la herramienta que conecta el código con MongoDB
import mongoose from 'mongoose'

// Estructura de un usuario: qué datos guardamos y cómo son
const usuarioSchema = new mongoose.Schema({
  // Nombre de usuario: texto obligatorio y que no se puede repetir
  nombre: { type: String, required: true, unique: true },

  // Contraseña: texto obligatorio. Se guarda cifrada
  password: { type: String, required: true },

  // Rol: 'usuario' por defecto. Los 'admin' pueden ver el panel de administración
  rol: { type: String, enum: ['usuario', 'admin'], default: 'usuario' },
})

// Exportamos el modelo para poder crear y buscar usuarios desde otros archivos
export default mongoose.model('Usuario', usuarioSchema)
