// ══════════════════════════════════════════
//  DISEÑO: encabezado, menú inferior y avance por comida (paciente-ui.js).
//  Se carga desde aquí para no tener que tocar cada página de paciente.
// ══════════════════════════════════════════
(function () {
  if (document.getElementById('hxUiJs')) return;
  var yo = document.currentScript && document.currentScript.src;
  var s = document.createElement('script');
  s.id = 'hxUiJs';
  s.src = (yo ? yo.replace(/paciente\.js(\?.*)?$/, '') : '') + 'paciente-ui.js?v=2';
  document.head.appendChild(s);
})();

// ══════════════════════════════════════════
//  SUPABASE CONFIG
// ══════════════════════════════════════════
const SUPABASE_URL    = 'https://hmnjtbruliluctslkndq.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imhtbmp0YnJ1bGlsdWN0c2xrbmRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE0NjAxNjksImV4cCI6MjA5NzAzNjE2OX0.IYmCcvjdlbH1L0QoSoGIpwudRehSQINR1hNoWG02Cc4';

let _supabase;
const supabaseReady = new Promise((resolve) => {
  const check = setInterval(() => {
    if (window.supabase) {
      _supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
      clearInterval(check);
      resolve();
    }
  }, 50);
});

// ══════════════════════════════════════════
//  AUTH GUARD
// ══════════════════════════════════════════
async function requirePacienteAuth() {
  await supabaseReady;
  const { data: { session } } = await _supabase.auth.getSession();
  if (!session) {
    window.location.href = 'index.html';
    return null;
  }
  return session;
}

// ══════════════════════════════════════════
//  TOAST
// ══════════════════════════════════════════
function showToast(msg, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.textContent = msg;
  container.appendChild(t);
  setTimeout(() => { t.classList.add('hide'); setTimeout(() => t.remove(), 300); }, 3200);
}

// ══════════════════════════════════════════
//  LOGOUT
// ══════════════════════════════════════════
async function logout() {
  await supabaseReady;
  await _supabase.auth.signOut();
  window.location.href = 'index.html';
}

// ══════════════════════════════════════════
//  REGISTRO DIARIO — nota + foto por comida
// ══════════════════════════════════════════
const _photoFiles = {};   // mealId → File[]  (hasta 10 por comida)
const _notesDraft = {};   // mealId → string
const _PHOTO_MAX = 10;

function _todayStr() {
  return new Date().toLocaleDateString('en-CA'); // fecha local (Perú), no UTC
}

