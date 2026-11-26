// Detectar en que pagina estamos y validar rol
const esPaginaAdmin = window.location.pathname.includes('admin.html');
const sesionActual = verificarAcceso(esPaginaAdmin ? 'Admin' : 'User');

const BASE_URL = 'https://www.episodate.com/api';
const PLACEHOLDER_IMG = 'https://via.placeholder.com/300x450?text=Sin+Imagen';

let currentPage = 1;
let totalPages = 1;
let currentMode = 'popular';
let currentQuery = '';
let currentShowsList = [];

const btnLogout = document.getElementById('btn-logout');
const searchForm = document.getElementById('search-form');
const searchInput = document.getElementById('search-input');
const btnPopular = document.getElementById('btn-popular');
const brandLink = document.getElementById('brand-link');
const editorPicksSection = document.getElementById('editor-picks-section');
const editorPicksEmpty = document.getElementById('editor-picks-empty');
const editorPicksGrid = document.getElementById('editor-picks-grid');
const sectionTitle = document.getElementById('section-title');
const loader = document.getElementById('loader');
const alertBox = document.getElementById('alert-box');
const showsGrid = document.getElementById('shows-grid');
const paginationControls = document.getElementById('pagination-controls');
const btnPrev = document.getElementById('btn-prev');
const btnNext = document.getElementById('btn-next');
const pageInfo = document.getElementById('page-info');

const customModal = document.getElementById('custom-modal');
const modalTitle = document.getElementById('modal-title');
const modalBody = document.getElementById('modal-body');
const btnCloseModal = document.getElementById('btn-close-modal');
const btnCloseModalX = document.getElementById('btn-close-modal-x');

function abrirModal() {
  customModal.classList.remove('d-none');
}

function cerrarModal() {
  customModal.classList.add('d-none');
}

btnCloseModal.addEventListener('click', cerrarModal);
btnCloseModalX.addEventListener('click', cerrarModal);
customModal.addEventListener('click', (e) => {
  if (e.target === customModal) cerrarModal();
});

btnLogout.addEventListener('click', cerrarSesion);

// Seleccion del editor
function obtenerSeleccionEditor() {
  return JSON.parse(localStorage.getItem('seleccionEditor')) || [];
}

function esSeleccionEditor(showId) {
  return obtenerSeleccionEditor().some(item => item.id === showId);
}

function toggleSeleccionEditor(event, showId) {
  event.stopPropagation();
  if (!sesionActual || sesionActual.rol !== 'Admin') return;

  let picks = obtenerSeleccionEditor();
  const existe = picks.some(item => item.id === showId);

  if (existe) {
    picks = picks.filter(item => item.id !== showId);
  } else {
    const showData = currentShowsList.find(s => s.id === showId);
    if (showData) {
      picks.push({
        id: showData.id,
        name: showData.name,
        network: showData.network,
        country: showData.country,
        status: showData.status,
        image_thumbnail_path: showData.image_thumbnail_path
      });
    }
  }

  localStorage.setItem('seleccionEditor', JSON.stringify(picks));
  renderEditorPicks();
  renderShows(currentShowsList);
}

// Calificaciones y reseñas
function obtenerResenas() {
  return JSON.parse(localStorage.getItem('resenasUsuario')) || {};
}

function guardarResena(showId, rating, comment) {
  const resenas = obtenerResenas();
  resenas[showId] = {
    rating: Number(rating),
    comment: comment.trim(),
    user: sesionActual.user
  };
  localStorage.setItem('resenasUsuario', JSON.stringify(resenas));
}

function obtenerResenaPorSerie(showId) {
  const resenas = obtenerResenas();
  return resenas[showId] || null;
}

function eliminarResena(showId) {
  if (!sesionActual || sesionActual.rol !== 'Admin') return;

  const resenas = obtenerResenas();
  delete resenas[showId];
  localStorage.setItem('resenasUsuario', JSON.stringify(resenas));

  renderEditorPicks();
  renderShows(currentShowsList);
  openShowDetails(showId);
}

