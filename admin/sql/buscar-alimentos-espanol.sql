-- Buscador del contador en español también para la base de EE. UU.
-- "pollo" busca "chicken", "pechuga de pollo" busca "chicken" + "breast", etc.
-- No borra ni cambia ningún alimento: solo agrega un diccionario y cambia cómo se busca.
-- Los repetidos de la base USA se muestran una sola vez en los resultados.

create table if not exists public.alimentos_traduccion (
  es text primary key,
  en text not null
);
alter table public.alimentos_traduccion enable row level security;

insert into public.alimentos_traduccion (es, en) values
-- proteínas
('pollo','chicken'),('pechuga','breast'),('muslo','thigh'),('ala','wing'),('pavo','turkey'),
('carne','beef|meat'),('res','beef'),('vacuno','beef'),('lomo','loin|tenderloin'),('bistec','steak'),
('filete','fillet|filet'),('costilla','rib'),('molida','ground'),('molido','ground'),('cerdo','pork'),
('chancho','pork'),('jamon','ham'),('tocino','bacon'),('salchicha','sausage|hot dog|frank'),
('chorizo','chorizo|sausage'),('hamburguesa','burger'),('cordero','lamb'),('higado','liver'),
('huevo','egg'),('clara','egg white'),('yema','yolk'),('pescado','fish'),('atun','tuna'),
('salmon','salmon'),('trucha','trout'),('tilapia','tilapia'),('merluza','hake'),('bacalao','cod'),
('sardina','sardine'),('caballa','mackerel'),('camaron','shrimp|prawn'),('langostino','shrimp|prawn'),
('calamar','squid|calamari'),('pulpo','octopus'),('cangrejo','crab'),('mariscos','seafood'),
('proteina','protein'),
-- lácteos
('leche','milk'),('evaporada','evaporated'),('condensada','condensed'),('descremada','skim|nonfat|fat free'),
('descremado','skim|nonfat|fat free'),('deslactosada','lactose free'),('entera','whole'),('entero','whole'),
('yogur','yogurt|yoghurt'),('yogurt','yogurt|yoghurt'),('griego','greek'),('queso','cheese'),
('mantequilla','butter'),('crema','cream'),('helado','ice cream|gelato'),
-- cereales y panadería
('arroz','rice'),('avena','oat'),('pan','bread'),('tostada','toast'),('galleta','cookie|cracker|biscuit'),
('cereal','cereal'),('granola','granola'),('harina','flour'),('fideo','noodle|pasta|spaghetti'),
('tallarin','noodle|pasta|spaghetti|linguine'),('pasta','pasta'),('quinua','quinoa'),('trigo','wheat'),
('maiz','corn'),('choclo','corn'),('integral','whole|multigrain'),('panqueque','pancake'),
('keke','cake|muffin'),('queque','cake|muffin'),('torta','cake'),('pastel','cake|pie'),
('barra','bar'),('barrita','bar'),
-- tubérculos y menestras
('papa','potato'),('camote','sweet potato|yam'),('yuca','cassava|yuca'),('frijol','bean'),('frejol','bean'),
('lenteja','lentil'),('garbanzo','chickpea|garbanzo'),('arveja','pea'),('haba','fava|broad bean'),
('soya','soy'),('soja','soy'),('tofu','tofu'),
-- frutas
('fruta','fruit'),('manzana','apple'),('platano','banana'),('banano','banana'),('fresa','strawberr'),
('naranja','orange'),('mandarina','mandarin|tangerine|clementine'),('pina','pineapple'),('piña','pineapple'),
('mango','mango'),('uva','grape'),('pasa','raisin'),('sandia','watermelon'),('melon','melon|cantaloupe|honeydew'),
('papaya','papaya'),('arandano','blueberr|cranberr'),('frambuesa','raspberr'),('mora','blackberr'),
('durazno','peach'),('melocoton','peach'),('pera','pear'),('limon','lemon|lime'),('lima','lime'),
('coco','coconut'),('cereza','cherr'),('ciruela','plum|prune'),('higo','fig'),('maracuya','passion fruit'),
('granada','pomegranate'),('datil','date'),('kiwi','kiwi'),
-- verduras
('verdura','vegetable|veggie'),('vegetal','vegetable|veggie'),('ensalada','salad'),('tomate','tomato'),
('cebolla','onion'),('ajo','garlic'),('zanahoria','carrot'),('lechuga','lettuce'),('espinaca','spinach'),
('brocoli','broccoli'),('coliflor','cauliflower'),('pepino','cucumber|pickle'),('pimiento','pepper'),
('aji','pepper|chili|chile'),('rocoto','pepper'),('zapallo','squash|pumpkin'),('zapallito','zucchini'),
('calabacin','zucchini'),('calabaza','pumpkin|squash'),('berenjena','eggplant'),('champinon','mushroom'),
('champiñon','mushroom'),('hongo','mushroom'),('apio','celery'),('col','cabbage'),('repollo','cabbage'),
('betarraga','beet'),('beterraga','beet'),('remolacha','beet'),('alcachofa','artichoke'),
('esparrago','asparagus'),('vainita','green bean'),('aceituna','olive'),
-- grasas, frutos secos y semillas
('aceite','oil'),('oliva','olive'),('palta','avocado'),('aguacate','avocado'),('mani','peanut'),
('almendra','almond'),('nuez','walnut|pecan|nut'),('nueces','walnut|pecan|nut'),('pecana','pecan'),
('castana','chestnut|brazil nut'),('castaña','chestnut|brazil nut'),('pistacho','pistachio'),
('semilla','seed'),('chia','chia'),('linaza','flax'),('ajonjoli','sesame'),('sesamo','sesame'),
('girasol','sunflower'),
-- dulces, salsas y otros
('chocolate','chocolate|cocoa|cacao'),('cacao','cocoa|cacao'),('azucar','sugar'),('miel','honey'),
('mermelada','jam|jelly|preserves|marmalade'),('dulce','sweet|candy'),('caramelo','candy|caramel'),
('gomita','gummy|gummies'),('salsa','sauce|salsa'),('mayonesa','mayonnaise|mayo'),('mostaza','mustard'),
('vinagre','vinegar'),('sal','salt'),('sopa','soup'),('caldo','broth|stock'),('emparedado','sandwich'),
-- bebidas
('jugo','juice'),('zumo','juice'),('agua','water'),('gaseosa','soda|soft drink|cola'),('refresco','soda|drink'),
('cafe','coffee|espresso'),('te','tea'),('infusion','tea'),('cerveza','beer'),('vino','wine'),
('bebida','drink|beverage'),('batido','shake|smoothie'),('energizante','energy drink'),
('isotonica','sports drink|electrolyte'),('suplemento','supplement'),
-- preparación y colores
('crudo','raw'),('cruda','raw'),('cocido','cooked|boiled'),('cocida','cooked|boiled'),
('sancochado','boiled'),('sancochada','boiled'),('hervido','boiled'),('frito','fried|fries'),
('frita','fried|fries'),('horneado','baked'),('horneada','baked'),('asado','roasted|grilled|roast'),
('asada','roasted|grilled|roast'),('plancha','grilled'),('ahumado','smoked'),('ahumada','smoked'),
('picado','chopped|diced'),('rebanado','sliced'),('congelado','frozen'),('congelada','frozen'),
('enlatado','canned'),('light','light|lite|reduced'),('natural','natural|plain|original'),
('picante','spicy|hot'),('salado','salted'),('organico','organic'),('verde','green'),('rojo','red'),
('roja','red'),('blanco','white'),('blanca','white'),('negro','black|dark'),('negra','black|dark'),
('amarillo','yellow')
on conflict (es) do update set en = excluded.en;

