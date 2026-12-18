/* Contador de macros por comida. Se guarda dentro de registros_diarios.datos.macros
   al pulsar "Guardar mi día" (paciente.js lo pide con macroTracker.datos()). */
(function () {
  const hoy = () => new Date().toLocaleDateString('en-CA');
  const items = {};          // mealId -> [{nombre, gramos, cantidad, unidad, paquete_g, kcal_100, prot_100, carbs_100, fat_100}]
  let fechaCargada = null;
  let fechaSel = hoy();
  let infoDia = '';
  let planGuardadoDia = {};  // mealId -> {kcal,p,c,g} del plan ya guardado ese día
  let timers = {};

  const esc = t => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const num = x => Number(x) || 0;

  function macrosDe(it) {
    const f = num(it.gramos) / 100;
    return { kcal: num(it.kcal_100) * f, p: num(it.prot_100) * f, c: num(it.carbs_100) * f, g: num(it.fat_100) * f };
  }
  function suma(lista) {
    return lista.reduce((t, it) => { const m = macrosDe(it); t.kcal += m.kcal; t.p += m.p; t.c += m.c; t.g += m.g; return t; }, { kcal: 0, p: 0, c: 0, g: 0 });
  }
  // Avisa a la barra del día (comer-fuera.js) que algo cambió.
  const avisar = () => { try { document.dispatchEvent(new CustomEvent('mt:cambio')); } catch (e) {} };
  const fmt = t => `${Math.round(t.kcal)} kcal · P ${Math.round(t.p)} · C ${Math.round(t.c)} · G ${Math.round(t.g)}`;

  function gramosUnidad(it) {
    if (it.unidad === 'porcion') return 100;
    if (it.unidad === 'paquete') return num(it.paquete_g) || 100;
    if (it.unidad === 'etiqueta') return num(it.porcion_g) || 100;
    return 1;
  }

  function inyectar(mealEl) {
    const mid = mealEl.dataset.mealid;
    const log = mealEl.querySelector('.meal-log');
    if (!mid || !log || log.querySelector('.mt-box')) return;
    const box = document.createElement('div');
    box.className = 'mt-box';
    box.dataset.mid = mid;
    box.innerHTML = `
      <div class="mt-head"><span>🔢 Lo que comí (opcional)</span><span class="mt-sub" id="mt-sub-${mid}"></span></div>
      <div class="mt-search">
        <input type="text" placeholder="Busca un alimento: pollo, avena, Gloria…" autocomplete="off" aria-label="Buscar alimento">
        <div class="mt-results" hidden></div>
      </div>
      <div class="mt-items" id="mt-items-${mid}"></div>`;
    const input = box.querySelector('input');
    input.addEventListener('input', () => buscar(mid, input, box.querySelector('.mt-results')));
    log.insertBefore(box, log.firstChild);
    pintar(mid);
  }

  function buscar(mid, input, res) {
    clearTimeout(timers[mid]);
    const q = input.value.trim();
    if (q.length < 2) { res.hidden = true; return; }
    timers[mid] = setTimeout(async () => {
      await supabaseReady;
      // Función en Supabase: primero peruanos/curados, luego base USA
      const { data, error } = await _supabase.rpc('buscar_alimentos', { q: q.replace(/[%_\\]/g, '') });
      if (input.value.trim() !== q) return;
      res.innerHTML = error ? '<div class="mt-empty">No se pudo buscar. Intenta de nuevo.</div>'
        : !data.length ? '<div class="mt-empty">Sin resultados. Prueba con otra palabra.</div>'
        : data.map((a, i) => `<button type="button" class="mt-res" data-i="${i}">
            <span>${esc(a.nombre)}</span><small>por 100 ${a.unidad === 'ml' ? 'ml' : 'g'}: ${num(a.kcal)} kcal · P ${a.prot ?? '?'} · C ${a.carbs ?? '?'} · G ${a.fat ?? '?'}</small></button>`).join('');
      res.querySelectorAll('.mt-res').forEach(b => b.addEventListener('click', () => {
        const a = data[+b.dataset.i];
        items[mid] = items[mid] || [];
        items[mid].push({ nombre: a.nombre, gramos: 100, cantidad: 100, unidad: 'g', base: a.unidad === 'ml' ? 'ml' : 'g', paquete_g: num(a.paquete_g) || null, porcion_g: num(a.porcion_g) || null,
          kcal_100: num(a.kcal), prot_100: num(a.prot), carbs_100: num(a.carbs), fat_100: num(a.fat) });
        input.value = ''; res.hidden = true;
        pintar(mid);
      }));
      res.hidden = false;
    }, 300);
  }

  function pintar(mid) {
    const cont = document.getElementById('mt-items-' + mid);
    if (!cont) return;
    const lista = items[mid] || [];
    cont.innerHTML = lista.map((it, i) => `
      <div class="mt-item">
        <span class="mt-name">${esc(it.nombre)}${it.tipo === 'fuera' ? ' <small class="mt-tag">comer fuera</small>' : ''}</span>
        <input type="number" min="0" step="any" value="${it.cantidad ?? it.gramos}" aria-label="Cantidad" data-i="${i}">
        ${it.tipo === 'fuera' ? `<span class="mt-uni">${num(it.cantidad) === 1 ? 'porción' : 'porciones'}</span>` : `<select aria-label="Unidad" data-i="${i}">
          <option value="g">${it.base || 'g'}</option>
          <option value="porcion" ${it.unidad === 'porcion' ? 'selected' : ''}>100 ${it.base || 'g'}</option>
          ${it.porcion_g ? `<option value="etiqueta" ${it.unidad === 'etiqueta' ? 'selected' : ''}>porción etiqueta (${it.porcion_g} ${it.base || 'g'})</option>` : ''}
          ${it.paquete_g ? `<option value="paquete" ${it.unidad === 'paquete' ? 'selected' : ''}>paquete (${it.paquete_g} g)</option>` : ''}
        </select>`}
        <span class="mt-kcal" id="mt-k-${mid}-${i}">${Math.round(macrosDe(it).kcal)} kcal</span>
        <button type="button" class="mt-del" aria-label="Quitar" data-i="${i}">×</button>
      </div>`).join('');
    cont.querySelectorAll('input').forEach(el => el.addEventListener('input', () => {
      const it = lista[+el.dataset.i];
      it.cantidad = Math.max(0, parseFloat(el.value) || 0);
      it.gramos = +(it.cantidad * gramosUnidad(it)).toFixed(1);
      document.getElementById(`mt-k-${mid}-${el.dataset.i}`).textContent = Math.round(macrosDe(it).kcal) + ' kcal';
      totales(mid);
    }));
    cont.querySelectorAll('select').forEach(el => el.addEventListener('change', () => {
      const it = lista[+el.dataset.i];
      it.unidad = el.value;
      it.cantidad = it.unidad === 'g' ? it.gramos : 1;
      it.gramos = +(it.cantidad * gramosUnidad(it)).toFixed(1);
      pintar(mid);
    }));
    cont.querySelectorAll('.mt-del').forEach(el => el.addEventListener('click', () => {
      lista.splice(+el.dataset.i, 1);
      pintar(mid);
    }));
    totales(mid);
  }

  function totales(mid) {
    const sub = document.getElementById('mt-sub-' + mid);
    if (sub) sub.textContent = (items[mid] || []).length ? fmt(suma(items[mid])) : '';
    const dia = document.getElementById('mt-dia');
    const todos = Object.values(items).flat();
    if (dia) {
      dia.hidden = !todos.length;
      dia.innerHTML = `<b>Alimentos que buscaste ${fechaSel === hoy() ? 'hoy' : 'ese día'}</b><span>${fmt(suma(todos))}</span>`;
    }
    avisar();
  }

  async function cargarHoy() {
    const fecha = fechaSel;
    if (fechaCargada === fecha) return;
    await supabaseReady;
    const slug = (typeof PATIENT !== 'undefined') ? PATIENT.slug : null;
    if (!slug) return;
    const { data: datosDia, error } = await _supabase.rpc('leer_registro', { p_slug: slug, p_fecha: fecha });
    if (error || fecha !== fechaSel) return;
    const data = datosDia ? { datos: datosDia } : null;
    const res = data?.datos?.resumen || {};
    const n = Object.values(res).reduce((t, a) => t + (a?.length || 0), 0);
    infoDia = data ? `Ya registraste este día${n ? ` (${n} ${n === 1 ? 'opción' : 'opciones'})` : ''}. Lo que guardes se suma.` : '';
    pintarFecha();
    planGuardadoDia = data?.datos?.macros?.plan || {};
    const guardados = data?.datos?.macros?.comidas || {};
    Object.entries(guardados).forEach(([mid, lista]) => {
      if (Array.isArray(lista)) items[mid] = lista.concat(items[mid] || []);
    });
    fechaCargada = fecha;
    document.querySelectorAll('.mt-box').forEach(b => pintar(b.dataset.mid));
    avisar();
  }

  function inyectarTotal() {
    const btn = document.getElementById('btn-guardar-dia');
    if (!btn || document.getElementById('mt-dia')) return;
    const dia = document.createElement('div');
    dia.id = 'mt-dia';
    dia.className = 'mt-dia';
    dia.hidden = true;
    btn.parentNode.insertBefore(dia, btn);
    totales();
  }

  function sumarDias(iso, n) {
    const d = new Date(iso + 'T12:00:00');
    d.setDate(d.getDate() + n);
    return d.toLocaleDateString('en-CA');
  }

  function cambiarFecha(nueva) {
    const h0 = hoy();
    if (!nueva || nueva > h0 || nueva < sumarDias(h0, -30)) { pintarFecha(); return; }
    fechaSel = nueva;
    fechaCargada = null;
    infoDia = '';
    planGuardadoDia = {};
    Object.keys(items).forEach(k => delete items[k]);
    document.querySelectorAll('.mt-box').forEach(b => pintar(b.dataset.mid));
    pintarFecha();
    cargarHoy();
  }

  function pintarFecha() {
    const bar = document.getElementById('mt-fecha');
    if (!bar) return;
    const h0 = hoy();
    const inp = bar.querySelector('input');
    inp.max = h0;
    inp.min = sumarDias(h0, -30);
    inp.value = fechaSel;
    bar.querySelector('[data-a="sig"]').disabled = fechaSel >= h0;
    const etiqueta = fechaSel === h0 ? 'Hoy' : fechaSel === sumarDias(h0, -1) ? 'Ayer'
      : new Date(fechaSel + 'T12:00:00').toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' });
    bar.querySelector('.mt-f-lbl').textContent = etiqueta;
    bar.classList.toggle('mt-pasado', fechaSel !== h0);
    bar.querySelector('.mt-f-info').textContent = fechaSel !== h0 && !infoDia
      ? 'Estás registrando un día pasado.' : infoDia;
  }

  function inyectarFecha() {
    const meals = document.querySelector('.meals');
    if (!meals || document.getElementById('mt-fecha')) return;
    const bar = document.createElement('div');
    bar.id = 'mt-fecha';
    bar.className = 'mt-fecha';
    bar.innerHTML = `
      <div class="mt-f-top">
        <span class="mt-f-tit">Día que estás registrando</span>
        <div class="mt-f-ctl">
          <button type="button" data-a="ant" aria-label="Día anterior">‹</button>
          <span class="mt-f-lbl"></span>
          <button type="button" data-a="sig" aria-label="Día siguiente">›</button>
          <input type="date" aria-label="Elegir fecha">
        </div>
      </div>
      <div class="mt-f-info"></div>`;
    bar.querySelector('[data-a="ant"]').addEventListener('click', () => cambiarFecha(sumarDias(fechaSel, -1)));
    bar.querySelector('[data-a="sig"]').addEventListener('click', () => cambiarFecha(sumarDias(fechaSel, 1)));
    bar.querySelector('input').addEventListener('change', e => cambiarFecha(e.target.value));
    meals.parentNode.insertBefore(bar, meals);
    pintarFecha();
  }

  window._fechaRegistro = () => fechaSel;

  window.macroTracker = {
    // undefined si el día no cargó: paciente.js no guarda, para no borrar lo ya guardado
    datos() {
      if (fechaCargada !== fechaSel) { cargarHoy(); return undefined; }
      const comidas = {};
      Object.entries(items).forEach(([mid, l]) => { if (l.length) comidas[mid] = l; });
      const t = suma(Object.values(comidas).flat());
      // Plan: lo ya guardado ese día + lo marcado ahora, comida por comida (se suma).
      const plan = {};
      const sumarA = (mid, v) => {
        if (!v) return;
        const a = plan[mid] || { kcal: 0, p: 0, c: 0, g: 0 };
        plan[mid] = { kcal: Math.round(a.kcal + num(v.kcal)), p: +(a.p + num(v.p)).toFixed(1), c: +(a.c + num(v.c)).toFixed(1), g: +(a.g + num(v.g)).toFixed(1) };
      };
      Object.entries(planGuardadoDia).forEach(([m, v]) => sumarA(m, v));
      const marcado = typeof window.cfPlanMarcado === 'function' ? window.cfPlanMarcado() : {};
      Object.entries(marcado || {}).forEach(([m, v]) => sumarA(m, v));
      const tp = Object.values(plan).reduce((s, v) => ({ kcal: s.kcal + v.kcal, p: s.p + v.p, c: s.c + v.c, g: s.g + v.g }), { kcal: 0, p: 0, c: 0, g: 0 });
      return { comidas, kcal: Math.round(t.kcal), p: +t.p.toFixed(1), c: +t.c.toFixed(1), g: +t.g.toFixed(1), plan,
        dia: { kcal: Math.round(t.kcal + tp.kcal), p: +(t.p + tp.p).toFixed(1), c: +(t.c + tp.c).toFixed(1), g: +(t.g + tp.g).toFixed(1) } };
    },
    // Para la barra del día (comer-fuera.js)
    totalBuscados() { return suma(Object.values(items).flat()); },
    planGuardado() { return planGuardadoDia; },
    // Comer Fuera (comer-fuera.js): suma los platos a esa comida y los deja
    // guardados en el registro del día, sin tocar lo demás del registro.
    async agregarFuera(mid, platos) {
      const nuevos = (platos || []).filter(pl => pl && num(pl.qty) > 0).map(pl => ({
        tipo: 'fuera', nombre: pl.dish + (pl.rest ? ' · ' + pl.rest : ''), unidad: 'porcion', base: 'g',
        cantidad: num(pl.qty), gramos: num(pl.qty) * 100,
        kcal_100: num(pl.kcal), prot_100: num(pl.p), carbs_100: num(pl.c), fat_100: num(pl.g) }));
      if (!mid || !nuevos.length) return false;
      await supabaseReady;
      const slug = (typeof PATIENT !== 'undefined') ? PATIENT.slug : null;
      if (!slug) return false;
      const fecha = fechaSel;
      const { data: previo, error } = await _supabase.rpc('leer_registro', { p_slug: slug, p_fecha: fecha });
      if (error) throw error;
      const datos = previo || {};
      const mac = datos.macros || {};
      const comidas = { ...(mac.comidas || {}) };
      comidas[mid] = [].concat(comidas[mid] || [], nuevos);
      const t = suma(Object.values(comidas).flat());
      const plan = mac.plan || {};
      const tp = Object.values(plan).reduce((s, v) => ({ kcal: s.kcal + num(v.kcal), p: s.p + num(v.p), c: s.c + num(v.c), g: s.g + num(v.g) }), { kcal: 0, p: 0, c: 0, g: 0 });
      datos.macros = { ...mac, comidas, kcal: Math.round(t.kcal), p: +t.p.toFixed(1), c: +t.c.toFixed(1), g: +t.g.toFixed(1), plan,
        dia: { kcal: Math.round(t.kcal + tp.kcal), p: +(t.p + tp.p).toFixed(1), c: +(t.c + tp.c).toFixed(1), g: +(t.g + tp.g).toFixed(1) } };
      const { error: e2 } = await _supabase.rpc('guardar_registro', { p_slug: slug, p_fecha: fecha, p_datos: datos });
      if (e2) throw e2;
      if (fecha !== fechaSel) return true;          // cambió de día mientras guardaba
      if (fechaCargada === fecha) {
        items[mid] = (items[mid] || []).concat(nuevos);
        if (!infoDia) infoDia = 'Ya registraste este día. Lo que guardes se suma.';
        pintarFecha();
        pintar(mid);
        totales(mid);
      } else {
        cargarHoy();                                 // al cargar el día ya vienen incluidos
      }
      return true;
    },
    // paciente.js lo llama cuando "Guardar mi día" salió bien
    guardado(macros) {
      if (macros && macros.plan) planGuardadoDia = macros.plan;
      infoDia = 'Ya registraste este día. Lo que guardes se suma.';
      pintarFecha();
      avisar();
    },
  };

  const css = document.createElement('style');
  css.textContent = `
  .mt-box{border:1px dashed var(--line,#333);border-radius:10px;padding:10px 12px;margin-bottom:12px}
  .mt-head{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:12px;font-weight:600;margin-bottom:8px}
  .mt-sub{color:var(--amber,#C4973A);font-weight:600}
  .mt-search{position:relative}
  .mt-search input{width:100%;box-sizing:border-box;padding:9px 11px;border-radius:8px;border:1px solid var(--line,#333);background:transparent;color:inherit;font-size:14px}
  .mt-results{position:absolute;left:0;right:0;top:calc(100% + 4px);z-index:50;max-height:300px;overflow:auto;background:var(--panel,#151515);border:1px solid var(--line,#333);border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.4)}
  .mt-res{display:flex;flex-direction:column;align-items:flex-start;gap:2px;width:100%;text-align:left;padding:9px 11px;background:none;border:0;border-bottom:1px solid var(--line,#333);color:inherit;cursor:pointer;font-size:13px}
  .mt-res small{color:var(--muted,#888);font-size:11px}
  .mt-empty{padding:10px 11px;font-size:12px;color:var(--muted,#888)}
  .mt-items{display:flex;flex-direction:column;gap:6px;margin-top:8px}
  .mt-item{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:13px}
  .mt-name{flex:1 1 140px;min-width:0}
  .mt-item input{width:64px;padding:5px;border-radius:6px;border:1px solid var(--line,#333);background:transparent;color:inherit;text-align:center}
  .mt-item select{padding:5px;border-radius:6px;border:1px solid var(--line,#333);background:var(--panel,#151515);color:inherit;font-size:12px}
  .mt-kcal{min-width:58px;text-align:right;color:var(--amber,#C4973A);font-weight:600;font-size:12px}
  .mt-uni{font-size:12px;color:var(--muted,#888)}
  .mt-tag{font-size:10px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--muted,#888)}
  .mt-del{background:none;border:0;color:var(--muted,#888);font-size:18px;cursor:pointer;padding:0 4px}
  .mt-dia{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:10px 12px;margin-bottom:10px;border:1px solid var(--amber,#C4973A);border-radius:10px;font-size:13px}
  .mt-fecha{border:1px solid var(--line,#333);border-radius:12px;padding:12px 14px;margin:0 0 14px}
  .mt-fecha.mt-pasado{border-color:var(--amber,#C4973A)}
  .mt-f-top{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}
  .mt-f-tit{font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--muted,#888)}
  .mt-f-ctl{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
  .mt-f-ctl button{width:32px;height:32px;border-radius:8px;border:1px solid var(--line,#333);background:transparent;color:inherit;font-size:18px;cursor:pointer}
  .mt-f-ctl button:disabled{opacity:.3;cursor:default}
  .mt-f-lbl{min-width:70px;text-align:center;font-weight:600;text-transform:capitalize}
  .mt-f-ctl input{padding:5px 6px;border-radius:8px;border:1px solid var(--line,#333);background:transparent;color:inherit;color-scheme:dark light}
  .mt-f-info{font-size:12px;color:var(--amber,#C4973A);margin-top:6px}
  .mt-f-info:empty{display:none}
  .mt-dia span{color:var(--amber,#C4973A);font-weight:600}`;
  document.head.appendChild(css);

  function escanear() {
    document.querySelectorAll('.meal[data-mealid]').forEach(inyectar);
    inyectarTotal();
    inyectarFecha();
  }
  new MutationObserver(escanear).observe(document.body, { childList: true, subtree: true });
  escanear();
  cargarHoy();
})();
