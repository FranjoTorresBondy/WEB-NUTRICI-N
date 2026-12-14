// ══════════════════════════════════════════
//  MENÚ LATERAL Y CARPETA DEL PACIENTE
//  Un solo menú para todas las pantallas del admin.
//  Va justo después de <aside class="sidebar">.
// ══════════════════════════════════════════
(() => {
  // ── Diseño (paleta de colores). Mientras eliges, se puede cambiar con ?tema=… o con el selector ──
  const TEMAS = [
    ['', 'Marino', '#FFFFFF', '#1E3A8A'],
    ['contraste', 'Menú negro', '#0C0D10', '#2563EB'],
    ['tarjetas', 'Tarjetas', '#111418', '#2563EB'],
    ['petroleo', 'Petróleo', '#FFFFFF', '#0F6B88'],
    ['oscuro', 'Oscuro (antes)', '#0A0A0A', '#C4973A'],
  ];
  const guardado = () => { try { return localStorage.getItem('admin-tema') || ''; } catch { return ''; } };
  let tema = new URLSearchParams(location.search).get('tema') ?? guardado();
  if (!TEMAS.some(t => t[0] === tema)) tema = '';
  const ponerTema = t => {
    tema = t;
    if (t) document.documentElement.dataset.tema = t; else delete document.documentElement.dataset.tema;
    try { localStorage.setItem('admin-tema', t); } catch {}
  };
  ponerTema(tema);
  // Para los gráficos, que no entienden var(--…)
  window.tono = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  window.tinta = a => `rgba(${window.tono('--tinta')},${a})`;

  const ico = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const MENU = [
    ['dashboard', 'Inicio', '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>'],
    ['clientes', 'Pacientes', '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.2a6.5 6.5 0 0 1 3.5 5.8"/>'],
    ['../paciente/admin-registros', 'Registros diarios', '<path d="M5 4h14v16H5zM9 9h6M9 13h6M9 17h3"/>'],
    ['agenda', 'Agenda', '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>'],
    ['finanzas', 'Finanzas', '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>'],
    'Herramientas',
    ['alimentos', 'Alimentos', '<path d="M12 8c-2-2-8-1.5-8 4.5S8 21 12 20c4 1 8-1.500 8-7.500S14 6 12 8zM12 8c0-2 1-4 3-5"/>'],
    ['recetas', 'Recetas', '<path d="M4 11h16a8 8 0 0 1-5 7.400V20H9v-1.600A8 8 0 0 1 4 11zM9 7c0-1.500 1-1.500 1-3M14 7c0-1.500 1-1.500 1-3"/>'],
    ['entrenamiento', 'Entrenamiento', '<path d="M7 7v10M4 9.500v5M17 7v10M20 9.500v5M7 12h10"/>'],
  ];
  const TABS = [
    ['cliente', 'Resumen'], ['historia', 'Historia'], ['antropometria', 'Medidas'],
    ['plan', 'Plan'], ['evolucion', 'Evolución'],
  ];

  const pagina = location.pathname.split('/').pop().replace(/\.html$/, '');
  const clienteId = new URLSearchParams(location.search).get('cliente');
  const esCarpeta = TABS.some(([p]) => p === pagina);
  const activa = esCarpeta ? 'clientes' : pagina;

  const aside = document.querySelector('.sidebar');
  aside.id = 'sidebar';
  aside.innerHTML = `
    <div class="menu-marca">Franjo Torres<small>Nutrición deportiva</small></div>
    <nav class="menu-lista" aria-label="Menú principal">
      ${MENU.map(m => typeof m === 'string' ? `<div class="menu-grupo">${m}</div>`
        : `<a href="${m[0]}.html" class="nav-item${m[0] === activa ? ' active" aria-current="page' : ''}">${ico(m[2])}${m[1]}</a>`).join('')}
    </nav>
    <div class="menu-pie">
      <button type="button" class="nav-item" id="menuSalir">${ico('<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>')}Cerrar sesión</button>
    </div>`;

  document.getElementById('menuSalir').onclick = () => {
    if (typeof logout === 'function') return logout();
    localStorage.removeItem('sb-hmnjtbruliluctslkndq-auth-token');
    location.href = 'index.html';
  };

  document.addEventListener('DOMContentLoaded', () => {
    // Menú en celular
    let fondo = document.querySelector('.sidebar-overlay');
    if (!fondo) { fondo = document.createElement('div'); fondo.className = 'sidebar-overlay'; document.body.append(fondo); }
    const barra = document.querySelector('.topbar');
    let boton = document.querySelector('.burger-btn');
    if (!boton && barra) { boton = document.createElement('button'); boton.className = 'burger-btn'; boton.innerHTML = ico('<path d="M3 6h18M3 12h18M3 18h18"/>'); barra.prepend(boton); }
    const abrir = si => { aside.classList.toggle('open', si); fondo.classList.toggle('show', si); };
    if (boton) { boton.setAttribute('aria-label', 'Abrir menú'); boton.onclick = () => abrir(!aside.classList.contains('open')); }
    fondo.onclick = () => abrir(false);

    if (esCarpeta) armarCarpeta(barra);
    if (location.hostname !== 'web-nutrici-n.vercel.app') selectorTema();
  });

  // Selector flotante para comparar paletas (nunca en la web real)
  function selectorTema() {
    const caja = document.createElement('details');
    caja.className = 'selector-tema';
    const pintar = () => {
      const actual = TEMAS.find(t => t[0] === tema);
      caja.innerHTML = `<summary>Diseño <small>${actual[1]}</small></summary><div>${TEMAS.map(([id, n, a, b]) =>
        `<button type="button" data-t="${id}" aria-pressed="${id === tema}"><i style="background:${a}"></i><i style="background:${b}"></i>${n}</button>`).join('')}</div>`;
    };
    pintar();
    caja.addEventListener('click', e => {
      const b = e.target.closest('button[data-t]');
      if (!b) return;
      ponerTema(b.dataset.t);
      if (window.Chart) return location.reload(); // los gráficos se vuelven a dibujar con los colores nuevos
      pintar(); caja.open = true;
    });
    document.body.append(caja);
  }

  // Encabezado del paciente: volver, nombre y las mismas pestañas en todas sus pantallas
  async function armarCarpeta(barra) {
    if (!clienteId) { location.replace('clientes.html'); return; }
    const titulo = barra.querySelector('.topbar-title');
    titulo.textContent = ' ';
    const volver = document.createElement('a');
    volver.className = 'pac-volver'; volver.href = 'clientes.html'; volver.textContent = '← Pacientes';
    barra.prepend(volver);

    const nav = document.createElement('nav');
    nav.className = 'pac-tabs'; nav.setAttribute('aria-label', 'Secciones del paciente');
    const pintar = hecho => {
      nav.innerHTML = TABS.map(([p, n]) => `<a href="${p}.html?cliente=${encodeURIComponent(clienteId)}"${p === pagina ? ' class="active" aria-current="page"' : ''}>${n}${hecho[p] ? '<span class="hecho" title="Completo">✓</span>' : ''}</a>`).join('');
    };
    pintar({});
    barra.after(nav);
    nav.querySelector('.active')?.scrollIntoView({ block: 'nearest', inline: 'center' });

    const db = await baseLista();
    const fila = (t, c) => db.from(t).select(c).eq(t === 'clientes' ? 'id' : 'cliente_id', clienteId).limit(1);
    const actualizar = async () => {
      const [c, m, h, w] = await Promise.all([fila('clientes', 'nombre'), fila('sesiones_antropometricas', 'id'), fila('historias_clinicas', 'id'), fila('planes_web', 'slug').eq('publicado', true)]);
      titulo.textContent = c.data?.[0]?.nombre || 'Paciente no encontrado';
      document.title = titulo.textContent + ' — Franjo Nutrición';
      pintar({ antropometria: m.data?.length, historia: h.data?.length, plan: w.data?.length });
    };
    await actualizar();
    window.actualizarCarpeta = actualizar; // las pantallas la llaman después de guardar
  }

  // Espera a que la pantalla tenga conexión y sesión
  function baseLista() {
    return new Promise(ok => {
      const ver = async () => {
        if (typeof _supabase !== 'undefined' && _supabase) {
          const { data } = await _supabase.auth.getSession();
          if (data.session) return ok(_supabase);
        }
        setTimeout(ver, 80);
      };
      ver();
    });
  }
})();