create or replace function public.buscar_alimentos(q text)
returns setof public.alimentos_db
language plpgsql stable security definer
set search_path = public
set statement_timeout = '10s'
as $$
declare
  palabras text[];
  todos text[] := '{}';
  traducidos text[] := '{}';
  p text;
  t text;
  w text;
  parte text;
  saltar boolean := false;
  cond text;
begin
  -- 1) Peruanos y curados, igual que antes
  return query
    select * from alimentos_db
    where revisar = false and prioridad < 2 and nombre ilike '%' || q || '%'
    order by prioridad, fuente limit 20;

  -- con 1 o 2 letras la base USA es muy lenta (no hay índice): se busca desde 3 letras
  if length(trim(q)) < 3 then
    return;
  end if;

  -- 2) Base USA: cada palabra en español se busca en inglés
  palabras := regexp_split_to_array(translate(lower(trim(q)), 'áéíóúü', 'aeiouu'), '[\s-]+');
  foreach p in array palabras loop
    if saltar then saltar := false; continue; end if;
    if p = 'sin' then saltar := true; continue; end if;
    continue when p in ('de','del','con','en','la','el','los','las','y','a','al','para','por','un','una','o');
    p := regexp_replace(p, '[^a-z0-9ñ&'']', '', 'g');
    continue when length(p) < 2;
    t := null;
    select tr.en into t from alimentos_traduccion tr
      where tr.es in (p, regexp_replace(p, 's$', ''), regexp_replace(p, 'es$', ''))
      order by length(tr.es) desc limit 1;
    todos := todos || coalesce(t, p);
    if t is not null then
      traducidos := traducidos || t;
    end if;
  end loop;

  if cardinality(todos) = 0 then
    return;
  end if;

  -- con todas las palabras; si no hay nada, solo con las traducidas
  for i in 1..2 loop
    if i = 2 then
      exit when found or cardinality(traducidos) = 0 or cardinality(traducidos) = cardinality(todos);
      todos := traducidos;
    end if;
    -- cada palabra: texto que la contenga (usa el índice) y que empiece palabra ("rice" no trae "licorice")
    cond := '';
    foreach w in array todos loop
      select '(' || string_agg(format('a.nombre ilike %L', '%' || y || '%'), ' or ') || ')'
        into parte from unnest(string_to_array(w, '|')) y;
      cond := cond || case when cond = '' then '' else ' and ' end
              || parte || ' and a.nombre ~* ' || quote_literal('\m(' || w || ')');
    end loop;
    return query execute format($f$
      select d.* from (
        select distinct on (lower(s.nombre), s.kcal) s.* from (
          select * from alimentos_db a where a.prioridad = 2 and %s limit 500
        ) s
        order by lower(s.nombre), s.kcal
      ) d
      order by length(d.nombre), d.nombre
      limit 20 $f$, cond);
  end loop;
end
$$;

grant execute on function public.buscar_alimentos(text) to anon, authenticated;
notify pgrst, 'reload schema';