// Renderizado de tarjetas
function translateStatus(status) {
  const map = {
    'Running': 'En emisión',
    'Ended': 'Finalizada',
    'Canceled/Ended': 'Cancelada / Finalizada',
    'New Series': 'Nueva serie',
    'To Be Determined': 'Por determinar'
  };
  return map[status] || status || 'Desconocido';
}

function getStatusBadgeClass(status) {
  if (status === 'Running' || status === 'New Series') return 'bg-success';
  if (status === 'Ended' || status === 'Canceled/Ended') return 'bg-secondary';
  return 'bg-info text-dark';
}

function crearCardHTML(show, isEditorSection = false) {
  const image = show.image_thumbnail_path || PLACEHOLDER_IMG;
  const statusText = translateStatus(show.status);
  const badgeClass = getStatusBadgeClass(show.status);
  const seleccionada = esSeleccionEditor(show.id);
  const resena = obtenerResenaPorSerie(show.id);

  // Boton solo para admin
  let adminBtnHTML = '';
  if (sesionActual && sesionActual.rol === 'Admin') {
    const btnStyle = seleccionada ? 'btn-warning' : 'btn-outline-warning text-dark';
    const btnLabel = seleccionada ? 'Quitar de Selección' : 'Seleccionar para Editor';
    adminBtnHTML = `
      <button type="button" class="btn ${btnStyle} btn-sm w-100 mb-2 fw-bold" onclick="toggleSeleccionEditor(event, ${show.id})">
        ${btnLabel}
      </button>
    `;
  }

  // Insignia si tiene calificacion guardada
  const badgeResena = resena
    ? `<span class="badge bg-primary ms-1">${resena.rating}/5 ★</span>`
    : '';

  // Texto de boton inferior dependiendo rol
  const textoBotonDetalle = (sesionActual && sesionActual.rol === 'User')
    ? 'Calificar / Ver reseña'
    : 'Ver detalles / Reseñas';

  return `
    <div class="col">
      <div class="card h-100 show-card border-0 shadow-sm ${isEditorSection ? 'editor-pick-card' : ''}" onclick="openShowDetails(${show.id})">
        <img src="${image}" class="card-img-top" alt="${show.name}" onerror="this.src='${PLACEHOLDER_IMG}'">
        <div class="card-body d-flex flex-column">
          <h5 class="card-title h6 fw-bold mb-1">${show.name}</h5>
          <p class="card-text text-muted small mb-2">
            ${show.network || 'Cadena desconocida'} ${show.country ? `(${show.country})` : ''}
          </p>
          <div class="mb-3">
            <span class="badge ${badgeClass}">${statusText}</span>
            ${badgeResena}
          </div>
          <div class="mt-auto">
            ${adminBtnHTML}
            <button type="button" class="btn btn-outline-primary btn-sm w-100">
              ${textoBotonDetalle}
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderEditorPicks() {
  const picks = obtenerSeleccionEditor();

  if (picks.length === 0) {
    if (sesionActual && sesionActual.rol === 'Admin') {
      editorPicksSection.classList.remove('d-none');
      if (editorPicksEmpty) editorPicksEmpty.classList.remove('d-none');
    } else {
      editorPicksSection.classList.add('d-none');
    }
    editorPicksGrid.innerHTML = '';
    return;
  }

  editorPicksSection.classList.remove('d-none');
  if (editorPicksEmpty) editorPicksEmpty.classList.add('d-none');
  editorPicksGrid.innerHTML = picks.map(show => crearCardHTML(show, true)).join('');
}

function renderShows(shows) {
  showsGrid.innerHTML = shows.map(show => crearCardHTML(show, false)).join('');
}

// Consultas a la API
function setLoading(isLoading) {
  loader.classList.toggle('d-none', !isLoading);
  if (isLoading) {
    showsGrid.innerHTML = '';
    alertBox.classList.add('d-none');
    paginationControls.classList.add('d-none');
  }
}

function showAlert(message) {
  alertBox.textContent = message;
  alertBox.classList.remove('d-none');
}

async function fetchShows(page = 1) {
  setLoading(true);
  currentPage = page;

  const endpoint = currentMode === 'popular'
    ? `${BASE_URL}/most-popular?page=${currentPage}`
    : `${BASE_URL}/search?q=${encodeURIComponent(currentQuery)}&page=${currentPage}`;

  try {
    const response = await fetch(endpoint);
    if (!response.ok) throw new Error('Error en la API');

    const data = await response.json();
    currentShowsList = data.tv_shows || [];
    totalPages = data.pages || 1;

    setLoading(false);

    if (currentShowsList.length === 0) {
      showAlert('No se encontraron series para tu búsqueda.');
      return;
    }

    renderShows(currentShowsList);
    updatePagination();
  } catch (error) {
    setLoading(false);
    showAlert('Error al consultar la API de EpisoDate.');
    console.error(error);
  }
}

function updatePagination() {
  paginationControls.classList.remove('d-none');
  pageInfo.textContent = `Página ${currentPage} de ${totalPages}`;
  btnPrev.disabled = currentPage <= 1;
  btnNext.disabled = currentPage >= totalPages;
}

// Detalles y reseña en modal
async function openShowDetails(showId) {
  modalTitle.textContent = 'Cargando información...';
  modalBody.innerHTML = `
    <div class="text-center py-4">
      <div class="spinner-border text-primary" role="status"></div>
    </div>
  `;
  abrirModal();

  try {
    const response = await fetch(`${BASE_URL}/show-details?q=${showId}`);
    if (!response.ok) throw new Error('Error cargando detalles');

    const data = await response.json();
    const show = data.tvShow;

    if (!show) {
      modalBody.innerHTML = '<p class="text-danger">Información no disponible.</p>';
      return;
    }

    const image = show.image_path || show.image_thumbnail_path || PLACEHOLDER_IMG;
    const genres = (show.genres && show.genres.length > 0)
      ? show.genres.map(g => `<span class="badge bg-secondary me-1">${g}</span>`).join('')
      : '<span class="text-muted">Sin género</span>';
    const ratingAPI = show.rating ? `${parseFloat(show.rating).toFixed(1)} / 10` : 'N/A';

    // Reseña almacenada en LocalStorage
    const resenaGuardada = obtenerResenaPorSerie(show.id);

    // Boton para que el Admin elimine la reseña
    const botonEliminarAdmin = (sesionActual && sesionActual.rol === 'Admin' && resenaGuardada)
      ? `<button type="button" class="btn btn-outline-danger btn-sm mt-2 fw-bold" onclick="eliminarResena(${show.id})">Eliminar comentario</button>`
      : '';

    const vistaResenaHTML = resenaGuardada
      ? `
        <div class="alert alert-info mt-3 mb-2">
          <h6 class="fw-bold mb-1">Reseña guardada (${resenaGuardada.user || 'user'}):</h6>
          <div class="text-warning fs-5 mb-1">${'★'.repeat(resenaGuardada.rating)}${'☆'.repeat(5 - resenaGuardada.rating)} (${resenaGuardada.rating}/5)</div>
          <p class="mb-0 small text-dark">${resenaGuardada.comment || '<em>Sin comentario escrito.</em>'}</p>
          ${botonEliminarAdmin}
        </div>
      `
      : `<p class="text-muted small mt-3 mb-2"><em>Esta serie aún no tiene reseña de usuario.</em></p>`;

    // Formulario de calificacion para User
    let formUserHTML = '';
    if (sesionActual && sesionActual.rol === 'User') {
      const notaActual = resenaGuardada ? resenaGuardada.rating : 5;
      const comentarioActual = resenaGuardada ? resenaGuardada.comment : '';

      formUserHTML = `
        <form id="review-form" class="bg-light p-3 rounded border mt-2">
          <h6 class="fw-bold mb-2">Calificar esta serie (1 a 5)</h6>
          <div class="mb-2">
            <label for="rating-select" class="form-label small fw-bold">Puntuación:</label>
            <select id="rating-select" class="form-select form-select-sm" required>
              <option value="5" ${notaActual == 5 ? 'selected' : ''}>5 ★ - Excelente [¬°-°]¬</option>
              <option value="4" ${notaActual == 4 ? 'selected' : ''}>4 ★ - Buena</option>
              <option value="3" ${notaActual == 3 ? 'selected' : ''}>3 ★ - Regular</option>
              <option value="2" ${notaActual == 2 ? 'selected' : ''}>2 ★ - Mala</option>
              <option value="1" ${notaActual == 1 ? 'selected' : ''}>1 ★ - Deplorable :c</option>
            </select>
          </div>
          <div class="mb-2">
            <label for="review-comment" class="form-label small fw-bold">Tu reseña:</label>
            <textarea id="review-comment" class="form-control form-control-sm" rows="2" placeholder="Escribe tu opinión">${comentarioActual}</textarea>
          </div>
          <button type="submit" class="btn btn-success btn-sm fw-bold">Guardar Calificación</button>
        </form>
      `;
    }

    modalTitle.textContent = show.name;
    modalBody.innerHTML = `
      <div class="row g-3">
        <div class="col-md-4 text-center">
          <img src="${image}" alt="${show.name}" class="img-fluid rounded modal-poster" onerror="this.src='${PLACEHOLDER_IMG}'">
        </div>
        <div class="col-md-8">
          <p class="mb-1"><strong>Estado:</strong> <span class="badge ${getStatusBadgeClass(show.status)}">${translateStatus(show.status)}</span></p>
          <p class="mb-1"><strong>Cadena / País:</strong> ${show.network || 'N/A'} (${show.country || 'N/A'})</p>
          <p class="mb-1"><strong>Estreno:</strong> ${show.start_date || 'Desconocida'} | <strong>Nota API:</strong> ${ratingAPI}</p>
          <div class="mb-2"><strong>Géneros:</strong> ${genres}</div>
          <div>
            <strong>Sinopsis:</strong>
            <p class="text-muted small mt-1 mb-2">${show.description || 'Sin descripción disponible.'}</p>
          </div>
          ${vistaResenaHTML}
          ${formUserHTML}
        </div>
      </div>
    `;

    const reviewForm = document.getElementById('review-form');
    if (reviewForm) {
      reviewForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const rating = document.getElementById('rating-select').value;
        const comment = document.getElementById('review-comment').value;
        guardarResena(show.id, rating, comment);

        renderEditorPicks();
        renderShows(currentShowsList);
        openShowDetails(show.id);
      });
    }
  } catch (error) {
    modalTitle.textContent = 'Error';
    modalBody.innerHTML = '<p class="text-danger">No se pudo cargar la información de la serie.</p>';
    console.error(error);
  }
}

// Eventos de busqueda y paginacion
searchForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const query = searchInput.value.trim();
  if (!query) return;

  currentMode = 'search';
  currentQuery = query;
  sectionTitle.textContent = `Resultados para: "${query}"`;
  fetchShows(1);
});

function loadPopular() {
  searchInput.value = '';
  currentMode = 'popular';
  currentQuery = '';
  sectionTitle.textContent = 'Series Más Populares';
  fetchShows(1);
}

btnPopular.addEventListener('click', loadPopular);
brandLink.addEventListener('click', (e) => {
  e.preventDefault();
  loadPopular();
});

btnPrev.addEventListener('click', () => {
  if (currentPage > 1) fetchShows(currentPage - 1);
});

btnNext.addEventListener('click', () => {
  if (currentPage < totalPages) fetchShows(currentPage + 1);
});

// Inicializar vista
renderEditorPicks();
fetchShows(1);