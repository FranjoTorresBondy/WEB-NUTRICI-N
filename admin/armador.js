// ══════════════════════════════════════════════════════════════════
//  ARMADOR DE PLANES (solo admin)
//  Arma el plan con los intercambios de Franjo, lo deja editar y lo
//  publica en planes_web, de donde lo lee /paciente/<slug>.
//  Usa de plan.html: clienteData, historiaData, isakData, sesionesIsak,
//  actividadesData, planActual, planId, calcularMotor(), getDistribucion().
// ══════════════════════════════════════════════════════════════════
const WEB_PACIENTES = 'https://web-nutrici-n.vercel.app/paciente/';
const VER = '(ver especificaciones)';

// Aporte de UNA porción de cada intercambio
const PORCION = {
  carb:     { n: 'Carbohidrato', kcal: 80,  p: 2,   c: 15, g: 0.5 },
  fruta:    { n: 'Fruta',        kcal: 60,  p: 0.5, c: 15, g: 0 },
  grasa:    { n: 'Grasa',        kcal: 45,  p: 0,   c: 0,  g: 5 },
  verd:     { n: 'Verduras',     kcal: 25,  p: 2,   c: 5,  g: 0 },
  protDes:  { n: 'Proteína',     kcal: 120, p: 13,  c: 1,  g: 7 },
  protDes2: { n: 'Proteína',     kcal: 190, p: 21,  c: 1,  g: 11 },
  protSnk:  { n: 'Proteína',     kcal: 75,  p: 11,  c: 1,  g: 2.5 },
  protSnk2: { n: 'Proteína',     kcal: 120, p: 21,  c: 2,  g: 3 },
  prot100:  { n: 'Proteína',     kcal: 115, p: 22,  c: 0,  g: 3 }, // por 100 g de peso crudo
};

// Opciones: las que más se repiten en los planes ya publicados
const OPC = {
  des: {
    carb: ['20 g de avena (peso crudo)', '20 g de granola', '20 g de cereales Dyfferent, Mamalama o NutriCo', '1 rebanada de pan de molde integral (30 g)', '1 tortilla rapidita integral', '1 pan pita (30 g)', '3 unidades de salmas'],
    protDes: ['2 huevos', '50 g de pollo + 40 g de palta', '½ lata de atún en agua + 40 g de palta', '30 g de queso mozzarella light (Cuisine&Co) + 1 huevo', '½ scoop de proteína + 1 porción de frutos secos ' + VER],
    protDes2: ['3 huevos', '100 g de pollo + 60 g de palta', '1 lata de atún en agua + 60 g de palta', '50 g de queso mozzarella light (Cuisine&Co) + 1 huevo', '1 scoop de proteína + 1 porción de frutos secos ' + VER],
  },
  snk: {
    carb: ['20 g de granola', '20 g de avena (peso crudo)', '20 g de cereales Dyfferent, Mamalama o NutriCo', '1 rebanada de pan de molde integral (30 g)', '1 pan pita (30 g)', '1 tortilla rapidita integral', '3 unidades de salmas'],
    protSnk: ['50 g de pollo', '½ lata de atún en agua', '30 g de queso mozzarella light', '120 g de yogurt Quark', '½ scoop de proteína'],
    protSnk2: ['100 g de pollo', '1 lata de atún en agua', '200 g de yogurt Quark', '1 scoop de proteína'],
  },
  alm: {
    carb: ['60 g de arroz', '60 g de quinua', '100 g de menestra', '90 g de papa, camote o betarraga', '60 g de choclo', '50 g de fideos', '60 g de puré'],
    prot: ['Pechuga de pollo', 'Pechuga de pavo', 'Pescado', 'Bistec', 'Lomo de cerdo', 'Langostinos', 'Carne molida de bistec'],
    verd: ['150 g de verduras a tu preferencia (crudas o cocidas)'],
  },
  cen: {
    carb: ['60 g de arroz', '60 g de quinua', '90 g de papa o camote', '60 g de choclo', '1 rebanada de pan de molde integral (30 g)', '1 tortilla rapidita integral', '1 pan pita (30 g)', '20 g de avena (peso crudo)', '20 g de granola', '20 g de cereales'],
    prot: ['Pechuga de pollo', 'Pechuga de pavo', 'Pescado', 'Bistec', 'Lomo de cerdo', 'Langostinos', 'Carne molida de bistec'],
    verd: ['150 g de verduras cocidas', '1 puñado de berries'],
  },
  grasa: ['40 g de palta', '1 cdta de aceite de oliva', '1 porción de frutos secos ' + VER, '8 aceitunas'],
};

const TIPO_PLAN = {
  hipocalorico_hiperproteico:  'Hipocalórico · Hiperprotéico',
  normocalorico_hiperproteico: 'Normocalórico · Hiperprotéico',
  hipercalorico_hiperproteico: 'Hipercalórico · Hiperprotéico',
  normocalorico_equilibrado:   'Normocalórico · Equilibrado',
  hipocalorico_equilibrado:    'Hipocalórico · Equilibrado',
  periodizacion_carbos:        'Periodización de carbohidratos',
};

