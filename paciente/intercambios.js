/* ════════════════════════════════════════════════════════════════════════
   TABLA DE INTERCAMBIOS DE FRANJO
   Lo que aporta UNA porción de cada grupo (gramos de proteína, carbohidratos
   y grasa). Las kcal salen solas: 4·P + 4·C + 9·G.
   La usa la barra del día (comer-fuera.js): cada porción que marca el
   paciente suma estos valores al total del día.
   Para cambiar un valor, se cambia solo aquí.
   ════════════════════════════════════════════════════════════════════════ */
// Cómo cuenta la barra del día lo que marca el paciente:
//  'fijo'     → cada porción suma exacto lo de esta tabla.
//  'ajustado' → cada porción suma con esta tabla, pero la comida completa da
//               exacto lo que dice el plan (para planes cuyos totales no
//               salen de esta tabla).
window.INTERCAMBIOS_MODO = 'fijo';

window.INTERCAMBIOS = {
  carbohidrato:     { nombre: 'Carbohidrato',                  p: 2,   c: 15, g: 0 },
  fruta:            { nombre: 'Fruta',                         p: 0,   c: 15, g: 0 },
  grasa:            { nombre: 'Grasa (y frutos secos)',        p: 0,   c: 0,  g: 5 },
  verduras:         { nombre: 'Verduras (150 g)',              p: 2,   c: 5,  g: 0 },

  // Proteína del desayuno: huevo o sus reemplazos (proteína + grasa)
  proteinaDesayuno: { nombre: 'Proteína del desayuno',         p: 7,   c: 0,  g: 7 },
  // Proteína de los snacks: apunta a 15–20 g de proteína por opción
  proteinaSnack:    { nombre: 'Proteína del snack',            p: 17.5, c: 1.5, g: 2.75 },
  // Proteína de almuerzo, cena y demás comidas: 1 porción = 8 g de proteína
  proteina:         { nombre: 'Proteína (1 porción)',          p: 8,   c: 0,  g: 1.1 },
  // Cuando el plan dice el peso (ej. "180 g, peso crudo"): por cada 100 g crudos
  proteina100g:     { nombre: 'Proteína magra, 100 g crudos',  p: 22,  c: 0,  g: 3 },

  // Lácteos: tres tipos (POR CONFIRMAR con Franjo). Si la opción no dice
  // cuál es, se cuenta como bajo en grasa, que es el más usado.
  lacteoNormal:     { nombre: 'Lácteo normal',                         p: 9,  c: 12, g: 8 },
  lacteoLight:      { nombre: 'Lácteo bajo en grasa',                  p: 9,  c: 12, g: 2 },
  lacteoProteico:   { nombre: 'Lácteo bajo en grasa y alto en proteína', p: 15, c: 6, g: 1 },
};
