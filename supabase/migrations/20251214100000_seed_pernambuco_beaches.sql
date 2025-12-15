-- Seed curated list of Pernambuco beaches with coordinates
-- This insert is idempotent by name to avoid duplicates on re-run.

WITH new_beaches AS (
  SELECT * FROM (VALUES
    ('Praia de Porto de Galinhas', 'Ipojuca', 'safe', -8.5086, -35.0007, 'Principal praia de Ipojuca, águas claras e recifes.', ARRAY['Passeios de jangada','Mergulho','Restaurantes'], 0.8, 'low', 27.0, 'normal'),
    ('Praia de Maracaípe', 'Ipojuca', 'safe', -8.5264, -34.9957, 'Mar de ondas fortes, point de surf próximo a Porto.', ARRAY['Surf','Barra de rio','Estacionamento'], 1.2, 'low', 27.0, 'normal'),
    ('Praia de Muro Alto', 'Ipojuca', 'safe', -8.4707, -34.9897, 'Piscina natural protegida por arrecifes.', ARRAY['Piscina natural','Resorts','Stand-up paddle'], 0.3, 'low', 28.0, 'normal'),
    ('Praia dos Carneiros', 'Tamandaré', 'safe', -8.7204, -35.0835, 'Cenário com coqueiros e igreja à beira-mar.', ARRAY['Passeio de catamarã','Restaurantes','Piscinas naturais'], 0.5, 'low', 27.0, 'normal'),
    ('Praia de Calhetas', 'Cabo de Santo Agostinho', 'safe', -8.3330, -34.9526, 'Enseada pequena com mirante e tirolesa.', ARRAY['Mirante','Tirolesa','Bar de praia'], 0.6, 'low', 27.0, 'normal'),
    ('Praia de Gaibu', 'Cabo de Santo Agostinho', 'warning', -8.3295, -34.9526, 'Águas mais agitadas, próxima a Calhetas.', ARRAY['Surf','Barcos de pesca','Restaurantes'], 1.0, 'medium', 27.0, 'elevated'),
    ('Praia de Itapuama', 'Cabo de Santo Agostinho', 'warning', -8.3503, -34.9519, 'Mar aberto com bancos de areia e ondas.', ARRAY['Surf','Quiosques'], 1.1, 'medium', 27.0, 'normal'),
    ('Praia de Piedade', 'Jaboatão dos Guararapes', 'warning', -8.1756, -34.9155, 'Trecho urbano ao sul de Boa Viagem.', ARRAY['Calçadão','Ciclovia','Restaurantes'], 0.7, 'medium', 27.0, 'elevated'),
    ('Praia de Candeias', 'Jaboatão dos Guararapes', 'warning', -8.2024, -34.9088, 'Faixa urbana extensa com arrecifes.', ARRAY['Quiosques','Calçadão','Restaurantes'], 0.6, 'medium', 27.0, 'normal'),
    ('Praia de Enseada dos Corais', 'Cabo de Santo Agostinho', 'safe', -8.3129, -34.9473, 'Trecho protegido por arrecifes formando piscinas.', ARRAY['Piscinas naturais','Residencial','Barcos'], 0.4, 'low', 27.0, 'normal')
  ) AS v(name, neighborhood, status, lat, lng, description, amenities, wave_height, shark_risk, water_temperature, coliform_level)
)
INSERT INTO public.beaches
  (name, neighborhood, status, coordinates_lat, coordinates_lng, description, amenities, wave_height, shark_risk, water_temperature, coliform_level)
SELECT
  name,
  neighborhood,
  status::public.beach_status,
  lat,
  lng,
  description,
  amenities,
  wave_height,
  shark_risk::public.shark_risk,
  water_temperature,
  coliform_level::public.coliform_level
FROM new_beaches nb
WHERE NOT EXISTS (
  SELECT 1 FROM public.beaches b
  WHERE b.name = nb.name
);