// Comida del selector → identidad en la página del paciente
const COMIDA_WEB = {
  'Desayuno':                   { id: 'des',   t: 'des', n: '☀️ Desayuno' },
  'Media mañana':               { id: 'snkmm', t: 'snk', n: '🍎 Snack Media Mañana' },
  'Almuerzo':                   { id: 'alm',   t: 'alm', n: '🥗 Almuerzo' },
  'Media tarde':                { id: 'snk',   t: 'snk', n: '🍎 Snack Media Tarde' },
  'Cena':                       { id: 'cen',   t: 'cen', n: '🌙 Cena' },
  'Post cena / snack nocturno': { id: 'snk2',  t: 'snk', n: '🥤 Snack Nocturno' },
};

// Peri-entreno por familia de deporte
const PERI = [
  { id: 'pre', re: /running|trail|triatl|ciclis|nataci|f[uú]tbol/i,
    ops: ['1 plátano pequeño (60 g, pelado) + 1 cda de miel de abeja', '1 rebanada de pan de molde (30 g) + 1 cda de mermelada', '200 ml de jugo de naranja', '1 Gatorade de 500 ml'],
    intra: ['1 gel energético (SIS Beta Fuel, Maurten 160 o 226ERS)', '1 scoop de Tailwind o Skratch en 500 ml de agua', '1 Gatorade de 500 ml'] },
  { id: 'prefue', re: /muscula|fuerza|crossfit/i,
    ops: ['½ plátano o 1 plátano manzano', '1 rebanada de pan de molde (30 g) + 1 cda de mermelada', '20 g de Nestum (peso seco) + 1 cda de miel de abeja', '20 g de crema de arroz (peso seco) + 1 cda de miel de abeja'] },
  { id: 'precom', re: /mma|boxeo|jiu|grappling/i,
    ops: ['½ plátano + 1 cda de miel de abeja', '1 rebanada de pan de molde (30 g) + 1 cda de mermelada', '20 g de avena (peso crudo) + 1 cda de miel de abeja'] },
];

const SPECS_BASE = [
  { titulo: '🥤 Bebidas', items: [
    'Agua, infusiones (manzanilla, anís, té, muña, hierba luisa, flor de Jamaica).',
    'Refrescos no azucarados: emoliente, agua de piña, agua de manzana.',
    'Puedes agregar edulcorantes acalóricos: Stevia, yacón o fruto del monje.'] },
  { titulo: '🥝 Porciones de fruta', items: [
    '1 kiwi grande / ½ taza de mango picado (80 g) / 1 manzana pequeña',
    '1 plátano pequeño (60 g, pelado) / ½ plátano grande (120 g, pelado)',
    '¾ taza de papaya picada (120 g) / 1 taza de fresas, moras o frambuesas / ¾ taza de arándanos / ½ taza de aguaymanto / ¾ taza de piña picada (125 g)',
    '2 granadillas / 1 mandarina mediana / 1 pera pequeña / 1 durazno / 15 uvas',
    '##Berries',
    'Arándano / fresa / aguaymanto / moras / frambuesas'] },
  { titulo: '🥜 Porción de frutos secos', items: [
    '6 cashews · 6 almendras · 4 pecanas · 4 nueces · 15 pistachos · 10 maní',
    '1 cdta de mantequilla de frutos secos (10 g).'] },
  { titulo: '📋 Lineamientos generales', items: [
    'Evitar el consumo de chicles.',
    'Mantenerse lo más estricto posible con las porciones.',
    'Si vas a comer en algún restaurante, intenta que la comida tenga alimentos parecidos a alguno de los intercambios de la comida que te toca.',
    'Intentar consumir los alimentos a la misma hora en los respectivos tiempos de ingesta.'] },
  { titulo: '🥣 Salsas bajas en calorías', items: [
    '##Mermelada',
    '200 g de berries + 2 cdas de chía + 4 cdas de monkfruit → microondas u olla.',
    '##Tzatziki',
    '2 cdas de yogurt descremado (tipo Vakimú natural) + sal y pimienta + 1 diente de ajo + pepino en trozos pequeños + 1 cdta de aceite de oliva + eneldo, perejil, orégano y menta (al gusto, opcional).',
    '##Honey mustard',
    '1 cda de mostaza + 1 cda de yogurt descremado + sal, pimienta + Stevia al gusto.',
    '##Salsa roja',
    'Tomate, cebolla, ajo, albahaca, poro + fruto del monje (Lakanto) o Stevia si le falta dulzor + sal, pimienta y tomillo + 1 cda de aceite de oliva para el aderezo.'] },
];
const NOTA_SPECS = 'Las cantidades pueden ser variables: siempre intenta que tus orinas sean claras, sobre todo antes de los entrenamientos, donde debes estar bien hidratado. Apenas te levantes, comienza a hidratarte.';

// ══════════════════════════════════════════
//  ALERGIAS, INTOLERANCIAS Y GUSTOS
// ══════════════════════════════════════════
const sinTildes = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

