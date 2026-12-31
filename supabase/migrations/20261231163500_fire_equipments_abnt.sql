-- =============================================================================
-- Módulo de Monitoramento de Equipamentos de Combate a Incêndio (Normas ABNT)
-- =============================================================================

-- 1. Bucket privado para fotos de inspeção e assinaturas digitais
insert into storage.buckets (id, name, public)
values ('fire-inspections', 'fire-inspections', false)
on conflict (id) do nothing;

-- 2. Regras ABNT e templates de checklist por organização
create table if not exists public.fire_equipment_rules (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  tipo text not null,
  nome text not null,
  norma_abnt text not null,
  inspecao_meses integer,
  recarga_meses integer,
  teste_hidrostatico_meses integer,
  antecedencia_dias integer not null default 30,
  checklist_template jsonb not null default '[]'::jsonb,
  ativo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint fire_equipment_rules_org_tipo_uidx unique (organization_id, tipo)
);

create index if not exists idx_fire_equipment_rules_org
  on public.fire_equipment_rules (organization_id);

-- 3. Equipamentos vinculados a Empresa e/ou Contato
create table if not exists public.fire_equipments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  company_id uuid references public.companies(id) on delete set null,
  contact_id uuid references public.contacts(id) on delete set null,
  rule_id uuid references public.fire_equipment_rules(id) on delete set null,
  tipo text not null,
  subtipo text,
  norma_abnt text,
  numero_serie text,
  selo_inmetro text,
  localizacao text,
  capacidade text,
  fabricante text,
  ano_fabricacao integer,
  status text not null default 'ativo' check (status in ('ativo', 'inativo', 'substituido')),
  observacoes text,
  ultima_inspecao_em date,
  proxima_inspecao_em date,
  ultima_recarga_em date,
  proxima_recarga_em date,
  ultimo_teste_hidrostatico_em date,
  proximo_teste_hidrostatico_em date,
  antecedencia_dias integer not null default 30,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint fire_equipments_owner_check check (company_id is not null or contact_id is not null)
);

create index if not exists idx_fire_equipments_org on public.fire_equipments (organization_id);
create index if not exists idx_fire_equipments_company on public.fire_equipments (organization_id, company_id);
create index if not exists idx_fire_equipments_contact on public.fire_equipments (organization_id, contact_id);
create index if not exists idx_fire_equipments_vencimentos
  on public.fire_equipments (organization_id, status, proxima_inspecao_em, proxima_recarga_em, proximo_teste_hidrostatico_em);

-- 4. Inspeções, recargas, testes hidrostáticos e manutenções
create table if not exists public.fire_equipment_inspections (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  equipment_id uuid not null references public.fire_equipments(id) on delete cascade,
  tipo_servico text not null check (tipo_servico in ('inspecao', 'recarga', 'teste_hidrostatico', 'manutencao')),
  realizado_em date not null default current_date,
  tecnico_nome text,
  tecnico_user_id uuid references auth.users(id) on delete set null,
  certificado_numero text,
  resultado text not null default 'aprovado' check (resultado in ('aprovado', 'reprovado', 'pendente_adequacao')),
  checklist_respostas jsonb not null default '[]'::jsonb,
  observacoes text,
  signature_token text not null unique default encode(gen_random_bytes(24), 'hex'),
  signed_at timestamptz,
  signer_name text,
  signer_document text,
  signature_storage_path text,
  signature_ip text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_fire_inspections_org_eq
  on public.fire_equipment_inspections (organization_id, equipment_id, realizado_em desc);

-- 5. Anexos de imagens por inspeção / item de checklist
create table if not exists public.fire_equipment_attachments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  inspection_id uuid not null references public.fire_equipment_inspections(id) on delete cascade,
  equipment_id uuid not null references public.fire_equipments(id) on delete cascade,
  checklist_item_id text,
  storage_path text not null,
  file_name text not null,
  mime_type text not null,
  size_bytes integer not null default 0,
  caption text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_fire_attachments_inspection
  on public.fire_equipment_attachments (organization_id, inspection_id);

-- 6. Controle de oportunidades geradas no Funil (crm_leads) para evitar duplicação
create table if not exists public.fire_equipment_opportunities (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  company_id uuid references public.companies(id) on delete cascade,
  contact_id uuid references public.contacts(id) on delete cascade,
  janela_referencia text not null,
  lead_id uuid references public.crm_leads(id) on delete set null,
  equipment_ids uuid[] not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists idx_fire_opportunities_lookup
  on public.fire_equipment_opportunities (organization_id, janela_referencia, company_id, contact_id);

-- Triggers updated_at
drop trigger if exists trg_fire_rules_updated_at on public.fire_equipment_rules;
create trigger trg_fire_rules_updated_at
  before update on public.fire_equipment_rules
  for each row execute function public.fn_set_updated_at();

drop trigger if exists trg_fire_equipments_updated_at on public.fire_equipments;
create trigger trg_fire_equipments_updated_at
  before update on public.fire_equipments
  for each row execute function public.fn_set_updated_at();

drop trigger if exists trg_fire_inspections_updated_at on public.fire_equipment_inspections;
create trigger trg_fire_inspections_updated_at
  before update on public.fire_equipment_inspections
  for each row execute function public.fn_set_updated_at();

-- RLS
alter table public.fire_equipment_rules enable row level security;
alter table public.fire_equipments enable row level security;
alter table public.fire_equipment_inspections enable row level security;
alter table public.fire_equipment_attachments enable row level security;
alter table public.fire_equipment_opportunities enable row level security;

-- Policies padrão multi-tenant
do $pol$
declare
  t text;
begin
  foreach t in array array[
    'fire_equipment_rules',
    'fire_equipments',
    'fire_equipment_inspections',
    'fire_equipment_attachments',
    'fire_equipment_opportunities'
  ] loop
    execute format('drop policy if exists %I on public.%I', t || '_select', t);
    execute format('drop policy if exists %I on public.%I', t || '_insert', t);
    execute format('drop policy if exists %I on public.%I', t || '_update', t);
    execute format('drop policy if exists %I on public.%I', t || '_delete', t);

    execute format(
      'create policy %I on public.%I for select using (organization_id in (select public.fn_user_org_ids()))',
      t || '_select', t
    );
    execute format(
      'create policy %I on public.%I for insert with check (organization_id in (select public.fn_user_org_ids()) and public.fn_role_at_least(organization_id, ''agent''))',
      t || '_insert', t
    );
    execute format(
      'create policy %I on public.%I for update using (organization_id in (select public.fn_user_org_ids()) and public.fn_role_at_least(organization_id, ''agent'')) with check (organization_id in (select public.fn_user_org_ids()) and public.fn_role_at_least(organization_id, ''agent''))',
      t || '_update', t
    );
    execute format(
      'create policy %I on public.%I for delete using (organization_id in (select public.fn_user_org_ids()) and public.fn_role_at_least(organization_id, ''agent''))',
      t || '_delete', t
    );
  end loop;
end
$pol$;

notify pgrst, 'reload schema';
