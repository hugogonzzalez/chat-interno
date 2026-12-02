// Script para dar el rol de administrador a un usuario.
// Uso (desde la carpeta backend): node scripts/hacerAdmin.js hugo
import 'dotenv/config'
import mongoose from 'mongoose'
import Usuario from '../models/usuarios.js'

// El nombre llega como argumento al ejecutar el script
const nombre = process.argv[2]

if (!nombre) {
  console.log('Uso: node scripts/hacerAdmin.js <nombre>')
  process.exit(1)
}

// Conectamos con MongoDB, cambiamos el rol y cerramos la conexión
await mongoose.connect(process.env.MONGO_URI)
const resultado = await Usuario.updateOne({ nombre }, { rol: 'admin' })

console.log(
  resultado.matchedCount ? `${nombre} ahora es administrador` : `No existe el usuario ${nombre}`
)

await mongoose.disconnect()