const FAMILIAS = [
  { n: 'Lácteos',      si: /lacte|lactosa|\bleche/,               re: /queso|yogurt|quark|skyr|\bleche\b(?! de (almendra|coco|soya))|whey|scoop|proteina en polvo|mantequilla(?! de)|philadelphia|mozzarella|vakimu|cottage/ },
  { n: 'Gluten',       si: /gluten|celia|trigo/,                  re: /\bpan\b|tortilla|rapidita|avena|cereal|granola|fideo|pasta|milanesa|nestum|emoliente/ },
  { n: 'Huevo',        si: /huevo/,                               re: /huevo|clara|mayonesa|milanesa/ },
  { n: 'Pescado',      si: /pescado/,                             re: /pescado|atun/ },
  { n: 'Mariscos',     si: /marisco|langostino|camaron|crustace/, re: /marisco|langostino|camaron/ },
  { n: 'Frutos secos', si: /frutos? secos?|\bnuez|nueces|almendra|cashew|pecana|pistach/, re: /frutos? secos?|almendra|cashew|pecana|nueces|pistach|granola/ },
  { n: 'Maní',         si: /\bmani(es)?\b/,                       re: /\bmani(es)?\b|mantequilla de frutos secos/ },
  { n: 'Carne de res', si: /\bres\b|vacuno|carnes? rojas?/,       re: /bistec|\bres\b|carne molida/ },
  { n: 'Cerdo',        si: /cerdo|chancho/,                       re: /cerdo|jamon/ },
];
const RELLENO = new Set('a al alergia alergico alergica alergias el la las los de del en con sin no ni le les me gusta gustan tolera come consume intolerancia intolerante ninguna ninguno nada niega ningun refiere y o e que muy mucho tipo todo todos toda todas otros otras'.split(' '));

function restricciones() {
  const h = historiaData || {}, out = [], vistos = new Set();
  const agregar = (n, re) => { if (!vistos.has(n)) { vistos.add(n); out.push({ n, re }); } };
  if (h.intolerancia_lactosa) agregar('Lácteos', FAMILIAS[0].re);
  if (h.intolerancia_gluten)  agregar('Gluten', FAMILIAS[1].re);
  [h.alergias, h.otras_intolerancias, h.alimentos_no_gustan].forEach(txt => {
    sinTildes(txt).split(/[,;.\n\/]|\s[yeo]\s/).forEach(trozo => {
      const fam = FAMILIAS.filter(f => f.si.test(trozo));
      if (fam.length) { fam.forEach(f => agregar(f.n, f.re)); return; }
      const frase = trozo.replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(w => w && !RELLENO.has(w)).join(' ').replace(/s$/, '');
      if (frase.length >= 3) agregar(frase[0].toUpperCase() + frase.slice(1), new RegExp('\\b' + frase));
    });
  });
  return out;
}

function permitidas(ops) {
  const r = restricciones();
  return ops.filter(o => !r.some(x => x.re.test(sinTildes(o))));
}

function specsPermitidas() {
  const r = restricciones();
  const mal = t => r.some(x => x.re.test(sinTildes(t)));
  return SPECS_BASE.map(s => {
    const items = [];
    for (let i = 0; i < s.items.length; i++) {
      const it = s.items[i];
      if (it.startsWith('##')) { // el subtítulo y su texto van juntos
        const limpio = filtrarLinea(s.items[++i] || '', mal);
        if (limpio && !mal(it)) items.push(it, limpio);
      } else {
        const limpio = filtrarLinea(it, mal);
        if (limpio) items.push(limpio);
      }
    }
    return { titulo: s.titulo, items };
  }).filter(s => s.items.length);
}
function filtrarLinea(t, mal) {
  if (!mal(t)) return t;
  const sep = t.includes(' / ') ? ' / ' : t.includes(' · ') ? ' · ' : null;
  return sep ? t.split(sep).filter(x => !mal(x)).join(sep) : '';
}

// ══════════════════════════════════════════
//  GENERADOR
// ══════════════════════════════════════════
const dos = n => String(n).padStart(2, '0');
const entre = (n, a, b) => Math.max(a, Math.min(b, n));
const CERO = { kcal: 0, p: 0, c: 0, g: 0 };

function grupo(cat, cant, ops, extra) {
  return Object.assign({ cat, cant, nombre: PORCION[cat].n, ops: permitidas(ops) }, extra || {});
}
function aporte(g) {
  const p = PORCION[g.cat];
  if (!p) return CERO;
  const f = (g.factor || 1) * (g.cat === 'prot100' ? (g.gramos || 0) / 100 : 1) * g.cant;
  return { kcal: p.kcal * f, p: p.p * f, c: p.c * f, g: p.g * f };
}
function sumar(comida) {
  const t = { ...CERO };
  comida.grupos.forEach(g => { const a = aporte(g); for (const k in t) t[k] += a[k]; });
  comida.kcal = Math.round(t.kcal / 5) * 5;
  comida.p = Math.round(t.p); comida.c = Math.round(t.c); comida.g = Math.round(t.g);
  return comida;
}
const totales = comidas => comidas.reduce((t, c) => {
  for (const k in t) t[k] += +c[k] || 0;
  return t;
}, { ...CERO });

