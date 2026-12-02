// Router sirve para agrupar rutas relacionadas en un archivo aparte
import { Router } from 'express'
import jwt from 'jsonwebtoken'
import Usuario from '../models/usuarios.js'
import Mensaje from '../models/mensajes.js'

// Creamos las rutas de administración.
// obtenerConectados: función que nos da los nombres conectados ahora mismo (la pasa index.js)
export function crearAdminRouter(obtenerConectados) {
  const router = Router()

  // Middleware: comprueba que quien llama tiene sesión y es administrador
  async function soloAdmin(req, res, next) {
    try {
      // El token llega en la cabecera Authorization: "Bearer <token>"
      const cabecera = req.headers.authorization || ''
      const token = cabecera.startsWith('Bearer ') ? cabecera.slice(7) : ''

      // Comprobamos que el token es válido
      const datos = jwt.verify(token, process.env.JWT_SECRET)

      // Miramos el rol en la base de datos, no en el token, por si ha cambiado
      const usuario = await Usuario.findById(datos.id)
      if (!usuario || usuario.rol !== 'admin') {
        return res.status(403).json({ error: 'Solo los administradores pueden ver este panel' })
      }

      // Es admin: dejamos pasar a la ruta
      next()
    } catch (error) {
      res.status(401).json({ error: 'Sesión no válida' })
    }
  }

  // RESUMEN: totales y actividad de cada usuario
  router.get('/resumen', soloAdmin, async (req, res) => {
    try {
      // Todos los usuarios, ordenados por nombre
      const usuarios = await Usuario.find({}, 'nombre rol').sort({ nombre: 1 })

      // Cuenta cuántos mensajes (y cuántos privados) ha enviado cada persona
      const porAutor = await Mensaje.aggregate([
        {
          $group: {
            _id: '$autor',
            total: { $sum: 1 },
            privados: { $sum: { $cond: [{ $ne: ['$destinatario', null] }, 1, 0] } },
          },
        },
      ])

      const conectados = obtenerConectados()
      const totalMensajes = await Mensaje.countDocuments()
      const totalPrivados = await Mensaje.countDocuments({ destinatario: { $ne: null } })

      // Unimos la información de cada usuario con su actividad
      const lista = usuarios.map((usuario) => {
        const actividad = porAutor.find((p) => p._id === usuario.nombre)
        return {
          nombre: usuario.nombre,
          rol: usuario.rol,
          conectado: conectados.includes(usuario.nombre),
          mensajes: actividad ? actividad.total : 0,
          privados: actividad ? actividad.privados : 0,
        }
      })

      res.json({
        totalMensajes,
        totalPrivados,
        conectados: conectados.length,
        usuarios: lista,
      })
    } catch (error) {
      res.status(500).json({ error: 'No se ha podido cargar el resumen' })
    }
  })

  return router
}
