// Dirección del servidor (backend). Se toma del archivo .env del frontend
// y, si no existe, usamos la de desarrollo en el puerto 3000
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'
