/* ══════════════════════════════════════════
   Peso (kg o lb) y repeticiones logradas en cada serie.
   Se carga desde paciente.js, así que aplica a todos los planes.
   El peso se sigue guardando en KG en la casilla original (oculta), para que
   el historial y los gráficos no cambien. Las reps van en <clave>-reps.
   ══════════════════════════════════════════ */
(function () {
  if (window.__seriesTracker) return;
  window.__seriesTracker = true;

  var LB = 0.45359237;
  var SEL = '.setbox input[data-key], .ew-set input[data-k], .track-set input.track-input';

  var css = document.createElement('style');
  css.textContent =
    '.hx-orig,.hx-box>.un,.hx-box>small:last-of-type:not(:first-of-type){display:none!important}' +
    '.hx-sets{display:grid!important;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px}' +
    '.hx-box{min-width:0;position:relative}' +
    '.hx-box.hx-hay{padding-top:22px}' +
    '.hx-ant{position:absolute;top:4px;right:6px;font-size:10px;font-weight:700;line-height:1.3;color:var(--navy,#1E3A8A);white-space:nowrap}' +
    '.hx-box>.prev-ref,.hx-box>.track-prev{display:none!important}' +
    '.track-set.hx-box{width:112px;flex:0 0 112px}.track-cell{flex-wrap:wrap!important;min-width:112px}.ex-table-wrap{overflow-x:auto!important}' +
    '.hx-row{display:flex;align-items:flex-end;gap:6px;width:100%}' +
    '.hx-f{display:flex;flex-direction:column;align-items:center;flex:1;min-width:0;gap:2px}' +
    '.hx-box .hx-f input{width:100%;min-width:0;text-align:center;font:inherit;font-size:18px;font-weight:600;' +
      'background:transparent;color:inherit;border:0;border-bottom:1px solid var(--line,#ddd);border-radius:0;padding:2px 0;-moz-appearance:textfield}' +
    '.hx-box .hx-f input::-webkit-outer-spin-button,.hx-box .hx-f input::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}' +
    '.hx-box .hx-f input:focus{outline:none;border-bottom-color:var(--navy,#1E3A8A)}' +
    '.hx-u{font:inherit;font-size:11px;font-weight:700;cursor:pointer;background:transparent;color:var(--navy,#1E3A8A);' +
      'border:1px solid var(--line,#ddd);border-radius:8px;padding:2px 8px}' +
    '.hx-l{font-size:11px;font-weight:600;color:var(--faint,#888);padding:3px 0}' +
    '.hx-conv{display:block;font-size:10px;color:var(--faint,#888);min-height:13px;text-align:center;width:100%}';
  document.head.appendChild(css);

  function leer(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function guardar(k, v) { try { if (v === '') localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function red(n, d) { var f = Math.pow(10, d); return Math.round(n * f) / f; }

  // La unidad se recuerda por ejercicio (mancuernas en lb, barra en kg, etc.)
  function claveUnidad(box) {
    var card = box.closest('.exq, .ew-ex, tr');
    var nm = card && card.querySelector('.nm, .ew-nm, .ex-name');
    var nombre = nm ? (nm.firstChild && nm.firstChild.textContent || nm.textContent).trim() : '';
    return 'hx-unidad:' + location.pathname + location.search + ':' + nombre;
  }

  // Lo anotado en la semana anterior (o la última anterior que tenga datos).
  function anterior(key) {
    var m = key.match(/^(.*?(?:-train-s|-train-m|-ew-w)|m)(\d+)(-.*)$/);
    if (!m) return null;
    for (var n = +m[2] - 1; n >= 0; n--) {
      var k = m[1] + n + m[3];
      var kg = parseFloat(leer(k)), r = leer(k + '-reps');
      if (!isNaN(kg) || r) return { kg: kg, reps: r };
    }
    return null;
  }

  function pintar(box) {
    var orig = box.querySelector('.hx-orig');
    var peso = box.querySelector('.hx-peso');
    var lb = leer(claveUnidad(box)) === 'lb';
    var kg = parseFloat(orig.value);
    var ant = anterior(orig.getAttribute('data-key') || orig.getAttribute('data-k'));
    box.classList.toggle('hx-hay', !!ant);
    box.querySelector('.hx-ant').textContent = !ant ? '' : 'ant. ' +
      (isNaN(ant.kg) ? '' : (lb ? red(ant.kg / LB, 1) + ' lb' : ant.kg + ' kg')) +
      (ant.reps ? ' × ' + ant.reps : '');
    if (document.activeElement !== peso) peso.value = isNaN(kg) ? '' : (lb ? red(kg / LB, 1) : kg);
    box.querySelector('.hx-u').textContent = lb ? 'lb ⇄' : 'kg ⇄';
    box.querySelector('.hx-conv').textContent = isNaN(kg) ? '' : (lb ? '= ' + red(kg, 1) + ' kg' : '= ' + red(kg / LB, 1) + ' lb');
  }

  function decorar(orig) {
    var box = orig.closest('.setbox, .ew-set, .track-set');
    if (!box || box.classList.contains('hx-box')) return;
    var key = orig.getAttribute('data-key') || orig.getAttribute('data-k');
    box.classList.add('hx-box');
    if (!box.classList.contains('track-set')) box.parentNode.classList.add('hx-sets');
    orig.classList.add('hx-orig');

    var row = document.createElement('div');
    row.className = 'hx-row';
    row.innerHTML =
      '<div class="hx-f"><input class="hx-peso" type="number" inputmode="decimal" step="any" min="0" placeholder="—" aria-label="Peso">' +
      '<button type="button" class="hx-u" title="Cambiar entre kg y libras"></button></div>' +
      '<div class="hx-f"><input class="hx-reps" type="number" inputmode="numeric" step="1" min="0" placeholder="—" aria-label="Repeticiones logradas">' +
      '<span class="hx-l">reps</span></div>';
    var conv = document.createElement('span');
    conv.className = 'hx-conv';
    orig.parentNode.insertBefore(row, orig);
    row.parentNode.insertBefore(conv, row.nextSibling);

    var tag = document.createElement('span');
    tag.className = 'hx-ant';
    tag.title = 'Semana anterior';
    box.appendChild(tag);

    var peso = row.querySelector('.hx-peso');
    var reps = row.querySelector('.hx-reps');
    reps.value = leer(key + '-reps');
    reps.addEventListener('input', function () { guardar(key + '-reps', reps.value); });

    peso.addEventListener('input', function () {
      var v = parseFloat(peso.value);
      var lb = leer(claveUnidad(box)) === 'lb';
      orig.value = isNaN(v) ? '' : (lb ? red(v * LB, 2) : v);
      orig.dispatchEvent(new Event('input', { bubbles: true })); // guarda con la función de cada página
      orig.dispatchEvent(new Event('change', { bubbles: true }));
      pintar(box);
    });

    row.querySelector('.hx-u').addEventListener('click', function (e) {
      e.preventDefault();
      var k = claveUnidad(box);
      guardar(k, leer(k) === 'lb' ? '' : 'lb');
      var card = box.closest('.exq, .ew-ex') || box.parentNode;
      card.querySelectorAll('.hx-box').forEach(pintar);
    });

    pintar(box);
  }

  function revisar() { document.querySelectorAll(SEL).forEach(decorar); }

  var pendiente = false;
  new MutationObserver(function () {
    if (pendiente) return;
    pendiente = true;
    setTimeout(function () { pendiente = false; revisar(); }, 0);
  }).observe(document.body, { childList: true, subtree: true });
  revisar();
})();