// Reparte las kcal de una comida en intercambios
function armarComida(w, kcal, nivel) {
  const gs = [], o = OPC[w.t];
  const gastado = () => gs.reduce((s, g) => s + aporte(g).kcal, 0);
  const carbos = (min, max) => entre(Math.round((kcal - gastado()) / 80), min, max);
  if (w.t === 'des') {
    const pr = nivel.des2 ? 'protDes2' : 'protDes', nf = kcal >= 420 ? 2 : 1;
    gs.push(grupo('fruta', 1, [nf + (nf > 1 ? ' porciones' : ' porción') + ' de fruta ' + VER], { factor: nf }), grupo(pr, 1, o[pr]));
    if (kcal >= 430) gs.push(grupo('grasa', 1, OPC.grasa));
    gs.unshift(grupo('carb', carbos(1, 5), o.carb));
  } else if (w.t === 'snk') {
    const pr = nivel.snk2 ? 'protSnk2' : 'protSnk';
    gs.push(grupo('fruta', 1, ['1 porción de fruta ' + VER]), grupo(pr, 1, o[pr]));
    if (kcal >= 200) gs.push(grupo('grasa', 1, OPC.grasa));
    const nc = carbos(0, 4);
    if (nc) gs.splice(1, 0, grupo('carb', nc, o.carb));
  } else {
    gs.push(grupo('prot100', 1, o.prot, { gramos: nivel.gramos }),
      grupo('verd', 1, o.verd, w.t === 'cen' ? { nombre: 'Verduras / Berries' } : {}),
      grupo('grasa', entre(Math.round(kcal * 0.22 / 45), 1, 4), OPC.grasa));
    gs.unshift(grupo('carb', carbos(1, 7), o.carb));
  }
  return sumar({ id: w.id, tipo: w.t, nombre: w.n, meta: kcal, grupos: gs, nota: '' });
}

function armarComidas(kcalTotal, protMeta, nombres, dist) {
  // Escalones de proteína: se queda el que más se acerca a la meta
  const niveles = [{ gramos: 100 }, { gramos: 120 }, { gramos: 150 },
    { gramos: 150, snk2: true }, { gramos: 150, snk2: true, des2: true },
    ...[180, 200, 220, 250].map(gramos => ({ gramos, snk2: true, des2: true }))];
  let mejor = null;
  niveles.forEach(nv => {
    const comidas = nombres.map((n, i) => armarComida(COMIDA_WEB[n], kcalTotal * dist[i] / 100, nv));
    // Ajuste fino con carbohidratos para cerrar en las kcal objetivo
    for (let v = 0; v < 20; v++) {
      const dif = kcalTotal - totales(comidas).kcal;
      if (Math.abs(dif) < 45) break;
      const signo = dif > 0 ? 1 : -1;
      const cand = comidas.map(c => ({ c, g: c.grupos.find(g => g.cat === 'carb') }))
        .filter(x => x.g && (signo > 0 ? x.g.cant < 7 : x.g.cant > 1))
        .sort((a, b) => signo * ((b.c.meta - b.c.kcal) - (a.c.meta - a.c.kcal)))[0];
      if (!cand) break;
      cand.g.cant += signo;
      sumar(cand.c);
    }
    const t = totales(comidas);
    const error = Math.abs(t.kcal - kcalTotal) / 20 + (protMeta ? Math.abs(t.p - protMeta) : 0);
    if (!mejor || error < mejor.error) mejor = { comidas, error };
  });
  return mejor.comidas;
}

function periEntreno() {
  const deportes = [...new Set((actividadesData || []).map(a => a.deporte).filter(Boolean))];
  const out = [];
  PERI.forEach(p => {
    const ds = deportes.filter(d => p.re.test(d));
    if (!ds.length) return;
    const fila = (id, nombre, gr, ops) => out.push({ id, tipo: 'peri', nombre, kcal: null, p: null, c: null, g: null, nota: '', grupos: [{ cat: '', cant: 1, nombre: gr, ops: permitidas(ops) }] });
    fila(p.id, '⚡ Pre Entreno · ' + ds.join(' / '), 'Solo días de entrenamiento', p.ops);
    if (p.intra) fila('intra', '💧 Intra Entreno · Fondos (por hora)', 'Solo días de fondo', p.intra);
  });
  return out;
}

function generarPlan() {
  const motor = calcularMotor();
  if (!motor.getObj) { showToast('Falta el peso: cárgalo en ISAK primero.', 'error'); return; }
  const dist = getDistribucion();
  if (dist.reduce((a, b) => a + b, 0) !== 100) { showToast('La distribución por comida debe sumar 100 %', 'error'); return; }
  if (planActual && !confirm('Se reemplazará el plan que estás editando por uno nuevo. ¿Continuar?')) return;

  const tipo = document.getElementById('tipo_plan').value;
  const protMeta = motor.lbm ? Math.round(motor.lbm * (tipo.includes('hiperproteico') ? 2 : 1.6)) : null;
  const peso = +(isakData?.peso || historiaData?.peso_total || 0);
  const descanso = peso ? entre(Math.round(peso * 0.04 * 2) / 2, 2, 4) : 2.5;
  const supl = document.getElementById('suplementacion_text').value.trim();
  const specs = specsPermitidas();
  if (supl) specs.push({ titulo: '💊 Suplementación', items: supl.split(/\n|\s\+\s/).map(s => s.trim()).filter(Boolean) });

  planActual = {
    v: 2,
    kcalMeta: motor.getObj,
    protMeta,
    comidas: armarComidas(motor.getObj, protMeta, getNombreComidas(), dist).concat(periEntreno()),
    hidratacion: [
      { label: '💧 Entrenamiento', valor: (descanso + 0.5).toFixed(1) },
      { label: '💧 Descanso', valor: descanso.toFixed(1) },
    ],
    specs,
    notaSpecs: NOTA_SPECS,
    pctGrasa: grasaFaulkner(isakData),
  };
  mostrarEditor();
  actualizarEstadoBadge('borrador');
  document.querySelector('#planContainer .dia-card').scrollIntoView({ behavior: 'smooth' });
  showToast('Plan generado. Revísalo antes de publicar.', 'success');
}

