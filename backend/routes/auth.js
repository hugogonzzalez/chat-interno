// Router sirve para agrupar rutas relacionadas en un archivo aparte
import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import Usuario from '../models/usuarios.js'

const router = Router()

// REGISTRO: crea un usuario nuevo
router.post('/registro', async (req, res) => {
  try {
    // Datos que llegan desde el formulario de React
    const { nombre, password } = req.body

    // Si falta algún dato, avisamos y paramos
    if (!nombre || !password) {
      return res.status(400).json({ error: 'Faltan el nombre o la contraseña' })
    }

    // Ciframos la contraseña antes de guardarla (10 es la fuerza del cifrado)
    const passwordCifrada = await bcrypt.hash(password, 10)

    // Guardamos el usuario en MongoDB
    const usuario = await Usuario.create({ nombre, password: passwordCifrada })

    res.status(201).json({ mensaje: 'Usuario registrado', nombre: usuario.nombre })
  } catch (error) {
    // Código 11000: el nombre ya existe (está marcado como unique)
    if (error.code === 11000) {
      return res.status(400).json({ error: 'Ese nombre ya existe' })
    }
    res.status(500).json({ error: 'Error en el servidor' })
  }
})

// LOGIN: comprueba el usuario y devuelve un token
router.post('/login', async (req, res) => {
  try {
    const { nombre, password } = req.body

    // Buscamos el usuario por su nombre
    const usuario = await Usuario.findOne({ nombre })
    if (!usuario) {
      return res.status(401).json({ error: 'Usuario o contraseña incorrectos' })
    }

    // Comparamos la contraseña escrita con la cifrada guardada
    const coincide = await bcrypt.compare(password, usuario.password)
    if (!coincide) {
      return res.status(401).json({ error: 'Usuario o contraseña incorrectos' })
    }

    // Creamos el token de sesión, que caduca a los 7 días
    const token = jwt.sign(
      { id: usuario._id, nombre: usuario.nombre },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    )

    res.json({ token, nombre: usuario.nombre, rol: usuario.rol })
  } catch (error) {
    res.status(500).json({ error: 'Error en el servidor' })
  }
})

export default router