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
  tapa.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#f6f4ef;display:flex;align-items:center;justify-content:center;font-family:system-ui,sans-serif;padding:16px';
  tapa.innerHTML =
    '<form style="background:#fff;border-radius:14px;padding:28px;max-width:340px;width:100%;box-shadow:0 6px 30px rgba(0,0,0,.08);display:flex;flex-direction:column;gap:12px">' +
    '<h2 style="margin:0 0 4px;font-size:20px">Acceso admin</h2>' +
    '<input type="email" name="e" placeholder="Correo" autocomplete="username" required style="padding:11px;border:1px solid #ccc;border-radius:8px;font-size:15px">' +
    '<input type="password" name="p" placeholder="Contraseña" autocomplete="current-password" required style="padding:11px;border:1px solid #ccc;border-radius:8px;font-size:15px">' +
    '<button style="padding:12px;border:0;border-radius:8px;background:#1f3d2b;color:#fff;font-size:15px;cursor:pointer">Entrar</button>' +
    '<div class="msg" style="font-size:13px;color:#b42318;min-height:16px">Verificando…</div></form>';

  function montar() { if (!document.getElementById('admin-auth')) document.body.appendChild(tapa); }
  if (document.body) montar(); else document.addEventListener('DOMContentLoaded', montar);

  function listo(fn) { if (window.supabase) fn(); else setTimeout(function () { listo(fn); }, 50); }
  listo(async function () {
    var sb = window.supabase.createClient(URL_SB, ANON);
    var msg = tapa.querySelector('.msg');
    var ses = (await sb.auth.getSession()).data.session;
    if (ses) {
      var r = await sb.rpc('es_admin');
      if (r.data === true) { tapa.remove(); return; }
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