// ══════════════════════════════════════════
//  EVALUACIÓN (ISAK → página del paciente)
// ══════════════════════════════════════════
const num1 = v => v == null || v === '' ? null : +(+v).toFixed(1);
const fechaPunto = f => String(f || '').slice(0, 10).split('-').reverse().join('.');

function sexoPaciente() {
  const g = historiaData?.genero || isakData?.genero;
  return g === 'masculino' ? 'm' : g === 'femenino' ? 'f' : null;
}
function grasaFaulkner(s) {
  const sx = sexoPaciente();
  if (!s || !sx) return null;
  const pl = [s.triceps, s.subescapular, s.supraespinal, s.abdominal];
  if (pl.some(x => x == null)) return null;
  const s4 = pl.reduce((a, b) => a + +b, 0);
  return num1(sx === 'm' ? 5.783 + 0.153 * s4 : 7.9 + 0.213 * s4);
}
function antroWeb(s, pct) {
  const a = {
    fecha: fechaPunto(s.fecha), peso: num1(s.peso), talla: num1(s.talla), imc: num1(s.imc),
    tri: num1(s.triceps), bi: num1(s.biceps), sub: num1(s.subescapular), cresta: num1(s.cresta_iliaca),
    supra: num1(s.supraespinal), abd: num1(s.abdominal), pierna: num1(s.muslo), pant: num1(s.pierna),
    brazRelaj: num1(s.per_brazo_rel), brazFlex: num1(s.per_brazo_flex), abdom: num1(s.per_cintura),
    cadera: num1(s.per_cadera), muslo: num1(s.per_muslo), pantPer: num1(s.per_pierna),
  };
  const suma = ks => ks.some(k => a[k] == null) ? null : num1(ks.reduce((t, k) => t + a[k], 0));
  const seis = ['tri', 'sub', 'supra', 'abd', 'pierna', 'pant'];
  a.s6 = suma(seis);
  a.s8 = suma(seis.concat('bi', 'cresta'));
  if (pct != null) { a.pctGrasa = pct; if (a.peso) a.fatKg = num1(a.peso * pct / 100); }
  if (s.dia_humero && s.dia_muneca && s.dia_femur) a.diam = { humero: num1(s.dia_humero), biEstiloideo: num1(s.dia_muneca), femur: num1(s.dia_femur) };
  return a;
}

// ══════════════════════════════════════════
//  PLAN DEL EDITOR → LO QUE LEE LA PÁGINA
// ══════════════════════════════════════════
const nombreGrupo = g => g.cat === 'prot100' ? `${g.nombre} (${g.gramos} g, peso crudo)` : g.nombre;

function planParaWeb() {
  const limpio = s => String(s ?? '').replace(/</g, '&lt;').trim();
  const pl = planActual, d = new Date();
  const partes = (clienteData?.nombre || 'Paciente').trim().split(/\s+/);
  const corte = partes.length >= 4 ? 2 : 1;
  const pct = pl.pctGrasa === '' || pl.pctGrasa == null ? null : +pl.pctGrasa;
  const sesiones = (sesionesIsak || []).filter(s => s.peso);
  const w = {
    sexo: sexoPaciente(),
    nombre: limpio(partes.slice(0, corte).join(' ')) + (partes.length > 1 ? '\n' + limpio(partes.slice(corte).join(' ')) : ''),
    fecha: `${dos(d.getDate())}.${dos(d.getMonth() + 1)}.${d.getFullYear()}`,
    tipoPlan: TIPO_PLAN[document.getElementById('tipo_plan').value] || '',
    macros: totales(pl.comidas),
    hidratacion: pl.hidratacion.filter(h => h.valor).map(h => ({ label: limpio(h.label), valor: limpio(h.valor) })),
    semanas: 1,
    objetivos: document.getElementById('objetivo_texto').value.split('\n').map(s => limpio(s.replace(/^\s*[-•●]\s*/, ''))).filter(Boolean),
    comidas: pl.comidas.map(c => ({
      id: c.id, nombre: limpio(c.nombre), kcal: c.kcal, p: c.p, c: c.c, g: c.g,
      grupos: c.grupos.filter(g => g.ops.some(o => o.trim())).map(g => ({
        label: `Escoge ${dos(g.cant)} · ${limpio(nombreGrupo(g))}`, max: g.cant, ops: g.ops.map(limpio).filter(Boolean),
      })),
      ...(c.nota?.trim() ? { nota: limpio(c.nota) } : {}),
    })).filter(c => c.grupos.length),
    specs: pl.specs.map(s => ({ titulo: limpio(s.titulo), items: s.items.map(limpio).filter(Boolean) })).filter(s => s.items.length),
    notaSpecs: limpio(pl.notaSpecs),
    entrenamiento: null,
  };
  const ult = sesiones[sesiones.length - 1];
  if (ult) {
    w.antro = antroWeb(ult, pct);
    w.antroHistorial = sesiones.map(s => antroWeb(s, s === ult ? pct : grasaFaulkner(s)));
  }
  return w;
}

// ══════════════════════════════════════════
//  EDITOR EN PANTALLA
// ══════════════════════════════════════════
const escH = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function mostrarEditor() {
  document.getElementById('planEmpty').style.display = 'none';
  document.getElementById('actionBar').style.display = 'flex';
  pintarPlan();
}

