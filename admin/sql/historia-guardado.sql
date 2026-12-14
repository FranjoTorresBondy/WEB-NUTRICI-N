-- Arreglo: la historia clínica no se guardaba porque faltaban estas casillas.
-- Solo agrega casillas vacías. No cambia ni borra nada de lo que ya existe.
-- Se puede ejecutar más de una vez sin problema.

alter table public.historias_clinicas
  add column if not exists pre_entreno_ventana text,
  add column if not exists intra_entreno       text,
  add column if not exists post_entreno        text,
  add column if not exists obs_peri_entreno    text,
  add column if not exists peso_total          numeric,
  add column if not exists pct_grasa           numeric;

alter table public.actividades_deportivas
  add column if not exists deporte text;

notify pgrst, 'reload schema';

-- Prueba de guardado: escribe un ejemplo de cada cosa y lo deshace al instante.
-- No queda ningún registro de prueba. Abajo muestra el resultado.
do $$
declare
  c   uuid;
  h   uuid;
  x   record;
  res text := '';
begin
  select id into c from public.clientes order by created_at desc limit 1;

  begin
    insert into public.historias_clinicas (
      cliente_id, fecha_nacimiento, genero, hora_levantarse, peso_total, pct_grasa,
      pre_entreno_ventana, intra_entreno, post_entreno, obs_peri_entreno,
      patologias, bioquimica, consumo_habitual, frecuencia_consumo, updated_at
    ) values (
      c, '1990-01-01', 'masculino', '06:00', 80.5, 18.5,
      '30min', 'no', '30min', 'prueba',
      '{}', '[]', '[]', '{}', now()
    ) returning id into h;

    insert into public.actividades_deportivas
      (historia_id, dia, deporte, tipo_entrenamiento, duracion_min, intensidad, met_valor, notas)
    select h, d, 'Musculación / Fuerza', 'Hipertrofia (6-12 reps)', 60, r, 18.2, 'prueba'
    from unnest(array['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo']) d,
         unnest(array[1, 5, 10]) r;

    raise exception 'DESHACER';
  exception when others then
    res := res || '|1. Historia y entrenamientos: ' || case when sqlerrm = 'DESHACER' then 'OK' else sqlerrm end;
  end;

  begin
    insert into public.sesiones_antropometricas
      (cliente_id, fecha, talla, peso, genero, edad, triceps, sigma8_isak, pct_grasa_yuhasz, masa_grasa, masa_magra, imc)
    values
      (c, current_date, 175.5, 120.5, 'masculino', 30, 10.5, 180.5, 18.5, 14.9, 100.6, 39.1),
      (c, current_date, 160.5, 60.5, 'femenino', 30, 10.5, 80.5, 25.5, 15.4, 45.1, 23.5);
    raise exception 'DESHACER';
  exception when others then
    res := res || '|2. Medidas: ' || case when sqlerrm = 'DESHACER' then 'OK' else sqlerrm end;
  end;

  begin
    insert into public.planes_nutricionales
      (cliente_id, fecha, estado, tipo_plan, objetivo, kcal_descanso, contenido, updated_at)
    select c, current_date, e, t, 'prueba', 1800, '{"v":2}', now()
    from unnest(array['borrador','publicado']) e,
         unnest(array['hipocalorico_hiperproteico','normocalorico_hiperproteico','hipercalorico_hiperproteico',
                      'normocalorico_equilibrado','hipocalorico_equilibrado','periodizacion_carbos']) t;
    insert into public.planes_web (slug, cliente_id, datos, publicado, updated_at)
    values ('prueba-de-guardado', c, '{}', true, now());
    raise exception 'DESHACER';
  exception when others then
    res := res || '|3. Plan y página del paciente: ' || case when sqlerrm = 'DESHACER' then 'OK' else sqlerrm end;
  end;

  -- Cada opción de las listas del formulario; solo avisa de las que fallen
  for x in
    select t.col, v.val from (values
      ('genero',            array['masculino','femenino','otro']),
      ('escolaridad',       array['primaria','secundaria','tecnico','universitario','postgrado']),
      ('deporte_principal', array['running','ultramaraton','triatlon','ciclismo','natacion','mma','boxeo','jiu_jitsu','wrestling','crossfit','musculacion','futbol','otro']),
      ('nivel_deportivo',   array['recreacional','amateur','competitivo','semiprofesional','profesional','elite']),
      ('nivel_estres',      array['bajo','moderado','alto','muy_alto']),
      ('calidad_sueno',     array['muy_buena','buena','regular','mala'])
    ) t(col, vals), unnest(t.vals) v(val)
  loop
    begin
      execute format('insert into public.historias_clinicas (cliente_id, %I) values ($1, $2)', x.col) using c, x.val;
      raise exception 'DESHACER';
    exception when others then
      if sqlerrm <> 'DESHACER' then
        res := res || '|4. Opción ' || x.col || ' = ' || x.val || ': ' || sqlerrm;
      end if;
    end;
  end loop;

  perform set_config('prueba.resultado', ltrim(res, '|'), false);
end $$;

select unnest(string_to_array(current_setting('prueba.resultado'), '|')) as resultado;
