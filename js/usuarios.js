const baseUsuarios = [
  { user: 'admin', pass: 'Miku1234', rol: 'Admin', url: 'admin.html' },
  { user: 'user', pass: '1234', rol: 'User', url: 'user.html' }
];

function iniciarSesion(e) {
  e.preventDefault();
  const inputUser = document.getElementById('inputUser').value.trim();
  const inputPass = document.getElementById('inputPass').value.trim();

  const usuarioAutenticado = baseUsuarios.find(
    u => u.user === inputUser && u.pass === inputPass
  );

  if (usuarioAutenticado) {
    sessionStorage.setItem('sesionActiva', JSON.stringify(usuarioAutenticado));
    window.location.href = usuarioAutenticado.url;
  } else {
    document.getElementById('errorMsg').classList.remove('d-none');
  }
}

function obtenerSesion() {
  return JSON.parse(sessionStorage.getItem('sesionActiva'));
}

function saltarLoginSiAutenticado() {
  const sesion = obtenerSesion();
  if (sesion) {
    window.location.href = sesion.url;
  }
}

function verificarAcceso(rolRequerido) {
  const sesion = obtenerSesion();
  if (!sesion) {
    window.location.href = 'index.html';
    return null;
  }
  if (rolRequerido && sesion.rol !== rolRequerido) {
    window.location.href = sesion.url;
    return null;
  }
  return sesion;
}

function cerrarSesion() {
  sessionStorage.removeItem('sesionActiva');
  window.location.href = 'index.html';
}

const formLogin = document.getElementById('formLogin');
if (formLogin) {
  saltarLoginSiAutenticado();
  formLogin.addEventListener('submit', iniciarSesion);
}