function htmlComida(c, i) {
  const macros = [['kcal', 'kcal'], ['p', 'P'], ['c', 'C'], ['g', 'G']]
    .map(([k, l]) => `<label>${l}<input type="number" data-r="comidas.${i}.${k}" data-num value="${c[k] ?? ''}"/></label>`).join('');
  const grupos = c.grupos.map((g, j) => `
    <div class="escoge-group">
      <div class="escoge-row">
        <span class="escoge-tag">Escoge</span>
        <input type="number" class="escoge-num" min="1" max="9" data-cant="${i}.${j}" value="${g.cant}" aria-label="Cantidad a escoger"/>
        <input class="ar-grupo" data-r="comidas.${i}.grupos.${j}.nombre" value="${escH(g.nombre)}" aria-label="Nombre del grupo"/>
        ${g.cat === 'prot100' ? `<input type="number" class="ar-gramos" step="10" min="0" data-gramos="${i}.${j}" value="${g.gramos}" aria-label="Gramos en crudo"/><span class="escoge-cat-label">g crudo</span>` : ''}
        <button class="action-btn action-btn-danger" data-a="quitarGrupo" data-i="${i}" data-j="${j}" title="Quitar grupo">✕</button>
      </div>
      <textarea class="opciones-box" rows="${Math.max(2, g.ops.length + 1)}" data-r="comidas.${i}.grupos.${j}.ops" data-lineas placeholder="Una opción por línea">${escH(g.ops.join('\n'))}</textarea>
    </div>`).join('');
  const mas = [['carb', 'Carbohidrato'], ['protSnk', 'Proteína'], ['fruta', 'Fruta'], ['verd', 'Verduras'], ['grasa', 'Grasa'], ['', 'Otro']]
    .map(([k, n]) => `<button class="action-btn" data-a="masGrupo" data-i="${i}" data-cat="${k}">+ ${n}</button>`).join('');
  return `
  <div class="comida-block">
    <div class="ar-fila">
      <input class="ar-nombre" data-r="comidas.${i}.nombre" value="${escH(c.nombre)}" aria-label="Nombre de la comida"/>
      <button class="action-btn" data-a="subir" data-i="${i}" title="Subir">↑</button>
      <button class="action-btn" data-a="bajar" data-i="${i}" title="Bajar">↓</button>
      <button class="action-btn action-btn-danger" data-a="quitarComida" data-i="${i}">Eliminar</button>
    </div>
    <div class="ar-macros">${macros}</div>
    ${grupos}
    <div class="nota-plan"><textarea rows="1" data-r="comidas.${i}.nota" placeholder="Nota opcional para esta comida…">${escH(c.nota)}</textarea></div>
    <div class="ar-fila" style="margin-top:8px">${mas}</div>
  </div>`;
}

function pintarPlan() {
  const cont = document.getElementById('planContainer'), pl = planActual;
  cont.querySelectorAll('.dia-card').forEach(e => e.remove());
  const r = restricciones(), vacios = pl.comidas.some(c => c.grupos.some(g => !g.ops.length));
  const s8 = isakData ? antroWeb(isakData).s8 : null;

  cont.insertAdjacentHTML('beforeend', `
  <div class="dia-card">
    <div class="dia-header"><h2>Plan alimentario</h2><span class="dia-badge" id="arTotal"></span></div>
    ${r.length ? `<div class="ar-aviso">Al generar se quitan las opciones con: <b>${r.map(x => escH(x.n)).join(', ')}</b>. Revisa igual cada comida antes de publicar.</div>` : ''}
    ${vacios ? '<div class="ar-aviso rojo">Hay grupos sin opciones. Escríbelas a mano o quita el grupo.</div>' : ''}
    ${pl.comidas.map(htmlComida).join('')}
    <div class="comida-block"><button class="btn-ghost" data-a="masComida">+ Agregar comida</button></div>
  </div>

  <div class="dia-card">
    <div class="dia-header"><h2>Hidratación y evaluación</h2></div>
    <div class="comida-block ar-macros" style="margin:0">
      ${pl.hidratacion.map((h, i) => `<label>${escH(h.label)} (L)<input data-r="hidratacion.${i}.valor" value="${escH(h.valor)}"/></label>`).join('')}
      <label>% grasa<input type="number" step="0.1" data-r="pctGrasa" value="${pl.pctGrasa ?? ''}"/></label>
    </div>
    ${!isakData ? '<div class="ar-aviso">Sin ISAK cargado: la página saldrá sin la evaluación ni la evolución física.</div>' : ''}
    ${isakData && !sexoPaciente() ? '<div class="ar-aviso rojo">Falta el género en la historia: sin eso no se calcula el % de grasa.</div>' : ''}
    ${s8 != null && s8 < 50 ? `<div class="ar-aviso rojo">Σ8 = ${s8} mm (menos de 50): Faulkner puede no servir aquí. Revisa el % de grasa antes de publicar.</div>` : ''}
  </div>

  <div class="dia-card">
    <div class="dia-header"><h2>Especificaciones</h2></div>
    ${pl.specs.map((s, i) => `
    <div class="comida-block">
      <div class="ar-fila"><input class="ar-nombre" data-r="specs.${i}.titulo" value="${escH(s.titulo)}" aria-label="Título"/>
      <button class="action-btn action-btn-danger" data-a="quitarSpec" data-i="${i}">Eliminar</button></div>
      <textarea class="opciones-box" rows="${Math.max(2, s.items.length + 1)}" data-r="specs.${i}.items" data-lineas placeholder="Un punto por línea (## al inicio = subtítulo)">${escH(s.items.join('\n'))}</textarea>
    </div>`).join('')}
    <div class="comida-block"><button class="btn-ghost" data-a="masSpec">+ Agregar sección</button></div>
    <div class="comida-block"><div class="comida-title">Nota final</div>
      <textarea class="opciones-box" rows="3" data-r="notaSpecs">${escH(pl.notaSpecs)}</textarea></div>
  </div>`);
  pintarTotal();
}

