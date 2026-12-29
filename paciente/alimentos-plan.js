/* Alimentos de los planes con sus valores REALES, sacados de la base de
   alimentos (alimentos_db). El contador del día (comer-fuera.js) lee cada
   opción marcada ("2 huevos", "50 g de pollo + 40 g de palta", "1 porción de
   frutos secos") y suma lo que de verdad aporta ese alimento en esa cantidad.

   Cada alimento:
     re   patrón del nombre (minúsculas, sin tildes)
     n    nombre para mostrar
     v    [kcal, proteína, carbohidratos, grasa] por 100 g
     f    de dónde sale el valor
     u    peso en gramos de las medidas caseras (unidad, rebanada, cdta, lata…)
     por  valor fijo de 1 porción [kcal, P, C, G] cuando la opción no dice
          qué alimento es ("1 porción de fruta", "frutos secos")
     est  la medida casera es una estimación: revisar

   Reglas de Franjo (2026-12-22): los carbohidratos van en peso cocido salvo
   la avena (cruda); papa y camote pesan parecido crudos o cocidos en agua.
   Las proteínas del almuerzo y la cena van en peso crudo. 1 scoop = 30 g
   (22–24 g de proteína). 1 porción de fruta = 15 g de carbohidratos. */
(function () {
  'use strict';

  var A = [
    { id: 'vinagre', re: /vinagre(\s*de\s*(manzana|vino))?/, n: 'Vinagre', v: [0, 0, 0, 0], f: '—', libre: true },
    // ── Lácteos y proteínas de marca (van antes que los genéricos) ──
    { id: 'yasso', re: /yasso(\s*bars?)?/, n: 'Yasso Bar', v: [100, 4, 17, 2], f: 'Etiqueta Yasso (dato de Franjo)', u: { unidad: 100 } },
    { id: 'quark-vakimu', re: /(yogu?rt?\s*)?(vakimu?\s*quark|quark\s*vakimu?)/, n: 'Quark Vakimu natural', v: [51.9, 11.6, 0.3, 0.5], f: 'Yogurt Quark VAKIMU Natural (retail)' },
    { id: 'quark', re: /(yogu?rt?\s*)?quark/, n: 'Yogurt Quark descremado', v: [55, 11.8, 1, 0.4], f: 'Yogurt Descremado QUARK (retail)' },
    { id: 'skyr', re: /(yogu?rt?\s*)?skyr/, n: 'Yogurt Skyr natural', v: [55, 11, 2.7, 0], f: 'Yogurt Skyr PLUSA (retail)' },
    { id: 'griego', re: /yogu?rt?\s*griego|griego/, n: 'Yogurt griego natural', v: [60, 10, 4, 0.5], f: 'Yogur griego Vakimu natural (curado)' },
    { id: 'proday', re: /(batido\s*(o\s*yogu?rt?\s*)?)?(gloria\s*)?pro\s*day/, n: 'Gloria Pro Day (botella)', v: [56, 6.5, 6.7, 0.25], f: 'Promedio Gloria Pro Day batido 320 ml y yogurt 300 g (retail)', u: { unidad: 310, botella: 310, vaso: 155 } },
    { id: 'sbelt', re: /(yogu?rt?\s*)?(laive\s*)?sbelt/, n: 'Yogurt Laive Sbelt', v: [36.5, 4.5, 5.5, 0], f: 'Yogurt LAIVE Sbelt Vainilla (retail)', u: { vaso: 200, taza: 240 } },
    { id: 'whey', re: /scoop|whey|proteina\s*(en\s*polvo|aislada|isolate)|batido\s*de\s*proteina|\bproteina\b/, n: 'Proteína en polvo (scoop 30 g)', v: [364, 75.8, 6.06, 1.52], f: 'Whey protein isolate NOW (USDA)', u: { scoop: 30, unidad: 30 } },
    { id: 'kefir', re: /kefir/, n: 'Kéfir', v: [50, 4.17, 6.25, 0.83], f: 'Plain kefir (USDA)', u: { vaso: 200, taza: 240 } },
    { id: 'leche-almendra', re: /(leche|bebida)\s*de\s*almendra/, n: 'Bebida de almendras sin azúcar', v: [13, 0.5, 0.3, 1.1], f: 'curado', u: { taza: 240, vaso: 200 } },
    { id: 'leche-evap', re: /leche\s*evaporada/, n: 'Leche evaporada light', v: [60, 4.7, 6.5, 1.6], f: 'curado', u: { taza: 240, vaso: 200, cda: 15 } },
    { id: 'leche-entera', re: /leche\s*(fresca\s*)?entera/, n: 'Leche entera', v: [61, 3.15, 4.8, 3.25], f: 'Milk, whole 3.25% (USDA)', u: { taza: 240, vaso: 200 } },
    { id: 'leche', re: /\bleche\b/, n: 'Leche descremada / light', v: [35, 3.4, 5, 0.2], f: 'Leche descremada (curado)', u: { taza: 240, vaso: 200 } },
    { id: 'yogurt', re: /yogu?rt?/, n: 'Yogurt natural descremado', v: [56, 5.7, 7.7, 0.2], f: 'Yogurt natural de leche descremada (tabla peruana)', u: { vaso: 200, taza: 240 } },
    { id: 'mozzarella', re: /(queso\s*)?moz+arel+a/, n: 'Queso mozzarella light', v: [195, 29, 2, 8], f: 'Queso Mozzarella Light 250 g (retail)', u: { rebanada: 20, tajada: 20 } },
    { id: 'cottage', re: /(queso\s*)?cottage/, n: 'Queso cottage light', v: [72, 12, 3.5, 1], f: 'curado' },
    { id: 'queso-crema', re: /(queso\s*)?(crema|philadelphia)/, n: 'Queso crema light', v: [160, 6, 6, 12], f: 'Queso Philadelphia light (curado)', u: { cdta: 5, cda: 15 } },
    { id: 'paria', re: /(queso\s*)?(paria|edam)/, n: 'Queso paria / edam', v: [298, 19.2, 0, 24.5], f: 'Queso Paria (tabla peruana)', u: { rebanada: 20, tajada: 20 } },
    { id: 'queso-fresco', re: /queso\s*fresco|queso\s*blanco|\bqueso\b/, n: 'Queso fresco light', v: [180, 18, 3, 10], f: 'curado', u: { rebanada: 30, tajada: 30 } },

    // ── Huevos, carnes y pescados (peso crudo) ──
    { id: 'clara', re: /claras?/, n: 'Clara de huevo', v: [52, 10.9, 0.73, 0.17], f: 'Egg, white, raw (USDA)', u: { unidad: 33 } },
    { id: 'huevo', re: /huevos?/, n: 'Huevo entero', v: [143, 12.6, 0.7, 9.5], f: 'curado', u: { unidad: 50 } },
    { id: 'jamon', re: /jamon(\s*de\s*(pechuga\s*de\s*)?(pavo|pollo))?/, n: 'Jamón de pechuga de pavo', v: [104, 16, 3, 2.8], f: 'curado', u: { rebanada: 20, tajada: 20, unidad: 20 }, est: 'rebanada = 20 g' },
    { id: 'pavo', re: /pavo|pavita/, n: 'Pechuga de pavo (cruda)', v: [102, 21.5, 0.14, 1.66], f: 'Turkey, breast, raw (USDA)' },
    { id: 'pollo', re: /pollo/, n: 'Pechuga de pollo (cruda)', v: [120, 22.5, 0, 2.6], f: 'curado' },
    { id: 'atun', re: /atun(\s*en\s*(agua|aceite))?/, n: 'Atún en agua (escurrido)', v: [116, 25.5, 0, 0.82], f: 'Tuna, light, canned in water, drained (USDA)', u: { lata: 110 }, est: 'lata = 110 g escurridos' },
    { id: 'salmon', re: /salmon/, n: 'Salmón (crudo)', v: [208, 20.4, 0, 13.4], f: 'Salmon, Atlantic, farmed, raw (USDA)' },
    { id: 'trucha', re: /trucha/, n: 'Trucha (cruda)', v: [119, 19.5, 0, 4.3], f: 'Trucha fresca (tabla peruana)' },
    { id: 'bonito', re: /bonito/, n: 'Bonito (crudo)', v: [138, 23.4, 0, 4.2], f: 'Pescado bonito (tabla peruana)' },
    { id: 'tilapia', re: /tilapia/, n: 'Tilapia (cruda)', v: [96, 20.1, 0, 1.7], f: 'Fish, tilapia, raw (USDA)' },
    { id: 'lenguado', re: /lenguado/, n: 'Lenguado (crudo)', v: [91, 18.8, 0, 1.2], f: 'tabla peruana' },
    { id: 'corvina', re: /corvina/, n: 'Corvina (cruda)', v: [124, 19.5, 0, 4.5], f: 'tabla peruana' },
    { id: 'cachema', re: /cachema|ayanque/, n: 'Cachema (cruda)', v: [88, 19.6, 0, 0.5], f: 'tabla peruana' },
    { id: 'pescado', re: /pescados?|filete\s*de\s*pescado/, n: 'Pescado blanco (crudo)', v: [99.8, 19.5, 0, 2], f: 'Promedio tilapia, lenguado, corvina y cachema' },
    { id: 'langostino', re: /langostinos?|camarones?/, n: 'Langostinos (crudos)', v: [85, 20.1, 0, 0.51], f: 'Shrimp, raw (USDA)' },
    { id: 'pota', re: /pota|calamar/, n: 'Pota / calamar (crudo)', v: [91, 16, 3.1, 1.1], f: 'Pota (tabla peruana)' },
    { id: 'pulpo', re: /pulpo/, n: 'Pulpo (crudo)', v: [80, 13.6, 2.2, 1.4], f: 'tabla peruana' },
    { id: 'conchas', re: /conchas?|vieiras?/, n: 'Conchas de abanico', v: [69, 12.1, 3.18, 0.49], f: 'Scallop, raw (USDA)' },
    { id: 'cerdo', re: /(lomo\s*de\s*)?(cerdo|chancho)/, n: 'Lomo de cerdo (crudo)', v: [120, 20.6, 0, 3.53], f: 'Pork, loin, tenderloin, raw (USDA)' },
    { id: 'molida', re: /carne\s*molida(\s*de\s*(bistec|res))?/, n: 'Carne molida magra (cruda)', v: [137, 21, 0, 5], f: 'Carne molida light 5% (curado)' },
    { id: 'lomo-res', re: /lomo(\s*de\s*res|\s*fino)?|lomito/, n: 'Lomo de res (crudo)', v: [149, 21.1, 0.18, 6.46], f: 'Beef, tenderloin steak, raw (USDA)' },
    { id: 'res', re: /bist?e[ck]k?|carne\s*de\s*res|\bres\b|\bcarne\b/, n: 'Bistec / res magra (cruda)', v: [123, 23.7, 0, 2.41], f: 'Beef, top round, lean, raw (USDA)' },
    { id: 'tofu', re: /tofu/, n: 'Tofu firme', v: [144, 17.3, 2.78, 8.72], f: 'Tofu, raw, firm (USDA)' },
    { id: 'edamame', re: /edamame/, n: 'Edamame', v: [121, 12, 9, 5], f: 'curado' },

    // ── Grasas y frutos secos ──
    { id: 'mant-mani', re: /mantequilla\s*de\s*(mani|frutos\s*secos|almendras?|cacahuate|cashew)|crema\s*de\s*mani/, n: 'Mantequilla de maní / frutos secos', v: [588, 21.9, 24, 49.5], f: 'Peanut butter, smooth (USDA)', u: { cdta: 10, cda: 16 } },
    { id: 'almendra', re: /almendras?/, n: 'Almendras', v: [579, 21.2, 21.6, 49.9], f: 'Nuts, almonds (USDA)', u: { unidad: 1.2 }, est: '1 almendra = 1.2 g' },
    { id: 'pecana', re: /pecanas?/, n: 'Pecanas', v: [691, 9.17, 13.9, 72], f: 'Nuts, pecans (USDA)', u: { unidad: 1.5, mitad: 1.5 }, est: '1 mitad = 1.5 g' },
    { id: 'pistacho', re: /pistachos?/, n: 'Pistachos', v: [560, 20.2, 27.2, 45.3], f: 'Nuts, pistachio, raw (USDA)', u: { unidad: 0.58 }, est: '1 pistacho = 0.6 g' },
    { id: 'cashew', re: /cashews?|maranon|anacardos?|castanas?\s*de\s*caju/, n: 'Cashews', v: [553, 18.2, 30.2, 43.8], f: 'Nuts, cashew, raw (USDA)', u: { unidad: 1.57 }, est: '1 cashew = 1.6 g' },
    { id: 'nuez', re: /\bnuez\b|nueces/, n: 'Nueces', v: [654, 15.2, 13.7, 65.2], f: 'Nuts, walnuts (USDA)', u: { unidad: 2, mitad: 2 }, est: '1 mitad = 2 g' },
    { id: 'castana', re: /castanas?/, n: 'Castañas (nuez de Brasil)', v: [646, 15.4, 8.4, 69], f: 'tabla peruana', u: { unidad: 4 }, est: '1 castaña = 4 g' },
    { id: 'mani', re: /\bmani\b|cacahuates?/, n: 'Maní', v: [567, 25.8, 16.1, 49.2], f: 'Peanuts, raw (USDA)', u: { unidad: 1 }, est: '1 maní = 1 g' },
    { id: 'frutos-secos', re: /frutos?\s*secos?|mix\s*de\s*frutos/, n: '1 porción de frutos secos', f: 'Promedio de tus 7 opciones: 6 almendras, 4 mitades de pecana, 10 maní, 15 pistachos, 4 cashews, 4 mitades de nuez, 10 g de mantequilla de frutos secos', por: null },
    { id: 'chia', re: /\bchia\b/, n: 'Chía', v: [486, 16.5, 42.1, 30.7], f: 'Seeds, chia (USDA)', u: { cda: 12, cdta: 4 } },
    { id: 'linaza', re: /linaza/, n: 'Linaza molida', v: [534, 18.3, 28.9, 42.2], f: 'Seeds, flaxseed (USDA)', u: { cda: 7, cdta: 2.5 } },
    { id: 'semillas', re: /semillas?/, n: '1 porción de semillas (1 cda)', f: 'Promedio de 1 cda de chía y 1 cda de linaza', por: null },
    { id: 'palta', re: /palta|aguacate/, n: 'Palta', v: [160, 2, 8.5, 14.7], f: 'curado' },
    { id: 'aceituna', re: /aceitunas?/, n: 'Aceitunas', v: [115, 0.8, 6, 11], f: 'Aceitunas negras (curado)', u: { unidad: 4.4 }, est: '1 aceituna = 4.4 g' },
    { id: 'aceite', re: /aceite/, n: 'Aceite (oliva, ajonjolí, vegetal)', v: [884, 0, 0, 100], f: 'Aceite de oliva (curado)', u: { cdta: 5, cda: 13.5 } },
    { id: 'mayonesa', re: /mayonesa/, n: 'Mayonesa light', v: [333, 0, 6.67, 33.3], f: 'Mayonesa Light ALACENA (retail)', u: { cdta: 5, cda: 15 } },
    { id: 'ghee', re: /ghee/, n: 'Ghee', v: [867, 0, 0, 100], f: 'Ghee (USDA)', u: { cdta: 5, cda: 13.5 } },
    { id: 'tocino', re: /tocino/, n: 'Tocino ahumado', v: [262, 15, 1, 22], f: 'Tocino ahumado 200 g (retail)', u: { tajada: 10, rebanada: 10 } },
    { id: 'mantequilla', re: /mantequilla/, n: 'Mantequilla', v: [717, 0.9, 0.1, 81], f: 'curado', u: { cdta: 5, cda: 14 } },
    { id: 'chocolate', re: /chocolate|cacao/, n: 'Chocolate 70 % cacao', v: [598, 7.8, 46, 43], f: 'curado' },

    // ── Carbohidratos (peso cocido; avena en crudo) ──
    { id: 'avena', re: /avena/, n: 'Avena (peso crudo)', v: [389, 17, 66, 7], f: 'Avena hojuelas (curado)', u: { cda: 10, taza: 80 } },
    { id: 'granola', re: /granola/, n: 'Granola', v: [474, 11.4, 64.7, 18.8], f: 'Promedio granolas Unión (retail)', u: { cda: 10 } },
    { id: 'galleta-arroz', re: /galletas?\s*de\s*arroz|arroz\s*inflado/, n: 'Galletas de arroz', v: [370, 9, 83.33, 0.5], f: 'Galletas de Arroz Costeño (retail)' },
    { id: 'arroz-int', re: /arroz\s*integral/, n: 'Arroz integral cocido', v: [123, 2.74, 25.6, 0.97], f: 'Rice, brown, cooked (USDA)', vc: [360, 7.3, 79.5, 0.6], fc: 'Arroz crudo (curado)' },
    { id: 'arroz', re: /\barroz\b/, n: 'Arroz cocido', v: [130, 2.7, 28, 0.3], f: 'curado', vc: [360, 7.3, 79.5, 0.6], fc: 'Arroz crudo (curado)' },
    { id: 'quinua', re: /quinua|quinoa/, n: 'Quinua cocida', v: [120, 4.4, 21, 1.9], f: 'curado', vc: [351, 13.6, 66.6, 5.8], fc: 'Quinua (tabla peruana)' },
    { id: 'papa', re: /\bpapas?\b/, n: 'Papa', v: [77, 2, 17, 0.1], f: 'curado' },
    { id: 'camote', re: /camotes?/, n: 'Camote', v: [76, 1.37, 17.7, 0.14], f: 'Sweet potato, boiled (USDA)' },
    { id: 'betarraga', re: /b[ea]t[ea]rraga/, n: 'Betarraga', v: [43, 1.61, 9.56, 0.17], f: 'Beets, raw (USDA)' },
    { id: 'yuca', re: /\byuca\b/, n: 'Yuca sancochada', v: [136, 0.5, 36.4, 0.2], f: 'tabla peruana' },
    { id: 'olluco', re: /ollucos?/, n: 'Olluco', v: [59, 1.1, 14.3, 0.1], f: 'tabla peruana' },
    { id: 'lentejas', re: /lentejas?/, n: 'Lentejas cocidas', v: [116, 9.02, 20.1, 0.38], f: 'Lentils, boiled (USDA)' },
    { id: 'garbanzo', re: /garbanzos?/, n: 'Garbanzos cocidos', v: [164, 8.86, 27.4, 2.59], f: 'Chickpeas, boiled (USDA)' },
    { id: 'frejol', re: /fre?ijol(es)?|pallares?/, n: 'Frejoles cocidos', v: [127, 8.7, 23, 0.5], f: 'curado' },
    { id: 'menestra', re: /menestras?/, n: 'Menestra cocida', v: [135.7, 8.86, 23.5, 1.16], f: 'Promedio lentejas, frejoles y garbanzos cocidos' },
    { id: 'choclo', re: /choclo|\bmaiz\b/, n: 'Choclo desgranado', v: [96, 3.4, 21, 1.5], f: 'curado' },
    { id: 'fideos', re: /fideos?|\bpasta\b|spaghetti|espagueti|tallarin(es)?|macarron(es)?|espirales/, n: 'Fideos cocidos', v: [158, 5.8, 30.9, 0.93], f: 'Pasta, cooked (USDA)', vc: [360, 13, 74.7, 1.5], fc: 'Pasta cruda (tabla peruana)' },
    { id: 'pan-integral', re: /pan\s*(de\s*molde\s*)?integral/, n: 'Pan de molde integral', v: [247, 10, 41, 3.4], f: 'Pan integral (curado)', u: { rebanada: 30, unidad: 30, tajada: 30 } },
    { id: 'pita-int', re: /(pan\s*)?pita\s*integral/, n: 'Pan pita integral', v: [265, 9.5, 52, 2.5], f: 'curado', u: { unidad: 30 } },
    { id: 'pita', re: /(pan\s*)?\bpita\b|pan\s*arabe/, n: 'Pan pita', v: [290, 10.3, 56.7, 3.5], f: 'Pan árabe (tabla peruana)', u: { unidad: 30 } },
    { id: 'pan-molde', re: /pan\s*de\s*molde/, n: 'Pan de molde blanco', v: [317, 6.8, 69.2, 2.5], f: 'Pan de molde (tabla peruana)', u: { rebanada: 30, unidad: 30, tajada: 30 } },
    { id: 'pan-frances', re: /pan\s*frances|pan\s*ciabatta|baguette|\bpan\b/, n: 'Pan francés', v: [277, 8.4, 62.9, 0.2], f: 'tabla peruana', u: { unidad: 35 }, est: '1 pan = 35 g' },
    { id: 'rapidita-cero', re: /rapiditas?\s*cero/, n: 'Rapidita Cero Cero', v: [214.3, 8.93, 42.86, 0.89], f: 'Bimbo Rapiditas Cero Cero (retail)', u: { unidad: 28 }, est: '1 tortilla = 28 g' },
    { id: 'rapidita-int', re: /(rapiditas?|tortillas?)(\s*rapiditas?)?\s*integral(es)?/, n: 'Rapidita integral', v: [245.2, 9.62, 36.54, 6.73], f: 'Bimbo Rapiditas Integrales (retail)', u: { unidad: 26 }, est: '1 tortilla = 26 g' },
    { id: 'rapidita', re: /rapiditas?|tortillas?\s*(de\s*(trigo|harina|maiz))?/, n: 'Rapidita clásica', v: [284.6, 7.69, 48.08, 6.73], f: 'Bimbo Rapiditas Clásicas (retail)', u: { unidad: 26 }, est: '1 tortilla = 26 g' },
    { id: 'salmas', re: /salmas?/, n: 'Galletas Salmas', v: [355.6, 8.89, 72.22, 3.33], f: 'Galletas Salmas (retail)', u: { unidad: 6, paquete: 18 }, est: '1 galleta = 6 g' },
    { id: 'cornflakes', re: /corn\s*flakes|cornflakes/, n: 'Corn flakes', v: [366.7, 6.67, 86.67, 0], f: 'Kellogg\'s Corn Flakes (retail)' },
    { id: 'salvado', re: /salvado(\s*de\s*trigo)?/, n: 'Salvado de trigo', v: [365.2, 19, 66, 3.8], f: 'Salvado de Trigo Unión (retail)', u: { cda: 6, cdta: 2 }, est: '1 cda = 6 g' },
    { id: 'miel', re: /miel(\s*de\s*abeja)?/, n: 'Miel de abeja', v: [304, 0.3, 82, 0], f: 'curado', u: { cda: 21, cdta: 7 } },
    { id: 'datil', re: /datil(es)?/, n: 'Dátiles', v: [300, 2.5, 77.5, 0], f: 'Pitted dates (USDA)', u: { unidad: 8 }, est: '1 dátil = 8 g' },
    { id: 'cereal', re: /cereal(es)?/, n: 'Cereal', v: [376, 10.7, 77.8, 2.4], f: 'Nestúm tres cereales (tabla peruana)' },

    // ── Frutas ──
    { id: 'platano', re: /platanos?|bananas?|bananos?|guineos?/, n: 'Plátano (pelado)', v: [89, 1.1, 23, 0.3], f: 'curado', u: { unidad: 100, pequena: 60 }, est: '1 plátano mediano = 100 g pelado · pequeño = 60 g' },
    { id: 'manzana', re: /manzanas?/, n: 'Manzana', v: [52, 0.3, 14, 0.2], f: 'curado', u: { unidad: 130, pequena: 100 }, est: '1 manzana = 130 g · pequeña = 100 g' },
    { id: 'pera', re: /\bperas?\b/, n: 'Pera', v: [57, 0.36, 15.2, 0.14], f: 'Pears, raw (USDA)', u: { unidad: 150, pequena: 100 }, est: '1 pera = 150 g · pequeña = 100 g' },
    { id: 'mandarina', re: /mandarinas?/, n: 'Mandarina', v: [53, 0.81, 13.3, 0.31], f: 'Tangerines, raw (USDA)', u: { unidad: 90, grande: 120 }, est: '1 mandarina mediana = 90 g · grande = 120 g' },
    { id: 'jugo-naranja', re: /jugo\s*de\s*naranja/, n: 'Jugo de naranja', v: [45, 0.7, 10, 0.2], f: 'curado', u: { vaso: 200 } },
    { id: 'naranja', re: /naranjas?/, n: 'Naranja', v: [47, 0.94, 11.8, 0.12], f: 'Oranges, raw (USDA)', u: { unidad: 140 }, est: '1 naranja = 140 g' },
    { id: 'mango', re: /mangos?/, n: 'Mango', v: [60, 0.8, 15, 0.4], f: 'curado', u: { taza: 165, unidad: 200 }, est: '1 mango = 200 g' },
    { id: 'papaya', re: /papayas?/, n: 'Papaya', v: [43, 0.47, 10.8, 0.26], f: 'Papayas, raw (USDA)', u: { taza: 160 } },
    { id: 'pina', re: /\bpinas?\b/, n: 'Piña', v: [50, 0.5, 13, 0.1], f: 'curado', u: { taza: 165, rodaja: 80 }, est: '1 taza de piña picada = 165 g (¾ taza = 125 g)' },
    { id: 'durazno', re: /duraznos?|melocoton/, n: 'Durazno', v: [39, 0.9, 10, 0.3], f: 'curado', u: { unidad: 130 }, est: '1 durazno = 130 g' },
    { id: 'kiwi', re: /kiwis?\b/, n: 'Kiwi', v: [61, 1.14, 14.7, 0.52], f: 'Kiwifruit, raw (USDA)', u: { unidad: 75, grande: 91 }, est: '1 kiwi = 75 g · grande = 91 g' },
    { id: 'uva', re: /\buvas?\b/, n: 'Uvas', v: [69, 0.72, 18.1, 0.16], f: 'Grapes, raw (USDA)', u: { unidad: 5 }, est: '1 uva = 5 g' },
    { id: 'ciruela', re: /ciruelas?/, n: 'Ciruela', v: [46, 0.7, 11.4, 0.28], f: 'Plums, raw (USDA)', u: { unidad: 66 }, est: '1 ciruela = 66 g' },
    { id: 'granadilla', re: /granadillas?/, n: 'Granadilla (pulpa)', v: [51, 2.5, 11.4, 2.7], f: 'tabla peruana', u: { unidad: 60 }, est: '1 granadilla = 60 g de pulpa' },
    { id: 'sandia', re: /sandias?/, n: 'Sandía', v: [30, 0.6, 7.6, 0.2], f: 'curado', u: { taza: 152 }, est: '1 taza de sandía picada = 152 g' },
    { id: 'melon', re: /melon(es)?/, n: 'Melón', v: [34, 0.84, 8.16, 0.19], f: 'Cantaloupe, raw (USDA)', u: { taza: 160 } },
    { id: 'chirimoya', re: /chirimoyas?/, n: 'Chirimoya', v: [72, 1.9, 21.6, 0.3], f: 'tabla peruana' },
    { id: 'lucuma', re: /lucumas?/, n: 'Lúcuma (pulpa)', v: [100, 2, 26, 0], f: 'Lucuma pulp, Inca\'s Food (USDA)' },
    { id: 'pitahaya', re: /pitahayas?|pitayas?|dragon\s*fruit/, n: 'Pitahaya (pulpa)', v: [60, 0.7, 13, 0.3], f: 'Dragon fruit (USDA, promedio de marcas)', u: { unidad: 240 }, est: '1 pitahaya mediana = 240 g de pulpa' },
    { id: 'granada', re: /\bgranadas?\b/, n: 'Granada (pulpa)', v: [66, 0.5, 18.3, 0.1], f: 'tabla peruana' },
    { id: 'pacae', re: /pacaes?|guabas?/, n: 'Pacae', v: [56, 0.6, 14.8, 0.1], f: 'tabla peruana' },
    { id: 'fresa', re: /fresas?|frutillas?/, n: 'Fresas', v: [32, 0.7, 7.7, 0.3], f: 'curado', u: { taza: 150, punado: 75 } },
    { id: 'arandano', re: /arandanos?|blueberr/, n: 'Arándanos', v: [57, 0.74, 14.5, 0.33], f: 'Blueberries, raw (USDA)', u: { taza: 148, punado: 75 } },
    { id: 'moras', re: /\bmoras?\b|frambuesas?/, n: 'Moras / frambuesas', v: [43, 1.4, 10, 0.5], f: 'Moras (curado)', u: { taza: 150, punado: 75 } },
    { id: 'aguaymanto', re: /aguaymantos?/, n: 'Aguaymanto', v: [51, 1.9, 17.3, 0], f: 'tabla peruana', u: { taza: 140, punado: 75, unidad: 5 } },
    { id: 'berries', re: /berries|berrie|frutos\s*rojos|frutos\s*del\s*bosque/, n: 'Berries (mix)', v: null, f: 'Promedio fresa, arándano, mora y aguaymanto', u: { taza: 150, punado: 75 }, est: '1 puñado = 75 g' },
    { id: 'fruta', re: /\bfrutas?\b/, n: '1 porción de fruta', por: [62, 0.6, 15, 0.3], f: '15 g de carbohidratos (lo que definiste); kcal, proteína y grasa promedio de las frutas reales' },

    // ── Verduras ──
    { id: 'brocoli', re: /brocoli/, n: 'Brócoli', v: [32, 3.9, 4, 1.3], f: 'tabla peruana' },
    { id: 'zanahoria', re: /zanahorias?/, n: 'Zanahoria', v: [41, 0.9, 10, 0.2], f: 'curado' },
    { id: 'tomate', re: /tomates?/, n: 'Tomate', v: [18, 0.9, 3.9, 0.2], f: 'curado' },
    { id: 'lechuga', re: /lechugas?/, n: 'Lechuga', v: [15, 1.4, 2.9, 0.2], f: 'curado' },
    { id: 'pepino', re: /pepinos?/, n: 'Pepino', v: [15, 0.7, 3.6, 0.1], f: 'curado' },
    { id: 'vainita', re: /vainitas?/, n: 'Vainitas', v: [25, 2.4, 8.1, 0.3], f: 'tabla peruana' },
    { id: 'espinaca', re: /espinacas?/, n: 'Espinaca', v: [23, 2.9, 3.6, 0.4], f: 'curado' },
    { id: 'zapallo', re: /zapallos?|calabaza/, n: 'Zapallo', v: [26, 0.7, 6.4, 0.2], f: 'Zapallo macre (tabla peruana)' },
    { id: 'champinon', re: /champinon(es)?/, n: 'Champiñones', v: [22, 3.1, 3.3, 0.3], f: 'curado' },
    { id: 'verduras', re: /verduras?|vegetales|ensaladas?/, n: 'Verduras (mix)', v: null, f: 'Promedio brócoli, zanahoria, tomate, lechuga, pepino, vainitas, espinaca y zapallo', u: { porcion: 150, taza: 100, plato: 150 } },

    // Sin calorías: se cuentan en 0
    { id: 'libre', re: /stevia|edulcorante|\bagua\b|limon(es)?|canela|\bcafe\b|\bte\b|infusion(es)?|hielo|\bsal\b|pimienta|oregano|al\s*gusto/, n: 'Libre (sin calorías)', v: [0, 0, 0, 0], f: '—', libre: true }
  ];

  var POR_ID = {};
  A.forEach(function (a) { POR_ID[a.id] = a; });

  function promedio(ids) {
    var s = [0, 0, 0, 0];
    ids.forEach(function (id) { var v = POR_ID[id].v; for (var i = 0; i < 4; i++) s[i] += v[i] / ids.length; });
    return s.map(function (x) { return +x.toFixed(2); });
  }
  function aporte(id, gramos) {
    var v = POR_ID[id].v;
    return v.map(function (x) { return x * gramos / 100; });
  }
  // Mezclas que salen del promedio de alimentos reales
  POR_ID.berries.v = promedio(['fresa', 'arandano', 'moras', 'aguaymanto']);
  POR_ID.verduras.v = promedio(['brocoli', 'zanahoria', 'tomate', 'lechuga', 'pepino', 'vainita', 'espinaca', 'zapallo']);
  (function () {
    var ops = [aporte('almendra', 6 * 1.2), aporte('pecana', 4 * 1.5), aporte('mani', 10 * 1), aporte('pistacho', 15 * 0.58),
               aporte('cashew', 4 * 1.57), aporte('nuez', 4 * 2), aporte('mant-mani', 10)];
    var s = [0, 0, 0, 0];
    ops.forEach(function (o) { for (var i = 0; i < 4; i++) s[i] += o[i] / ops.length; });
    POR_ID['frutos-secos'].por = s.map(function (x) { return +x.toFixed(2); });
    var sem = [aporte('chia', 12), aporte('linaza', 7)], t = [0, 0, 0, 0];
    sem.forEach(function (o) { for (var i = 0; i < 4; i++) t[i] += o[i] / 2; });
    POR_ID.semillas.por = t.map(function (x) { return +x.toFixed(2); });
  })();

  // ── Lectura de una opción del plan ──────────────────────────────────────
  function norm(s) {
    return String(s || '')
      .replace(/(\d)\s*([½¼¾])/g, function (m, d, f) { return (+d + (f === '½' ? 0.5 : f === '¼' ? 0.25 : 0.75)) + ' '; })
      .replace(/[–—]/g, '-')
      .replace(/½/g, ' 0.5 ').replace(/¼/g, ' 0.25 ').replace(/¾/g, ' 0.75 ')
      .toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/(\d),(\d)/g, '$1.$2')
      .replace(/\b(\d+)\/(\d+)\b/g, function (m, a, b) { return ' ' + (+a / +b) + ' '; })
      .replace(/\s+/g, ' ').trim();
  }

  var UNIDADES = [
    ['g', /^(g|gr|grs|gramos?)\b/], ['ml', /^(ml|mililitros?|cc)\b/], ['kg', /^(kg|kilos?)\b/],
    ['cdta', /^(cdtas?|cditas?|cucharaditas?)\b/], ['cda', /^(cdas?|cucharadas?)\b/],
    ['taza', /^tazas?\b/], ['lata', /^latas?\b/], ['scoop', /^(scoops?|medidas?)\b/],
    ['rebanada', /^(rebanadas?|tajadas?|lonjas?)\b/], ['unidad', /^(unidades?|unid|und|un)\b/],
    ['porcion', /^porcion(es)?\b/], ['punado', /^punados?\b/], ['mitad', /^mitades?\b/],
    ['vaso', /^vasos?\b/], ['botella', /^botellas?\b/], ['rodaja', /^rodajas?\b/], ['paquete', /^(paquetes?|sobres?)\b/],
    ['plato', /^platos?\b/]
  ];
  var GEN = { cdta: 5, cda: 13, scoop: 30, vaso: 200 };

  // Alimentos que nombra un texto (de los más específicos a los generales).
  function alimentosEn(t) {
    var out = [];
    for (var i = 0; i < A.length; i++) {
      var m = t.match(A[i].re);
      if (m) {
        out.push({ a: A[i], pos: m.index });
        t = t.slice(0, m.index) + ' '.repeat(m[0].length) + t.slice(m.index + m[0].length);
      }
    }
    if (out.some(function (o) { return !o.a.libre; })) out = out.filter(function (o) { return !o.a.libre; });
    out.sort(function (x, y) { return x.pos - y.pos; });
    return out;
  }

  // Valor de UNA parte ("40 g de palta"). ctx.gramos: gramos que da la
  // etiqueta del grupo ("Proteína (150 g, peso crudo)").
  function valorParte(p, ctx) {
    // Gramos entre paréntesis: "(30 g)". No "(90 g en cocido)": los valores
    // de carnes son en crudo y ahí manda la etiqueta del grupo.
    // "(120 g de pulpa)" es lo que se come, aunque diga "½ pitahaya".
    var gParen = 0, pulpa = false, m, reP = /\(([^)]*)\)/g;
    while ((m = reP.exec(p))) {
      var gm = m[1].match(/(\d+(?:\.\d+)?)\s*(g|gr|ml)\b/);
      if (gm && !/cocid/.test(m[1])) { gParen = +gm[1]; pulpa = /pulpa/.test(m[1]); break; }
    }
    // "(peso crudo)" en arroz, quinua o fideos: se cuenta con el valor en crudo.
    var crudo = /\([^)]*crud/.test(p) || /\bcrud[oa]s?\b/.test(p);
    p = p.replace(/\([^)]*\)/g, ' ').replace(/\*/g, ' ').replace(/\s+/g, ' ').trim();
    var qty = 0, unidad = '', resto = p;
    m = resto.match(/^(\d+(?:\.\d+)?)(?:\s*(?:a|-)\s*(\d+(?:\.\d+)?))?\s*/);
    if (m) { qty = m[2] ? (+m[1] + +m[2]) / 2 : +m[1]; resto = resto.slice(m[0].length); }
    for (var i = 0; i < UNIDADES.length; i++) {
      var mu = resto.match(UNIDADES[i][1]);
      if (mu) { unidad = UNIDADES[i][0]; resto = resto.slice(mu[0].length); break; }
    }
    resto = resto.replace(/^\s*de\s+/, '');
    var als = alimentosEn(resto);
    if (!als.length) return null;
    if (als.length > 1 && !/\s(o|u)\s|\/|,/.test(resto)) return null; // varios alimentos sin cantidades
    if (!qty && unidad) qty = 1;
    // Tamaño: peso propio de la fruta si lo tiene (u.pequena / u.grande); si no, ×0.7 / ×1.3.
    var tam = /pequen/.test(resto) ? 'pequena' : /grande/.test(resto) ? 'grande' : '';
    // Con "o" / "/" son alternativas: se promedian las que se pueden contar.
    var sumas = [], items = [];
    for (var k = 0; k < als.length; k++) {
      var a = als[k].a, gr = 0, val = null;
      if (!a.v && !a.por) continue;
      if (unidad === 'g' || unidad === 'ml') gr = qty;
      else if (unidad === 'kg') gr = qty * 1000;
      // "½ grande (120 g)": el paréntesis es el peso de la unidad entera.
      else if (gParen) gr = (!unidad && qty && qty < 1 && !pulpa) ? gParen * qty : gParen;
      else if (a.por && (unidad === 'porcion' || !unidad)) val = a.por.map(function (x) { return x * (qty || 1); });
      else if (unidad) {
        var u = (a.u && (a.u[unidad] || (unidad === 'mitad' && a.u.unidad))) || GEN[unidad] || (unidad === 'porcion' && ctx.gramos) || 0;
        if (!u) continue;
        gr = u * qty;
      } else if (qty) {
        if (!(a.u && a.u.unidad)) continue;
        gr = qty * (tam && a.u[tam] ? a.u[tam] : a.u.unidad * (tam === 'pequena' ? 0.7 : tam === 'grande' ? 1.3 : 1));
      } else {
        gr = ctx.gramos || (a.u && a.u.porcion) || 0;
        if (!gr) continue;
      }
      if (!val) {
        var vv = (crudo && a.vc) || a.v;
        if (!vv) continue;
        val = vv.map(function (x) { return x * gr / 100; });
      }
      sumas.push(val);
      items.push({ id: a.id + (crudo && a.vc ? '-crudo' : ''), n: a.n, g: gr ? Math.round(gr * 10) / 10 : null });
    }
    if (!sumas.length) return null;
    var s = [0, 0, 0, 0];
    sumas.forEach(function (v) { for (var j = 0; j < 4; j++) s[j] += v[j] / sumas.length; });
    return { kcal: s[0], p: s[1], c: s[2], g: s[3], items: items, alterna: sumas.length > 1 };
  }

  // Valor real de una opción completa. null si algún pedazo no se reconoce
  // (entonces el contador usa la tabla de intercambios por grupo).
  function valorOpcion(texto, ctx) {
    ctx = ctx || {};
    var t = norm(texto).replace(/\bver especificaciones\b/g, ' ').replace(/\+\s*(?=\d+\s*%)/g, '');
    if (!t) return null;
    var partes = t.split(/\s\+\s|\s\+|\+\s|\s+mas\s+/), tot = { kcal: 0, p: 0, c: 0, g: 0, items: [] };
    for (var i = 0; i < partes.length; i++) {
      var pt = partes[i].trim();
      if (!pt) continue;
      var v = valorParte(pt, ctx);
      if (!v) return null;
      tot.kcal += v.kcal; tot.p += v.p; tot.c += v.c; tot.g += v.g;
      tot.items = tot.items.concat(v.items);
    }
    return tot.items.length ? tot : null;
  }

  // Gramos que indica la etiqueta del grupo: "Proteína (150 g, peso crudo)".
  function gramosEtiqueta(label) {
    var m = norm(label).match(/(\d+(?:\.\d+)?)\s*(?:a\s*(\d+(?:\.\d+)?)\s*)?g\b/);
    if (!m) return 0;
    return m[2] ? (+m[1] + +m[2]) / 2 : +m[1];
  }

  window.ALIMENTOS_PLAN = {
    lista: A,
    porId: POR_ID,
    norm: norm,
    valor: valorOpcion,
    gramosEtiqueta: gramosEtiqueta
  };
})();