// Contador de kcal y macros por comida: se carga en todas las páginas de paciente
(function () {
  // (también las fotos de progreso)
  const cargar = () => {
    ['macro-tracker', 'progreso-fotos'].forEach(n => {
      if (document.querySelector(`script[src*="${n}"]`)) return;
      const s = document.createElement('script');
      s.src = n + '.js';
      document.body.appendChild(s);
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', cargar);
  else cargar();
}());

function _noteKey(slug, mealId) {
  return `${slug}-note-${_todayStr()}-${mealId}`;
}

function injectMealLog(mealEl) {
  if (mealEl.querySelector('.meal-log')) return;
  const mealId = mealEl.dataset.mealid;
  if (!mealId) return;
  const slug = (typeof PATIENT !== 'undefined') ? PATIENT.slug : 'paciente';
  const savedNote = localStorage.getItem(_noteKey(slug, mealId)) || '';

  const log = document.createElement('div');
  log.className = 'meal-log';
  log.innerHTML = `
    <div class="meal-log-label">📋 ¿Comiste algo diferente hoy?</div>
    <textarea class="meal-note-input" placeholder="Ej: comí pizza en un cumpleaños, tomé jugo de naranja...">${savedNote}</textarea>
    <div class="meal-photo-row">
      <button class="meal-photo-btn" id="photo-btn-${mealId}" onclick="triggerPhotoInput('${mealId}')">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
        Adjuntar fotos
      </button>
      <input type="file" id="photo-input-${mealId}" accept="image/*" multiple style="display:none" onchange="onPhotoSelected('${mealId}', this)">
    </div>
    <div class="meal-photo-grid" id="photo-grid-${mealId}"></div>`;

  const textarea = log.querySelector('.meal-note-input');
  textarea.addEventListener('input', () => {
    localStorage.setItem(_noteKey(slug, mealId), textarea.value);
  });

  mealEl.querySelector('.body').appendChild(log);
}

function triggerPhotoInput(mealId) {
  document.getElementById(`photo-input-${mealId}`)?.click();
}

function _renderPhotoGrid(mealId) {
  const grid = document.getElementById(`photo-grid-${mealId}`);
  const btn  = document.getElementById(`photo-btn-${mealId}`);
  if (!grid) return;
  const files = _photoFiles[mealId] || [];
  grid.innerHTML = files.map((f, i) => {
    const url = URL.createObjectURL(f);
    return `<div class="meal-photo-thumb">
      <img src="${url}" alt="foto ${i+1}">
      <button class="meal-photo-remove" onclick="removePhoto('${mealId}',${i})">×</button>
    </div>`;
  }).join('');
  if (btn) btn.style.display = files.length >= _PHOTO_MAX ? 'none' : '';
}

function onPhotoSelected(mealId, input) {
  const incoming = Array.from(input.files);
  if (!incoming.length) return;
  if (!_photoFiles[mealId]) _photoFiles[mealId] = [];
  const remaining = _PHOTO_MAX - _photoFiles[mealId].length;
  _photoFiles[mealId].push(...incoming.slice(0, remaining));
  input.value = '';
  _renderPhotoGrid(mealId);
}

function removePhoto(mealId, idx) {
  if (!_photoFiles[mealId]) return;
  if (idx === undefined) {
    _photoFiles[mealId] = [];
  } else {
    _photoFiles[mealId].splice(idx, 1);
  }
  _renderPhotoGrid(mealId);
}

async function guardarDia() {
  const btn = document.getElementById('btn-guardar-dia');
  if (!btn) return;
  btn.disabled = true;
  btn.classList.add('loading');
  btn.querySelector('.btn-label').textContent = 'Guardando...';

  try {
    await supabaseReady;
    const slug = (typeof PATIENT !== 'undefined') ? PATIENT.slug : 'paciente';
    const fecha = (typeof window._fechaRegistro === 'function' && window._fechaRegistro()) || _todayStr();
    const datos = {};

    // Collect selections from mealState (defined per-file)
    const state = (typeof mealState !== 'undefined') ? mealState : {};
    datos.selecciones = state;

    // Collect selected option texts per meal for readable admin view
    const resumen = {};
    document.querySelectorAll('.meal[data-mealid]').forEach(mealEl => {
      const mid = mealEl.dataset.mealid;
      const textos = [];
      mealEl.querySelectorAll('.opt.selected').forEach(opt => {
        const txt = opt.querySelector('.opt-text');
        if (txt) textos.push(txt.textContent.trim().replace(/\s+/g, ' '));
      });
      if (textos.length) resumen[mid] = textos;
    });
    if (Object.keys(resumen).length) datos.resumen = resumen;

    // Collect notes
    document.querySelectorAll('.meal[data-mealid]').forEach(mealEl => {
      const mid = mealEl.dataset.mealid;
      const ta = mealEl.querySelector('.meal-note-input');
      if (ta && ta.value.trim()) {
        if (!datos.notas) datos.notas = {};
        datos.notas[mid] = ta.value.trim();
      }
    });

    // Upload photos (hasta 10 por comida)
    const photoUrls = {};
    for (const [mealId, files] of Object.entries(_photoFiles)) {
      if (!files || !files.length) continue;
      const urls = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const ext = file.name.split('.').pop() || 'jpg';
        const path = `${slug}/${fecha}/${mealId}-${Date.now()}-${i}.${ext}`;
        const { error: upErr } = await _supabase.storage
          .from('fotos-comidas')
          .upload(path, file, { upsert: false, contentType: file.type });
        if (!upErr) {
          const { data: urlData } = _supabase.storage.from('fotos-comidas').getPublicUrl(path);
          urls.push(urlData.publicUrl);
        }
      }
      if (urls.length) photoUrls[mealId] = urls;
    }
    if (Object.keys(photoUrls).length) datos.fotos = photoUrls;

    if (window.macroTracker) {
      const macros = window.macroTracker.datos();
      if (macros === undefined) throw new Error('macros-sin-cargar');
      datos.macros = macros;
    }

    // Si el día ya tenía registro, se conservan las comidas que no se volvieron a marcar
    if (window.macroTracker) {
      const { data: previo, error: prevErr } = await _supabase
        .rpc('leer_registro', { p_slug: slug, p_fecha: fecha });
      if (prevErr) throw prevErr;
      const ant = previo || {};
      // Fotos: se suman a las que ya había en esa comida
      Object.keys(datos.fotos || {}).forEach(mid => {
        const previas = [].concat((ant.fotos || {})[mid] || []);
        datos.fotos[mid] = previas.concat(datos.fotos[mid].filter(u => !previas.includes(u)));
      });
      ['resumen', 'notas', 'fotos'].forEach(k => {
        const unido = { ...(ant[k] || {}), ...(datos[k] || {}) };
        if (Object.keys(unido).length) datos[k] = unido;
      });
    }

    // Save to Supabase
    const { error } = await _supabase
      .rpc('guardar_registro', { p_slug: slug, p_fecha: fecha, p_datos: datos });

    if (error) throw error;
    showToast(fecha === ((typeof window._fechaRegistro === 'function') ? new Date().toLocaleDateString('en-CA') : _todayStr()) ? '✅ Registro del día guardado' : `✅ Registro del ${fecha.split('-').reverse().join('/')} guardado`, 'success');

    // Limpiar selecciones: borrar de localStorage y resetear mealState en memoria
    const mealKeyStr = typeof MEAL_KEY === 'function' ? MEAL_KEY() : `${slug}-meals-v1`;
    localStorage.removeItem(mealKeyStr);
    if (typeof mealState !== 'undefined') {
      Object.keys(mealState).forEach(k => delete mealState[k]);
    }
    // Planes que guardan la selección con planKey() (`<slug>-plan-…`): borrar
    // todas sus variantes (días, microciclos) y dejar las opciones en cero.
    try {
      Object.keys(localStorage)
        .filter(k => k.indexOf(slug + '-plan-') === 0)
        .forEach(k => localStorage.removeItem(k));
    } catch (e) {}
    if (typeof loadSelections === 'function') loadSelections();

    // Limpiar notas y fotos del día
    document.querySelectorAll('.meal[data-mealid]').forEach(mealEl => {
      const mid = mealEl.dataset.mealid;
      localStorage.removeItem(_noteKey(slug, mid));
      const ta = mealEl.querySelector('.meal-note-input');
      if (ta) ta.value = '';
      removePhoto(mid, undefined);
    });

    // Re-renderizar el plan con estado limpio
    if (typeof renderNutr === 'function') renderNutr();
  } catch (e) {
    console.error(e);
    showToast(e?.message === 'macros-sin-cargar' ? 'Aún cargando tu día. Espera unos segundos e intenta de nuevo.' : 'Error al guardar. Intenta de nuevo.', 'error');
  } finally {
    btn.disabled = false;
    btn.classList.remove('loading');
    btn.querySelector('.btn-label').textContent = 'Guardar mi día';
  }
}

function injectGuardarBtn(mealsContainer) {
  if (mealsContainer.parentElement?.querySelector('.guardar-dia-wrap')) return;
  const wrap = document.createElement('div');
  wrap.className = 'guardar-dia-wrap';
  wrap.innerHTML = `<button class="btn-guardar-dia" id="btn-guardar-dia" onclick="guardarDia()">
    <div class="spin"></div>
    <span class="btn-label">💾 Guardar mi día</span>
  </button>`;
  mealsContainer.insertAdjacentElement('afterend', wrap);
}

// MutationObserver: detecta tarjetas .meal y les inyecta el log automáticamente
(function initDailyLogObserver() {
  function processNode(node) {
    if (node.nodeType !== 1) return;
    node.querySelectorAll('.meal[data-mealid]').forEach(injectMealLog);
    if (node.classList?.contains('meal') && node.dataset.mealid) injectMealLog(node);
    node.querySelectorAll('.meals').forEach(injectGuardarBtn);
    if (node.classList?.contains('meals')) injectGuardarBtn(node);
  }
  const obs = new MutationObserver(mutations => {
    mutations.forEach(m => m.addedNodes.forEach(processNode));
  });
  function start() {
    obs.observe(document.body, { childList: true, subtree: true });
    document.querySelectorAll('.meal[data-mealid]').forEach(injectMealLog);
    document.querySelectorAll('.meals').forEach(injectGuardarBtn);
  }
  // Usar setTimeout para correr después de que init() del paciente termine
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(start, 0));
  } else {
    setTimeout(start, 0);
  }
}());

