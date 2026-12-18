/* ══════════════════════════════════════════════════════════════════════════
   MÓDULO COMPARTIDO · Comer Fuera + Progreso diario + Tope por grupo
   Se carga al final de cada página de paciente (después del motor inline).
   Trabaja sobre el DOM renderizado, por eso funciona en todas las variantes
   del motor. Requiere: guia-data.js (GUIA_CATALOG) cargado antes.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var P = (typeof PATIENT !== 'undefined') ? PATIENT : (window.PATIENT || null);
  if (!P) return;

  // Hay dos formas de plan: las que traen `comidas` directo y las que las
  // agrupan en `planes` con selector de tipo de día (descanso / entreno /
  // fondo). En el segundo caso se trabaja siempre con el plan activo, que
  // el motor de esas páginas expone en currentPlanIdx.
  var USA_PLANES = !!(P.planes && P.planes.length);
  function planActivo() {
    if (!USA_PLANES) return null;
    var i = (typeof currentPlanIdx !== 'undefined' && currentPlanIdx != null) ? currentPlanIdx : 0;
    return P.planes[i] || P.planes[0];
  }
  function COMIDAS() { var pl = planActivo(); return (pl ? pl.comidas : P.comidas) || []; }
  function MACROS() {
    var pl = planActivo();
    if (pl) return pl.macros;
    // Páginas con pre entrenos que se activan aparte (César Alfaro, Santiago
    // Prado): la meta del día es el plan base + los pre entrenos activos, que
    // la propia página calcula en calcMacros().
    if (P.preEntrenos && typeof calcMacros === 'function') { try { return calcMacros(); } catch (e) {} }
    return P.macros;
  }

  // Pre entrenos activos con alguna opción marcada: cuentan como comida hecha.
  function preTotals(out) {
    if (!P.preEntrenos || typeof toggleState === 'undefined') return;
    P.preEntrenos.forEach(function (pe) {
      if (!pe.comidas || !toggleState[pe.id]) return;
      var blk = $id('eb-' + pe.id); if (!blk) return;
      var ms = blk.querySelectorAll('.eb-meal');
      pe.comidas.forEach(function (c, i) {
        if (!ms[i] || !ms[i].querySelector('.eb-opt.selected') || c.kcal == null) return;
        out.kcal += c.kcal; out.p += c.p || 0; out.c += c.c || 0; out.g += c.g || 0;
      });
    });
  }

  if (!COMIDAS().length) return;                                  // no aplica

  var CAT = (typeof GUIA_CATALOG !== 'undefined') ? GUIA_CATALOG : [];
  var TOL = 50;
  var $id = function (i) { return document.getElementById(i); };

  var SB_URL  = 'https://hmnjtbruliluctslkndq.supabase.co';
  var SB_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imhtbmp0YnJ1bGlsdWN0c2xrbmRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE0NjAxNjksImV4cCI6MjA5NzAzNjE2OX0.IYmCcvjdlbH1L0QoSoGIpwudRehSQINR1hNoWG02Cc4';
  var SLUG = window.location.pathname.split('/').pop().replace('.html', '');

  /* ── CSS ──────────────────────────────────────────────────────────────── */
  function injectCSS() {
    if ($id('cfStyles')) return;
    var s = document.createElement('style');
    s.id = 'cfStyles';
    s.textContent = [
      '.fuera-intro{font-size:13px;color:var(--muted);background:var(--panel2);border:1px dashed var(--line);border-radius:12px;padding:14px 16px;margin:6px 0 18px;line-height:1.6}',
      '.fuera-intro b{color:var(--ink)}',
      '.fdias{display:flex;flex-wrap:wrap;gap:9px;margin-bottom:14px}',
      '.fdia{appearance:none;cursor:pointer;background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:9px 14px;color:var(--muted);font-family:Inter,sans-serif;text-align:left;transition:.2s}',
      '.fdia:hover{border-color:var(--muted);color:var(--ink)}',
      '.fdia.active{border-color:var(--navy);background:var(--panel2)}',
      '.fdia .fdn{font-weight:600;font-size:13px;display:block;line-height:1.1}',
      '.fdia .fdk{font-family:"IBM Plex Mono",monospace;font-size:10.5px;margin-top:4px;display:block;color:var(--faint)}',
      '.fdia.active .fdn,.fdia.active .fdk{color:var(--navy)}',
      '.fmeals{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:14px}',
      '.fmeal{appearance:none;cursor:pointer;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:11px 15px;color:var(--muted);font-family:Inter,sans-serif;text-align:left;transition:.2s}',
      '.fmeal:hover{border-color:var(--muted);color:var(--ink)}',
      '.fmeal.active{border-color:var(--navy);background:var(--panel2)}',
      '.fmeal .fmn{font-weight:600;font-size:15px;display:block;line-height:1.1}',
      '.fmeal .fmk{font-family:"IBM Plex Mono",monospace;font-size:11px;margin-top:5px;display:block;color:var(--faint)}',
      '.fmeal.active .fmn,.fmeal.active .fmk{color:var(--navy)}',
      '.fbudget{font-size:13px;color:var(--muted);margin:2px 0 16px}',
      '.fbudget b{color:var(--navy)}',
      '.fchips{display:flex;gap:8px;overflow-x:auto;padding-bottom:12px;scrollbar-width:none}',
      '.fchips::-webkit-scrollbar{display:none}',
      '.fchip{appearance:none;cursor:pointer;white-space:nowrap;background:var(--panel);border:1px solid var(--line);border-radius:999px;padding:6px 13px;font-size:12px;color:var(--muted);transition:.15s;flex-shrink:0}',
      '.fchip:hover{border-color:var(--muted);color:var(--ink)}',
      '.fchip.active{background:var(--navy);border-color:var(--navy);color:#fff;font-weight:600}',
      '.ffilter{display:flex;align-items:center;gap:9px;font-size:12.5px;color:var(--muted);cursor:pointer;user-select:none;margin-bottom:10px}',
      '.ffilter .fmini{width:38px;height:22px;border-radius:99px;background:var(--bg);border:1px solid var(--line);position:relative;transition:.2s;flex-shrink:0}',
      '.ffilter .fmini i{position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:var(--faint);transition:.2s}',
      '.ffilter.on .fmini{background:rgba(21,128,61,.18);border-color:var(--green)}',
      '.ffilter.on .fmini i{transform:translateX(16px);background:var(--green)}',
      '.flist{border:1px solid var(--line);border-radius:14px;overflow:hidden}',
      '.fcat{font-family:"IBM Plex Mono",monospace;font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:var(--faint);padding:12px 16px 6px;background:var(--panel2)}',
      '.fopt{display:flex;align-items:center;gap:12px;padding:12px 16px;border-top:1px solid var(--line);transition:background .15s}',
      '.fopt.sel{background:rgba(30,58,138,.09)}',
      '.fstep{display:flex;align-items:center;gap:5px;flex-shrink:0}',
      '.fqbtn{width:26px;height:26px;border-radius:7px;border:1px solid var(--line);background:var(--panel2);color:var(--ink);font-size:16px;font-weight:600;cursor:pointer;display:flex;align-items:center;justify-content:center;line-height:1;padding:0;transition:.15s}',
      '.fqbtn:hover:not(:disabled){border-color:var(--navy);color:var(--navy)}',
      '.fqbtn:disabled{opacity:.3;cursor:default}',
      '.fqn{font-family:"IBM Plex Mono",monospace;font-size:15px;font-weight:700;min-width:16px;text-align:center;color:var(--faint)}',
      '.fqn.on{color:var(--navy)}',
      '.fbody{flex:1;min-width:0}',
      '.fdish{font-weight:600;font-size:14px;color:var(--ink);line-height:1.25}',
      '.fplace{font-size:11px;color:var(--faint);margin-top:1px;text-transform:uppercase;letter-spacing:.05em}',
      '.fmac{text-align:right;flex-shrink:0;font-family:"IBM Plex Mono",monospace;font-size:11.5px;color:var(--muted);line-height:1.5}',
      '.fmac .k{color:var(--ink);font-weight:600}.fmac .p{color:var(--green)}',
      '.fbadge{font-family:"IBM Plex Mono",monospace;font-size:9.5px;font-weight:700;letter-spacing:.06em;margin-top:4px;display:block}',
      '.fbadge.in{color:var(--green)}.fbadge.out{color:#B45309}.fbadge.done{color:#15803D}',
      '.fempty{padding:26px 16px;text-align:center;color:var(--faint);font-size:12.5px;font-style:italic}',
      '.fcart{position:fixed;left:0;right:0;bottom:0;z-index:30;background:var(--panel);border-top:1px solid var(--line);box-shadow:0 -6px 24px rgba(17,20,24,.10);padding:13px 20px calc(13px + env(safe-area-inset-bottom))}',
      '.fcart .fcin{max-width:1180px;margin:0 auto;display:flex;align-items:center;gap:16px}',
      '.fcart .fcleft{flex:1;min-width:0}',
      '.fcart .fck{font-family:"Chakra Petch",sans-serif;font-weight:700;font-size:23px;color:var(--ink);line-height:1}',
      '.fcart .fck small{font-family:Inter,sans-serif;font-size:12px;color:var(--muted);font-weight:500}',
      '.fcart .fcst{font-size:12px;margin-top:5px}',
      '.fcart .fcst.ok{color:var(--green)}.fcart .fcst.low{color:var(--faint)}.fcart .fcst.over{color:var(--coral)}',
      '.fclear{background:none;border:none;color:var(--coral);font-size:11.5px;cursor:pointer;text-decoration:underline;padding:0}',
      '.fsave{background:var(--navy);color:#fff;border:none;border-radius:10px;padding:10px 18px;font-family:Inter,sans-serif;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap;transition:.15s;flex-shrink:0}',
      '.fsave:hover{opacity:.85}',
      '.fsave:disabled{opacity:.4;cursor:not-allowed}',
      '.fsave.saved{background:var(--green);color:#fff}',
      '.fcart .fcdiff{text-align:right;flex-shrink:0}',
      '.fcart .fcdiff .fcn{font-family:"Chakra Petch",sans-serif;font-weight:700;font-size:27px;line-height:1;color:var(--navy)}',
      '.fcart .fcdiff .fcl{font-family:"IBM Plex Mono",monospace;font-size:9.5px;letter-spacing:.12em;text-transform:uppercase;color:var(--faint);margin-top:3px}',
      '.pmac{font-family:"IBM Plex Mono",monospace;font-size:11.5px;margin-top:5px;color:var(--muted)}',
      '.gcount{font-family:"IBM Plex Mono",monospace;font-size:10px;font-weight:600;color:var(--faint);margin-left:4px}',
      '.gcount.full{color:var(--navy)}',
      '.fsearch-wrap{margin-bottom:12px}',
      '.fsearch{width:100%;box-sizing:border-box;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:11px 16px;font-family:Inter,sans-serif;font-size:14px;color:var(--ink);outline:none;transition:.2s}',
      '.fsearch:focus{border-color:var(--navy)}',
      '.fsearch::placeholder{color:var(--faint)}',
      '.fchips-hide{display:none}',
      '.opt.cf-block{opacity:.45}',
      '#tab-plan .cf-spacer,#tab-fuera .cf-spacer{height:104px}',
      '.meal-done-btn{width:34px;height:34px;border-radius:50%;background:transparent;border:1.5px solid var(--line);color:var(--faint);cursor:pointer;display:flex;align-items:center;justify-content:center;transition:.2s;flex-shrink:0;padding:0;margin-left:10px}',
      '.meal-done-btn:hover{border-color:var(--navy);color:var(--navy)}',
      '.meal-done-btn.on{background:rgba(30,58,138,.18);border-color:var(--navy);color:var(--navy)}'
    ].join('\n');
    document.head.appendChild(s);
  }

  /* ── Utilidades de grupo (leen el DOM, agnósticas del motor) ──────────── */
  function groupInfo(pick) {
    var opts = pick.querySelectorAll('.opt');
    var max = 0, count = 0;
    // data-max puede estar en el contenedor .options (unos motores) o en cada .opt (otros)
    var optsEl = pick.querySelector('.options');
    if (optsEl) { var m0 = parseInt(optsEl.getAttribute('data-max'), 10); if (!isNaN(m0)) max = m0; }
    for (var i = 0; i < opts.length; i++) {
      var dm = parseInt(opts[i].getAttribute('data-max'), 10);
      if (!isNaN(dm) && dm > max) max = dm;
      var c = opts[i].querySelector('.opt-cnt');
      if (c) count += (parseInt(c.textContent, 10) || 0);
      else if (opts[i].classList.contains('selected')) count += 1;
    }
    if (max <= 0) max = Infinity;            // sin dato fiable → no capear
    return { max: max, count: count, opts: opts };
  }

  /* ── 1) TOPE POR GRUPO ────────────────────────────────────────────────── */
  function capClicks() {
    document.addEventListener('click', function (e) {
      try {
        var t = e.target;
        if (!t || !t.closest) return;
        var opt = t.closest('.opt'); if (!opt) return;
        var pick = t.closest('.pick'); if (!pick) return;
        var gi = groupInfo(pick);
        if (gi.count < gi.max) return;                 // todavía hay cupo

        var btn = t.closest('.opt-btn');
        var increasing;
        if (btn) increasing = (btn.textContent || '').trim().indexOf('+') === 0;
        else     increasing = !opt.classList.contains('selected');
        if (!increasing) return;                       // restar/desmarcar: permitido
        if (!btn && gi.max === 1) return;              // radio switch: lo maneja toggleOpt

        e.preventDefault(); e.stopPropagation();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        opt.classList.add('cf-block');
        setTimeout(function () { opt.classList.remove('cf-block'); }, 220);
      } catch (err) { /* nunca bloquear por un error */ }
    }, true);
  }

  /* Etiqueta x/max y + deshabilitado */
  function decorateGroups() {
    var picks = document.querySelectorAll('#tab-plan .pick');
    for (var i = 0; i < picks.length; i++) {
      var pick = picks[i], gi = groupInfo(pick);
      var k = pick.querySelector('.k'); if (!k) continue;
      var finite = isFinite(gi.max);
      var full = finite && gi.count >= gi.max;
      var tag = k.querySelector('.gcount');
      if (finite) {
        if (!tag) { tag = document.createElement('span'); tag.className = 'gcount'; k.appendChild(tag); }
        // Solo se escribe si cambió: cada escritura despierta al observador
        // del plan, y escribir siempre lo dejaba corriendo sin parar.
        var gTxt = ' ' + gi.count + '/' + gi.max, gCls = 'gcount' + (full ? ' full' : '');
        if (tag.textContent !== gTxt) tag.textContent = gTxt;
        if (tag.className !== gCls) tag.className = gCls;
      } else if (tag) { tag.remove(); }
      for (var j = 0; j < gi.opts.length; j++) {
        var btns = gi.opts[j].querySelectorAll('.opt-btn');
        for (var b = 0; b < btns.length; b++) {
          if ((btns[b].textContent || '').trim().indexOf('+') === 0) btns[b].disabled = full;
        }
      }
    }
  }

  /* ── 2) BARRA DE PROGRESO DEL DÍA ─────────────────────────────────────── */
  // Peso calórico aproximado de una porción según el tipo de grupo. No se usa
  // como valor absoluto: solo fija la proporción entre grupos, y luego todo se
  // escala a las kcal declaradas de la comida. Sin esto, marcar la proteína
  // (150 g de pollo) pesaba lo mismo que marcar las verduras.
  var PESO_PORCION = [
    { re: /carbohidrato|carbo\b/i,  w: 78  },
    { re: /prote[ií]na/i,           w: 165 },
    { re: /frutos secos|semillas/i, w: 45  },
    { re: /grasa/i,                 w: 50  },
    { re: /fruta|berries/i,         w: 60  },
    { re: /verdura|ensalada/i,      w: 35  },
    { re: /l[áa]cteo|yogurt|leche/i, w: 90 },
  ];
  function pesoPorcion(label) {
    for (var i = 0; i < PESO_PORCION.length; i++) if (PESO_PORCION[i].re.test(label)) return PESO_PORCION[i].w;
    return 80;
  }
  function etiquetaGrupo(pick) {
    var k = pick.querySelector('.k');
    return k ? k.textContent : '';
  }

  // Peso aproximado en kcal de una porción de cada grupo. Sirve para repartir
  // las kcal de la comida entre sus grupos: una porción de proteína pesa mucho
  // más que una de verduras, así que marcarlas no puede valer lo mismo.
  // El orden importa: las etiquetas más específicas van primero.
  var PESO_PORCION = [
    { re: /frutos secos|semillas/i,  w: 45 },
    { re: /l[áa]cteo|yogurt|leche/i, w: 90 },
    { re: /carbohidrato|carbo\b/i,   w: 80 },
    { re: /prote[ií]na/i,            w: 165 },
    { re: /grasa/i,                  w: 50 },
    { re: /verdura|ensalada/i,       w: 35 },
    { re: /fruta|berries|dulce/i,    w: 60 },
  ];
  function pesoPorcion(label) {
    for (var i = 0; i < PESO_PORCION.length; i++) {
      if (PESO_PORCION[i].re.test(label)) return PESO_PORCION[i].w;
    }
    return 60;
  }

  // Qué fracción de la comida lleva marcada. Devuelve null cuando la comida no
  // tiene grupos elegibles (p. ej. un pre entreno de un solo item con max:0),
  // y en ese caso se decide solo con el botón de comida consumida.
  function mealFraction(mealEl) {
    var picks = mealEl.querySelectorAll('.pick');
    var totW = 0, gotW = 0;
    for (var i = 0; i < picks.length; i++) {
      var kEl = picks[i].querySelector('.k');
      if (!kEl) continue;
      var max = 0, cnt = 0;
      var gc = kEl.querySelector('.gcount');
      if (gc) {
        var m = gc.textContent.match(/(\d+)\s*\/\s*(\d+)/);
        if (m) { cnt = +m[1]; max = +m[2]; }
      }
      if (!max) {
        var opts = picks[i].querySelectorAll('.opt');
        for (var o = 0; o < opts.length; o++) {
          var dm = +(opts[o].getAttribute('data-max') || 0);
          if (dm > max) max = dm;
        }
        var conCont = picks[i].querySelectorAll('.opt[data-count]');
        if (conCont.length) {
          cnt = 0;
          for (var d2 = 0; d2 < conCont.length; d2++) cnt += +(conCont[d2].getAttribute('data-count') || 0);
        } else {
          cnt = picks[i].querySelectorAll('.opt.selected').length;
        }
      }
      if (!max) continue;
      var w = pesoPorcion(kEl.textContent.replace(/\d+\s*\/\s*\d+/, ''));
      totW += max * w;
      gotW += Math.min(cnt, max) * w;
    }
    if (totW === 0) return null;
    return gotW / totW;
  }

  function progressTotals() {
    var out = { kcal: 0, p: 0, c: 0, g: 0 };
    var meals = document.querySelectorAll('#tab-plan .meal[data-mealid]');
    for (var i = 0; i < meals.length; i++) {
      var mid = meals[i].getAttribute('data-mealid');
      var data = null;
      var _cs = COMIDAS();
      for (var d = 0; d < _cs.length; d++) if (_cs[d].id === mid) data = _cs[d];
      if (!data || data.kcal == null) continue;
      // El botón de "comida consumida" cuenta la comida completa; si no, se
      // suma la parte proporcional de lo que lleve marcado.
      var f = meals[i].dataset.mealDone === '1' ? 1 : (mealFraction(meals[i]) || 0);
      if (f <= 0) continue;
      out.kcal += data.kcal * f;
      out.p += (data.p || 0) * f;
      out.c += (data.c || 0) * f;
      out.g += (data.g || 0) * f;
    }
    preTotals(out);
    out.kcal = Math.round(out.kcal); out.p = Math.round(out.p);
    out.c = Math.round(out.c); out.g = Math.round(out.g);
    return out;
  }

  function renderProgress() {
    var panel = $id("tab-plan"); if (!panel || !MACROS()) return;
    if (!panel.querySelector('.cf-spacer')) {
      var sp = document.createElement('div'); sp.className = 'cf-spacer'; panel.appendChild(sp);
    }
    var m = MACROS(), t = progressTotals();
    var rest = Math.max(0, m.kcal - t.kcal), done = rest === 0 && t.kcal > 0;
    var stTxt = done ? '¡Completaste tu día! 🎯'
      : t.kcal > 0 ? 'Te faltan ' + rest + ' kcal por marcar.'
      : 'Marca tus opciones y ve sumando.';
    var bar = $id('cfProgress');
    if (!bar) {
      bar = document.createElement('div'); bar.id = 'cfProgress'; bar.className = 'fcart';
      panel.appendChild(bar);
    }
    var macroRow = (m.p != null)
      ? '<div class="pmac">P <b style="color:var(--m-p,var(--green))">' + t.p + '</b>/' + m.p + 'g &nbsp;·&nbsp; ' +
        'C <b style="color:var(--m-c,var(--cyan))">' + t.c + '</b>/' + m.c + 'g &nbsp;·&nbsp; ' +
        'G <b style="color:var(--m-g,var(--amber))">' + t.g + '</b>/' + m.g + 'g</div>'
      : '';
    var html =
      '<div class="fcin"><div class="fcleft">' +
        '<div class="fck">' + t.kcal + ' <small>/ ' + m.kcal + ' kcal</small></div>' +
        macroRow +
        '<div class="fcst ' + (done ? 'ok' : 'low') + '">' + stTxt + '</div>' +
      '</div><div class="fcdiff"><div class="fcn">' + rest + '</div><div class="fcl">restantes</div></div></div>';
    if (bar._html !== html) { bar._html = html; bar.innerHTML = html; }
    // Aviso para el encabezado del paciente (paciente-ui.js), que muestra el mismo avance.
    try { document.dispatchEvent(new CustomEvent('cf:progreso')); } catch (e) {}
  }

  // El encabezado del paciente (paciente-ui.js) lee de aquí el avance del día.
  window.cfResumenDia = function () { return { m: MACROS(), t: progressTotals() }; };
  window.cfMealFraction = mealFraction;

  /* ── 3) PESTAÑA COMER FUERA ───────────────────────────────────────────── */
  var st = { mealIds: [], cat: 'Todas', soloEntran: true, qty: {}, query: '' };
  function fMeals() { return COMIDAS().filter(function (m) { return m.kcal != null; }); }
  function fCats() {
    var seen = {}, out = ['Todas'];
    for (var i = 0; i < CAT.length; i++) if (!seen[CAT[i].cat]) { seen[CAT[i].cat] = 1; out.push(CAT[i].cat); }
    return out;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
    return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }

  function addTab() {
    var nav = $id('tabNav'), panels = $id('tabPanels');
    if (!nav || !panels || $id('tab-fuera')) return false;
    var n = nav.querySelectorAll('.tab').length + 1;
    var btn = document.createElement('button');
    btn.className = 'tab'; btn.id = 'cfTabBtn';
    btn.innerHTML = '<span class="tnum">' + (n < 10 ? '0' : '') + n + '</span> Comer Fuera';
    btn.addEventListener('click', function () {
      if (typeof showTab === 'function') showTab('fuera', btn);
      else {
        var ps = document.querySelectorAll('.panel'), ts = document.querySelectorAll('.tab');
        for (var i = 0; i < ps.length; i++) ps[i].classList.remove('active');
        for (var j = 0; j < ts.length; j++) ts[j].classList.remove('active');
        $id('tab-fuera').classList.add('active'); btn.classList.add('active');
      }
      renderFuera();
    });
    nav.appendChild(btn);
    var p = document.createElement('div'); p.id = 'tab-fuera'; p.className = 'panel';
    panels.appendChild(p);
    return true;
  }

  function renderFuera() {
    var panel = $id('tab-fuera'); if (!panel) return;
    var meals = fMeals();
    if (!st.mealIds.length && meals.length) st.mealIds = [meals[0].id];
    // comidas seleccionadas → presupuesto = suma de sus kcal
    var selMeals = meals.filter(function (m) { return st.mealIds.indexOf(m.id) >= 0; });
    var budget = 0, mealNames = [];
    selMeals.forEach(function (m) { budget += (m.kcal || 0); mealNames.push(m.nombre); });
    if (!budget) budget = 500;
    var mealLabel = mealNames.join(' + ');

    var S = 0, PR = 0, nPort = 0;
    for (var k in st.qty) {
      if (!st.qty[k] || !CAT[k]) continue;
      S += CAT[k].kcal * st.qty[k]; PR += CAT[k].p * st.qty[k]; nPort += st.qty[k];
    }
    var diff = budget - S;

    var mealsHtml = meals.map(function (m) {
      return '<button class="fmeal' + (st.mealIds.indexOf(m.id) >= 0 ? ' active' : '') + '" data-mid="' + esc(m.id) + '">' +
        '<span class="fmn">' + esc(m.nombre) + '</span><span class="fmk">~' + m.kcal + ' kcal</span></button>';
    }).join('');

    // Selector de tipo de día: sin él no se ve con qué presupuesto se está
    // trabajando ni se puede cambiar sin volver a la pestaña del plan.
    var diasHtml = '';
    if (USA_PLANES) {
      var act = planActivo();
      diasHtml = '<div class="fdias">' + P.planes.map(function (pl, i) {
        var on = pl === act;
        return '<button class="fdia' + (on ? ' active' : '') + '" data-pidx="' + i + '">' +
          '<span class="fdn">' + esc(pl.label) + '</span>' +
          '<span class="fdk">' + (pl.macros && pl.macros.kcal ? pl.macros.kcal + ' kcal' : esc(pl.sub || '')) + '</span></button>';
      }).join('') + '</div>';
    }

    var chipsHtml = fCats().map(function (c) {
      return '<button class="fchip' + (st.cat === c ? ' active' : '') + '" data-cat="' + esc(c) + '">' + esc(c) + '</button>';
    }).join('');

    var q = st.query.toLowerCase().trim();
    var opts = [];
    for (var x = 0; x < CAT.length; x++) {
      var o = CAT[x];
      if (q) {
        if (!((o.dish + ' ' + o.rest + ' ' + (o.qty || '')).toLowerCase().indexOf(q) >= 0)) continue;
      } else {
        if (st.cat !== 'Todas' && o.cat !== st.cat) continue;
      }
      if (st.soloEntran && !(st.qty[x] > 0) && (S + o.kcal > budget + TOL)) continue;
      opts.push({ o: o, i: x });
    }
    opts.sort(function (a, b) { return a.o.kcal - b.o.kcal; });

    var listHtml, last = null;
    if (!CAT.length) listHtml = '<div class="fempty">No se pudo cargar el catálogo (guia-data.js).</div>';
    else if (!opts.length) listHtml = '<div class="fempty">Nada más entra en lo que te queda. Quita una porción o desactiva “solo las que entran”.</div>';
    else listHtml = opts.map(function (e) {
      var o = e.o, n = st.qty[e.i] || 0, tAdd = S + o.kcal, bc, bt;
      if (Math.abs(budget - tAdd) <= TOL) { bc = 'done'; bt = 'COMPLETA ✓'; }
      else if (tAdd <= budget + TOL)      { bc = 'in';   bt = 'ENTRA'; }
      else                                { bc = 'out';  bt = 'SE PASA'; }
      var lbl = (st.cat === 'Todas' && o.cat !== last) ? '<div class="fcat">' + esc(o.cat) + '</div>' : '';
      last = o.cat;
      return lbl + '<div class="fopt' + (n > 0 ? ' sel' : '') + '">' +
        '<div class="fstep">' +
          '<button class="fqbtn" data-i="' + e.i + '" data-act="dec"' + (n < 1 ? ' disabled' : '') + '>−</button>' +
          '<span class="fqn' + (n > 0 ? ' on' : '') + '">' + n + '</span>' +
          '<button class="fqbtn" data-i="' + e.i + '" data-act="inc">+</button>' +
        '</div>' +
        '<div class="fbody"><div class="fdish">' + esc(o.dish) + '</div><div class="fplace">' +
          esc(o.rest) + (o.qty ? ' · ' + esc(o.qty) : '') + '</div></div>' +
        '<div class="fmac"><span class="k">' + o.kcal + ' kcal</span> · <span class="p">' + o.p + 'g P</span>' +
          '<span class="fbadge ' + bc + '">' + bt + '</span></div></div>';
    }).join('');

    var stCls = 'low', stTxt = 'Elige lo que vas a comer y ve sumando.';
    if (S > 0) {
      if (Math.abs(diff) <= TOL) { stCls = 'ok'; stTxt = 'En objetivo (±50 kcal). ¡Listo!'; }
      else if (diff > TOL)       { stTxt = 'Te faltan ' + diff + ' kcal — complementa con algo de la lista.'; }
      else                       { stCls = 'over'; stTxt = 'Te pasaste ' + (-diff) + ' kcal del presupuesto.'; }
    }

    panel.innerHTML =
      '<div class="wrap"><section>' +
      '<div class="sec-h"><span class="ix">01</span><h2>Comer fuera sin salirte del plan</h2><div class="rule"></div></div>' +
      '<div class="fuera-intro">Elige <b>una o más comidas</b> (tócalas para juntarlas y sumar su presupuesto, ej. Almuerzo + Snack). Usa <b>− / +</b> para sumar porciones (puedes <b>repetir la misma</b>). Abajo ves cuántas kcal llevas vs. las disponibles. Badge <b style="color:var(--navy)">COMPLETA ✓</b> = te deja justo (±50 kcal).</div>' +
      diasHtml +
      '<div class="fmeals">' + mealsHtml + '</div>' +
      '<div class="fbudget">Presupuesto de <b>' + esc(mealLabel) + '</b>: <b>~' + budget + ' kcal</b>' + (selMeals.length > 1 ? ' <span style="color:var(--faint)">(' + selMeals.length + ' comidas juntas)</span>' : '') + '</div>' +
      '<div class="fsearch-wrap"><input class="fsearch" id="cfSearch" type="search" placeholder="🔍 Buscar plato, restaurante..." value="' + esc(st.query) + '"></div>' +
      '<div class="fchips' + (q ? ' fchips-hide' : '') + '">' + chipsHtml + '</div>' +
      '<div class="ffilter' + (st.soloEntran ? ' on' : '') + '" id="cfFilter"><div class="fmini"><i></i></div><span>Solo las que entran en lo que te queda</span></div>' +
      '<div class="flist">' + listHtml + '</div><div class="cf-spacer"></div>' +
      '</section></div>' +
      '<div class="fcart"><div class="fcin"><div class="fcleft">' +
        '<div class="fck">' + S + ' <small>/ ' + budget + ' kcal · ' + PR + 'g P</small></div>' +
        '<div class="fcst ' + stCls + '">' + stTxt + (nPort ? ' · <button class="fclear" id="cfClear">limpiar (' + nPort + ')</button>' : '') + '</div>' +
      '</div><div class="fcdiff"><div class="fcn">' + Math.abs(diff) + '</div><div class="fcl">' +
        (diff > 0 ? 'te faltan' : diff < 0 ? 'te pasas' : 'exacto') + ' kcal</div></div>' +
      (nPort > 0 ? '<button class="fsave" id="cfSave">Guardar lo que comí</button>' : '') +
      '</div></div>';

    panel.querySelectorAll('.fdia').forEach(function (b) {
      b.onclick = function () {
        var idx = parseInt(b.getAttribute('data-pidx'), 10);
        if (isNaN(idx)) return;
        // Cambia el plan activo del motor de la página y sincroniza sus
        // botones, para que la pestaña del plan quede igual al volver.
        var pb = document.querySelectorAll('.planbtn')[idx];
        if (typeof setPlan === 'function' && pb) setPlan(idx, pb);
        else if (typeof currentPlanIdx !== 'undefined') currentPlanIdx = idx;
        // Las comidas del modo nuevo pueden no existir en el anterior.
        var ids = COMIDAS().map(function (m) { return m.id; });
        st.mealIds = st.mealIds.filter(function (i) { return ids.indexOf(i) >= 0; });
        renderFuera();
        renderProgress();
      };
    });
    panel.querySelectorAll('.fmeal').forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-mid'), pos = st.mealIds.indexOf(id);
        if (pos >= 0) { if (st.mealIds.length > 1) st.mealIds.splice(pos, 1); } // no dejar sin comidas
        else st.mealIds.push(id);
        renderFuera();
      };
    });
    panel.querySelectorAll('.fchip').forEach(function (b) {
      b.onclick = function () { st.cat = b.getAttribute('data-cat'); renderFuera(); };
    });
    panel.querySelectorAll('.fqbtn').forEach(function (b) {
      b.onclick = function () {
        var i = b.getAttribute('data-i'), cur = st.qty[i] || 0;
        st.qty[i] = b.getAttribute('data-act') === 'inc' ? cur + 1 : Math.max(0, cur - 1);
        renderFuera();
      };
    });
    var f = $id('cfFilter'); if (f) f.onclick = function () { st.soloEntran = !st.soloEntran; renderFuera(); };
    var fs = $id('cfSearch'); if (fs) fs.oninput = function () { st.query = fs.value; renderFuera(); fs.focus(); };
    var c = $id('cfClear');  if (c) c.onclick = function () { st.qty = {}; renderFuera(); };
    var sv = $id('cfSave');  if (sv) sv.onclick = guardarRegistro;
  }

  /* ── Guardar registro en Supabase ─────────────────────────────────────── */
  function guardarRegistro() {
    var btn = $id('cfSave'); if (!btn) return;
    var items = [];
    var kcalTotal = 0, protTotal = 0;
    for (var k in st.qty) {
      if (!st.qty[k] || !CAT[k]) continue;
      items.push({ dish: CAT[k].dish, rest: CAT[k].rest, qty: st.qty[k], kcal: CAT[k].kcal, p: CAT[k].p });
      kcalTotal += CAT[k].kcal * st.qty[k];
      protTotal += CAT[k].p * st.qty[k];
    }
    if (!items.length) return;

    var selMeals = COMIDAS().filter(function (m) { return st.mealIds.indexOf(m.id) >= 0; });
    var comidas = selMeals.map(function (m) { return m.nombre; });

    btn.disabled = true;
    btn.textContent = 'Guardando…';

    fetch(SB_URL + '/rest/v1/registros_fuera', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SB_ANON,
        'Authorization': 'Bearer ' + SB_ANON,
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify({
        paciente: SLUG,
        comidas: comidas,
        items: items,
        kcal_total: Math.round(kcalTotal),
        proteina_total: Math.round(protTotal)
      })
    }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      btn.textContent = '¡Guardado ✓';
      btn.classList.add('saved');
      setTimeout(function () {
        st.qty = {};
        renderFuera();
      }, 1800);
    }).catch(function () {
      btn.disabled = false;
      btn.textContent = 'Error — reintentar';
    });
  }

  /* ── Toggle "comida marcada" ──────────────────────────────────────────── */
  function mealDoneKey() {
    var d = new Date();
    return SLUG + '-meal-done-' + d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
  }
  function loadMealDone() { try { return JSON.parse(localStorage.getItem(mealDoneKey()) || '{}'); } catch(e) { return {}; } }
  function saveMealDone(s) { try { localStorage.setItem(mealDoneKey(), JSON.stringify(s)); } catch(e) {} }

  function injectMealDones() {
    var state = loadMealDone();
    var meals = document.querySelectorAll('#tab-plan .meal[data-mealid]');
    for (var i = 0; i < meals.length; i++) {
      var meal = meals[i];
      var mid = meal.getAttribute('data-mealid');
      meal.dataset.mealDone = state[mid] ? '1' : '0';
      var existing = meal.querySelector('.meal-done-btn');
      if (existing) { existing.classList.toggle('on', !!state[mid]); continue; }
      var top = meal.querySelector('.top');
      if (!top) continue;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'meal-done-btn' + (state[mid] ? ' on' : '');
      btn.title = 'Marcar comida como consumida';
      btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
      (function(m, b) {
        b.addEventListener('click', function(e) {
          e.stopPropagation(); e.preventDefault();
          var s = loadMealDone(), id = m.getAttribute('data-mealid');
          s[id] = !s[id];
          m.dataset.mealDone = s[id] ? '1' : '0';
          b.classList.toggle('on', !!s[id]);
          saveMealDone(s);
          redecorate();
        });
      })(meal, btn);
      top.appendChild(btn);
    }
  }

  /* ── Arranque ─────────────────────────────────────────────────────────── */
  function redecorate() { try { decorateGroups(); injectMealDones(); renderProgress(); } catch (e) {} }

  function boot() {
    injectCSS();
    addTab();
    capClicks();
    redecorate();
    // Reintentos: algunos motores agregan data-max / re-renderizan el plan
    // después de este boot (cambio de atributo que el observer no capta).
    [200, 600, 1200, 2200].forEach(function (t) { setTimeout(redecorate, t); });
    var plan = $id('tab-plan');
    if (plan && window.MutationObserver) {
      var mo = new MutationObserver(function () {
        if (mo._busy) return; mo._busy = true;
        setTimeout(function () { redecorate(); mo._busy = false; }, 0);
      });
      mo.observe(plan, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 60); });
  else setTimeout(boot, 60);
})();
