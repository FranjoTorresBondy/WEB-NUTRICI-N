/* ══════════════════════════════════════════════════════════════════════════
   DISEÑO DE LA PÁGINA DEL PACIENTE — "Cálido"
   · Encabezado tipo portal: marca e iniciales, la fecha de hoy, "Hola, …"
     en grande, una banda oscura con lo registrado en la semana, los 7 días
     de la semana (tocar uno cambia el día que se registra) y "Tu día"
     (calorías y macros marcados) en una tarjeta.
   · Comidas: tarjetas con su título, kcal, macros y "1 de 4 grupos";
     grupos como "Carbohidrato · elige 3".
   · Menú inferior flotante en el celular: una barra que se corre con el dedo
     con todas las secciones (Plan, Entreno, Evolución, Guía, las demás y PDF).
   · Porciones que se suman al subir el contador (al final del archivo).
   Trabaja sobre lo que ya arma cada página, así sirve para todas las
   plantillas. Lo carga paciente.js; las pocas páginas antiguas sin
   paciente.js lo cargan directo. Los estilos están en paciente.css.
   El avance del día lo calcula comer-fuera.js (window.cfResumenDia) y el
   día que se registra lo maneja macro-tracker.js (#mt-fecha): aquí solo
   se lee y se usa su casilla de fecha, sin tocar su lógica.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__hxUi) return;
  window.__hxUi = true;

  var $ = function (i) { return document.getElementById(i); };
  var MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  var MESES_L = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  var LETRA = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
  // Íconos de línea (menú inferior, banda de logro)
  var ICO = {
    plan: '<path d="M6 3v6.5a2 2 0 0 0 2 2 2 2 0 0 0 2-2V3M8 11.5V21M17 21V3c-2 1.200-3.500 3.700-3.500 7.500 0 1.700 1.300 2.700 3.500 2.700"/>',
    entreno: '<path d="M6.500 6.500v11M3.500 9.500v5M17.500 6.500v11M20.500 9.500v5M6.500 12h11"/>',
    progreso: '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
    guia: '<path d="M5 4.500A1.500 1.500 0 0 1 6.500 3H19v15H6.500A1.500 1.500 0 0 0 5 19.500zM5 19.500A1.500 1.500 0 0 0 6.500 21H19M9 7.500h6"/>',
    eval: '<rect x="5.500" y="4" width="13" height="17" rx="2.500"/><path d="M9.500 3h5v3h-5zM9 11h6M9 15h4"/>',
    barras: '<path d="M5 20v-7M10 20V8M15 20v-5M20 20V4"/>',
    peso: '<rect x="4" y="4" width="16" height="16" rx="4.500"/><path d="M8.500 10a3.500 3.500 0 0 1 7 0M12 10l1.600-2"/>',
    fuera: '<path d="M12 21s-6-5.200-6-10.500a6 6 0 0 1 12 0C18 15.800 12 21 12 21z"/><circle cx="12" cy="10.500" r="2.200"/>',
    recetario: '<path d="M4 12h16a8 8 0 0 1-16 0zM9.500 8c0-1.500 1-2 1-3.500M13.500 8c0-1.500 1-2 1-3.500"/>',
    foto: '<path d="M4 8.500A2.500 2.500 0 0 1 6.500 6h1.800l1.400-2h4.600l1.400 2h1.800A2.500 2.500 0 0 1 20 8.500v8a2.500 2.500 0 0 1-2.500 2.500h-11A2.500 2.500 0 0 1 4 16.500z"/><circle cx="12" cy="12.500" r="3.200"/>',
    pdf: '<path d="M12 4v11M7.500 10.500 12 15l4.500-4.500M5 19.500h14"/>',
    punto: '<circle cx="12" cy="12" r="3.500"/>',
    trofeo: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5v1.500A3 3 0 0 0 8 10.500M16 6h3v1.500a3 3 0 0 1-3 3M12 13v4M8.500 20.500h7M10 17h4v3.500h-4z"/>',
    calendario: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8.500 3v4M15.500 3v4M9 15l2 2 4-4"/>'
  };
  function svg(d, cls) { return '<svg class="' + (cls || 'hx-ico') + '" viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>'; }
  function iso(d) { return d.toLocaleDateString('en-CA'); }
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
  // Nombre del paciente: del plan, o del título si la página no lo trae.
  function nombrePaciente() {
    var P = pac(), h1 = $('heroNombre');
    var n = (P && P.nombre) ? String(P.nombre) : (h1 ? h1.textContent : '');
    n = n.replace(/\s+/g, ' ').trim();
    // "AARON PARDO" → "Aaron Pardo" (algunas plantillas lo traen en mayúsculas)
    if (n && n === n.toUpperCase()) n = n.toLowerCase().replace(/(^|\s)(\S)/g, function (m, a, b) { return a + b.toUpperCase(); });
    return n;
  }
  function iniciales(n) {
    var p = n.split(' ').filter(Boolean);
    if (!p.length) return '';
    return (p.length > 1 ? p[0][0] + p[p.length - 1][0] : p[0].slice(0, 2)).toUpperCase();
  }
  function crear(tag, id, cls) { var e = document.createElement(tag); e.id = id; e.className = cls; return e; }

  function armarHero() {
    var hero = document.querySelector('header.hero');
    if (!hero) return;
    var P = pac(), h1 = $('heroNombre');
    if (!$('hxTop')) {
      hero.classList.add('hx');
      var top = crear('div', 'hxTop', 'hx-top');
      hero.insertBefore(top, hero.firstChild);
      var kick = crear('div', 'hxKick', 'hx-kick');
      var hola = crear('div', 'hxHola', 'hx-hola');
      hola.setAttribute('aria-hidden', 'true');      // el <h1> real sigue ahí para lectores
      if (h1 && h1.parentNode === hero) { hero.insertBefore(kick, h1); hero.insertBefore(hola, h1); }
      else { top.insertAdjacentElement('afterend', kick); kick.insertAdjacentElement('afterend', hola); }
      var sub = $('heroSub');
      var vig = crear('div', 'hxVig', 'hx-vig');
      if (sub && sub.parentNode === hero) sub.insertAdjacentElement('afterend', vig); else hero.appendChild(vig);
      var logro = crear('section', 'hxLogro', 'hx-logro'); logro.hidden = true;
      logro.setAttribute('aria-label', 'Tu semana');
      hero.appendChild(logro);
      var sem = crear('nav', 'hxSemana', 'hx-semana'); sem.hidden = true;
      sem.setAttribute('aria-label', 'Días de esta semana');
      hero.appendChild(sem);
      var hoy = crear('section', 'hxHoy', 'hx-hoy'); hoy.hidden = true;
      hoy.setAttribute('aria-label', 'Resumen de tu día');
      hero.appendChild(hoy);
      vigilarHoy(hoy);
      cargarSemana();
    }
    var nom = nombrePaciente(), ini = iniciales(nom);
    poner($('hxTop'), '<div class="hx-marca"><b>Franjo Torres Bondy</b><span>Nutrición deportiva</span></div>' +
      (ini ? '<div class="hx-avatar" aria-hidden="true">' + esc(ini) + '</div>' : ''));
    var d = new Date();
    poner($('hxKick'), DIAS[d.getDay()] + ' ' + d.getDate() + ' de ' + MESES_L[d.getMonth()]);
    var pila = nom.split(' ')[0] || '';
    poner($('hxHola'), pila ? 'Hola, ' + esc(pila) : '');
    hero.classList.toggle('hx-con-hola', !!pila);
    var f = P && P.fecha ? String(P.fecha) : '';
    poner($('hxVig'), f ? 'Plan nutricional · vigente desde el ' + esc(f) : '');
    hero.classList.toggle('hx-con-fecha', !!f);
    pintarSemana();
  }

  /* ── La semana: días registrados, banda de logro y selector de día ───── */
  // Lunes a domingo de esta semana (fechas aaaa-mm-dd).
  function diasSemana() {
    var d = new Date(); d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    var out = [];
    for (var i = 0; i < 7; i++) { out.push(new Date(d)); d.setDate(d.getDate() + 1); }
    return out;
  }
  var semana = { reg: {}, cargada: false };

  // Solo lectura: pregunta qué días de esta semana ya se guardaron
  // (la misma consulta que usa macro-tracker.js para cada día).
  function cargarSemana() {
    var P = pac();
    if (!P || !P.slug || typeof supabaseReady === 'undefined') return;
    var hoy = iso(new Date());
    var dias = diasSemana().map(iso).filter(function (x) { return x <= hoy; });
    supabaseReady.then(function () {
      if (typeof _supabase === 'undefined' || !_supabase) throw new Error('sin conexión');
      return Promise.all(dias.map(function (f) {
        return _supabase.rpc('leer_registro', { p_slug: P.slug, p_fecha: f })
          .then(function (r) { if (!r.error && r.data) semana.reg[f] = true; });
      }));
    }).then(function () { semana.cargada = true; pintarSemana(); },
            function () { semana.cargada = false; });
  }

  // Lo que macro-tracker.js ya sabe del día elegido ("Ya registraste este día…").
  function leerDiaElegido() {
    var info = document.querySelector('#mt-fecha .mt-f-info');
    var f = typeof window._fechaRegistro === 'function' ? window._fechaRegistro() : null;
    if (f && info && /^Ya registraste/.test(info.textContent)) semana.reg[f] = true;
  }

  function fechaElegida() {
    var f = typeof window._fechaRegistro === 'function' ? window._fechaRegistro() : null;
    if (!f) { var inp = document.querySelector('#mt-fecha input[type="date"]'); f = inp && inp.value; }
    return f || iso(new Date());
  }

  function pintarSemana() {
    var sem = $('hxSemana'), logro = $('hxLogro');
    if (!sem) return;
    leerDiaElegido();
    var hoy = iso(new Date()), elegida = fechaElegida();
    var puede = !!document.querySelector('#mt-fecha input[type="date"]');
    var html = '';
    diasSemana().forEach(function (d) {
      var f = iso(d), fut = f > hoy;
      var cls = 'hx-dia' + (f === hoy ? ' hoy' : '') + (f === elegida ? ' sel' : '') +
        (fut ? ' fut' : '') + (semana.reg[f] ? ' reg' : '');
      var lbl = DIAS[d.getDay()] + ' ' + d.getDate() + (semana.reg[f] ? ', registrado' : '');
      html += '<button type="button" class="' + cls + '" data-f="' + f + '"' +
        (fut || !puede ? ' disabled' : '') + (f === elegida ? ' aria-current="date"' : '') +
        ' aria-label="' + lbl + '"><span>' + LETRA[d.getDay()] + '</span><b>' + d.getDate() + '</b><i></i></button>';
    });
    if (sem._hx !== html) {
      poner(sem, html);
      Array.prototype.forEach.call(sem.querySelectorAll('.hx-dia'), function (b) {
        b.addEventListener('click', function () { irADia(b.getAttribute('data-f')); });
      });
    }
    sem.hidden = false;
    if (logro) pintarLogro(logro, hoy);
  }

  // Cambia el día que se registra usando la casilla de fecha de macro-tracker.js,
  // igual que si el paciente eligiera la fecha a mano.
  function irADia(f) {
    var inp = document.querySelector('#mt-fecha input[type="date"]');
    if (!inp || !f) return;
    if (inp.value !== f) {
      inp.value = f;
      inp.dispatchEvent(new Event('change', { bubbles: true }));
    }
    var panel = inp.closest('.panel');
    if (panel && !panel.classList.contains('active')) {
      var tabs = $('tabNav') ? $('tabNav').querySelectorAll('.tab') : [];
      for (var i = 0; i < tabs.length; i++) if ('tab-' + idDeTab(tabs[i]) === panel.id) { irA(tabs[i]); break; }
    }
    pintarSemana();
  }

  function pintarLogro(box, hoy) {
    if (!semana.cargada) { box.hidden = true; return; }
    var dias = diasSemana().map(iso), pasados = dias.filter(function (f) { return f <= hoy; });
    var n = pasados.filter(function (f) { return semana.reg[f]; }).length, k = pasados.length;
    var tit, txt, ico = n ? ICO.trofeo : ICO.calendario;
    if (!n) {
      tit = k === 1 ? 'Tu semana empieza hoy' : 'Esta semana aún no registras';
      txt = 'Marca lo que comes y guarda tu día.';
    } else if (n === k) {
      tit = k === 1 ? '¡Primer día registrado!' : '¡Semana perfecta hasta hoy!';
      txt = 'Registraste ' + n + ' de 7 días. Sigue así.';
    } else {
      tit = 'Vas ' + n + ' de 7 días esta semana';
      txt = semana.reg[hoy] ? 'Hoy ya registraste. Sigue así.' : 'Registra hoy para sumar otro día.';
    }
    poner(box, svg(ico, 'hx-logro-ico') + '<div><b>' + tit + '</b><span>' + txt + '</span></div>');
    box.hidden = false;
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
    function pct(v, meta) { return meta ? Math.min(100, Math.round(v / meta * 100)) : 0; }
    function macro(nombre, v, meta) {
      return '<div class="hx-d-m"><span>' + nombre + '</span><b>' + v + '<small> / ' + meta + ' g</small></b>' +
        '<div class="hx-d-mbar"><i style="width:' + pct(v, meta) + '%"></i></div></div>';
    }
    var estado = sobra > 50 ? ' pasado' : (t.kcal > 0 && faltan <= 50) ? ' completo' : '';
    poner(box,
      '<div class="hx-d-cab"><h2>' + (dia.esHoy ? 'Tu día' : 'Ese día') + '</h2><span>' + dia.txt + '</span></div>' +
      '<div class="hx-d-kcal"><b>' + t.kcal + '</b><span>/ ' + m.kcal + ' kcal</span>' +
        '<em>' + (sobra > 0 ? sobra + ' de más' : faltan + ' restantes') + '</em></div>' +
      '<div class="hx-d-bar' + estado + '"><i style="width:' + pct(t.kcal, m.kcal) + '%"></i></div>' +
      (m.p != null ? '<div class="hx-d-macros">' + macro('Proteína', t.p, m.p) + macro('Carbohidratos', t.c, m.c) + macro('Grasas', t.g, m.g) + '</div>' : '') +
      '<div class="hx-d-pie">' + pie + '</div>');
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
    { nombre: 'Entreno',   ids: /^(train|entrenamiento|entren)$/, ico: 'entreno' },
    { nombre: 'Evolución', ids: /^evol-antro$/,                   ico: 'progreso' },
    { nombre: 'Guía',      ids: /^specs$/,                         ico: 'guia' }
  ];
  // Ícono de cada pestaña que no está entre las principales
  function icoDe(btn) {
    var id = idDeTab(btn);
    if (id === 'eval') return 'eval';
    if (id === 'evol-train') return 'barras';
    if (id === 'fuera') return 'fuera';
    if (id === 'recetario') return 'recetario';
    if (id === 'seguimiento') return 'calendario';
    if (id === 'specs') return 'guia';
    if (/^(train|entrenamiento|entren)$/.test(id)) return 'entreno';
    if (/^evol/.test(id)) return 'progreso';
    if (btn.id === 'tab-btn-peso') return 'peso';
    if (btn.id === 'tab-btn-progreso') return 'foto';
    return 'punto';
  }
  var items = [], ultimoOn = null;

  // Barra que se desliza: primero el plan, entreno, evolución y guía; luego
  // las demás pestañas en su orden y al final el PDF. Se corre con el dedo.
  function armarNav() {
    var tn = $('tabNav');
    if (!tn) return;
    var tabs = Array.prototype.slice.call(tn.querySelectorAll('.tab'));
    if (tabs.length < 2) return;
    var usados = [true], lista = [{ btn: tabs[0], ico: 'plan',
      nombre: idDeTab(tabs[0]) === 'plan' ? 'Plan' : textoTab(tabs[0]) }];
    LUGARES.forEach(function (l) {
      for (var i = 1; i < tabs.length; i++) {
        if (!usados[i] && l.ids.test(idDeTab(tabs[i]))) {
          usados[i] = true;
          lista.push({ nombre: l.nombre, btn: tabs[i], ico: l.ico });
          return;
        }
      }
    });
    tabs.forEach(function (b, i) {
      if (!usados[i]) lista.push({ nombre: textoTab(b), btn: b, ico: icoDe(b) });
    });
    var pdf = $('cfPdfBtn');
    var firma = lista.map(function (p) { return p.nombre; }).join('|') + '#' + (pdf ? 1 : 0);

    var nav = $('hxNav');
    if (!nav) {
      nav = document.createElement('nav');
      nav.id = 'hxNav'; nav.className = 'hx-nav'; nav.setAttribute('aria-label', 'Secciones');
      nav.innerHTML = '<div class="hx-nav-pista"></div>';
      document.body.appendChild(nav);
      document.body.classList.add('hx-nav-on');
      nav.firstChild.addEventListener('scroll', function () { bordes(nav); }, { passive: true });
      window.addEventListener('resize', function () { bordes(nav); });
    }
    if (nav._firma !== firma) {
      nav._firma = firma;
      var pista = nav.firstChild;
      pista.innerHTML = '';
      items = []; ultimoOn = null;
      lista.forEach(function (p) { agregar(pista, p.nombre, p.btn, function () { irA(p.btn); }, p.ico); });
      if (pdf) agregar(pista, 'PDF', null, function () { var x = $('cfPdfBtn'); if (x) x.click(); }, 'pdf');
    }
    marcarActivo();
    bordes(nav);
  }

  function agregar(pista, nombre, btn, accion, ico) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'hx-nav-it';
    b.innerHTML = svg(ICO[ico] || ICO.punto) + '<span>' + esc(nombre) + '</span>';
    b.addEventListener('click', accion);
    pista.appendChild(b);
    items.push({ el: b, btn: btn });
  }

  // Sombra suave en el borde que todavía tiene opciones escondidas
  function bordes(nav) {
    var p = nav.firstChild, max = p.scrollWidth - p.clientWidth;
    nav.classList.toggle('hay-izq', p.scrollLeft > 4);
    nav.classList.toggle('hay-der', p.scrollLeft < max - 4);
  }

  function marcarActivo() {
    var activo = null;
    items.forEach(function (it) {
      var on = !!(it.btn && it.btn.classList.contains('active'));
      it.el.classList.toggle('on', on);
      if (on) { it.el.setAttribute('aria-current', 'page'); activo = it.el; }
      else it.el.removeAttribute('aria-current');
    });
    // Si cambia la sección, la barra se corre para que se vea la elegida.
    if (activo && activo !== ultimoOn) {
      var p = activo.parentNode, primera = !ultimoOn;
      ultimoOn = activo;
      if (p.clientWidth && p.scrollWidth > p.clientWidth) {
        var x = activo.offsetLeft - (p.clientWidth - activo.offsetWidth) / 2;
        if (primera || !p.scrollTo) p.scrollLeft = x; else p.scrollTo({ left: x, behavior: 'smooth' });
      }
    }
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
    // macro-tracker.js avisa cuando carga o guarda un día: se actualiza la semana.
    document.addEventListener('mt:cambio', pronto);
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