/* ══════════════════════════════════════════════════════════════════════════
   COMPOSICIÓN CORPORAL + INTERPRETACIÓN
   Módulo compartido por todos los planes. paciente.js se carga después del
   script inline de cada plan, así que aquí ya existen PATIENT y renderEval.
   El cuadro se inyecta en #tab-eval .evalwrap y reemplaza cualquier bloque de
   composición que el plan traiga escrito a mano, para que todos se vean igual.
   Solo se muestran las filas que tienen dato: nada se inventa.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  function num(v) { return typeof v === 'number' && !isNaN(v) ? v : null; }
  function f1(v) { return v != null ? +v.toFixed(1) : null; }

  // Deriva todo lo que se pueda de una medición.
  function ccData(a) {
    if (!a) return null;
    var peso = num(a.peso);
    if (!peso) return null;

    var s6 = null, s8 = null;
    if (a.tri != null && a.sub != null && a.supra != null && a.abd != null && a.pierna != null && a.pant != null) {
      s6 = f1(a.tri + a.sub + a.supra + a.abd + a.pierna + a.pant);
      if (a.bi != null && a.cresta != null) s8 = f1(s6 + a.bi + a.cresta);
    }

    // % grasa: primero el valor cargado desde la hoja ISAK. Si no hay, se calcula
    // con Faulkner sobre la sumatoria de 4 pliegues (tri + sub + supra + abd),
    // con la ecuación que corresponde al sexo — son las mismas dos que usa la
    // planilla ISAK de la consulta. Sin sexo cargado no se estima nada, porque
    // aplicar la ecuación equivocada desvía el resultado 3–6 puntos.
    var sx = (typeof PATIENT !== 'undefined' && PATIENT) ? PATIENT.sexo : null;
    var pctG = num(a.pctGrasa), pctGEstim = false;
    if (pctG == null && sx && a.tri != null && a.sub != null && a.supra != null && a.abd != null) {
      var s4 = a.tri + a.sub + a.supra + a.abd;
      pctG = f1(sx === 'm' ? 5.783 + 0.153 * s4 : 7.9 + 0.213 * s4);
      pctGEstim = true;
    }

    var fat = num(a.fatKg);
    if (fat == null && pctG != null) fat = f1(peso * pctG / 100);

    var mus = num(a.muscKg);
    if (mus == null && num(a.pctMusc) != null) mus = f1(peso * a.pctMusc / 100);

    var ose = num(a.oseoKg);
    if (ose == null && num(a.pctOseo) != null) ose = f1(peso * a.pctOseo / 100);
    // Rocha: MO = 3.02 × (Ht² · R · F · 400)^0.712, con Ht, R y F en metros.
    // Validada contra 11 hojas ISAK de la consulta: coincide al decimal, así que
    // se calcula sola cuando hay diámetros y no se cargó el valor de la hoja.
    if (ose == null && a.diam && num(a.talla) && num(a.diam.biEstiloideo) && num(a.diam.femur)) {
      var ht = a.talla / 100, dR = a.diam.biEstiloideo / 100, dF = a.diam.femur / 100;
      ose = f1(3.02 * Math.pow(ht * ht * dR * dF * 400, 0.712));
    }

    var imo = num(a.imo);
    if (imo == null && mus && ose) imo = +(mus / ose).toFixed(2);

    var icc = num(a.icc);
    if (icc == null && num(a.abdom) && num(a.cadera)) icc = +(a.abdom / a.cadera).toFixed(2);

    var ict = (num(a.abdom) && num(a.talla)) ? +(a.abdom / a.talla).toFixed(2) : null;

    return {
      fecha: a.fecha, peso: peso, talla: num(a.talla), imc: num(a.imc),
      // Qué ecuación de grasa se usó. Por defecto Faulkner, pero en niños y
      // adolescentes corresponde Slaughter, que es la validada en 8–18 años.
      metodoGrasa: a.metodoGrasa || 'Faulkner',
      // Silencia el mensaje de rango de grasa en la interpretación. Para
      // atletas en bajada de peso a categoría, donde el valor bajo es
      // buscado y revisado aparte en consulta.
      sinRangoGrasa: !!a.sinRangoGrasa,
      s6: s6, s8: s8, pctG: pctG, pctGEstim: pctGEstim,
      pctMusc: num(a.pctMusc), pctOseo: num(a.pctOseo),
      fat: fat, mus: mus, ose: ose, imo: imo,
      magra: fat != null ? f1(peso - fat) : null,
      icc: icc, ict: ict, abdom: num(a.abdom)
    };
  }

  function row(label, val, bold) {
    if (val == null) return '';
    return '<div class="row' + (bold ? ' bold' : '') + '"><span>' + label + '</span><span>' + val + '</span></div>';
  }

  function ccBox(d) {
    var html = row('% Grasa (' + d.metodoGrasa + ')' + (d.pctGEstim ? ' *' : ''), d.pctG != null ? d.pctG + ' %' : null)
      + row('Masa grasa', d.fat != null ? d.fat + ' kg' : null, true)
      + row('% Músculo (Lee)', d.pctMusc != null ? d.pctMusc + ' %' : null)
      + row('Masa muscular', d.mus != null ? d.mus + ' kg' : null, true)
      + row('Masa ósea (Rocha)', d.ose != null ? d.ose + ' kg' : null)
      + row('IMO (músculo/hueso)', d.imo, true)
      + row('Masa magra', d.magra != null ? d.magra + ' kg' : null, true);
    if (!html) return '';
    var nota = d.pctGEstim
      ? '<div style="font-size:10.5px;color:var(--faint);font-style:italic;padding:8px 0 0">* Estimado con Faulkner a partir de los pliegues. Pendiente cargar el valor de la hoja ISAK.</div>'
      : '';
    return '<div class="evgroup" data-cc-box><div class="gh">Composición Corporal</div>' + html + nota + '</div>';
  }

  // ── Interpretación ────────────────────────────────────────────────────────
  // Umbrales alineados con los del panel de admin (admin-registros.html).
  var META_GRASA = { f: [17, 22], m: [10, 15] };
  var REF_S6     = { f: [55, 80, 100, 130], m: [40, 60, 80, 110] };
  var REF_ICC    = { f: 0.85, m: 1.00 };

  // Devuelve la frase completa porque el rango más alto se describe por el
  // valor ("rango elevado") y los demás por el nivel ("rango de atleta
  // entrenado"). El tramo alto evita la etiqueta "sedentario": el paciente
  // puede estar entrenando fuerte y aun así tener la sumatoria alta.
  function nivelS6(s6, sexo) {
    var r = REF_S6[sexo];
    if (s6 > r[2]) return 'rango elevado';
    if (s6 > r[1]) return 'rango de activo / fitness';
    if (s6 > r[0]) return 'rango de atleta entrenado';
    return 'rango de deportista de élite';
  }

  function ccInterp(d, prev, sexo) {
    var out = [];

    if (d.fat != null && d.magra != null) {
      var t = '<b>Tu composición hoy:</b> ' + d.fat + ' kg de grasa y ' + d.magra + ' kg de masa libre de grasa';
      if (d.mus != null && d.ose != null) {
        t += ', de los cuales ' + d.mus + ' kg son músculo y ' + d.ose + ' kg hueso (IMO ' + d.imo + ')';
      }
      out.push({ t: t + '.', c: 'ink' });
    }

    if (sexo && d.s6 != null) {
      out.push({ t: '<b>Σ6 de ' + d.s6 + ' mm</b> te ubica en <b>' + nivelS6(d.s6, sexo) + '</b>.', c: 'ink' });
    }

    // Los rangos de META_GRASA son de adulto. En niños y adolescentes (los que
    // van con Slaughter) no aplican: un 19 % a los 13 años es normal, y decirle
    // que "le faltan 2 kg de grasa" sería un mensaje equivocado.
    var esPediatrico = /slaughter/i.test(d.metodoGrasa || '');
    if (sexo && d.pctG != null && !d.pctGEstim && !esPediatrico && !d.sinRangoGrasa) {
      var meta = META_GRASA[sexo];
      if (d.pctG > meta[1]) {
        var faltan = ((d.pctG - meta[1]) / 100 * d.peso).toFixed(1);
        out.push({ t: 'Para entrar a la zona óptima de rendimiento (' + meta[0] + '–' + meta[1] + ' %) te faltan &asymp; <b>' + faltan + ' kg de grasa</b>.', c: 'amber' });
      } else if (d.pctG < meta[0]) {
        out.push({ t: 'Tu % de grasa está por debajo del rango de referencia (' + meta[0] + '–' + meta[1] + ' %). No es un problema en sí, pero conviene conversarlo en consulta.', c: 'amber' });
      } else {
        out.push({ t: 'Tu % de grasa está en <b>zona óptima</b> para rendimiento deportivo.', c: 'green' });
      }
    }

    // El IMC no distingue músculo de grasa: avisar cuando se contradicen.
    if (d.imc != null && d.imc >= 25 && sexo && d.pctG != null && !d.pctGEstim && d.pctG <= META_GRASA[sexo][1]) {
      out.push({ t: '<b>Tu IMC dice ' + d.imc + '</b>, que en una tabla genérica se leería como sobrepeso — pero ese número no distingue músculo de grasa. Con ' + d.pctG + ' % de grasa, tu peso es sobre todo masa magra: <b>en tu caso el IMC no aplica</b>.', c: 'green' });
    }

    var riesgo = [];
    if (d.ict != null) riesgo.push('Índice cintura/talla ' + d.ict + ' (meta &lt; 0.50)');
    if (d.icc != null && sexo) riesgo.push('ICC ' + d.icc + ' (meta &lt; ' + REF_ICC[sexo].toFixed(2) + ')');
    if (riesgo.length) {
      var alto = (d.ict != null && d.ict >= 0.50) || (d.icc != null && sexo && d.icc > REF_ICC[sexo]);
      var ok = riesgo.length > 1 ? 'ambos en <b>zona saludable</b>.' : 'en <b>zona saludable</b>.';
      out.push({
        t: riesgo.join(' e ') + ': ' + (alto ? 'conviene revisar la distribución de grasa abdominal.' : ok),
        c: alto ? 'amber' : 'green'
      });
    }

    if (prev) {
      var p = ccData(prev);
      if (p) {
        var ds = [];
        var delta = function (act, ant, u, lbl) {
          if (act == null || ant == null) return;
          var v = +(act - ant).toFixed(1);
          if (v === 0) return;
          ds.push(lbl + ' ' + (v > 0 ? '+' : '−') + Math.abs(v) + ' ' + u);
        };
        delta(d.peso, p.peso, 'kg', 'peso');
        delta(d.s8, p.s8, 'mm', 'Σ8');
        // Grasa y músculo solo se comparan si AMBAS mediciones traen el valor
        // real de la hoja ISAK. Contrastar un dato real contra una estimación
        // hecha con otra fórmula da diferencias falsas.
        if (!d.pctGEstim && !p.pctGEstim) delta(d.fat, p.fat, 'kg', 'masa grasa');
        delta(d.mus, p.mus, 'kg', 'masa muscular');
        delta(d.abdom, p.abdom, 'cm', 'cintura');
        if (ds.length) out.push({ t: '<b>Desde el ' + p.fecha + ':</b> ' + ds.join(' · ') + '.', c: 'ink' });
      }
    }

    return out;
  }

  var COLOR = { ink: 'var(--muted)', amber: 'var(--amber)', green: 'var(--green)' };

  function interpCard(msgs) {
    if (!msgs.length) return '';
    return '<div class="card" data-cc-interp style="max-width:none;margin-top:16px">'
      + '<div style="font-family:\'IBM Plex Mono\',monospace;font-size:9.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--faint);margin-bottom:12px">Qué dicen estos números</div>'
      + msgs.map(function (m) {
          return '<div style="font-size:13px;line-height:1.65;color:' + COLOR[m.c] + ';padding:5px 0 5px 14px;border-left:2px solid ' + COLOR[m.c] + ';margin-bottom:8px">' + m.t + '</div>';
        }).join('')
      + '<div style="font-size:10.5px;color:var(--faint);font-style:italic;margin-top:10px">Lo que importa no es el número exacto de una medición, sino cómo cambia entre una y otra. Cualquier duda la vemos en consulta.</div>'
      + '</div>';
  }

  // Medición anterior: la última del historial que no sea la actual.
  function prevAntro() {
    var h = (typeof PATIENT !== 'undefined' && PATIENT.antroHistorial) || [];
    for (var i = h.length - 1; i >= 0; i--) {
      if (h[i] && h[i].fecha !== PATIENT.antro.fecha) return h[i];
    }
    return null;
  }

  var injecting = false;

  function ccInject() {
    if (injecting) return;
    if (typeof PATIENT === 'undefined' || !PATIENT.antro) return;
    // Algunos planes parten la evaluación en más de un .evalwrap: el cuadro va
    // en el último, y la limpieza tiene que barrer todos.
    var wraps = document.querySelectorAll('#tab-eval .evalwrap');
    if (!wraps.length) return;
    var wrap = wraps[wraps.length - 1];

    var d = ccData(PATIENT.antro);
    if (!d) return;
    var box = ccBox(d);
    if (!box) return;

    injecting = true;
    try {
      // Fuera cualquier bloque de composición previo (el del plan o el nuestro).
      Array.prototype.forEach.call(document.querySelectorAll('#tab-eval .evgroup'), function (g) {
        var h = g.querySelector('.gh');
        // Los planes titulan este bloque de varias formas: "Composición Corporal",
        // "Composición Corporal · Faulkner", "Composición · Faulkner".
        if (h && /^\s*composici[oó]n\b/i.test(h.textContent)) g.parentNode.removeChild(g);
      });
      var old = document.querySelector('#tab-eval [data-cc-interp]');
      if (old) old.parentNode.removeChild(old);

      wrap.insertAdjacentHTML('beforeend', box);
      var card = interpCard(ccInterp(d, prevAntro(), PATIENT.sexo || null));
      if (card) wrap.insertAdjacentHTML('afterend', card);
    } finally {
      injecting = false;
    }
  }

  // renderEval se declara global en el script inline del plan, así que se puede
  // envolver desde acá.
  function hook() {
    if (typeof window.renderEval !== 'function') return false;
    if (window.renderEval.__ccHooked) return true;
    var orig = window.renderEval;
    var wrapped = function () {
      var r = orig.apply(this, arguments);
      try { ccInject(); } catch (e) { console.warn('[composicion corporal]', e); }
      return r;
    };
    wrapped.__ccHooked = true;
    window.renderEval = wrapped;
    return true;
  }

  function start() {
    hook();
    ccInject(); // por si la pestaña de evaluación ya se pintó
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
  window.addEventListener('load', start);
}());

// ══════════════════════════════════════════
//  PORCIONES QUE SE SUMAN
//  Si el paciente sube el contador de una opción, el texto muestra el total:
//  "1 rebanada de pan de molde (30 g)" × 2 → "2 rebanadas de pan de molde (60 g)".
//  Se multiplican los números con unidad (g, ml, cda, taza…) y los que cuentan
//  cosas ("1 huevo", "+ ½ tomate"). No se tocan "70%", "opción 1" ni marcas.
// ══════════════════════════════════════════
(function () {
  if (window.__porciones) return;
  window.__porciones = true;

  var FRAC = { '½': .5, '¼': .25, '¾': .75, '⅓': 1 / 3, '⅔': 2 / 3 };
  var NUM = /(\d+\s[1-3]\/[234]\b|\d+\s?[½¼¾⅓⅔]|[½¼¾⅓⅔]|\b[1-3]\/[234]\b|\d+(?:[.,]\d+)?(?:\s?[–-]\s?\d+(?:[.,]\d+)?)?)/g;
  var UNIDAD = /^\s?(g|gr|grs|gramos?|kg|mg|ml|cc|l|lt|lts|litros?|oz|kcal|cdas?|cdtas?|cucharadas?|cucharaditas?|tazas?|vasos?|unidades?|und|u|rebanadas?|tajadas?|porci[oó]n|porciones|scoops?|latas?|puñados?|piezas?|sobres?|filetes?)(?![A-Za-zÁÉÍÓÚÜÑáéíóúüñ])/i;
  var MACRO = /^[PCG](?![A-Za-z])/;                       // "3P / 28C / 1G"
  var POR_UNIDAD = /^\s?[A-Za-z]*\.?\s*(c\/u|cada\s+un[oa])/i;  // "30 g c/u" no se multiplica
  var ABREV = /^(g|gr|grs|kg|mg|ml|cc|l|lt|lts|oz|kcal|u|und)$/i;
  var NO_PLURAL = /^(de|del|a|al|o|u|y|e|con|sin|en|para|por|la|el|las|los)$/i;
  var ADJETIVO = /^(median[oa]|pequeñ[oa]|grande|enter[oa]|chic[oa]|madur[oa]|verde|cocid[oa]|sancochad[oa]|dur[oa]|frit[oa]|revuelt[oa]|hervid[oa]|picad[oa]|integral)$/i;

  function valor(t) {
    var mx = t.match(/^(\d+)\s+(\d)\/(\d)$/);
    if (mx) return +mx[1] + mx[2] / mx[3];
    t = t.replace(/\s/g, '');
    var f = t.match(/^(\d*)([½¼¾⅓⅔])$/);
    if (f) return (f[1] ? +f[1] : 0) + FRAC[f[2]];
    var q = t.match(/^(\d)\/(\d)$/);
    if (q) return q[1] / q[2];
    return parseFloat(t.replace(',', '.'));
  }
  function formato(v, coma) {
    var r = Math.round(v);
    if (Math.abs(v - r) < 0.01) return String(r);
    var e = Math.floor(v), fr = v - e;
    for (var k in FRAC) if (Math.abs(fr - FRAC[k]) < 0.02) return (e ? e : '') + k;
    var s = String(Math.round(v * 10) / 10);
    return coma ? s.replace('.', ',') : s;
  }
  function plural(w) {
    if (!w || NO_PLURAL.test(w) || ABREV.test(w)) return w;
    if (/^[A-ZÁÉÍÓÚÑ]/.test(w) || /[sx]$/i.test(w)) return w;   // marcas o ya en plural
    if (/[aeiouáéó]$/i.test(w)) return w + 's';
    if (/z$/i.test(w)) return w.slice(0, -1) + 'ces';
    if (/ón$/i.test(w)) return w.slice(0, -2) + 'ones';
    if (/[lnrdj]$/i.test(w)) return w + 'es';
    return w + 's';
  }

  // Multiplica las cantidades de un texto por n.
  function escalar(txt, n) {
    if (!(n > 1)) return txt;
    var out = '', ult = 0, m;
    NUM.lastIndex = 0;
    while ((m = NUM.exec(txt))) {
      var tok = m[1], i = m.index, antes = txt.slice(0, i), despues = txt.slice(i + tok.length);
      if (/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\d.,]$/.test(antes)) continue;          // "B12", "Omega3"
      if (/^\s?%/.test(despues) || /^:\d/.test(despues) || /\d:$/.test(antes)) continue;  // "70%", "8:30"
      var conUnidad = UNIDAD.test(despues) || MACRO.test(despues);
      if (conUnidad && POR_UNIDAD.test(despues.replace(UNIDAD, ''))) continue;
      var cuenta = /(^|[+(,;:/·]|\s[oyu])\s*$/i.test(antes) && /^\s[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/.test(despues);
      if (!conUnidad && !cuenta) continue;
      var coma = tok.indexOf(',') >= 0, max = 0;
      var nuevo = tok.split(/(\s?[–-]\s?)/).map(function (p, j) {
        if (j % 2) return p;
        var v = valor(p) * n;
        if (v > max) max = v;
        return formato(v, coma);
      }).join('');
      out += txt.slice(ult, i) + nuevo;
      ult = i + tok.length;
      if (max > 1) {
        var w = despues.match(/^(\s?)([A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+)/);
        if (w) {
          var pw = plural(w[2]);
          out += w[1] + pw; ult += w[0].length;
          // "2 plátanos mediano" → "2 plátanos medianos"
          var a = /s$/i.test(pw) && !ABREV.test(pw) && txt.slice(ult).match(/^(\s)([a-záéíóúñ]+)/i);
          if (a && ADJETIVO.test(a[2])) { out += a[1] + plural(a[2]); ult += a[0].length; }
        }
      }
    }
    return out + txt.slice(ult);
  }
  window.escalarPorcion = escalar;

  function aplicar() {
    var cnts = document.querySelectorAll('.opt .opt-cnt');
    for (var i = 0; i < cnts.length; i++) {
      var opt = cnts[i].closest('.opt'), el = opt && opt.querySelector('.opt-text');
      if (!el) continue;
      var n = parseInt(cnts[i].textContent, 10) || 0;
      var nodos = [], tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null, false), t;
      while ((t = tw.nextNode())) nodos.push(t);
      if (!el._orig || el._orig.length !== nodos.length) el._orig = nodos.map(function (x) { return x.nodeValue; });
      for (var j = 0; j < nodos.length; j++) {
        var v = escalar(el._orig[j], n);
        if (nodos[j].nodeValue !== v) nodos[j].nodeValue = v;   // solo si cambió
      }
    }
  }

  var pend = false;
  function pronto() { if (!pend) { pend = true; setTimeout(function () { pend = false; try { aplicar(); } catch (e) {} }, 0); } }
  function iniciar() {
    pronto();
    var raiz = document.getElementById('tabPanels') || document.body;
    if (window.MutationObserver) new MutationObserver(pronto).observe(raiz, { childList: true, subtree: true, characterData: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
