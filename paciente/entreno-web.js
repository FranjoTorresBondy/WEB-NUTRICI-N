/* ═══════════════════════════════════════════════════════════════════════
   Entrenamiento publicado desde el admin (admin/entrenamiento.html).
   Lee la rutina de Supabase (entrenos_web) y la muestra en la pestaña
   Entrenamiento. Si la página ya tenía una rutina hecha a mano, la publicada
   la reemplaza; al quitarla en el admin vuelve a verse la de la página.
   Si no hay rutina publicada para este paciente, no hace nada.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  if (window.__entrenoWeb) return;
  window.__entrenoWeb = true;

  var SB_URL  = 'https://hmnjtbruliluctslkndq.supabase.co';
  var SB_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imhtbmp0YnJ1bGlsdWN0c2xrbmRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE0NjAxNjksImV4cCI6MjA5NzAzNjE2OX0.IYmCcvjdlbH1L0QoSoGIpwudRehSQINR1hNoWG02Cc4';

  function $id(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c];
    });
  }
  function getSlug() {
    var s = '';
    try { if (typeof PATIENT !== 'undefined' && PATIENT && PATIENT.slug) s = PATIENT.slug; } catch (e) {}
    if (!s || s === 'vista-previa') {
      s = (location.pathname.split('/').filter(Boolean).pop() || '').replace(/\.html$/, '');
    }
    return s;
  }

  var SLUG = '', PLAN = null, semana = 0;

  function css() {
    if ($id('ewCss')) return;
    var st = document.createElement('style');
    st.id = 'ewCss';
    st.textContent = [
      '.ew-root{padding-top:24px}',
      '.ew-sub{font-size:14px;color:var(--muted,#555);margin:0 0 14px}',
      '.ew-weeks{display:flex;gap:6px;overflow-x:auto;padding-bottom:4px;margin-bottom:16px}',
      '.ew-wk{flex:0 0 auto;border:1px solid var(--line,#E4E4E0);background:var(--panel,#fff);color:var(--ink,#111);',
      '  padding:8px 14px;font:inherit;font-size:13px;font-weight:700;cursor:pointer;border-radius:0}',
      '.ew-wk.active{border-color:var(--ink,#111);box-shadow:inset 0 -3px 0 var(--navy,#1E3A8A)}',
      '.ew-wk.dl{color:var(--muted,#555)}',
      '.ew-sess{border:1px solid var(--line,#E4E4E0);background:var(--panel,#fff);margin-bottom:14px}',
      '.ew-sh{display:flex;align-items:baseline;gap:10px;padding:12px 14px;background:var(--panel2,#F7F7F4);',
      '  border-bottom:1px solid var(--line,#E4E4E0)}',
      '.ew-sh h3{margin:0;font-size:17px;font-weight:800;text-transform:uppercase;color:var(--ink,#111)}',
      '.ew-sh span{margin-left:auto;font-size:12.5px;color:var(--faint,#7A7A76)}',
      '.ew-ex{padding:12px 14px;border-top:1px solid var(--line,#E4E4E0)}',
      '.ew-sh + .ew-ex{border-top:0}',
      '.ew-nm{font-weight:700;font-size:15px;color:var(--ink,#111)}',
      '.ew-mu{font-size:12.5px;color:var(--faint,#7A7A76);margin-top:2px}',
      '.ew-pills{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}',
      '.ew-pill{font-size:12.5px;border:1px solid var(--line,#E4E4E0);padding:3px 8px;color:var(--muted,#555)}',
      '.ew-pill b{color:var(--ink,#111)}',
      '.ew-sets{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}',
      '.ew-set{display:flex;flex-direction:column;align-items:center;gap:3px;border:1px solid var(--line,#E4E4E0);',
      '  padding:6px 8px;min-width:68px}',
      '.ew-set.filled{border-color:rgba(30,58,138,.35)}',
      '.ew-set small{font-size:11px;color:var(--faint,#7A7A76)}',
      '.ew-set input{width:56px;text-align:center;font:inherit;font-size:15px;border:0;border-bottom:1px solid var(--line,#E4E4E0);',
      '  background:transparent;color:var(--ink,#111);padding:2px 0}',
      '.ew-set input:focus{outline:none;border-bottom-color:var(--navy,#1E3A8A)}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function key(si, ei, k) { return SLUG + '-ew-w' + semana + '-d' + si + '-e' + ei + '-s' + k; }
  function leer(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function guardar(k, v) { try { if (v === '') localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }

  function htmlSemana() {
    var w = PLAN.semanas[semana];
    if (!w) return '';
    var descanso = PLAN.descanso || {};
    return (w.sesiones || []).map(function (s, si) {
      var ejs = (s.ejercicios || []).map(function (e, ei) {
        var sets = '';
        for (var k = 0; k < (e.series || 0); k++) {
          var v = leer(key(si, ei, k));
          sets += '<label class="ew-set' + (v ? ' filled' : '') + '"><small>Serie ' + (k + 1) + '</small>' +
            '<input type="number" inputmode="decimal" placeholder="—" data-k="' + esc(key(si, ei, k)) + '" value="' + esc(v) + '">' +
            '<small>kg</small></label>';
        }
        var rest = e.principal ? descanso.principal : descanso.accesorio;
        return '<div class="ew-ex">' +
          '<div class="ew-nm">' + esc(e.nombre) + '</div>' +
          (e.musculo ? '<div class="ew-mu">' + esc(e.musculo) + '</div>' : '') +
          '<div class="ew-pills">' +
            '<span class="ew-pill"><b>' + esc(e.series) + '×' + esc(e.reps) + '</b></span>' +
            (e.rpe ? '<span class="ew-pill"><b>' + esc(e.rpe) + '</b></span>' : '') +
            (rest ? '<span class="ew-pill">Descanso <b>' + esc(rest) + '</b></span>' : '') +
          '</div>' +
          '<div class="ew-sets">' + sets + '</div></div>';
      }).join('');
      return '<div class="ew-sess"><div class="ew-sh"><h3>Día ' + (si + 1) + ' · ' +
        esc(String(s.nombre || '').replace(/-/g, ' ')) + '</h3><span>' +
        (s.ejercicios || []).length + ' ejercicios</span></div>' + ejs + '</div>';
    }).join('');
  }

  function render() {
    var panel = $id('tab-train');
    if (!panel || !PLAN) return;
    var sem = PLAN.semanas || [];
    if (semana >= sem.length) semana = 0;
    var d = PLAN.descanso || {};
    var sub = [];
    if (PLAN.dias) sub.push(PLAN.dias + ' sesiones por semana');
    if (d.principal) sub.push('Descanso ' + d.principal + ' (principales)' + (d.accesorio ? ' · ' + d.accesorio + ' (accesorios)' : ''));
    var weeks = sem.map(function (w, i) {
      return '<button type="button" class="ew-wk' + (i === semana ? ' active' : '') + (w.deload ? ' dl' : '') +
        '" data-w="' + i + '">' + (w.deload ? 'Deload' : 'Semana ' + w.n) + '</button>';
    }).join('');
    panel.innerHTML = '<div class="wrap"><section class="ew-root">' +
      '<div class="sec-h"><span class="ix">01</span><h2>Entrenamiento' +
        (PLAN.split ? ' · ' + esc(PLAN.split) : '') + ' · ' + sem.length + ' semanas</h2><div class="rule"></div></div>' +
      (sub.length ? '<p class="ew-sub">' + esc(sub.join(' · ')) + '</p>' : '') +
      '<div class="ew-weeks">' + weeks + '</div>' +
      '<div id="ewSessions">' + htmlSemana() + '</div>' +
      '</section></div>';
    panel.querySelectorAll('.ew-wk').forEach(function (b) {
      b.onclick = function () { semana = parseInt(b.getAttribute('data-w'), 10) || 0; render(); };
    });
    panel.querySelectorAll('.ew-set input').forEach(function (inp) {
      var save = function () {
        guardar(inp.getAttribute('data-k'), inp.value);
        inp.parentNode.classList.toggle('filled', inp.value !== '');
      };
      inp.addEventListener('input', save);
      inp.addEventListener('change', save);
    });
  }

  function asegurarTab() {
    var nav = $id('tabNav'), panels = $id('tabPanels');
    if ($id('tab-train')) return true;
    if (!nav || !panels || !nav.querySelector('.tab')) return false;
    var n = nav.querySelectorAll('.tab').length + 1;
    var btn = document.createElement('button');
    btn.className = 'tab'; btn.id = 'ewTabBtn'; btn.type = 'button';
    btn.setAttribute('data-tab', 'train');
    btn.innerHTML = '<span class="tnum">' + (n < 10 ? '0' : '') + n + '</span> Entrenamiento';
    btn.addEventListener('click', function () {
      if (typeof showTab === 'function') { try { showTab('train', btn); return; } catch (e) {} }
      var ps = document.querySelectorAll('.panel'), ts = document.querySelectorAll('.tab');
      for (var i = 0; i < ps.length; i++) ps[i].classList.remove('active');
      for (var j = 0; j < ts.length; j++) ts[j].classList.remove('active');
      $id('tab-train').classList.add('active'); btn.classList.add('active');
    });
    nav.appendChild(btn);
    var p = document.createElement('div'); p.id = 'tab-train'; p.className = 'panel';
    panels.appendChild(p);
    return true;
  }

  // Monta la rutina cuando la página ya armó sus pestañas (plan-web.html las
  // arma tarde) y la vuelve a poner si el motor de la página la reescribe.
  function montar() {
    var intentos = 0;
    var t = setInterval(function () {
      intentos++;
      if (asegurarTab()) {
        clearInterval(t);
        css(); render();
        [1500, 3000].forEach(function (ms) {
          setTimeout(function () {
            var p = $id('tab-train');
            if (!p) { if (asegurarTab()) render(); }
            else if (!p.querySelector('.ew-root')) render();
          }, ms);
        });
      } else if (intentos > 40) clearInterval(t);
    }, 250);
  }

  function arrancar() {
    SLUG = getSlug();
    if (!SLUG || !window.fetch) return;
    fetch(SB_URL + '/rest/v1/rpc/leer_entreno_web', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'apikey': SB_ANON, 'Authorization': 'Bearer ' + SB_ANON },
      body: JSON.stringify({ p_slug: SLUG })
    }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !d.semanas || !d.semanas.length) return;
        PLAN = d;
        montar();
      })
      .catch(function () {});
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar);
  else arrancar();
}());
