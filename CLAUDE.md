# Instrucciones del proyecto

- Páginas de pacientes en `paciente/<slug>.html`; el plan vive en el objeto `PATIENT`.
- **Fecha del plan:** cada vez que se edite la página de un paciente (plan, medidas, entrenamiento, notas o imágenes), poner la fecha del día de la edición en `PATIENT.fecha` (formato `dd.mm.aaaa`). Aplica a todos los planes.
- Al cambiar porciones, recalcular kcal y macros de cada comida y el total (`macros`) por equivalencias:
  carbohidrato 15 g C + 2 g P · fruta 15 g C · grasa 5 g G · verduras 150 g ≈ 5 g C + 2 g P · proteína magra ≈ 22 g P / 100 g crudo.
- % grasa: Faulkner con la fórmula según sexo (hombre 0.153·Σ4 + 5.783; mujer 0.213·Σ4 + 7.9); Lee con edad real si hay fecha de nacimiento; Rocha con diámetros.
- Pacientes nuevos: registrar el usuario en `login.html` y en `paciente/admin-registros.html`.
