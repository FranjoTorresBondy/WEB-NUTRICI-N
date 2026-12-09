begin;

alter table alimentos_db
  add column if not exists paquete_g numeric,
  add column if not exists revisar boolean not null default false;

delete from alimentos_db where fuente = 'curado';

insert into alimentos_db (nombre, categoria, kcal, prot, carbs, fat, fuente, es_peruano, confianza) values
  ('Pechuga de pollo','curado',120,22.5,0,2.6,'curado',true,'alta'),
  ('Jamón de pechuga de pavo','curado',104,16.0,3.0,2.8,'curado',true,'alta'),
  ('Jamón serrano','curado',241,31.0,0.5,12.5,'curado',true,'alta'),
  ('Atún en agua (escurrido)','curado',116,26.0,0,1.0,'curado',true,'alta'),
  ('Huevo','curado',143,12.6,0.7,9.5,'curado',true,'alta'),
  ('Yema de huevo','curado',322,16.0,3.6,27.0,'curado',true,'alta'),
  ('Carne molida light (5%)','curado',137,21.0,0,5.0,'curado',true,'alta'),
  ('Langostinos','curado',99,24.0,0.2,0.3,'curado',true,'alta'),
  ('Milanesa de pollo Avinka','curado',220,14.0,18.0,10.0,'curado',true,'alta'),
  ('Sardina en aceite','curado',208,25.0,0,11.5,'curado',true,'alta'),
  ('Yogur griego Vakimu natural','curado',60,10.0,4.0,0.5,'curado',true,'alta'),
  ('Queso mozzarella light','curado',254,24.0,3.0,16.0,'curado',true,'alta'),
  ('Queso fresco light','curado',180,18.0,3.0,10.0,'curado',true,'alta'),
  ('Queso cottage light','curado',72,12.0,3.5,1.0,'curado',true,'alta'),
  ('Queso Philadelphia light','curado',160,6.0,6.0,12.0,'curado',true,'alta'),
  ('Queso parmesano','curado',420,38.0,4.0,28.0,'curado',true,'alta'),
  ('Leche evaporada light','curado',60,4.7,6.5,1.6,'curado',true,'alta'),
  ('Leche evaporada Super Light','curado',48,4.6,6.6,0.5,'curado',true,'alta'),
  ('Leche descremada','curado',35,3.4,5.0,0.2,'curado',true,'alta'),
  ('Leche fresca slim','curado',36,3.4,5.0,0.3,'curado',true,'alta'),
  ('Bebida de almendras s/azúcar','curado',13,0.5,0.3,1.1,'curado',true,'alta'),
  ('Bebida de coco s/azúcar','curado',20,0.2,1.0,1.8,'curado',true,'alta'),
  ('Mantequilla','curado',717,0.9,0.1,81.0,'curado',true,'alta'),
  ('Pan integral','curado',247,10.0,41.0,3.4,'curado',true,'alta'),
  ('Pan de masa madre','curado',260,9.0,51.0,1.5,'curado',true,'alta'),
  ('Pan campesino','curado',265,9.0,52.0,2.0,'curado',true,'alta'),
  ('Pan ciabatta / baguette','curado',275,9.0,55.0,1.5,'curado',true,'alta'),
  ('Pan pita integral','curado',265,9.5,52.0,2.5,'curado',true,'alta'),
  ('Pan de hamburguesa','curado',280,9.0,50.0,4.5,'curado',true,'alta'),
  ('Rapiditas integrales','curado',298,9.5,50.0,6.0,'curado',true,'alta'),
  ('Arroz cocido','curado',130,2.7,28.0,0.3,'curado',true,'alta'),
  ('Arroz crudo','curado',360,7.3,79.5,0.6,'curado',true,'alta'),
  ('Quinua cocida','curado',120,4.4,21.0,1.9,'curado',true,'alta'),
  ('Avena (hojuelas o molida)','curado',389,17.0,66.0,7.0,'curado',true,'alta'),
  ('Papa','curado',77,2.0,17.0,0.1,'curado',true,'alta'),
  ('Frejoles cocidos','curado',127,8.7,23.0,0.5,'curado',true,'alta'),
  ('Choclo desgranado','curado',96,3.4,21.0,1.5,'curado',true,'alta'),
  ('Masa de pizza artesanal','curado',270,8.0,52.0,3.0,'curado',true,'alta'),
  ('Maicena','curado',381,0.3,91.0,0.1,'curado',true,'alta'),
  ('Harina de trigo','curado',364,10.0,76.0,1.0,'curado',true,'alta'),
  ('Chuño','curado',350,0.5,85.0,0.1,'curado',true,'alta'),
  ('Palta','curado',160,2.0,8.5,14.7,'curado',true,'alta'),
  ('Aceite de oliva','curado',884,0,0,100.0,'curado',true,'alta'),
  ('Aceite de ajonjolí','curado',884,0,0,100.0,'curado',true,'alta'),
  ('Almendras','curado',579,21.0,22.0,50.0,'curado',true,'alta'),
  ('Nueces','curado',654,15.0,14.0,65.0,'curado',true,'alta'),
  ('Cashews / pecanas / piñones','curado',600,16.0,24.0,50.0,'curado',true,'alta'),
  ('Semillas de ajonjolí','curado',573,17.7,23.0,50.0,'curado',true,'alta'),
  ('Tahini','curado',595,17.0,21.0,53.8,'curado',true,'alta'),
  ('Chía','curado',486,17.0,42.0,31.0,'curado',true,'alta'),
  ('Aceitunas negras','curado',115,0.8,6.0,11.0,'curado',true,'alta'),
  ('Lechuga','curado',15,1.4,2.9,0.2,'curado',true,'alta'),
  ('Espinaca','curado',23,2.9,3.6,0.4,'curado',true,'alta'),
  ('Arúgula / germinados','curado',25,2.6,3.7,0.7,'curado',true,'alta'),
  ('Tomate','curado',18,0.9,3.9,0.2,'curado',true,'alta'),
  ('Pepino','curado',15,0.7,3.6,0.1,'curado',true,'alta'),
  ('Cebolla','curado',40,1.1,9.3,0.1,'curado',true,'alta'),
  ('Pimiento rojo','curado',31,1.0,6.0,0.3,'curado',true,'alta'),
  ('Zucchini','curado',17,1.2,3.1,0.3,'curado',true,'alta'),
  ('Champiñones','curado',22,3.1,3.3,0.3,'curado',true,'alta'),
  ('Brócoli','curado',34,2.8,7.0,0.4,'curado',true,'alta'),
  ('Zanahoria','curado',41,0.9,10.0,0.2,'curado',true,'alta'),
  ('Col morada','curado',31,1.4,7.4,0.2,'curado',true,'alta'),
  ('Frejol chino (brotes)','curado',30,3.0,6.0,0.2,'curado',true,'alta'),
  ('Holantao','curado',42,2.8,7.5,0.2,'curado',true,'alta'),
  ('Edamame','curado',121,12.0,9.0,5.0,'curado',true,'alta'),
  ('Apio','curado',16,0.7,3.0,0.2,'curado',true,'alta'),
  ('Manzana','curado',52,0.3,14.0,0.2,'curado',true,'alta'),
  ('Plátano','curado',89,1.1,23.0,0.3,'curado',true,'alta'),
  ('Fresas','curado',32,0.7,7.7,0.3,'curado',true,'alta'),
  ('Arándanos','curado',57,0.7,14.0,0.3,'curado',true,'alta'),
  ('Moras','curado',43,1.4,10.0,0.5,'curado',true,'alta'),
  ('Mix de berries','curado',45,1.0,10.0,0.4,'curado',true,'alta'),
  ('Mango','curado',60,0.8,15.0,0.4,'curado',true,'alta'),
  ('Durazno','curado',39,0.9,10.0,0.3,'curado',true,'alta'),
  ('Piña','curado',50,0.5,13.0,0.1,'curado',true,'alta'),
  ('Sandía','curado',30,0.6,7.6,0.2,'curado',true,'alta'),
  ('Membrillo','curado',57,0.4,15.0,0.1,'curado',true,'alta'),
  ('Dátiles sin pepa','curado',277,1.8,75.0,0.2,'curado',true,'alta'),
  ('Pasas / arándanos deshidr.','curado',300,2.0,80.0,0.8,'curado',true,'alta'),
  ('Jugo de naranja','curado',45,0.7,10.0,0.2,'curado',true,'alta'),
  ('Miel de abeja','curado',304,0.3,82.0,0,'curado',true,'alta'),
  ('Salsa BBQ Harmless s/azúcar','curado',30,0.5,6.0,0.2,'curado',true,'alta'),
  ('Mostaza / Dijon','curado',66,4.0,6.0,3.3,'curado',true,'alta'),
  ('Vinagre','curado',19,0,0.9,0,'curado',true,'alta'),
  ('Vinagre balsámico','curado',88,0.5,17.0,0,'curado',true,'alta'),
  ('Sillao','curado',53,8.0,5.0,0.1,'curado',true,'alta'),
  ('Salsa inglesa','curado',78,0,19.0,0,'curado',true,'alta'),
  ('Pasta de tomate','curado',82,4.0,19.0,0.5,'curado',true,'alta'),
  ('Salsa de tomate Pomarola','curado',60,1.5,10.0,1.5,'curado',true,'alta'),
  ('Cacao en polvo sin azúcar','curado',228,20.0,58.0,14.0,'curado',true,'alta'),
  ('Chocolate 70% cacao','curado',598,7.8,46.0,43.0,'curado',true,'alta'),
  ('Chocolate negro sin azúcar','curado',500,8.0,34.0,38.0,'curado',true,'alta'),
  ('Colapez','curado',335,84.0,0,0,'curado',true,'alta'),
  ('Polvo de hornear','curado',97,0,46.0,0,'curado',true,'alta'),
  ('Matcha en polvo','curado',310,29.0,39.0,5.0,'curado',true,'alta'),
  ('Concentrado de açaí','curado',30,0.3,7.0,0.1,'curado',true,'alta');

