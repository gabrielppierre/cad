-- Seed praias de Recife e região metropolitana com coordenadas
-- Inserção idempotente por nome para evitar duplicatas

WITH new_beaches AS (
  SELECT * FROM (VALUES
    ('Praia de Boa Viagem', 'Boa Viagem', 'safe', -8.1150, -34.8920, 'Uma das praias mais famosas do Recife, com extensa faixa de areia e águas mornas.', ARRAY['Quiosques','Chuveiros','Salva-vidas','Estacionamento'], 0.8, 'medium', 28.0, 'normal'),
    ('Praia de Boa Viagem (Sul)', 'Boa Viagem', 'safe', -8.1320, -34.9020, 'Trecho sul da praia de Boa Viagem, mais tranquilo e familiar.', ARRAY['Quiosques','Salva-vidas','Estacionamento'], 0.7, 'medium', 28.0, 'normal'),
    ('Praia do Pina', 'Pina', 'warning', -8.0965, -34.8810, 'Praia urbana próxima ao centro, com bela vista da cidade.', ARRAY['Quiosques','Restaurantes','Ciclovia'], 0.6, 'low', 27.0, 'elevated'),
    ('Praia de Brasília Teimosa', 'Brasília Teimosa', 'danger', -8.0850, -34.8780, 'Comunidade tradicional de pescadores no Recife.', ARRAY['Restaurantes de frutos do mar'], 0.5, 'low', 27.0, 'high'),
    ('Praia do Paiva', 'Cabo de Santo Agostinho', 'safe', -8.2750, -34.9470, 'Praia exclusiva com resort e águas calmas.', ARRAY['Resort','Restaurantes','Estacionamento privativo'], 0.5, 'low', 28.0, 'normal'),
    ('Praia de Maria Farinha', 'Paulista', 'safe', -7.9210, -34.8350, 'Praia tranquila no litoral norte, ideal para famílias.', ARRAY['Quiosques','Piscinas naturais','Estacionamento'], 0.4, 'low', 28.0, 'normal'),
    ('Praia do Janga', 'Paulista', 'warning', -7.9350, -34.8400, 'Praia urbana de Paulista com boa infraestrutura.', ARRAY['Calçadão','Quiosques','Ciclovia'], 0.6, 'low', 27.0, 'elevated'),
    ('Praia de Pau Amarelo', 'Paulista', 'safe', -7.9450, -34.8420, 'Praia com piscinas naturais e forte tradição cultural.', ARRAY['Piscinas naturais','Quiosques','Festival de Iemanjá'], 0.5, 'low', 28.0, 'normal')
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