function pintarTotal() {
  const el = document.getElementById('arTotal'), t = totales(planActual.comidas);
  const { kcalMeta, protMeta } = planActual;
  if (el) el.textContent = `${t.kcal} kcal · ${t.p}P · ${t.c}C · ${t.g}G` + (kcalMeta ? ` (objetivo ${kcalMeta} kcal${protMeta ? `, ${protMeta}P` : ''})` : '');
}

// Al cambiar una porción, la comida sube o baja lo que esa porción aporta
function moverMacros(c, antes, ahora) {
  for (const k in CERO) {
    const d = ahora[k] - antes[k];
    if (d) c[k] = Math.max(0, Math.round((+c[k] || 0) + d));
  }
}
function cambiarPorcion(i, j, campo, valor) {
  const c = planActual.comidas[i], g = c.grupos[j], antes = aporte(g);
  g[campo] = valor;
  moverMacros(c, antes, aporte(g));
  for (const k in CERO) {
    const el = document.querySelector(`[data-r="comidas.${i}.${k}"]`);
    if (el) el.value = c[k] ?? '';
  }
  pintarTotal();
}

function alEscribir(e) {
  const el = e.target, ds = el.dataset;
  if (ds.cant || ds.gramos) {
    const [i, j] = (ds.cant || ds.gramos).split('.').map(Number), n = parseInt(el.value);
    if (n >= 1 && (ds.gramos || n <= 9)) cambiarPorcion(i, j, ds.cant ? 'cant' : 'gramos', n);
  } else if (ds.r) {
    const ruta = ds.r.split('.'), ult = ruta.pop(), obj = ruta.reduce((o, k) => o[k], planActual);
    obj[ult] = 'lineas' in ds ? el.value.split('\n').filter(x => x.trim())
      : 'num' in ds ? (el.value === '' ? null : +el.value) : el.value;
    if ('num' in ds) pintarTotal();
  }
}

function alTocar(e) {
  const b = e.target.closest('[data-a]');
  if (!b) return;
  const i = +b.dataset.i, j = +b.dataset.j, cs = planActual.comidas;
  const cambiar = (a, z) => { if (cs[z]) [cs[a], cs[z]] = [cs[z], cs[a]]; };
  switch (b.dataset.a) {
    case 'subir': cambiar(i, i - 1); break;
    case 'bajar': cambiar(i, i + 1); break;
    case 'quitarComida':
      if (!confirm(`¿Eliminar ${cs[i].nombre}?`)) return;
      cs.splice(i, 1); break;
    case 'quitarGrupo':
      moverMacros(cs[i], aporte(cs[i].grupos[j]), CERO);
      cs[i].grupos.splice(j, 1); break;
    case 'masGrupo': {
      const cat = b.dataset.cat, o = OPC[cs[i].tipo] || OPC.snk;
      const ops = { carb: o.carb, protSnk: OPC.snk.protSnk, fruta: ['1 porción de fruta ' + VER], verd: o.verd || OPC.alm.verd, grasa: OPC.grasa }[cat];
      const g = cat ? grupo(cat, 1, ops) : { cat: '', cant: 1, nombre: 'Opción', ops: [] };
      cs[i].grupos.push(g);
      moverMacros(cs[i], CERO, aporte(g)); break;
    }
    case 'masComida': {
      let n = 1;
      while (cs.some(c => c.id === 'ext' + n)) n++;
      cs.push({ id: 'ext' + n, tipo: 'snk', nombre: '🍎 Snack', kcal: null, p: null, c: null, g: null, grupos: [], nota: '' }); break;
    }
    case 'masSpec': planActual.specs.push({ titulo: '📌 Nueva sección', items: [] }); break;
    case 'quitarSpec': planActual.specs.splice(i, 1); break;
  }
  pintarPlan();
}

function conectarEditor() {
  const cont = document.getElementById('planContainer');
  cont.addEventListener('input', alEscribir);
  cont.addEventListener('click', alTocar);
}

// ══════════════════════════════════════════
//  GUARDAR / VISTA PREVIA / PUBLICAR
// ══════════════════════════════════════════
async function guardarFila(estado) {
  const payload = {
    cliente_id: clienteId,
    fecha: new Date().toLocaleDateString('en-CA'),
    estado,
    tipo_plan: document.getElementById('tipo_plan').value,
    objetivo: document.getElementById('objetivo_texto').value,
    kcal_descanso: totales(planActual.comidas).kcal,
    contenido: planActual,
    updated_at: new Date().toISOString(),
  };
  const res = planId
    ? await _supabase.from('planes_nutricionales').update(payload).eq('id', planId)
    : await _supabase.from('planes_nutricionales').insert(payload).select('id').single();
  if (res.error) throw res.error;
  if (res.data?.id) planId = res.data.id;
  actualizarEstadoBadge(estado);
}

async function guardarBorrador() {
  if (!planActual) return;
  try {
    await guardarFila('borrador');
    showToast('Borrador guardado. El paciente todavía no ve estos cambios.', 'success');
  } catch (e) { showToast('Error al guardar: ' + e.message, 'error'); }
}

