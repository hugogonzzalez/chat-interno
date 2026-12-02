import { Routes, Route, Navigate } from 'react-router-dom'
import Login from './paginas/Login'
import Register from './paginas/Register'
import Xat from './paginas/Xat'
import Admin from './paginas/Admin.jsx'
import Navbar from './componentes/Navbar.jsx'
import { useSesion } from './contexto/SesionContext.jsx'
import './App.css'

function App() {
  // Leemos el token y el rol de la sesión: si hay token, el usuario ha iniciado sesión
  const { token, rol } = useSesion()

  return (
    <>
      <Navbar />

      <Routes>
        {/* Las páginas de login y registro son públicas */}
        <Route path="/login" element={<Login />} />
        <Route path="/registro" element={<Register />} />

        {/* El chat solo se ve con sesión iniciada; si no, mandamos al login */}
        <Route path="/" element={token ? <Xat /> : <Navigate to="/login" />} />

        {/* El panel solo lo ve un administrador; si no, volvemos al chat */}
        <Route
          path="/admin"
          element={token && rol === 'admin' ? <Admin /> : <Navigate to="/" />}
        />
      </Routes>
    </>
  )
}

export default App
