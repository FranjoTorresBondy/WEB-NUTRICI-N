/* ══════════════════════════════════════════════════════════════════════════
   DISEÑO DE LA PÁGINA DEL PACIENTE
   · Encabezado azul con la marca, saludo y el avance del día (anillo + macros).
   · Menú inferior con íconos en el celular (Plan, Entreno, Progreso, Guía, Más).
   · Avance por comida ("1 de 3 listos") y grupos en palabras simples
     ("Escoge 03 · Carbohidrato" → "Elige 3 porciones de carbohidrato").
   Trabaja sobre lo que ya arma cada página, así sirve para todas las
   plantillas. Lo carga paciente.js; los estilos están en paciente.css.
   El avance del día lo calcula comer-fuera.js (window.cfResumenDia).
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__hxUi) return;
  window.__hxUi = true;

  var $ = function (i) { return document.getElementById(i); };
  var MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  function pac() { return (typeof PATIENT !== 'undefined') ? PATIENT : (window.PATIENT || null); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  // Escribe solo si cambió: cada escritura despierta a los observadores del plan.
  function poner(el, html) { if (el && el._hx !== html) { el._hx = html; el.innerHTML = html; } }

  function icono(trazos) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + trazos + '</svg>'; }
  var ICONOS = {
    plan:  icono('<path d="M3.5 11.5h17a8.5 8.5 0 0 1-17 0z"/><path d="M8 7.5c0-1.4 1-1.8 1-3.2M12 7.5c0-1.4 1-1.8 1-3.2M16 7.5c0-1.4 1-1.8 1-3.2"/>'),
    train: icono('<path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>'),
    prog:  icono('<path d="M4 19.5h16"/><path d="M5 15l4.2-4.2 3.2 3.2L19 7.5"/><path d="M15 7.5h4v4"/>'),
    guia:  icono('<path d="M5 4.5h9.5a4 4 0 0 1 4 4v11H9a4 4 0 0 1-4-4z"/><path d="M9 9.5h6M9 13.5h4"/>'),
    mas:   icono('<circle cx="5" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.6" fill="currentColor" stroke="none"/>')
  };

  /* ── 1) ENCABEZADO ─────────────────────────────────────────────────────── */
  function fechaCorta(f) {
    var m = String(f || '').match(/(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{2,4})/);
    return (m && +m[2] >= 1 && +m[2] <= 12) ? (+m[1]) + ' ' + MESES[+m[2] - 1] : '';
  }
  function primerNombre(P) {
    if (!P || !P.nombre) return '';
    var n = String(P.nombre).replace(/<[^>]*>/g, ' ').trim().split(/\s+/)[0] || '';
    return n ? n.charAt(0).toUpperCase() + n.slice(1).toLowerCase() : '';
  }

  function armarHero() {
    var hero = document.querySelector('header.hero');
    if (!hero) return;
    var P = pac();
    if (!$('hxTop')) {
      hero.classList.add('hx');
      var top = document.createElement('div');
      top.id = 'hxTop'; top.className = 'hx-top';
      hero.insertBefore(top, hero.firstChild);
      var hola = document.createElement('div');
      hola.id = 'hxHola'; hola.className = 'hx-hola'; hola.setAttribute('aria-hidden', 'true');
      var h1 = $('heroNombre');
      if (h1 && h1.parentNode === hero) hero.insertBefore(hola, h1); else top.insertAdjacentElement('afterend', hola);
      var hoy = document.createElement('div');
      hoy.id = 'hxHoy'; hoy.className = 'hx-hoy'; hoy.hidden = true;
      hero.appendChild(hoy);
      vigilarHoy(hoy);
    }
    var f = fechaCorta(P && P.fecha);
    poner($('hxTop'), '<span class="hx-marca">Franjo Nutrición</span>' +
      (f ? '<span class="hx-fecha">Plan del ' + f + '</span>' : ''));
    var nom = primerNombre(P);
    poner($('hxHola'), nom ? 'Hola, ' + esc(nom) : '');
    hero.classList.toggle('hx-con-fecha', !!f);
    hero.classList.toggle('hx-con-nombre', !!nom);
  }

  var RADIO = 27, VUELTA = 2 * Math.PI * RADIO;
  function pintarHoy() {
    var box = $('hxHoy');
    if (!box) return;
    var r = null;
    if (typeof window.cfResumenDia === 'function') { try { r = window.cfResumenDia(); } catch (e) { r = null; } }
    if (!r || !r.m || !r.m.kcal || !r.t) {
      box.hidden = true;
      document.body.classList.remove('hx-hoy-on');
      return;
    }
    var m = r.m, t = r.t;
    var frac = Math.max(0, Math.min(1, t.kcal / m.kcal));
    var faltan = Math.max(0, m.kcal - t.kcal);
    var titulo = t.kcal <= 0 ? 'Hoy · marca lo que comes'
      : faltan > 0 ? 'Hoy te faltan <b>' + faltan + ' kcal</b>'
      : '<b>Completaste tu día</b>';
    function barra(cls, nombre, v, meta) {
      var w = meta ? Math.min(100, Math.round(v / meta * 100)) : 0;
      return '<div class="hx-bar ' + cls + '"><div class="hx-bar-txt"><span>' + nombre + '</span>' +
        '<span><b>' + v + '</b> / ' + meta + ' g</span></div>' +
        '<div class="hx-bar-tr"><i style="width:' + w + '%"></i></div></div>';
    }
    poner(box,
      '<div class="hx-anillo" role="img" aria-label="Llevas ' + t.kcal + ' de ' + m.kcal + ' kcal hoy">' +
        '<svg viewBox="0 0 64 64" aria-hidden="true"><circle class="hx-an-fondo" cx="32" cy="32" r="' + RADIO + '"/>' +
        '<circle class="hx-an-valor" cx="32" cy="32" r="' + RADIO + '" stroke-dasharray="' +
          (VUELTA * frac).toFixed(1) + ' ' + VUELTA.toFixed(1) + '"/></svg>' +
        '<div class="hx-an-txt"><b>' + t.kcal + '</b><span>de ' + m.kcal + ' kcal</span></div>' +
      '</div>' +
      '<div class="hx-hoy-der"><div class="hx-hoy-tit">' + titulo + '</div>' +
        (m.p != null ? barra('p', 'Proteína', t.p, m.p) + barra('c', 'Carbohidratos', t.c, m.c) + barra('g', 'Grasas', t.g, m.g) : '') +
      '</div>');
    box.hidden = false;
    document.body.classList.add('hx-hoy-on');
  }

  // Mientras el resumen del encabezado está a la vista, la barra fija de abajo sobra.
  function vigilarHoy(box) {
    if (!('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (ents) {
      var e = ents[ents.length - 1];
      document.body.classList.toggle('hx-hoy-visible', !!(e.isIntersecting && !box.hidden));
    }, { threshold: 0.35 }).observe(box);
  }

  /* ── 2) COMIDAS: grupos en palabras simples y avance por comida ────────── */
  var CATEGORIAS = /^(carbohidrato|grasa|prote[ií]na|fruta|verdura|frutos secos|l[áa]cteo|dulce)/i;
  function textoGrupo(txt) {
    var m = String(txt).match(/^\s*Escoge\s*(\d+)?\s*(?:[·\-–]\s*(.*?))?\s*$/i);
    if (!m) return null;
    var n = m[1] ? parseInt(m[1], 10) : null, resto = (m[2] || '').trim();
    if (!resto) return n != null ? 'Elige ' + n : null;
    if (n == null) return resto;
    if (CATEGORIAS.test(resto)) return 'Elige ' + n + (n === 1 ? ' porción de ' : ' porciones de ') + resto.toLowerCase();
    if (/^opci[oó]n\b/i.test(resto)) {
      var r = resto.toLowerCase();
      return 'Elige ' + n + ' ' + (n === 1 ? r : r.replace(/^opci[oó]n/, 'opciones'));
    }
    return 'Elige ' + n + ' · ' + resto;
  }
  function decorarGrupos() {
    var ks = document.querySelectorAll('.pick .k');
    for (var i = 0; i < ks.length; i++) {
      var k = ks[i];
      if (k._hxGrupo) continue;
      k._hxGrupo = true;
      for (var c = k.firstChild; c; c = c.nextSibling) {
        if (c.nodeType === 3 && c.nodeValue.trim()) {
          var nuevo = textoGrupo(c.nodeValue);
          if (nuevo) c.nodeValue = nuevo + ' ';
          break;
        }
      }
    }
  }

  function decorarComidas() {
    var comidas = document.querySelectorAll('#tab-plan .meal[data-mealid]');
    for (var i = 0; i < comidas.length; i++) {
      var ml = comidas[i];
      var cuentas = ml.querySelectorAll('.pick .gcount');
      if (!cuentas.length) continue;
      var tot = cuentas.length, ok = 0;
      for (var j = 0; j < cuentas.length; j++) if (cuentas[j].classList.contains('full')) ok++;
      var hecha = ml.dataset.mealDone === '1';
      var frac = hecha ? 1 : ok / tot;
      if (!hecha && typeof window.cfMealFraction === 'function') {
        try { var fr = window.cfMealFraction(ml); if (fr != null) frac = fr; } catch (e) {}
      }
      var lista = hecha || ok === tot;
      var el = ml.querySelector('.hx-mprog');
      if (!el) {
        var top = ml.querySelector('.top');
        if (!top) continue;
        el = document.createElement('div');
        top.insertAdjacentElement('afterend', el);
      }
      var cls = 'hx-mprog' + (lista ? ' lista' : '');
      if (el.className !== cls) el.className = cls;
      poner(el, '<div class="hx-mp-tr"><i style="width:' + Math.round(frac * 100) + '%"></i></div>' +
        '<span>' + (lista ? 'Lista ✓' : ok + ' de ' + tot + ' listos') + '</span>');
    }
  }

  /* ── 3) MENÚ INFERIOR (celular) ────────────────────────────────────────── */
  function idDeTab(btn) {
    if (btn.id === 'cfTabBtn') return 'fuera';
    if (btn.id === 'rpTabBtn') return 'recetario';
    var m = (btn.getAttribute('onclick') || '').match(/showTab\(\s*['"]([\w-]+)['"]/);
    return m ? m[1] : (btn.getAttribute('data-tab') || '');
  }
  function textoTab(btn) {
    var c = btn.cloneNode(true), n = c.querySelector('.tnum');
    if (n) n.parentNode.removeChild(n);
    return c.textContent.replace(/\s+/g, ' ').trim();
  }
  var LUGARES = [
    { icono: 'train', nombre: 'Entreno',  ids: /^(train|entrenamiento|entren)$/ },
    { icono: 'prog',  nombre: 'Progreso', ids: /^(evol-antro|seguimiento)$/ },
    { icono: 'guia',  nombre: 'Guía',     ids: /^specs$/ }
  ];
  var items = [], resto = [];

  function armarNav() {
    var tn = $('tabNav');
    if (!tn) return;
    var tabs = Array.prototype.slice.call(tn.querySelectorAll('.tab'));
    if (tabs.length < 2) return;
    // El primer lugar es la primera pestaña (casi siempre el plan); luego
    // entreno, progreso y guía si existen. Lo demás va en "Más".
    var usados = [true], principal = [{ icono: 'plan', btn: tabs[0],
      nombre: idDeTab(tabs[0]) === 'plan' ? 'Plan' : textoTab(tabs[0]) }];
    LUGARES.forEach(function (l) {
      for (var i = 1; i < tabs.length; i++) {
        if (!usados[i] && l.ids.test(idDeTab(tabs[i]))) {
          usados[i] = true;
          principal.push({ icono: l.icono, nombre: l.nombre, btn: tabs[i] });
          return;
        }
      }
    });
    resto = tabs.filter(function (b, i) { return !usados[i]; });
    var pdf = $('cfPdfBtn');
    var firma = principal.map(function (p) { return p.nombre; }).join('|') + '#' +
      resto.map(textoTab).join('|') + '#' + (pdf ? 1 : 0);

    var nav = $('hxNav');
    if (!nav) {
      nav = document.createElement('nav');
      nav.id = 'hxNav'; nav.className = 'hx-nav'; nav.setAttribute('aria-label', 'Secciones');
      document.body.appendChild(nav);
      document.body.classList.add('hx-nav-on');
    }
    if (nav._firma !== firma) {
      nav._firma = firma;
      nav.innerHTML = '';
      items = [];
      principal.forEach(function (p) { agregar(nav, p.nombre, ICONOS[p.icono], [p.btn], function () { irA(p.btn); }); });
      if (resto.length || pdf) agregar(nav, 'Más', ICONOS.mas, null, abrirMas);
    }
    marcarActivo();
  }

  function agregar(nav, nombre, svg, btns, accion) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'hx-nav-it';
    b.innerHTML = '<span class="hx-nav-ic">' + svg + '</span><span class="hx-nav-tx">' + esc(nombre) + '</span>';
    b.addEventListener('click', accion);
    nav.appendChild(b);
    items.push({ el: b, btns: btns });
  }

  function marcarActivo() {
    items.forEach(function (it) {
      var lista = it.btns || resto;
      var on = lista.some(function (b) { return b.classList.contains('active'); });
      it.el.classList.toggle('on', on);
      if (on) it.el.setAttribute('aria-current', 'page'); else it.el.removeAttribute('aria-current');
    });
  }

  function irA(btn) {
    btn.click();
    var panels = $('tabPanels');
    if (panels) {
      var y = panels.getBoundingClientRect().top + window.pageYOffset - 8;
      if (window.pageYOffset > y) window.scrollTo(0, y);
    }
    marcarActivo();
  }

  function cerrarMas() { var s = $('hxMas'); if (s) s.classList.remove('on'); }
  function abrirMas() {
    var s = $('hxMas');
    if (!s) {
      s = document.createElement('div');
      s.id = 'hxMas'; s.className = 'hx-mas';
      s.addEventListener('click', function (e) { if (e.target === s) cerrarMas(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrarMas(); });
      document.body.appendChild(s);
    }
    var html = '<div class="hx-mas-hoja" role="dialog" aria-label="Más secciones"><div class="hx-mas-asa"></div>';
    resto.forEach(function (b, i) {
      html += '<button type="button" class="hx-mas-it' + (b.classList.contains('active') ? ' on' : '') +
        '" data-i="' + i + '">' + esc(textoTab(b)) + '</button>';
    });
    if ($('cfPdfBtn')) html += '<button type="button" class="hx-mas-it hx-mas-pdf" data-pdf="1">Descargar mi plan en PDF</button>';
    s.innerHTML = html + '</div>';
    Array.prototype.forEach.call(s.querySelectorAll('.hx-mas-it'), function (b) {
      b.addEventListener('click', function () {
        cerrarMas();
        if (b.getAttribute('data-pdf')) { var p = $('cfPdfBtn'); if (p) p.click(); return; }
        var t = resto[+b.getAttribute('data-i')];
        if (t) irA(t);
      });
    });
    // Un cuadro después para que se vea la animación de entrada.
    requestAnimationFrame(function () { s.classList.add('on'); });
  }

  /* ── Arranque ──────────────────────────────────────────────────────────── */
  var pendiente = false;
  function todo() {
    pendiente = false;
    try { armarHero(); } catch (e) {}
    try { decorarGrupos(); decorarComidas(); } catch (e) {}
    try { pintarHoy(); } catch (e) {}
    try { armarNav(); } catch (e) {}
  }
  function pronto() { if (!pendiente) { pendiente = true; setTimeout(todo, 30); } }

  function boot() {
    document.body.classList.add('hx-ui');
    todo();
    document.addEventListener('cf:progreso', function () {
      try { decorarComidas(); pintarHoy(); } catch (e) {}
    });
    // Las pestañas de Comer fuera, Recetario y el botón de PDF llegan después.
    [300, 900, 2000].forEach(function (t) { setTimeout(todo, t); });
    if (window.MutationObserver) {
      var plan = $('tabPanels');
      if (plan) new MutationObserver(function () { try { decorarGrupos(); } catch (e) {} pronto(); })
        .observe(plan, { childList: true, subtree: true });
      var barra = document.querySelector('nav.tabbar') || $('tabNav');
      if (barra) new MutationObserver(function (ms) {
        var cambioTabs = ms.some(function (m) { return m.type === 'childList'; });
        if (cambioTabs) pronto(); else marcarActivo();
      }).observe(barra, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
