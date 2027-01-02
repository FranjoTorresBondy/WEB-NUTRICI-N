// ══════════════════════════════════════════
//  SUPABASE CONFIG — reemplaza con tus claves
// ══════════════════════════════════════════
const SUPABASE_URL = 'https://hmnjtbruliluctslkndq.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imhtbmp0YnJ1bGlsdWN0c2xrbmRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE0NjAxNjksImV4cCI6MjA5NzAzNjE2OX0.IYmCcvjdlbH1L0QoSoGIpwudRehSQINR1hNoWG02Cc4';

// Si la librería ya cargó, la conexión queda lista al instante
let _supabase = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : undefined;
const supabaseReady = _supabase ? Promise.resolve() : new Promise((resolve) => {
  const check = setInterval(() => {
    if (window.supabase) {
      _supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
      clearInterval(check);
      resolve();
    }
  }, 50);
});

// ══════════════════════════════════════════
//  GUARD — páginas protegidas
// ══════════════════════════════════════════
async function requireAuth() {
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
  setTimeout(() => t.remove(), 3500);
}

// El menú (también en celular) lo arma menu.js
function initSidebar() {}

// Texto seguro para meter dentro del HTML
function escapar(t) {
  return String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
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
//  INICIALES PARA AVATAR
// ══════════════════════════════════════════
function getInitials(name) {
  if (!name) return 'F';
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

// ══════════════════════════════════════════
//  MODAL HELPERS
// ══════════════════════════════════════════
function openModal(id) {
  document.getElementById(id)?.classList.add('open');
}

function closeModal(id) {
  document.getElementById(id)?.classList.remove('open');
}

// Cerrar modal al click fuera
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-overlay')) {
    e.target.classList.remove('open');
  }
});

// ══════════════════════════════════════════
//  AVANCE DE CADA PACIENTE: historia → medidas → plan
// ══════════════════════════════════════════
const URL_WEB = 'https://web-nutrici-n.vercel.app/paciente/';

async function cargarAvance(ids) {
  const filtro = (t, c) => { let q = _supabase.from(t).select(c); return ids ? q.in('cliente_id', ids) : q; };
  const [h, m, w, p] = await Promise.all([
    filtro('historias_clinicas', 'cliente_id,updated_at'),
    filtro('sesiones_antropometricas', 'cliente_id,fecha,peso,pct_grasa_yuhasz').order('fecha', { ascending: false }),
    filtro('planes_web', 'cliente_id,slug,publicado,updated_at'),
    filtro('planes_nutricionales', 'cliente_id,estado,updated_at,kcal_descanso,contenido->v').order('updated_at', { ascending: false }),
  ]);
  const error = h.error || m.error || w.error || p.error;
  const av = {};
  const de = id => (av[id] ||= { historia: null, medidas: [], web: null, plan: null });
  (h.data || []).forEach(r => { de(r.cliente_id).historia = r; });
  (m.data || []).forEach(r => de(r.cliente_id).medidas.push(r));
  (w.data || []).forEach(r => { if (r.publicado) de(r.cliente_id).web = r; });
  (p.data || []).forEach(r => { const a = de(r.cliente_id); if (!a.plan && r.v === 2) a.plan = r; });
  return { av, error };
}

// Qué le falta y qué conviene hacer ahora
function pasoSiguiente(c, a = {}) {
  const id = encodeURIComponent(c.id);
  const hechos = [!!a.historia, !!a.medidas?.length, !!a.web];
  const n = hechos.filter(Boolean).length;
  let paso;
  if (!a.historia) paso = { texto: 'Llenar historia', href: `historia.html?cliente=${id}`, estado: 'Falta la historia clínica' };
  else if (!a.medidas?.length) paso = { texto: 'Tomar medidas', href: `antropometria.html?cliente=${id}`, estado: 'Falta medir (ISAK)' };
  else if (!a.web) paso = { texto: a.plan ? 'Terminar plan' : 'Crear plan', href: `plan.html?cliente=${id}`, estado: a.plan ? 'Plan en borrador' : 'Falta el plan' };
  else paso = { texto: 'Abrir su página', href: URL_WEB + a.web.slug, externo: true, estado: 'Plan publicado' };
  return { ...paso, hechos, n, listo: n === 3 };
}

function avanceHTML(p) {
  const clase = p.listo ? ' listo' : p.n ? '' : ' nada';
  return `<div class="avance${clase}"><div class="avance-barra" aria-hidden="true">${p.hechos.map(x => `<i${x ? ' class="si"' : ''}></i>`).join('')}</div>${p.estado}</div>`;
}

// ══════════════════════════════════════════
//  FORMATO FECHA
// ══════════════════════════════════════════
function formatDate(iso) {
  if (!iso) return '—';
  // 'aaaa-mm-dd' solo se lee como hora de Londres (en Perú saldría el día anterior): leerla a mediodía local
  const d = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(iso + 'T12:00:00') : new Date(iso);
  return d.toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' });
}

// 'aaaa-mm-dd' en hora local. No usar toISOString(): da la fecha de Londres y de noche en Perú ya es mañana
function fechaLocal(d = new Date()) {
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