function vistaPrevia() {
  if (!planActual) return;
  localStorage.setItem('plan-vista-previa', JSON.stringify(planParaWeb()));
  window.open('../paciente/plan-web.html?vista=1', '_blank');
}

const hacerSlug = n => sinTildes(n).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function confirmarPublicar() {
  if (!planActual) return;
  document.getElementById('pubSlug').value = clienteData?.slug || hacerSlug(clienteData?.nombre);
  document.getElementById('pubError').textContent = '';
  openModal('modalPublicar');
}

// Devuelve por qué el enlace no se puede usar, o null si está libre
async function enlaceOcupado(slug) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return 'Usa solo letras minúsculas sin tilde, números y guiones.';
  const { data, error } = await _supabase.from('planes_web').select('cliente_id').eq('slug', slug).maybeSingle();
  if (error) return 'No se pudo revisar el enlace: ' + error.message;
  if (data && data.cliente_id !== clienteId) return 'Ese enlace ya lo usa otro cliente.';
  // Las páginas hechas a mano tienen prioridad sobre la automática
  let r;
  try { r = await fetch(`../paciente/${slug}.html`, { cache: 'no-store' }); }
  catch { return 'No se pudo revisar el enlace. Revisa tu internet.'; }
  if (r.ok && !(await r.text()).includes('leer_plan_web')) return `Ya existe una página hecha a mano con ese enlace y no se reemplaza. Usa otro, por ejemplo ${slug}-2.`;
  if (!r.ok && r.status !== 404) return `No se pudo revisar el enlace (error ${r.status}).`;
  return null;
}

async function publicarPlan() {
  const btn = document.getElementById('btnPublicar'), err = document.getElementById('pubError');
  const slug = document.getElementById('pubSlug').value.trim(), viejo = clienteData.slug;
  err.textContent = ''; btn.disabled = true; btn.textContent = 'Publicando…';
  const ok = r => { if (r.error) throw r.error; };
  try {
    const web = planParaWeb();
    if (!web.comidas.length) throw new Error('El plan no tiene comidas.');
    const ocupado = await enlaceOcupado(slug);
    if (ocupado) throw new Error(ocupado);
    ok(await _supabase.from('clientes').update({ slug }).eq('id', clienteId));
    clienteData.slug = slug;
    ok(await _supabase.from('planes_web').upsert({ slug, cliente_id: clienteId, datos: web, publicado: true, updated_at: new Date().toISOString() }));
    if (viejo && viejo !== slug) ok(await _supabase.from('planes_web').update({ publicado: false }).eq('slug', viejo).eq('cliente_id', clienteId));
    await guardarFila('publicado');
    closeModal('modalPublicar');
    showToast('Publicado ✓ Ya puedes mandarle su enlace', 'success');
    pintarEnlace();
  } catch (e) { err.textContent = e.message; }
  btn.disabled = false; btn.textContent = 'Publicar';
}

function pintarEnlace() {
  const a = document.getElementById('linkPaciente');
  a.style.display = clienteData?.slug ? '' : 'none';
  if (!clienteData?.slug) return;
  // En la versión de prueba de Vercel el enlace abre esa misma versión
  const base = location.hostname.endsWith('.vercel.app') ? location.origin + '/paciente/' : WEB_PACIENTES;
  a.href = base + clienteData.slug;
  a.textContent = '/paciente/' + clienteData.slug;
}

function actualizarEstadoBadge(estado) {
  const pub = estado === 'publicado';
  ['actionEstado', 'estadoBadge'].forEach(id => {
    const el = document.getElementById(id);
    el.textContent = pub ? 'Publicado' : 'Borrador';
    el.className = 'estado-badge ' + (pub ? 'estado-publicado' : 'estado-borrador');
    el.style.display = 'inline-block';
  });
}

// Abre el último plan del cliente hecho con este armador
async function cargarPlanExistente() {
  let q = _supabase.from('planes_nutricionales').select('*').eq('cliente_id', clienteId);
  if (planId) q = q.eq('id', planId);
  const { data, error } = await q.order('updated_at', { ascending: false }).limit(10);
  if (error) { showToast('No se pudo cargar el plan guardado: ' + error.message, 'error'); return; }
  const fila = (data || []).find(x => x.contenido?.v === 2);
  planId = fila?.id || null;
  if (!fila) return;
  if (fila.tipo_plan) document.getElementById('tipo_plan').value = fila.tipo_plan;
  document.getElementById('objetivo_texto').value = fila.objetivo || '';
  planActual = fila.contenido;
  mostrarEditor();
  actualizarEstadoBadge(fila.estado);
}

function enviarWhatsApp() {
  if (!clienteData?.slug) { showToast('Publica el plan primero para tener el enlace', 'error'); return; }
  const nombre = (clienteData.nombre || '').split(' ')[0];
  const msg = `Hola ${nombre} 👋\n\nYa está listo tu plan nutricional. Aquí lo puedes ver, marcar lo que comes y registrar tu peso:\n\n${WEB_PACIENTES}${clienteData.slug}\n\nCualquier duda me avisas. ¡A darle! 💪🏽`;
  let tel = String(clienteData.telefono || '').replace(/\D/g, '');
  if (tel.length === 9) tel = '51' + tel;
  window.open(`https://wa.me/${tel}?text=${encodeURIComponent(msg)}`, '_blank');
}
