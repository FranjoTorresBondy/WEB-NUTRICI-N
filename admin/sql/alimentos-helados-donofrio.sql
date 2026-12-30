-- Helados D'Onofrio. Valores por porción de las fichas de plazavea.com.pe (30.12.2026), convertidos a 100 g.
-- Las fichas de Princesa, Morochas, Sandwich y Sublime dicen "una bola" sin gramos:
-- se asume 52.5 g (la bola del Peziduri Tricolor) y quedan con confianza 'media'.
insert into alimentos_db (nombre, categoria, kcal, prot, carbs, fat, fuente, es_peruano, confianza, paquete_g, porcion_g, unidad, prioridad)
select v.nombre, 'Helados',
       round(v.kcal * 100 / v.g, 1), round(v.prot * 100 / v.g, 1), round(v.carbs * 100 / v.g, 1), round(v.fat * 100 / v.g, 1),
       'retail-pe', true, v.confianza, null, v.g, 'g', 0
from (values
  ('Helado D''Onofrio Peziduri Tricolor (1 bola)',        92::numeric, 1.2::numeric, 12.2::numeric, 4.3::numeric, 52.5::numeric, 'alta'),
  ('Helado D''Onofrio Frío Rico Vainilla (1 cono)',       235, 3.3, 25.3, 13.4, 77.6, 'alta'),
  ('Helado D''Onofrio con bolitas Princesa (1 bola)',     136, 2.6, 14.7, 7.4, 52.5, 'media'),
  ('Helado D''Onofrio con galleta Morochas (1 bola)',     124, 2.8, 16.4, 5.2, 52.5, 'media'),
  ('Helado D''Onofrio con galleta Sandwich (1 bola)',     130, 1.5, 19.1, 5.3, 52.5, 'media'),
  ('Helado D''Onofrio con maní Sublime (1 bola)',         121, 2.5, 14.2, 6.0, 52.5, 'media')
) as v(nombre, kcal, prot, carbs, fat, g, confianza)
where not exists (select 1 from alimentos_db a where a.nombre = v.nombre);

select nombre, kcal, prot, carbs, fat, porcion_g from alimentos_db where nombre ilike 'Helado D''Onofrio%';

-- Helados de hielo (Alaska, BB, etc.) y Jet: solo kcal (fitia.app, 30.12.2026). Por pedido, todo va como carbohidrato (kcal/4).
-- Sin peso publicado, 100 = 1 unidad (la que dice el nombre).
insert into alimentos_db (nombre, categoria, kcal, prot, carbs, fat, fuente, es_peruano, confianza, paquete_g, porcion_g, unidad, prioridad)
select v.nombre, 'Helados', round(v.kcal*100/v.g,1), 0, round(v.kcal*100/v.g/4,1), 0, 'fitia', true, 'baja', null, v.pg, 'g', 0
from (values
  ('D''Onofrio Helado Jet Vainilla (1 paleta)', 131::numeric, 100::numeric, null::numeric),
  ('D''Onofrio Helado B.B. Chicha Morada (1 paleta)', 44::numeric, 100::numeric, null::numeric),
  ('D''Onofrio Alaska de Fresa (1 paleta)', 66::numeric, 100::numeric, null::numeric),
  ('D''Onofrio Jet Vainilla Minis (1 paleta)', 92::numeric, 100::numeric, null::numeric),
  ('D''Onofrio Alaska de Mango (1 paleta)', 63::numeric, 100::numeric, null::numeric),
  ('D''Onofrio Alaska de Maracuyá (1 paleta)', 74::numeric, 100::numeric, null::numeric),
  ('D''Onofrio Helado Turbomax Naranja Fresa (1 paleta)', 40::numeric, 100::numeric, null::numeric),
  ('D''Onofrio Helado B.B. Fresa (1 paleta)', 46::numeric, 100::numeric, null::numeric),
  ('D''Onofrio Helado de Agua Aventuras Crea-Turas (1 paleta)', 41::numeric, 100::numeric, null::numeric),
  ('D''Onofrio Alaska de Camu Camu (1 paleta)', 61::numeric, 100::numeric, null::numeric),
  ('D''Onofrio D''ono Jet Vainilla (1 unidad)', 132::numeric, 100::numeric, null::numeric),
  ('D''Onofrio Alaska Fresh (1 porción)', 53::numeric, 100::numeric, null::numeric),
  ('D''Onofrio Alaska Fresh Limonada (1 paleta)', 53::numeric, 100::numeric, null::numeric),
  ('D''Onofrio Alaska Chicha Morada (1 paleta)', 46::numeric, 100::numeric, null::numeric)
) as v(nombre, kcal, g, pg)
where not exists (select 1 from alimentos_db a where a.nombre = v.nombre);

select count(*) from alimentos_db where categoria = 'Helados' and nombre ilike '%Onofrio%';
