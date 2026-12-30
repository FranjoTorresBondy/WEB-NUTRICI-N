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
