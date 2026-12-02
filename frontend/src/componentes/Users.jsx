// Lista de personas conectadas (sin ti), dentro de la barra lateral
// usuarios: lista de nombres conectados que le pasa Xat
// yo: tu propio nombre, que no aparece en esta lista
// seleccionado: con quién estás hablando en privado (o null si es el chat general)
// noLeidos: mensajes privados no leídos por persona: { nombre: cantidad }
// onSeleccionar: función que avisa a Xat de a quién has pulsado
function Users({ usuarios, yo, seleccionado, noLeidos, onSeleccionar }) {
  // Quitamos tu nombre de la lista: no te escribes a ti mismo
  const otros = usuarios.filter((nombre) => nombre !== yo)

  if (otros.length === 0) {
    return <p className="vacio">No hay nadie más conectado</p>
  }

  return (
    <ul className="lista-personas">
      {otros.map((nombre) => (
        <li key={nombre}>
          <button
            type="button"
            className={nombre === seleccionado ? 'persona activo' : 'persona'}
            onClick={() => onSeleccionar(nombre)}
          >
            <span className="avatar">
              {nombre.charAt(0).toUpperCase()}
              <span className="punto" />
            </span>
            <span className="nombre">{nombre}</span>

            {/* Contador de mensajes privados no leídos de esta persona */}
            {noLeidos[nombre] > 0 && <span className="badge">{noLeidos[nombre]}</span>}
          </button>
        </li>
      ))}
    </ul>
  )
}

export default Users
