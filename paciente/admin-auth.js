/* Acceso solo para el admin en las páginas admin-registros / admin-paciente.
   - Si no hay sesión de admin, tapa la página con un login (correo + contraseña de Supabase).
   - Las llamadas fetch que la página hace con la clave anon salen con el token del admin,
     así Supabase (RLS es_admin()) entrega los datos. */
(function () {
  var URL_SB = 'https://hmnjtbruliluctslkndq.supabase.co';
  var ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imhtbmp0YnJ1bGlsdWN0c2xrbmRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE0NjAxNjksImV4cCI6MjA5NzAzNjE2OX0.IYmCcvjdlbH1L0QoSoGIpwudRehSQINR1hNoWG02Cc4';
  var KEY = 'sb-hmnjtbruliluctslkndq-auth-token';

  function token() {
    try { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); return s && s.access_token; } catch (e) { return null; }
  }

  var fetchOrig = window.fetch.bind(window);
  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    var t = token();
    if (t && url.indexOf(URL_SB + '/rest/') === 0 && init && init.headers && !(init.headers instanceof Headers)) {
      var h = Object.assign({}, init.headers);
      Object.keys(h).forEach(function (k) {
        if (k.toLowerCase() === 'authorization' && h[k] === 'Bearer ' + ANON) h[k] = 'Bearer ' + t;
      });
      init = Object.assign({}, init, { headers: h });
    }
    return fetchOrig(input, init);
  };

  var tapa = document.createElement('div');
  tapa.id = 'admin-auth';
  tapa.style.cssText = 'position:fixed;inset:0;z-index:99999;background:radial-gradient(ellipse at top,#1a1408 0%,#080808 60%);display:flex;align-items:center;justify-content:center;font-family:Inter,system-ui,sans-serif;padding:16px;color:#f0f0f0';
  var campo = 'background:#1c1c1c;border:1px solid #2a2a2a;border-radius:10px;color:#f0f0f0;font-size:15px;padding:13px 14px;font-family:inherit;outline:none;width:100%;box-sizing:border-box';
  tapa.innerHTML =
    '<style>#admin-auth input:focus{border-color:#C4973A!important}#admin-auth button:hover{filter:brightness(1.1)}</style>' +
    '<form style="background:#141414;border:1px solid #2a2a2a;border-top:2px solid #C4973A;border-radius:16px;padding:34px 28px;max-width:360px;width:100%;box-shadow:0 20px 60px rgba(0,0,0,.6);display:flex;flex-direction:column;gap:14px">' +
    '<div style="text-align:center;margin-bottom:6px">' +
    '<div style="width:54px;height:54px;margin:0 auto 14px;border-radius:50%;background:rgba(196,151,58,.12);border:1px solid rgba(196,151,58,.35);display:flex;align-items:center;justify-content:center;font-family:\'Chakra Petch\',sans-serif;font-weight:700;font-size:19px;color:#C4973A">FT</div>' +
    '<div style="font-family:\'Chakra Petch\',sans-serif;font-size:22px;font-weight:700;color:#C4973A;letter-spacing:.5px">PANEL ADMIN</div>' +
    '<div style="font-size:13px;color:#888;margin-top:4px">Franjo Torres · Nutrición y entrenamiento</div></div>' +
    '<input type="email" name="e" placeholder="Correo" autocomplete="username" required style="' + campo + '">' +
    '<input type="password" name="p" placeholder="Contraseña" autocomplete="current-password" required style="' + campo + '">' +
    '<button style="margin-top:4px;padding:13px;border:0;border-radius:10px;background:#C4973A;color:#000;font-size:15px;font-weight:700;cursor:pointer;font-family:inherit">Entrar</button>' +
    '<div class="msg" style="font-size:13px;color:#ef5350;min-height:16px;text-align:center">Verificando…</div></form>';

  function montar() { if (!document.getElementById('admin-auth')) document.body.appendChild(tapa); }
  if (document.body) montar(); else document.addEventListener('DOMContentLoaded', montar);

  // Fotos de comidas (bucket privado): cambia el enlace público guardado por uno firmado de 1 hora
  function verFotosPrivadas(sb) {
    var RE = /\/storage\/v1\/object\/public\/fotos-comidas\/([^?#]+)/;
    function firmar(img) {
      var m = (img.getAttribute('src') || '').match(RE);
      if (!m || img.dataset.firmada) return;
      img.dataset.firmada = '1';
      img.style.visibility = 'hidden';
      sb.storage.from('fotos-comidas').createSignedUrl(decodeURIComponent(m[1]), 3600).then(function (r) {
        if (r.data && r.data.signedUrl) img.src = r.data.signedUrl;
        img.style.visibility = '';
      });
    }
    function revisar() { document.querySelectorAll('img[src*="/fotos-comidas/"]').forEach(firmar); }
    new MutationObserver(revisar).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
    revisar();
  }

  function listo(fn) { if (window.supabase) fn(); else setTimeout(function () { listo(fn); }, 50); }
  listo(async function () {
    var sb = window.supabase.createClient(URL_SB, ANON);
    var msg = tapa.querySelector('.msg');
    var ses = (await sb.auth.getSession()).data.session;
    if (ses) {
      var r = await sb.rpc('es_admin');
      if (r.data === true) { tapa.remove(); verFotosPrivadas(sb); return; }
      await sb.auth.signOut();
    }
    msg.textContent = '';
    tapa.querySelector('form').addEventListener('submit', async function (ev) {
      ev.preventDefault();
      msg.textContent = 'Entrando…';
      var f = ev.target;
      var res = await sb.auth.signInWithPassword({ email: f.e.value.trim(), password: f.p.value });
      if (res.error) { msg.textContent = 'Correo o contraseña incorrectos.'; return; }
      var adm = await sb.rpc('es_admin');
      if (adm.data !== true) { await sb.auth.signOut(); msg.textContent = 'Esta cuenta no es admin.'; return; }
      location.reload();
    });
  });
})();
