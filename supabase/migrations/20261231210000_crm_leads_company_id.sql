-- Vincula opcionalmente um negócio (crm_leads) diretamente a uma empresa (companies)
ALTER TABLE public.crm_leads
  ADD COLUMN IF NOT EXISTS company_id uuid REFERENCES public.companies(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_crm_leads_company
  ON public.crm_leads (organization_id, company_id)
  WHERE company_id IS NOT NULL;
