-- Mapeamento de combinações ABNT (tipo + subtipo + capacidade + tipo_servico) para itens do Catálogo (catalog_products)
CREATE TABLE IF NOT EXISTS public.fire_equipment_catalog_map (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  tipo text NOT NULL,
  subtipo text NOT NULL DEFAULT '',
  capacidade text NOT NULL DEFAULT '',
  tipo_servico text NOT NULL CHECK (tipo_servico IN ('inspecao', 'recarga', 'teste_hidrostatico', 'manutencao')),
  product_id uuid NOT NULL REFERENCES public.catalog_products(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_fire_equipment_catalog_map UNIQUE (organization_id, tipo, subtipo, capacidade, tipo_servico)
);

CREATE INDEX IF NOT EXISTS idx_fire_equipment_catalog_map_org
  ON public.fire_equipment_catalog_map (organization_id, tipo);

ALTER TABLE public.fire_equipment_catalog_map ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS fire_equipment_catalog_map_select ON public.fire_equipment_catalog_map;
CREATE POLICY fire_equipment_catalog_map_select ON public.fire_equipment_catalog_map
  FOR SELECT USING (organization_id IN (SELECT public.fn_user_org_ids()));

DROP POLICY IF EXISTS fire_equipment_catalog_map_insert ON public.fire_equipment_catalog_map;
CREATE POLICY fire_equipment_catalog_map_insert ON public.fire_equipment_catalog_map
  FOR INSERT WITH CHECK (
    organization_id IN (SELECT public.fn_user_org_ids())
    AND public.fn_role_at_least(organization_id, 'agent')
  );

DROP POLICY IF EXISTS fire_equipment_catalog_map_update ON public.fire_equipment_catalog_map;
CREATE POLICY fire_equipment_catalog_map_update ON public.fire_equipment_catalog_map
  FOR UPDATE USING (
    organization_id IN (SELECT public.fn_user_org_ids())
    AND public.fn_role_at_least(organization_id, 'agent')
  )
  WITH CHECK (
    organization_id IN (SELECT public.fn_user_org_ids())
    AND public.fn_role_at_least(organization_id, 'agent')
  );

DROP POLICY IF EXISTS fire_equipment_catalog_map_delete ON public.fire_equipment_catalog_map;
CREATE POLICY fire_equipment_catalog_map_delete ON public.fire_equipment_catalog_map
  FOR DELETE USING (
    organization_id IN (SELECT public.fn_user_org_ids())
    AND public.fn_role_at_least(organization_id, 'agent')
  );

DROP TRIGGER IF EXISTS trg_fire_equipment_catalog_map_updated_at ON public.fire_equipment_catalog_map;
CREATE TRIGGER trg_fire_equipment_catalog_map_updated_at
  BEFORE UPDATE ON public.fire_equipment_catalog_map
  FOR EACH ROW EXECUTE FUNCTION public.fn_set_updated_at();