-- Contenido del paquete según el nombre del producto
update alimentos_db set paquete_g =
  replace(substring(lower(nombre) from '([0-9]+(?:[.,][0-9]+)?)\s*(?:gramos|grs|gr|g|ml)\M'), ',', '.')::numeric
where fuente is distinct from 'curado';
update alimentos_db set paquete_g = null where paquete_g < 5 or paquete_g > 1000;

-- Se ocultan del buscador: macros incompletos, imposibles, o kcal que no cuadran con los macros
update alimentos_db set revisar = (
  kcal is null or prot is null or carbs is null or fat is null
  or kcal > 900
  or prot + carbs + fat > 105
  or (
    abs(kcal - (4*prot + 4*carbs + 9*fat)) > greatest(40, 0.25 * (4*prot + 4*carbs + 9*fat))
    -- Las legumbres secas quedan por debajo porque sus carbos incluyen la fibra
    and not (categoria = 'legumbres' and kcal between 200 and 450 and kcal < 4*prot + 4*carbs + 9*fat)
  )
)
where fuente is distinct from 'curado';

commit;

select count(*) as total,
       count(*) filter (where revisar) as ocultos,
       count(*) filter (where paquete_g is not null) as con_paquete,
       count(*) filter (where fuente = 'curado') as curados
from alimentos_db;
