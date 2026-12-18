/* ══════════════════════════════════════════════════════════════════════════
   DISEÑO DE LA PÁGINA DEL PACIENTE — "Etiqueta nutricional"
   · Encabezado: marca, nombre grande y, al lado, "Tu día" hecho como la
     tabla de información nutricional de un empaque (calorías y macros).
   · Comidas: título grande con sus kcal, macros y "1 de 4 grupos";
     grupos como "CARBOHIDRATO · elige 3".
   · Menú inferior de texto en el celular (Plan, Entreno, Progreso, Guía, Más).
   · Porciones que se suman al subir el contador (al final del archivo).
   Trabaja sobre lo que ya arma cada página, así sirve para todas las
   plantillas. Lo carga paciente.js; las pocas páginas antiguas sin
   paciente.js lo cargan directo. Los estilos están en paciente.css.
   El avance del día lo calcula comer-fuera.js (window.cfResumenDia).
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__hxUi) return;
  window.__hxUi = true;

  var $ = function (i) { return document.getElementById(i); };
  var MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  var DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  function pac() { return (typeof PATIENT !== 'undefined') ? PATIENT : (window.PATIENT || null); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  // Escribe solo si cambió: cada escritura despierta a los observadores del plan.
  function poner(el, html) { if (el && el._hx !== html) { el._hx = html; el.innerHTML = html; } }

  // Emoji al inicio del nombre de la comida ("☀️ Desayuno" → "Desayuno").
  var EMOJI_INICIAL = null;
  try { EMOJI_INICIAL = new RegExp('^(?:\\p{Extended_Pictographic}|\\uFE0F|\\u200D|\\s)+', 'u'); } catch (e) {}

  /* ── 1) ENCABEZADO ─────────────────────────────────────────────────────── */
  function armarHero() {
    var hero = document.querySelector('header.hero');
    if (!hero) return;
    var P = pac();
    if (!$('hxTop')) {
      hero.classList.add('hx');
      var top = document.createElement('div');
      top.id = 'hxTop'; top.className = 'hx-top';
      hero.insertBefore(top, hero.firstChild);
      var kick = document.createElement('div');
      kick.id = 'hxKick'; kick.className = 'hx-kick';
      var h1 = $('heroNombre');
      if (h1 && h1.parentNode === hero) hero.insertBefore(kick, h1); else top.insertAdjacentElement('afterend', kick);
      var hoy = document.createElement('section');
      hoy.id = 'hxHoy'; hoy.className = 'hx-hoy'; hoy.hidden = true;
      hoy.setAttribute('aria-label', 'Resumen de tu día');
      hero.appendChild(hoy);
      vigilarHoy(hoy);
    }
    poner($('hxTop'), '<span>Franjo Torres Bondy</span><span>Nutrición deportiva</span>');
    var f = P && P.fecha ? String(P.fecha) : '';
    poner($('hxKick'), f ? 'Plan nutricional · vigente desde el ' + esc(f) : '');
    hero.classList.toggle('hx-con-fecha', !!f);
  }

  function fechaRegistro() {
    var inp = document.querySelector('#mt-fecha input[type="date"]');
    var d = (inp && inp.value) ? new Date(inp.value + 'T12:00:00') : new Date();
    if (isNaN(d.getTime())) d = new Date();
    return {
      txt: DIAS[d.getDay()] + ' ' + d.getDate() + ' ' + MESES[d.getMonth()],
      esHoy: d.toDateString() === new Date().toDateString()
    };
  }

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
    var m = r.m, t = r.t, dia = fechaRegistro();
    // Mismo margen que la barra de abajo (comer-fuera.js): ±50 kcal es "completo".
    var faltan = Math.max(0, m.kcal - t.kcal), sobra = Math.max(0, t.kcal - m.kcal);
    var pie = t.kcal <= 0 ? 'Marca lo que comes y aquí se va sumando.'
      : sobra > 50 ? 'Te pasaste <b>' + sobra + ' kcal</b>' + (dia.esHoy ? ' hoy.' : '.')
      : faltan > 50 ? 'Te faltan <b>' + faltan + ' kcal</b> por marcar' + (dia.esHoy ? ' hoy.' : '.')
      : '<b>Completaste tu día.</b>';
    function fila(nombre, v, meta) {
      var w = meta ? Math.min(100, Math.round(v / meta * 100)) : 0;
      return '<div class="hx-l-row"><div class="hx-l-rt"><b>' + nombre + '</b>' +
        '<span><strong>' + v + '</strong> / ' + meta + ' g</span></div>' +
        '<div class="hx-l-bar"><i style="width:' + w + '%"></i></div></div>';
    }
    poner(box,
      '<div class="hx-l-t"><h2>' + (dia.esHoy ? 'Tu día' : 'Ese día') + '</h2><span>' + dia.txt + '</span></div>' +
      '<div class="hx-r8"></div>' +
      '<div class="hx-l-kcal"><span>Calorías</span><b>' + t.kcal + '</b><em>/ ' + m.kcal + '</em></div>' +
      '<div class="hx-r3"></div>' +
      (m.p != null ? fila('Proteína', t.p, m.p) + fila('Carbohidratos', t.c, m.c) + fila('Grasas', t.g, m.g) : '') +
      '<div class="hx-l-pie">' + pie + '</div>');
    box.hidden = false;
    document.body.classList.add('hx-hoy-on');
  }

  // Mientras "Tu día" está a la vista, la barra fija de abajo sobra.
  function vigilarHoy(box) {
    if (!('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (ents) {
      var e = ents[ents.length - 1];
      document.body.classList.toggle('hx-hoy-visible', !!(e.isIntersecting && !box.hidden));
    }, { threshold: 0.35 }).observe(box);
  }

  /* ── 2) COMIDAS ────────────────────────────────────────────────────────── */
  // "Escoge 03 · Carbohidrato (peso cocido)" → CARBOHIDRATO · elige 3 · peso cocido
  function partesGrupo(txt) {
    var m = String(txt).match(/^\s*Escoge\s*(\d+)?\s*(?:[·\-–]\s*)?(.*?)\s*$/i);
    if (!m) return null;
    var n = m[1] ? parseInt(m[1], 10) : null, resto = (m[2] || '').trim(), nota = '';
    var p = resto.match(/^(.*?)\s*\(([^)]*)\)\s*$/);
    if (p) { resto = p[1].trim(); nota = p[2].trim(); }
    var det = n != null ? 'elige ' + n : '';
    if (nota) det += (det ? ' · ' : '') + nota;
    if (!resto) return { cat: n != null ? 'Elige ' + n : '', det: nota };
    return { cat: resto, det: det };
  }
  function decorarGrupos() {
    var ks = document.querySelectorAll('.pick .k');
    for (var i = 0; i < ks.length; i++) {
      var k = ks[i];
      if (k._hxGrupo) continue;
      k._hxGrupo = true;
      for (var c = k.firstChild; c; c = c.nextSibling) {
        if (c.nodeType !== 3 || !c.nodeValue.trim()) continue;
        var g = partesGrupo(c.nodeValue);
        if (g && g.cat) {
          var gn = document.createElement('span');
          gn.className = 'hx-gn'; gn.textContent = g.cat;
          k.insertBefore(gn, c);
          if (g.det) {
            var gd = document.createElement('span');
            gd.className = 'hx-gd'; gd.textContent = g.det;
            k.insertBefore(gd, c);
          }
          k.removeChild(c);
        }
        break;
      }
    }
  }

  function decorarComidas() {
    var comidas = document.querySelectorAll('#tab-plan .meal[data-mealid]');
    for (var i = 0; i < comidas.length; i++) {
      var ml = comidas[i], top = ml.querySelector('.top');
      if (!top) continue;

      // Nombre sin emoji
      var nm = top.querySelector('.nm');
      if (nm && EMOJI_INICIAL && !nm._hxNom) {
        nm._hxNom = true;
        for (var c = nm.firstChild; c; c = c.nextSibling) {
          if (c.nodeType === 3 && c.nodeValue.trim()) { c.nodeValue = c.nodeValue.replace(EMOJI_INICIAL, ''); break; }
        }
      }

      // kcal junto al título; macros en la línea de abajo
      var mac = top.querySelector('.mac');
      var txt = mac ? mac.textContent.replace(/\s+/g, ' ') : '';
      var kc = txt.match(/(\d[\d.,]*)\s*kcal/i);
      var mm = txt.match(/(\d+)\s*P\b\D*?(\d+)\s*C\b\D*?(\d+)\s*G\b/);
      if (kc) {
        var mk = top.querySelector('.hx-mk');
        if (!mk) {
          mk = document.createElement('span'); mk.className = 'hx-mk';
          if (nm) nm.insertAdjacentElement('afterend', mk); else top.insertBefore(mk, top.firstChild);
        }
        poner(mk, esc(kc[1]) + ' <small>kcal</small>');
        if (!ml.classList.contains('hx-m')) ml.classList.add('hx-m');
      }

      var cuentas = ml.querySelectorAll('.pick .gcount');
      var tot = cuentas.length, ok = 0;
      for (var j = 0; j < cuentas.length; j++) if (cuentas[j].classList.contains('full')) ok++;
      var hecha = ml.dataset.mealDone === '1';
      var lista = hecha || (tot > 0 && ok === tot);
      var avance = !tot && !hecha ? '' : (lista ? 'Lista ✓' : ok + ' de ' + tot + ' grupos');
      var macros = mm ? 'P ' + mm[1] + ' · C ' + mm[2] + ' · G ' + mm[3] : '';
      if (!macros && !avance) continue;

      var el = ml.querySelector('.hx-mprog');
      if (!el) { el = document.createElement('div'); top.insertAdjacentElement('afterend', el); }
      var cls = 'hx-mprog' + (lista ? ' lista' : '');
      if (el.className !== cls) el.className = cls;
      poner(el, '<span>' + macros + '</span><span>' + avance + '</span>');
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
    { nombre: 'Entreno',  ids: /^(train|entrenamiento|entren)$/ },
    { nombre: 'Progreso', ids: /^(evol-antro|seguimiento)$/ },
    { nombre: 'Guía',     ids: /^specs$/ }
  ];
  var items = [], resto = [];

  function armarNav() {
    var tn = $('tabNav');
    if (!tn) return;
    var tabs = Array.prototype.slice.call(tn.querySelectorAll('.tab'));
    if (tabs.length < 2) return;
    // El primer lugar es la primera pestaña (casi siempre el plan); luego
    // entreno, progreso y guía si existen. Lo demás va en "Más".
    var usados = [true], principal = [{ btn: tabs[0],
      nombre: idDeTab(tabs[0]) === 'plan' ? 'Plan' : textoTab(tabs[0]) }];
    LUGARES.forEach(function (l) {
      for (var i = 1; i < tabs.length; i++) {
        if (!usados[i] && l.ids.test(idDeTab(tabs[i]))) {
          usados[i] = true;
          principal.push({ nombre: l.nombre, btn: tabs[i] });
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
      principal.forEach(function (p) { agregar(nav, p.nombre, [p.btn], function () { irA(p.btn); }); });
      if (resto.length || pdf) agregar(nav, 'Más', null, abrirMas);
    }
    marcarActivo();
  }

  function agregar(nav, nombre, btns, accion) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'hx-nav-it';
    b.textContent = nombre;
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
    var html = '<div class="hx-mas-hoja" role="dialog" aria-label="Más secciones">';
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
    // Cambio del día que se registra: la fecha de "Tu día" cambia con él.
    document.addEventListener('change', function (e) {
      if (e.target && e.target.type === 'date') pronto();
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
