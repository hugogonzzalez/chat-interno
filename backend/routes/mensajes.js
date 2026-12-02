// Router sirve para agrupar rutas relacionadas en un archivo aparte
import { Router } from 'express'
import Mensaje from '../models/mensajes.js'

const router = Router()

// HISTORIAL: devuelve los últimos 50 mensajes públicos, del más antiguo al más nuevo
// Los privados no salen aquí: solo se piden por Socket.io a la persona que participa
router.get('/mensajes', async (req, res) => {
  try {
    // Buscamos los mensajes públicos (sin destinatario), del más nuevo al más antiguo, y nos quedamos con 50
    const mensajes = await Mensaje.find({ destinatario: null }).sort({ fecha: -1 }).limit(50)

    // Los damos la vuelta para que salgan en orden de llegada, del más antiguo al más nuevo
    res.json(mensajes.reverse())
  } catch (error) {
    res.status(500).json({ error: 'No se han podido cargar los mensajes' })
  }
})

export default router
