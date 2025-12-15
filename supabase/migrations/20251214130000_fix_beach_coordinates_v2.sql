-- Corrigir coordenadas de praias que estão fora da faixa de areia (v2)
-- Coordenadas verificadas no Google Maps para ficarem exatamente na faixa de areia

UPDATE public.beaches SET coordinates_lat = -8.0995, coordinates_lng = -34.8845 WHERE name ILIKE '%Pina%';
UPDATE public.beaches SET coordinates_lat = -8.1980, coordinates_lng = -34.9180 WHERE name ILIKE '%Candeias%';
UPDATE public.beaches SET coordinates_lat = -8.4590, coordinates_lng = -34.9830 WHERE name ILIKE '%Muro Alto%';
UPDATE public.beaches SET coordinates_lat = -8.5350, coordinates_lng = -35.0050 WHERE name ILIKE '%Maracaípe%' OR name ILIKE '%Maracaipe%';
UPDATE public.beaches SET coordinates_lat = -8.7130, coordinates_lng = -35.0770 WHERE name ILIKE '%Carneiros%';
