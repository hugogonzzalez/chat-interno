// Carga las variables del archivo .env (tiene que ir antes de usar process.env)
import 'dotenv/config'

// Librerías del servidor
import express from 'express'
import cors from 'cors'
import mongoose from 'mongoose'
import jwt from 'jsonwebtoken'

// Herramientas para crear el servidor HTTP y el de Socket.io
import { createServer } from 'http'
import { Server } from 'socket.io'

// Rutas de registro y login
import authRouter from './routes/auth.js'

// Rutas del historial de mensajes
import mensajesRouter from './routes/mensajes.js'

// Rutas del panel de administración
import { crearAdminRouter } from './routes/admin.js'

// Modelo de mensajes para guardarlos en MongoDB
import Mensaje from './models/mensajes.js'

// Creamos la aplicación de Express
const app = express()

// Permite que la web de React (puerto 5173) hable con este servidor
app.use(cors())

// Permite que el servidor entienda los datos que llegan en formato JSON
app.use(express.json())

// Todas las rutas de auth.js empiezan por /api: /api/registro y /api/login
app.use('/api', authRouter)

// Ruta del historial: /api/mensajes
app.use('/api', mensajesRouter)

// Ruta de prueba: si abres http://localhost:3000 debería aparecer este texto
app.get('/', (req, res) => {
  res.send('Servidor funcionando')
})

// Servidor HTTP que envuelve a Express. Socket.io necesita este servidor
const servidorHttp = createServer(app)

// Servidor de Socket.io para los mensajes en tiempo real
const io = new Server(servidorHttp, {
  cors: {
    // Solo la web de React puede conectarse por Socket.io
    origin: 'http://localhost:5173',
  },
})

// Usuarios conectados ahora mismo: clave = id de la conexión, valor = nombre
const usuariosConectados = new Map()

// Ruta del panel de administración: /api/admin/resumen
app.use(
  '/api/admin',
  crearAdminRouter(() => [...new Set(usuariosConectados.values())])
)

// Envía a todos la lista de nombres conectados, sin repetir
function enviarListaUsuarios() {
  const nombres = [...new Set(usuariosConectados.values())]
  io.emit('usuarios:lista', nombres)
}

// Devuelve los ids de todas las conexiones abiertas de una persona
// (si tiene la web abierta en dos pestañas, son dos conexiones)
function idsDeUsuario(nombre) {
  const ids = []
  for (const [id, nombreConectado] of usuariosConectados) {
    if (nombreConectado === nombre) ids.push(id)
  }
  return ids
}

// Marca como vistos los mensajes privados que 'con' nos ha enviado y avisa a 'con'
async function marcarVistos(yo, con) {
  const resultado = await Mensaje.updateMany(
    { autor: con, destinatario: yo, visto: false },
    { visto: true }
  )

  // Si había mensajes nuevos vistos, avisamos a la otra persona
  if (resultado.modifiedCount > 0) {
    idsDeUsuario(con).forEach((id) => io.to(id).emit('privado:visto', { por: yo }))
  }
}

// Envía a una persona cuántos mensajes privados no ha leído de cada usuario
async function enviarNoLeidos(socket) {
  const grupos = await Mensaje.aggregate([
    { $match: { destinatario: socket.data.nombre, visto: false } },
    { $group: { _id: '$autor', total: { $sum: 1 } } },
  ])

  // Convertimos el resultado en un objeto: { nombreAutor: cantidad }
  const conteo = {}
  grupos.forEach((grupo) => {
    conteo[grupo._id] = grupo.total
  })

  socket.emit('privado:noleidos', conteo)
}

// Se ejecuta antes de aceptar cada conexión: comprueba el token del usuario
io.use((socket, next) => {
  try {
    // El token llega desde la web en el campo auth
    const token = socket.handshake.auth.token

    // Verificamos que el token es válido y sacamos los datos del usuario
    const datos = jwt.verify(token, process.env.JWT_SECRET)

    // Guardamos el nombre en el socket para saber quién envía cada mensaje
    socket.data.nombre = datos.nombre

    // Token correcto: dejamos entrar al usuario
    next()
  } catch (error) {
    // Token falso o caducado: rechazamos la conexión
    next(new Error('No autorizado'))
  }
})

// Se ejecuta cada vez que un usuario se conecta al chat
io.on('connection', (socket) => {
  console.log('Usuario conectado:', socket.data.nombre)

  // Añadimos al usuario a la lista de conectados y la enviamos a todos
  usuariosConectados.set(socket.id, socket.data.nombre)
  enviarListaUsuarios()

  // Le enviamos los mensajes privados que aún no ha leído
  enviarNoLeidos(socket).catch((error) => console.log('Error al contar no leídos:', error.message))

  // Recibe un mensaje de la web: { texto, destinatario }
  // Si destinatario está vacío, es público; si no, es privado
  socket.on('mensaje:enviar', async (datos) => {
    const texto = typeof datos?.texto === 'string' ? datos.texto.trim() : ''
    const destinatario = typeof datos?.destinatario === 'string' ? datos.destinatario : null

    // No guardamos mensajes vacíos
    if (texto === '') return

    // Guardamos el mensaje con el nombre de quien lo envía
    const mensaje = await Mensaje.create({
      texto,
      autor: socket.data.nombre,
      destinatario,
    })

    if (destinatario) {
      // Privado: solo lo reciben quien lo envía y las conexiones de la persona destinataria
      const destinos = new Set([socket.id, ...idsDeUsuario(destinatario)])
      destinos.forEach((id) => io.to(id).emit('mensaje:nuevo', mensaje))
    } else {
      // Público: lo recibe todo el mundo
      io.emit('mensaje:nuevo', mensaje)
    }
  })

  // Devuelve el historial de la conversación privada con otra persona
  socket.on('privado:historial', async (con) => {
    try {
      const yo = socket.data.nombre

      // Al abrir la conversación, los mensajes de la otra persona pasan a vistos
      await marcarVistos(yo, con)

      // Mensajes entre las dos personas, en los dos sentidos
      const mensajes = await Mensaje.find({
        $or: [
          { autor: yo, destinatario: con },
          { autor: con, destinatario: yo },
        ],
      })
        .sort({ fecha: -1 })
        .limit(50)

      // Los damos la vuelta para que salgan del más antiguo al más nuevo
      socket.emit('privado:historial', { con, mensajes: mensajes.reverse() })
    } catch (error) {
      console.log('Error al cargar el historial privado:', error.message)
    }
  })

  // Marca como vistos los mensajes nuevos de una persona cuya conversación tenemos abierta
  socket.on('privado:marcar-visto', (con) => {
    if (typeof con !== 'string') return
    marcarVistos(socket.data.nombre, con).catch((error) =>
      console.log('Error al marcar como visto:', error.message)
    )
  })

  // Se ejecuta cuando el usuario se desconecta
  socket.on('disconnect', () => {
    console.log('Usuario desconectado:', socket.data.nombre)

    // Quitamos al usuario de la lista y la enviamos de nuevo a todos
    usuariosConectados.delete(socket.id)
    enviarListaUsuarios()
  })
})

// Conecta con MongoDB usando la dirección del archivo .env
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB conectado'))
  .catch((error) => console.log('Error al conectar con MongoDB:', error.message))

// Arranca el servidor HTTP y Socket.io en el puerto del archivo .env
servidorHttp.listen(process.env.PORT, () => {
  console.log(`Servidor escuchando en el puerto ${process.env.PORT}`)
})
