import { z } from "zod";

const dateOpt = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Data deve estar no formato AAAA-MM-DD")
  .nullable()
  .optional()
  .or(z.literal("").transform(() => null));

export const checklistItemTemplateSchema = z.object({
  id: z.string().trim().min(1).max(80),
  grupo: z.string().trim().min(1).max(120),
  titulo: z.string().trim().min(1).max(300),
  obrigatorio: z.boolean().default(true),
});

export const equipmentCreateSchema = z
  .object({
    company_id: z.string().uuid().nullable().optional(),
    contact_id: z.string().uuid().nullable().optional(),
    tipo: z.string().trim().min(1).max(60),
    subtipo: z.string().trim().max(160).nullable().optional(),
    norma_abnt: z.string().trim().max(120).nullable().optional(),
    numero_serie: z.string().trim().max(120).nullable().optional(),
    selo_inmetro: z.string().trim().max(120).nullable().optional(),
    numero_patrimonio: z.string().trim().max(120).nullable().optional(),
    localizacao: z.string().trim().max(240).nullable().optional(),
    capacidade: z.string().trim().max(80).nullable().optional(),
    capacidade_extintora: z.string().trim().max(80).nullable().optional(),
    fabricante: z.string().trim().max(120).nullable().optional(),
    ano_fabricacao: z.coerce.number().int().min(1950).max(2100).nullable().optional(),
    status: z.enum(["ativo", "inativo", "substituido"]).optional().default("ativo"),
    observacoes: z.string().trim().max(2000).nullable().optional(),
    ultima_inspecao_em: dateOpt,
    proxima_inspecao_em: dateOpt,
    ultima_recarga_em: dateOpt,
    proxima_recarga_em: dateOpt,
    ultimo_teste_hidrostatico_em: dateOpt,
    proximo_teste_hidrostatico_em: dateOpt,
    antecedencia_dias: z.coerce.number().int().min(1).max(365).optional(),
    quantidade: z.coerce.number().int().min(1).max(100).optional().default(1),
  })
  .refine((d) => Boolean(d.company_id || d.contact_id), {
    message: "Vincule o equipamento a pelo menos uma empresa ou contato.",
  });

export const equipmentPatchSchema = z.object({
  company_id: z.string().uuid().nullable().optional(),
  contact_id: z.string().uuid().nullable().optional(),
  tipo: z.string().trim().min(1).max(60).optional(),
  subtipo: z.string().trim().max(160).nullable().optional(),
  norma_abnt: z.string().trim().max(120).nullable().optional(),
  numero_serie: z.string().trim().max(120).nullable().optional(),
  selo_inmetro: z.string().trim().max(120).nullable().optional(),
  numero_patrimonio: z.string().trim().max(120).nullable().optional(),
  localizacao: z.string().trim().max(240).nullable().optional(),
  capacidade: z.string().trim().max(80).nullable().optional(),
  capacidade_extintora: z.string().trim().max(80).nullable().optional(),
  fabricante: z.string().trim().max(120).nullable().optional(),
  ano_fabricacao: z.coerce.number().int().min(1950).max(2100).nullable().optional(),
  status: z.enum(["ativo", "inativo", "substituido"]).optional(),
  observacoes: z.string().trim().max(2000).nullable().optional(),
  ultima_inspecao_em: dateOpt,
  proxima_inspecao_em: dateOpt,
  ultima_recarga_em: dateOpt,
  proxima_recarga_em: dateOpt,
  ultimo_teste_hidrostatico_em: dateOpt,
  proximo_teste_hidrostatico_em: dateOpt,
  antecedencia_dias: z.coerce.number().int().min(1).max(365).optional(),
});

export const equipmentBatchCreateSchema = z.object({
  items: z.array(equipmentCreateSchema).min(1).max(200),
});

export const checklistRespostaSchema = z.object({
  item_id: z.string().trim().min(1).max(80),
  grupo: z.string().trim().max(120).optional().default("Geral"),
  titulo: z.string().trim().min(1).max(300),
  status: z.enum(["ok", "nao_conforme", "na"]),
  observacao: z.string().trim().max(500).nullable().optional(),
});

export const inspectionCreateSchema = z.object({
  tipo_servico: z.enum(["inspecao", "recarga", "teste_hidrostatico", "manutencao"]),
  realizado_em: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  tecnico_nome: z.string().trim().max(160).nullable().optional(),
  certificado_numero: z.string().trim().max(120).nullable().optional(),
  resultado: z
    .enum(["aprovado", "reprovado", "pendente_adequacao"])
    .optional()
    .default("aprovado"),
  checklist_respostas: z.array(checklistRespostaSchema).optional().default([]),
  observacoes: z.string().trim().max(2000).nullable().optional(),
  recalcular_datas: z.boolean().optional().default(true),
});

export const rulePatchSchema = z.object({
  tipo: z.string().trim().min(1).max(60),
  nome: z.string().trim().min(1).max(160).optional(),
  norma_abnt: z.string().trim().min(1).max(120).optional(),
  inspecao_meses: z.coerce.number().int().min(1).max(120).nullable().optional(),
  recarga_meses: z.coerce.number().int().min(1).max(120).nullable().optional(),
  teste_hidrostatico_meses: z.coerce.number().int().min(1).max(240).nullable().optional(),
  antecedencia_dias: z.coerce.number().int().min(1).max(365).optional(),
  checklist_template: z.array(checklistItemTemplateSchema).optional(),
  ativo: z.boolean().optional(),
});

export const publicSignatureSchema = z.object({
  signer_name: z.string().trim().min(2, "Informe o nome completo").max(160),
  signer_document: z.string().trim().max(40).nullable().optional(),
  signature_data_url: z
    .string()
    .startsWith("data:image/png;base64,", "Assinatura inválida")
    .max(600_000),
});

export const generateOpportunitiesSchema = z.object({
  pipeline_id: z.string().uuid().optional(),
  stage_id: z.string().uuid().optional(),
  owner_user_id: z.string().uuid().nullable().optional(),
  equipment_ids: z.array(z.string().uuid()).min(1).optional(),
  force_duplicate_cycle: z.boolean().optional().default(false),
  contact_overrides: z.record(z.string(), z.string().uuid()).optional(),
  catalog_overrides: z.record(z.string(), z.string().uuid()).optional(),
});

export const catalogMapUpsertSchema = z.object({
  tipo: z.string().trim().min(1).max(60),
  subtipo: z.string().trim().max(160).optional().default(""),
  capacidade: z.string().trim().max(80).optional().default(""),
  tipo_servico: z.enum(["inspecao", "recarga", "teste_hidrostatico", "manutencao"]),
  product_id: z.string().uuid(),
});
