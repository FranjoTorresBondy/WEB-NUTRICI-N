/* progreso-fotos.js — fotos de progreso del paciente (frontal, perfiles, posterior) con fecha.
   Tabla: progreso_fotos (vía funciones listar_progreso / guardar_progreso / borrar_progreso)
   Archivos: bucket 'fotos-progreso' (nombres aleatorios). Requiere PATIENT.slug. */
(function () {
  const SB_URL = 'https://hmnjtbruliluctslkndq.supabase.co';
  const SB_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imhtbmp0YnJ1bGlsdWN0c2xrbmRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE0NjAxNjksImV4cCI6MjA5NzAzNjE2OX0.IYmCcvjdlbH1L0QoSoGIpwudRehSQINR1hNoWG02Cc4';
  const H = { apikey: SB_ANON, Authorization: 'Bearer ' + SB_ANON };
  const VISTAS = [
    ['frontal', 'Frontal'],
    ['perfil_der', 'Perfil derecho'],
    ['perfil_izq', 'Perfil izquierdo'],
    ['posterior', 'Posterior']
  ];
  const NOMBRE = Object.fromEntries(VISTAS);
  const elegidas = {};   // vista -> Blob comprimido
  let fotos = [], cargadas = false;

  const hoy = () => new Date().toLocaleDateString('en-CA');
  const fFecha = f => new Date(f + 'T12:00:00').toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric' });
  const rpc = (fn, args) => fetch(`${SB_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify(args)
  });

  // Reduce la foto (máx. 1600 px, JPEG) para que suba rápido desde el celular
  function comprimir(file) {
    return new Promise((ok, mal) => {
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, 1600 / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(img.src);
        c.toBlob(b => b ? ok(b) : mal(new Error('foto')), 'image/jpeg', 0.85);
      };
      img.onerror = () => mal(new Error('No se pudo leer la foto'));
      img.src = URL.createObjectURL(file);
    });
  }

  function boot() {
    if (typeof PATIENT === 'undefined' || !PATIENT.slug) { setTimeout(boot, 100); return; }
    const nav = document.getElementById('tabNav');
    const panels = document.getElementById('tabPanels');
    if (!nav || !panels) { setTimeout(boot, 200); return; }
    if (document.getElementById('tab-progreso')) return;
    const btn = document.createElement('button');
    btn.className = 'tab'; btn.id = 'tab-btn-progreso';
    btn.innerHTML = '<span class="tnum">📸</span> Mi Progreso';
    btn.onclick = () => {
      document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      panel.classList.add('active'); btn.classList.add('active');
      if (!cargadas) cargar();
    };
    nav.appendChild(btn);
    const panel = document.createElement('div');
    panel.id = 'tab-progreso'; panel.className = 'panel';
    panel.innerHTML = html();
    panels.appendChild(panel);
    enlazar(panel);
  }

  function html() {
    return `<div class="wrap"><section style="padding:30px 0">
  <div class="sec-h"><span class="ix">01</span><h2>Fotos de progreso</h2><div class="rule"></div></div>
  <div class="pf-card">
    <p class="pf-tip">Cuerpo completo, de pie, con buena luz y fondo liso. Usa la misma ropa y el mismo lugar cada vez para comparar mejor. Solo tu nutricionista ve estas fotos.</p>
    <label class="pf-lab">Fecha
      <input type="date" id="pf-fecha" value="${hoy()}" max="${hoy()}">
    </label>
    <div class="pf-grid">
      ${VISTAS.map(([v, n]) => `
      <label class="pf-slot" data-v="${v}">
        <input type="file" accept="image/*" hidden>
        <span class="pf-prev"><span class="pf-sil pf-sil-${v}"></span></span>
        <span class="pf-nom">${n}</span>
        <span class="pf-acc">Tomar / subir</span>
      </label>`).join('')}
    </div>
    <button type="button" class="pf-btn" id="pf-guardar" disabled>Guardar fotos</button>
    <div class="pf-msg" id="pf-msg"></div>
  </div>
  <div class="sec-h" style="margin-top:34px"><span class="ix">02</span><h2>Mi historial</h2><div class="rule"></div></div>
  <div id="pf-hist"><p class="pf-vacio">Cargando…</p></div>
</section></div>`;
  }

  function enlazar(panel) {
    panel.querySelectorAll('.pf-slot').forEach(slot => {
      const inp = slot.querySelector('input');
      inp.addEventListener('change', async () => {
        const f = inp.files[0];
        if (!f) return;
        const v = slot.dataset.v;
        try {
          elegidas[v] = await comprimir(f);
          slot.querySelector('.pf-prev').innerHTML = `<img src="${URL.createObjectURL(elegidas[v])}" alt="">`;
          slot.classList.add('pf-ok');
          slot.querySelector('.pf-acc').textContent = 'Cambiar';
        } catch (e) { msg('No se pudo leer esa foto. Prueba con otra.', false); }
        panel.querySelector('#pf-guardar').disabled = !Object.keys(elegidas).length;
      });
    });
    panel.querySelector('#pf-guardar').addEventListener('click', () => guardar(panel));
  }

  function msg(t, ok) {
    const el = document.getElementById('pf-msg');
    el.textContent = t; el.className = 'pf-msg ' + (ok ? 'pf-bien' : 'pf-mal');
  }

  async function guardar(panel) {
    const fecha = panel.querySelector('#pf-fecha').value || hoy();
    const btn = panel.querySelector('#pf-guardar');
    const lista = Object.entries(elegidas);
    btn.disabled = true;
    let bien = 0;
    for (const [v, blob] of lista) {
      btn.textContent = `Subiendo ${bien + 1} de ${lista.length}…`;
      const id = (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(36).slice(2));
      const path = `${encodeURIComponent(PATIENT.slug)}/${fecha}/${v}-${id}.jpg`;
      const up = await fetch(`${SB_URL}/storage/v1/object/fotos-progreso/${path}`, {
        method: 'POST', headers: { ...H, 'Content-Type': 'image/jpeg' }, body: blob
      });
      if (!up.ok) continue;
      const r = await rpc('guardar_progreso', {
        p_slug: PATIENT.slug, p_fecha: fecha, p_vista: v,
        p_url: `${SB_URL}/storage/v1/object/public/fotos-progreso/${path}`
      });
      if (r.ok) { bien++; delete elegidas[v]; }
    }
    btn.textContent = 'Guardar fotos';
    if (bien === lista.length) {
      msg(`✓ ${bien} ${bien === 1 ? 'foto guardada' : 'fotos guardadas'} (${fFecha(fecha)})`, true);
      panel.querySelectorAll('.pf-slot').forEach(s => {
        s.classList.remove('pf-ok');
        s.querySelector('.pf-prev').innerHTML = `<span class="pf-sil pf-sil-${s.dataset.v}"></span>`;
        s.querySelector('.pf-acc').textContent = 'Tomar / subir';
        s.querySelector('input').value = '';
      });
    } else {
      msg(`Se guardaron ${bien} de ${lista.length}. Revisa tu conexión y vuelve a intentar con las que faltan.`, false);
    }
    btn.disabled = !Object.keys(elegidas).length;
    cargar();
  }

  async function cargar() {
    cargadas = true;
    const r = await rpc('listar_progreso', { p_slug: PATIENT.slug });
    fotos = r.ok ? await r.json() : [];
    pintar();
  }

  function pintar() {
    const cont = document.getElementById('pf-hist');
    if (!cont) return;
    if (!fotos.length) { cont.innerHTML = '<p class="pf-vacio">Todavía no subiste fotos. Empieza hoy: así vas a ver tu cambio.</p>'; return; }
    const porFecha = {};
    fotos.forEach(f => (porFecha[f.fecha] = porFecha[f.fecha] || []).push(f));
    cont.innerHTML = Object.keys(porFecha).sort().reverse().map(fe => `
      <div class="pf-dia">
        <div class="pf-dia-f">${fFecha(fe)}</div>
        <div class="pf-dia-g">
          ${VISTAS.map(([v]) => porFecha[fe].filter(x => x.vista === v)).flat().map(x => `
          <figure class="pf-fig">
            <a href="${x.url}" target="_blank" rel="noopener"><img src="${x.url}" alt="${NOMBRE[x.vista]}" loading="lazy"></a>
            <figcaption>${NOMBRE[x.vista]} <button type="button" data-id="${x.id}" aria-label="Borrar foto">×</button></figcaption>
          </figure>`).join('')}
        </div>
      </div>`).join('');
    cont.querySelectorAll('button[data-id]').forEach(b => b.addEventListener('click', async () => {
      if (b.dataset.seguro !== '1') { b.dataset.seguro = '1'; b.textContent = '¿Borrar?'; setTimeout(() => { b.dataset.seguro = ''; b.textContent = '×'; }, 3000); return; }
      await rpc('borrar_progreso', { p_slug: PATIENT.slug, p_id: b.dataset.id });
      cargar();
    }));
  }

  const css = document.createElement('style');
  css.textContent = `
  .pf-card{border:1px solid var(--line,#2a2a2a);border-radius:14px;padding:18px;background:var(--panel,transparent)}
  .pf-tip{font-size:13px;color:var(--muted,#888);margin:0 0 14px;line-height:1.5}
  .pf-lab{display:flex;flex-direction:column;gap:5px;font-family:'IBM Plex Mono',monospace;font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--faint,#777);margin-bottom:14px;max-width:200px}
  .pf-lab input{background:var(--panel2,transparent);border:1px solid var(--line,#333);border-radius:8px;padding:9px 11px;color:inherit;font-size:14px;font-family:inherit;color-scheme:dark light}
  .pf-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
  @media (max-width:640px){.pf-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
  .pf-slot{display:flex;flex-direction:column;align-items:center;gap:6px;border:1px dashed var(--line,#444);border-radius:12px;padding:10px;cursor:pointer;text-align:center}
  .pf-slot.pf-ok{border-style:solid;border-color:var(--amber,var(--navy,#C4973A))}
  .pf-prev{width:100%;aspect-ratio:3/4;border-radius:8px;overflow:hidden;display:flex;align-items:center;justify-content:center;background:rgba(127,127,127,.08)}
  .pf-prev img{width:100%;height:100%;object-fit:cover}
  .pf-sil{width:34%;height:78%;border-radius:40% 40% 12% 12%/18% 18% 8% 8%;background:rgba(127,127,127,.22);position:relative}
  .pf-sil::before{content:"";position:absolute;left:50%;top:-26%;width:62%;aspect-ratio:1;transform:translateX(-50%);border-radius:50%;background:inherit}
  .pf-sil-perfil_der,.pf-sil-perfil_izq{width:22%}
  .pf-nom{font-weight:600;font-size:13px}
  .pf-acc{font-size:11px;color:var(--muted,#888)}
  .pf-btn{margin-top:14px;width:100%;padding:13px;border:0;border-radius:10px;font-weight:700;font-size:15px;cursor:pointer;background:var(--amber,var(--navy,#C4973A));color:#fff}
  .pf-btn:disabled{opacity:.4;cursor:default}
  .pf-msg{font-size:13px;margin-top:10px;min-height:1em}
  .pf-bien{color:#4caf50}.pf-mal{color:#ef5350}
  .pf-vacio{font-size:13px;color:var(--muted,#888)}
  .pf-dia{margin-bottom:22px}
  .pf-dia-f{font-family:'IBM Plex Mono',monospace;font-size:12px;font-weight:600;color:var(--amber,var(--navy,#C4973A));margin-bottom:8px;text-transform:capitalize}
  .pf-dia-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px}
  .pf-fig{margin:0}
  .pf-fig img{width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:8px;display:block}
  .pf-fig figcaption{display:flex;justify-content:space-between;align-items:center;font-size:12px;color:var(--muted,#888);margin-top:4px}
  .pf-fig button{background:none;border:0;color:inherit;cursor:pointer;font-size:14px;padding:0 2px}`;
  document.head.appendChild(css);

  boot();
})();
