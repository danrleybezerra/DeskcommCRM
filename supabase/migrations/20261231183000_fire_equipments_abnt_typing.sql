-- Adiciona capacidade_extintora (ex.: 2-A:20-B:C) para extintores (NBR 15808 / 15809 / 12693)
ALTER TABLE public.fire_equipments
  ADD COLUMN IF NOT EXISTS capacidade_extintora text;

-- Ajusta periodicidade de inspeção padrão para mensal (1 mês) conforme NBR 17240, NBR 10898 e NBR 10897
UPDATE public.fire_equipment_rules
   SET inspecao_meses = 1
 WHERE tipo IN ('alarme', 'iluminacao', 'sprinkler')
   AND inspecao_meses IN (3, 6);

-- Mangueiras (NBR 12779) não têm recarga, apenas inspeção semestral e ensaio hidrostático anual
UPDATE public.fire_equipment_rules
   SET recarga_meses = NULL
 WHERE tipo = 'mangueira'
   AND recarga_meses = 12;
