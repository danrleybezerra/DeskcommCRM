-- Adiciona coluna numero_patrimonio em public.fire_equipments
alter table public.fire_equipments
  add column if not exists numero_patrimonio text;

create index if not exists idx_fire_equipments_patrimonio
  on public.fire_equipments (organization_id, numero_patrimonio);

notify pgrst, 'reload schema';
