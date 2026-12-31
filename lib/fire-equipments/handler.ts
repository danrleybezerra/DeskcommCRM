import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

import { ApiError } from "@/lib/api/types";
import type { HandlerCtx } from "@/lib/api/handlers/types";
import { moedaDaOrganizacao } from "@/lib/catalogo/moeda-da-org";
import { capacidadesDaOrganizacao } from "@/lib/organizacao/capacidades";
import { fusoDaOrganizacao, somarDiasNoFuso } from "@/lib/propostas/data-no-fuso";
import { resolverItensDaProposta } from "@/lib/propostas/itens";
import { buscarPadroesDaOrganizacao } from "@/lib/propostas/padroes-da-organizacao";
import type { ProposalItemInput } from "@/lib/propostas/tipos";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  REGRAS_ABNT_PADRAO,
  adicionarMeses,
  calcularStatusEquipamento,
  nomeParaTipo,
  regraPadraoParaTipo,
} from "./abnt-defaults";
import {
  catalogMapUpsertSchema,
  equipmentBatchCreateSchema,
  equipmentCreateSchema,
  equipmentPatchSchema,
  inspectionCreateSchema,
  publicSignatureSchema,
  rulePatchSchema,
} from "./schemas";

type SB = SupabaseClient;

export const FIRE_INSPECTIONS_BUCKET = "fire-inspections";

function err(
  ctx: HandlerCtx,
  status: number,
  code: string,
  message: string,
  details?: Record<string, unknown>,
): never {
  throw new ApiError(status, code, details, ctx.requestId, message);
}

export async function ensureOrgRulesHandler(supabase: SB, organizationId: string) {
  const { data: existing, error } = await supabase
    .from("fire_equipment_rules")
    .select("*")
    .eq("organization_id", organizationId)
    .order("nome", { ascending: true });

  if (error) throw new Error(error.message);

  const existentesPorTipo = new Set((existing ?? []).map((r) => r.tipo as string));
  const faltantes = REGRAS_ABNT_PADRAO.filter((r) => !existentesPorTipo.has(r.tipo));

  if (faltantes.length > 0) {
    const admin = createAdminClient();
    await admin.from("fire_equipment_rules").upsert(
      faltantes.map((r) => ({
        organization_id: organizationId,
        tipo: r.tipo,
        nome: r.nome,
        norma_abnt: r.norma_abnt,
        inspecao_meses: r.inspecao_meses,
        recarga_meses: r.recarga_meses,
        teste_hidrostatico_meses: r.teste_hidrostatico_meses,
        antecedencia_dias: r.antecedencia_dias,
        checklist_template: r.checklist_template,
      })),
      { onConflict: "organization_id,tipo", ignoreDuplicates: true },
    );

    const { data: reloaded } = await supabase
      .from("fire_equipment_rules")
      .select("*")
      .eq("organization_id", organizationId)
      .order("nome", { ascending: true });
    return reloaded ?? [];
  }

  return existing ?? [];
}

export async function patchRuleHandler(
  supabase: SB,
  ctx: HandlerCtx,
  raw: unknown,
) {
  const body = rulePatchSchema.parse(raw);
  await ensureOrgRulesHandler(supabase, ctx.organization_id);

  const patch: Record<string, unknown> = {};
  if (body.nome !== undefined) patch.nome = body.nome;
  if (body.norma_abnt !== undefined) patch.norma_abnt = body.norma_abnt;
  if (body.inspecao_meses !== undefined) patch.inspecao_meses = body.inspecao_meses;
  if (body.recarga_meses !== undefined) patch.recarga_meses = body.recarga_meses;
  if (body.teste_hidrostatico_meses !== undefined)
    patch.teste_hidrostatico_meses = body.teste_hidrostatico_meses;
  if (body.antecedencia_dias !== undefined) patch.antecedencia_dias = body.antecedencia_dias;
  if (body.checklist_template !== undefined) patch.checklist_template = body.checklist_template;
  if (body.ativo !== undefined) patch.ativo = body.ativo;

  const { data, error } = await supabase
    .from("fire_equipment_rules")
    .update(patch)
    .eq("organization_id", ctx.organization_id)
    .eq("tipo", body.tipo)
    .select("*")
    .maybeSingle();

  if (error) err(ctx, 500, "internal_error", error.message);
  if (!data) err(ctx, 404, "not_found", "Regra ABNT não encontrada.");
  return data;
}

export async function listEquipmentsHandler(
  supabase: SB,
  ctx: HandlerCtx,
  opts: {
    company_id?: string;
    contact_id?: string;
    tipo?: string;
    status_vencimento?: string;
    search?: string;
  } = {},
) {
  let q = supabase
    .from("fire_equipments")
    .select(
      "*, companies:company_id(id, trade_name, legal_name, cnpj), contacts:contact_id(id, display_name, name, phone_number)",
    )
    .eq("organization_id", ctx.organization_id)
    .order("created_at", { ascending: false });

  if (opts.company_id) q = q.eq("company_id", opts.company_id);
  if (opts.contact_id) q = q.eq("contact_id", opts.contact_id);
  if (opts.tipo) q = q.eq("tipo", opts.tipo);
  if (opts.search?.trim()) {
    const s = `%${opts.search.trim()}%`;
    q = q.or(
      `subtipo.ilike.${s},numero_serie.ilike.${s},selo_inmetro.ilike.${s},numero_patrimonio.ilike.${s},localizacao.ilike.${s},norma_abnt.ilike.${s},capacidade.ilike.${s},capacidade_extintora.ilike.${s}`,
    );
  }

  const { data, error } = await q;
  if (error) err(ctx, 500, "internal_error", error.message);

  const resumo = { vencidos: 0, a_vencer: 0, em_dia: 0, sem_data: 0, total: 0 };
  const enriquecidos = (data ?? []).map((item) => {
    const calc = calcularStatusEquipamento(item);
    if (item.status === "ativo") {
      resumo.total += 1;
      if (calc.status_vencimento === "vencido") resumo.vencidos += 1;
      else if (calc.status_vencimento === "a_vencer") resumo.a_vencer += 1;
      else if (calc.status_vencimento === "em_dia") resumo.em_dia += 1;
      else resumo.sem_data += 1;
    }
    return {
      ...item,
      ...calc,
    };
  });

  const filtrados = opts.status_vencimento
    ? enriquecidos.filter((e) => e.status_vencimento === opts.status_vencimento)
    : enriquecidos;

  return { equipments: filtrados, resumo };
}

export async function createEquipmentsHandler(
  supabase: SB,
  ctx: HandlerCtx,
  actorUserId: string | null,
  raw: unknown,
) {
  const isBatch =
    typeof raw === "object" && raw !== null && Array.isArray((raw as { items?: unknown }).items);
  const items = isBatch
    ? equipmentBatchCreateSchema.parse(raw).items
    : [equipmentCreateSchema.parse(raw)];

  const rules = await ensureOrgRulesHandler(supabase, ctx.organization_id);

  const rows: Array<Record<string, unknown>> = [];
  for (const body of items) {
    const regraOrg = rules.find((r) => r.tipo === body.tipo);
    const regraPadrao = regraPadraoParaTipo(body.tipo);

    const inspecaoMeses = regraOrg?.inspecao_meses ?? regraPadrao.inspecao_meses;
    const recargaMeses = regraOrg?.recarga_meses ?? regraPadrao.recarga_meses;
    const testeMeses = regraOrg?.teste_hidrostatico_meses ?? regraPadrao.teste_hidrostatico_meses;

    const proximaInspecao =
      body.proxima_inspecao_em ??
      (body.ultima_inspecao_em ? adicionarMeses(body.ultima_inspecao_em, inspecaoMeses) : null);
    const proximaRecarga =
      body.proxima_recarga_em ??
      (body.ultima_recarga_em ? adicionarMeses(body.ultima_recarga_em, recargaMeses) : null);
    const proximoTeste =
      body.proximo_teste_hidrostatico_em ??
      (body.ultimo_teste_hidrostatico_em
        ? adicionarMeses(body.ultimo_teste_hidrostatico_em, testeMeses)
        : null);

    const qtd = body.quantidade ?? 1;
    for (let idx = 0; idx < qtd; idx += 1) {
      const sufixo =
        qtd > 1 && body.localizacao ? `${body.localizacao} #${idx + 1}` : body.localizacao;
      rows.push({
        organization_id: ctx.organization_id,
        company_id: body.company_id || null,
        contact_id: body.contact_id || null,
        rule_id: (regraOrg?.id as string | undefined) ?? null,
        tipo: body.tipo,
        subtipo: body.subtipo || null,
        norma_abnt:
          body.norma_abnt ||
          (regraOrg?.norma_abnt as string | undefined) ||
          regraPadrao.norma_abnt,
        numero_serie:
          qtd === 1
            ? body.numero_serie || null
            : body.numero_serie
              ? `${body.numero_serie}-${idx + 1}`
              : null,
        selo_inmetro: qtd === 1 ? body.selo_inmetro || null : null,
        numero_patrimonio: qtd === 1 ? body.numero_patrimonio || null : null,
        localizacao: sufixo || null,
        capacidade: body.capacidade || null,
        capacidade_extintora: body.capacidade_extintora || null,
        fabricante: body.fabricante || null,
        ano_fabricacao: body.ano_fabricacao ?? null,
        status: body.status,
        observacoes: body.observacoes || null,
        ultima_inspecao_em: body.ultima_inspecao_em || null,
        proxima_inspecao_em: proximaInspecao,
        ultima_recarga_em: body.ultima_recarga_em || null,
        proxima_recarga_em: proximaRecarga,
        ultimo_teste_hidrostatico_em: body.ultimo_teste_hidrostatico_em || null,
        proximo_teste_hidrostatico_em: proximoTeste,
        antecedencia_dias:
          body.antecedencia_dias ?? (regraOrg?.antecedencia_dias as number | undefined) ?? 30,
        created_by: actorUserId,
      });
    }
  }

  const { data, error } = await supabase.from("fire_equipments").insert(rows).select("*");
  if (error) err(ctx, 422, "validation_failed", error.message);

  return { equipments: data ?? [], count: (data ?? []).length };
}

export async function getEquipmentHandler(supabase: SB, ctx: HandlerCtx, id: string) {
  const { data, error } = await supabase
    .from("fire_equipments")
    .select(
      "*, companies:company_id(id, trade_name, legal_name, cnpj), contacts:contact_id(id, display_name, name, phone_number)",
    )
    .eq("organization_id", ctx.organization_id)
    .eq("id", id)
    .maybeSingle();

  if (error) err(ctx, 500, "internal_error", error.message);
  if (!data) err(ctx, 404, "not_found", "Equipamento não encontrado.");
  return { ...data, ...calcularStatusEquipamento(data) };
}

export async function patchEquipmentHandler(
  supabase: SB,
  ctx: HandlerCtx,
  id: string,
  raw: unknown,
) {
  const body = equipmentPatchSchema.parse(raw);
  const patch: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(body)) {
    if (v !== undefined) patch[k] = v;
  }

  const { data, error } = await supabase
    .from("fire_equipments")
    .update(patch)
    .eq("organization_id", ctx.organization_id)
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error) err(ctx, 422, "validation_failed", error.message);
  if (!data) err(ctx, 404, "not_found", "Equipamento não encontrado.");
  return { ...data, ...calcularStatusEquipamento(data) };
}

export async function deleteEquipmentHandler(supabase: SB, ctx: HandlerCtx, id: string) {
  const { data, error } = await supabase
    .from("fire_equipments")
    .delete()
    .eq("organization_id", ctx.organization_id)
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) err(ctx, 500, "internal_error", error.message);
  if (!data) err(ctx, 404, "not_found", "Equipamento não encontrado.");
  return { id: data.id };
}

export async function listInspectionsHandler(
  supabase: SB,
  ctx: HandlerCtx,
  equipmentId: string,
) {
  const { data: inspections, error } = await supabase
    .from("fire_equipment_inspections")
    .select("*")
    .eq("organization_id", ctx.organization_id)
    .eq("equipment_id", equipmentId)
    .order("realizado_em", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) err(ctx, 500, "internal_error", error.message);

  const ids = (inspections ?? []).map((i) => i.id as string);
  if (ids.length === 0) return { inspections: [] };

  const { data: attachments } = await supabase
    .from("fire_equipment_attachments")
    .select("*")
    .eq("organization_id", ctx.organization_id)
    .in("inspection_id", ids)
    .order("created_at", { ascending: true });

  const admin = createAdminClient();
  const signedMap = new Map<string, string>();
  for (const att of attachments ?? []) {
    const { data: signed } = await admin.storage
      .from(FIRE_INSPECTIONS_BUCKET)
      .createSignedUrl(att.storage_path as string, 3600);
    if (signed?.signedUrl) signedMap.set(att.id as string, signed.signedUrl);
  }

  const porInspecao = new Map<string, Array<Record<string, unknown>>>();
  for (const att of attachments ?? []) {
    const key = att.inspection_id as string;
    const arr = porInspecao.get(key) ?? [];
    arr.push({ ...att, url: signedMap.get(att.id as string) ?? null });
    porInspecao.set(key, arr);
  }

  return {
    inspections: (inspections ?? []).map((ins) => ({
      ...ins,
      attachments: porInspecao.get(ins.id as string) ?? [],
    })),
  };
}

export async function createInspectionHandler(
  supabase: SB,
  ctx: HandlerCtx,
  actorUserId: string | null,
  equipmentId: string,
  raw: unknown,
) {
  const body = inspectionCreateSchema.parse(raw);

  const { data: eq, error: eqErr } = await supabase
    .from("fire_equipments")
    .select("*")
    .eq("organization_id", ctx.organization_id)
    .eq("id", equipmentId)
    .maybeSingle();

  if (eqErr) err(ctx, 500, "internal_error", eqErr.message);
  if (!eq) err(ctx, 404, "not_found", "Equipamento não encontrado.");

  const realizadoEm = body.realizado_em ?? new Date().toISOString().slice(0, 10);

  const { data: ins, error: insErr } = await supabase
    .from("fire_equipment_inspections")
    .insert({
      organization_id: ctx.organization_id,
      equipment_id: equipmentId,
      tipo_servico: body.tipo_servico,
      realizado_em: realizadoEm,
      tecnico_nome: body.tecnico_nome || null,
      tecnico_user_id: actorUserId,
      certificado_numero: body.certificado_numero || null,
      resultado: body.resultado,
      checklist_respostas: body.checklist_respostas,
      observacoes: body.observacoes || null,
    })
    .select("*")
    .single();

  if (insErr) err(ctx, 422, "validation_failed", insErr.message);

  if (body.recalcular_datas) {
    const rules = await ensureOrgRulesHandler(supabase, ctx.organization_id);
    const regraOrg = rules.find((r) => r.tipo === eq.tipo);
    const regraPadrao = regraPadraoParaTipo(eq.tipo as string);

    const inspecaoMeses = regraOrg?.inspecao_meses ?? regraPadrao.inspecao_meses;
    const recargaMeses = regraOrg?.recarga_meses ?? regraPadrao.recarga_meses;
    const testeMeses = regraOrg?.teste_hidrostatico_meses ?? regraPadrao.teste_hidrostatico_meses;

    const eqPatch: Record<string, unknown> = {};
    if (body.tipo_servico === "inspecao") {
      eqPatch.ultima_inspecao_em = realizadoEm;
      eqPatch.proxima_inspecao_em = adicionarMeses(realizadoEm, inspecaoMeses);
    } else if (body.tipo_servico === "recarga" || body.tipo_servico === "manutencao") {
      eqPatch.ultima_recarga_em = realizadoEm;
      eqPatch.proxima_recarga_em = adicionarMeses(realizadoEm, recargaMeses);
      eqPatch.ultima_inspecao_em = realizadoEm;
      eqPatch.proxima_inspecao_em = adicionarMeses(realizadoEm, inspecaoMeses);
    } else if (body.tipo_servico === "teste_hidrostatico") {
      eqPatch.ultimo_teste_hidrostatico_em = realizadoEm;
      eqPatch.proximo_teste_hidrostatico_em = adicionarMeses(realizadoEm, testeMeses);
      eqPatch.ultima_recarga_em = realizadoEm;
      eqPatch.proxima_recarga_em = adicionarMeses(realizadoEm, recargaMeses);
      eqPatch.ultima_inspecao_em = realizadoEm;
      eqPatch.proxima_inspecao_em = adicionarMeses(realizadoEm, inspecaoMeses);
    }

    if (Object.keys(eqPatch).length > 0) {
      await supabase
        .from("fire_equipments")
        .update(eqPatch)
        .eq("organization_id", ctx.organization_id)
        .eq("id", equipmentId);
    }
  }

  return ins;
}

export async function attachInspectionImageHandler(
  supabase: SB,
  ctx: HandlerCtx,
  actorUserId: string | null,
  inspectionId: string,
  args: {
    buffer: Buffer;
    fileName: string;
    mimeType: string;
    checklistItemId?: string | null;
    caption?: string | null;
  },
) {
  const { data: ins, error: insErr } = await supabase
    .from("fire_equipment_inspections")
    .select("id, equipment_id")
    .eq("organization_id", ctx.organization_id)
    .eq("id", inspectionId)
    .maybeSingle();

  if (insErr) err(ctx, 500, "internal_error", insErr.message);
  if (!ins) err(ctx, 404, "not_found", "Inspeção não encontrada.");

  const safeName = args.fileName.replace(/[^a-zA-Z0-9._-]/g, "_") || "foto.jpg";
  const storagePath = `${ctx.organization_id}/${ins.equipment_id}/${inspectionId}/${randomUUID()}-${safeName}`;
  const admin = createAdminClient();

  const { error: upErr } = await admin.storage
    .from(FIRE_INSPECTIONS_BUCKET)
    .upload(storagePath, args.buffer, {
      contentType: args.mimeType || "image/jpeg",
      upsert: false,
    });

  if (upErr) err(ctx, 500, "internal_error", upErr.message);

  const { data: att, error: attErr } = await supabase
    .from("fire_equipment_attachments")
    .insert({
      organization_id: ctx.organization_id,
      inspection_id: inspectionId,
      equipment_id: ins.equipment_id,
      checklist_item_id: args.checklistItemId || null,
      storage_path: storagePath,
      file_name: safeName,
      mime_type: args.mimeType || "image/jpeg",
      size_bytes: args.buffer.byteLength,
      caption: args.caption || null,
      created_by: actorUserId,
    })
    .select("*")
    .single();

  if (attErr) err(ctx, 500, "internal_error", attErr.message);

  const { data: signed } = await admin.storage
    .from(FIRE_INSPECTIONS_BUCKET)
    .createSignedUrl(storagePath, 3600);

  return { ...att, url: signed?.signedUrl ?? null };
}

export interface GenerateOpportunitiesOptions {
  pipeline_id?: string;
  stage_id?: string;
  owner_user_id?: string | null;
  equipment_ids?: string[];
  force_duplicate_cycle?: boolean;
  contact_overrides?: Record<string, string>;
  catalog_overrides?: Record<string, string>;
}

type TipoServicoAbnt = "inspecao" | "recarga" | "teste_hidrostatico" | "manutencao";

const ROTULO_SERVICO: Record<TipoServicoAbnt, string> = {
  inspecao: "Inspeção",
  recarga: "Recarga / Manutenção",
  teste_hidrostatico: "Teste Hidrostático",
  manutencao: "Manutenção",
};

function inferirServicosPendentes(servicosPendentes: string[]): TipoServicoAbnt[] {
  const joined = servicosPendentes.join(" ").toLowerCase();
  const servicos: TipoServicoAbnt[] = [];
  if (joined.includes("inspe")) servicos.push("inspecao");
  if (joined.includes("recarga") || joined.includes("manuten")) servicos.push("recarga");
  if (joined.includes("teste hidrost")) servicos.push("teste_hidrostatico");
  if (servicos.length === 0) servicos.push("inspecao");
  return servicos;
}

function chaveGrupoOrcamento(
  tipoServico: TipoServicoAbnt,
  tipo: string,
  subtipo: string | null | undefined,
  capacidade: string | null | undefined,
): string {
  return `${tipoServico}|${tipo}|${subtipo ?? ""}|${capacidade ?? ""}`;
}

function normalizarProduto(
  p: Record<string, unknown> | null | undefined,
): {
  id: string;
  name: string;
  price_cents: number | null;
  currency: string;
  active: boolean;
} | null {
  if (!p?.id) return null;
  return {
    id: String(p.id),
    name: String(p.nome ?? p.name ?? ""),
    price_cents:
      typeof p.preco_cents === "number"
        ? p.preco_cents
        : typeof p.price_cents === "number"
          ? p.price_cents
          : null,
    currency: String(p.moeda ?? p.currency ?? "BRL"),
    active: Boolean(p.ativo ?? p.active ?? true),
  };
}

export async function listCatalogMapHandler(supabase: SB, ctx: HandlerCtx) {
  const [{ data: mappings, error: mapErr }, { data: products, error: prodErr }] =
    await Promise.all([
      supabase
        .from("fire_equipment_catalog_map")
        .select(
          "id, tipo, subtipo, capacidade, tipo_servico, product_id, catalog_products:product_id(id, nome, preco_cents, moeda, ativo)",
        )
        .eq("organization_id", ctx.organization_id)
        .order("tipo", { ascending: true })
        .order("subtipo", { ascending: true }),
      supabase
        .from("catalog_products")
        .select("id, nome, preco_cents, moeda, ativo")
        .eq("organization_id", ctx.organization_id)
        .eq("ativo", true)
        .order("nome", { ascending: true })
        .limit(500),
    ]);

  if (mapErr) err(ctx, 500, "internal_error", mapErr.message);
  if (prodErr) err(ctx, 500, "internal_error", prodErr.message);

  return {
    mappings: (mappings ?? []).map((m) => ({
      ...m,
      catalog_products: normalizarProduto(
        m.catalog_products as unknown as Record<string, unknown> | null,
      ),
    })),
    products: (products ?? [])
      .map((p) => normalizarProduto(p as unknown as Record<string, unknown>))
      .filter(Boolean),
  };
}

export async function upsertCatalogMapHandler(
  supabase: SB,
  ctx: HandlerCtx,
  raw: unknown,
) {
  const body = catalogMapUpsertSchema.parse(raw);

  const { data: prod } = await supabase
    .from("catalog_products")
    .select("id")
    .eq("organization_id", ctx.organization_id)
    .eq("id", body.product_id)
    .maybeSingle();
  if (!prod) err(ctx, 404, "not_found", "Item do catálogo não encontrado.");

  const { data, error } = await supabase
    .from("fire_equipment_catalog_map")
    .upsert(
      {
        organization_id: ctx.organization_id,
        tipo: body.tipo,
        subtipo: body.subtipo,
        capacidade: body.capacidade,
        tipo_servico: body.tipo_servico,
        product_id: body.product_id,
      },
      { onConflict: "organization_id,tipo,subtipo,capacidade,tipo_servico" },
    )
    .select(
      "id, tipo, subtipo, capacidade, tipo_servico, product_id, catalog_products:product_id(id, nome, preco_cents, moeda, ativo)",
    )
    .single();

  if (error) err(ctx, 500, "internal_error", error.message);
  return {
    ...data,
    catalog_products: normalizarProduto(
      data?.catalog_products as unknown as Record<string, unknown> | null,
    ),
  };
}

export async function deleteCatalogMapHandler(
  supabase: SB,
  ctx: HandlerCtx,
  id: string,
) {
  if (!id) err(ctx, 400, "invalid_request", "Informe o id do vínculo.");
  const { data, error } = await supabase
    .from("fire_equipment_catalog_map")
    .delete()
    .eq("organization_id", ctx.organization_id)
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) err(ctx, 500, "internal_error", error.message);
  if (!data) err(ctx, 404, "not_found", "Vínculo não encontrado.");
  return { id: data.id };
}

async function resolverContatoDaEmpresa(
  supabase: SB,
  organizationId: string,
  companyId: string,
): Promise<{ id: string; nome: string } | null> {
  // 1. Contato diretamente vinculado à empresa (contacts.company_id)
  const { data: direto } = await supabase
    .from("contacts")
    .select("id, display_name, name, phone_number")
    .eq("organization_id", organizationId)
    .eq("company_id", companyId)
    .is("is_merged_into", null)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (direto?.id) {
    return {
      id: direto.id as string,
      nome:
        (direto.display_name as string) ||
        (direto.name as string) ||
        (direto.phone_number as string) ||
        "Contato",
    };
  }

  // 2. Contato ligado via pessoa (company_people -> contacts.person_id)
  const { data: cps } = await supabase
    .from("company_people")
    .select("person_id")
    .eq("organization_id", organizationId)
    .eq("company_id", companyId);

  const personIds = (cps ?? [])
    .map((r) => r.person_id as string | null)
    .filter((x): x is string => Boolean(x));

  if (personIds.length > 0) {
    const { data: viaPessoa } = await supabase
      .from("contacts")
      .select("id, display_name, name, phone_number")
      .eq("organization_id", organizationId)
      .in("person_id", personIds)
      .is("is_merged_into", null)
      .limit(1)
      .maybeSingle();

    if (viaPessoa?.id) {
      return {
        id: viaPessoa.id as string,
        nome:
          (viaPessoa.display_name as string) ||
          (viaPessoa.name as string) ||
          (viaPessoa.phone_number as string) ||
          "Contato",
      };
    }
  }

  return null;
}

interface CatalogMapRow {
  tipo: string;
  subtipo: string;
  capacidade: string;
  tipo_servico: TipoServicoAbnt;
  product_id: string;
  catalog_products?: {
    id: string;
    name: string;
    price_cents: number | null;
    currency: string;
    active: boolean;
  } | null;
}

function resolverMapeamentoCatalogo(
  maps: CatalogMapRow[],
  tipo: string,
  subtipo: string,
  capacidade: string,
  tipoServico: TipoServicoAbnt,
): CatalogMapRow | null {
  // Match exato -> match por tipo+subtipo+serviço -> match genérico por tipo+serviço
  return (
    maps.find(
      (m) =>
        m.tipo === tipo &&
        m.subtipo === subtipo &&
        m.capacidade === capacidade &&
        m.tipo_servico === tipoServico,
    ) ??
    maps.find(
      (m) =>
        m.tipo === tipo &&
        m.subtipo === subtipo &&
        m.capacidade === "" &&
        m.tipo_servico === tipoServico,
    ) ??
    maps.find(
      (m) =>
        m.tipo === tipo &&
        m.subtipo === "" &&
        m.capacidade === "" &&
        m.tipo_servico === tipoServico,
    ) ??
    null
  );
}

interface PendingGroup {
  key: string;
  company_id: string | null;
  contact_id: string | null;
  clienteNome: string;
  company_nome: string | null;
  company_cnpj: string | null;
  company_endereco: string | null;
  itens: Array<{
    eq: Record<string, unknown>;
    calc: ReturnType<typeof calcularStatusEquipamento>;
  }>;
}

async function loadPendingGroups(
  supabase: SB,
  organizationId: string,
  equipmentIdsFilter?: string[],
): Promise<PendingGroup[]> {
  let q = supabase
    .from("fire_equipments")
    .select(
      "*, companies:company_id(id, trade_name, legal_name, cnpj, street, number, district, city, state, zip_code), contacts:contact_id(id, display_name, name)",
    )
    .eq("organization_id", organizationId)
    .eq("status", "ativo");

  if (equipmentIdsFilter && equipmentIdsFilter.length > 0) {
    q = q.in("id", equipmentIdsFilter);
  }

  const { data: equipments, error } = await q;
  if (error) throw new Error(error.message);

  const pendentes = (equipments ?? [])
    .map((eq) => ({ eq: eq as Record<string, unknown>, calc: calcularStatusEquipamento(eq) }))
    .filter(
      ({ calc }) => calc.status_vencimento === "vencido" || calc.status_vencimento === "a_vencer",
    );

  const grupos = new Map<string, PendingGroup>();

  for (const item of pendentes) {
    const cid = (item.eq.company_id as string | null) ?? null;
    const ctid = (item.eq.contact_id as string | null) ?? null;
    const key = cid ? `company:${cid}` : `contact:${ctid}`;
    const existing = grupos.get(key);
    const comp = item.eq.companies as {
      trade_name?: string | null;
      legal_name?: string | null;
      cnpj?: string | null;
      street?: string | null;
      number?: string | null;
      district?: string | null;
      city?: string | null;
      state?: string | null;
    } | null;
    const cont = item.eq.contacts as { display_name?: string | null; name?: string | null } | null;
    const companyNome = comp?.trade_name || comp?.legal_name || null;
    const nome = companyNome || cont?.display_name || cont?.name || "Cliente";
    const endereco = comp
      ? [comp.street, comp.number, comp.district, comp.city, comp.state]
          .filter(Boolean)
          .join(", ") || null
      : null;

    if (existing) {
      existing.itens.push(item);
      if (!existing.contact_id && ctid) existing.contact_id = ctid;
    } else {
      grupos.set(key, {
        key,
        company_id: cid,
        contact_id: ctid,
        clienteNome: nome,
        company_nome: companyNome,
        company_cnpj: comp?.cnpj ?? null,
        company_endereco: endereco,
        itens: [item],
      });
    }
  }

  return Array.from(grupos.values());
}

export async function previewOpportunitiesHandler(
  supabase: SB,
  organizationId: string,
) {
  const admin = createAdminClient();
  const [
    { data: pipelines, error: pipErr },
    { data: stages, error: stErr },
    grupos,
    { data: maps },
    { data: products },
    capacidades,
    moeda,
  ] = await Promise.all([
    supabase
      .from("crm_pipelines")
      .select("id, name, is_default, position")
      .eq("organization_id", organizationId)
      .eq("is_archived", false)
      .order("is_default", { ascending: false })
      .order("position", { ascending: true }),
    supabase
      .from("crm_stages")
      .select("id, pipeline_id, name, position, is_won, is_lost")
      .eq("organization_id", organizationId)
      .eq("is_archived", false)
      .order("position", { ascending: true }),
    loadPendingGroups(supabase, organizationId),
    supabase
      .from("fire_equipment_catalog_map")
      .select(
        "tipo, subtipo, capacidade, tipo_servico, product_id, catalog_products:product_id(id, nome, preco_cents, moeda, ativo)",
      )
      .eq("organization_id", organizationId),
    supabase
      .from("catalog_products")
      .select("id, nome, preco_cents, moeda, ativo")
      .eq("organization_id", organizationId)
      .eq("ativo", true)
      .order("nome", { ascending: true })
      .limit(500),
    capacidadesDaOrganizacao(admin, organizationId),
    moedaDaOrganizacao(admin, organizationId),
  ]);

  if (pipErr) throw new Error(pipErr.message);
  if (stErr) throw new Error(stErr.message);

  const catalogMaps = ((maps ?? []) as unknown as Array<Record<string, unknown>>).map(
    (m) => ({
      ...(m as unknown as CatalogMapRow),
      catalog_products: normalizarProduto(
        m.catalog_products as Record<string, unknown> | null,
      ),
    }),
  );
  const proposalsEnabled = capacidades.includes("propostas");

  const stagesPorPipeline = new Map<
    string,
    Array<{ id: string; name: string; position: number; is_won: boolean; is_lost: boolean }>
  >();
  for (const st of stages ?? []) {
    const pid = st.pipeline_id as string;
    const arr = stagesPorPipeline.get(pid) ?? [];
    arr.push({
      id: st.id as string,
      name: st.name as string,
      position: Number(st.position ?? 0),
      is_won: Boolean(st.is_won),
      is_lost: Boolean(st.is_lost),
    });
    stagesPorPipeline.set(pid, arr);
  }

  const janelaRef = new Date().toISOString().slice(0, 7);
  const { data: opsCiclo } = await supabase
    .from("fire_equipment_opportunities")
    .select("company_id, contact_id, lead_id, crm_leads:lead_id(id, status)")
    .eq("organization_id", organizationId)
    .eq("janela_referencia", janelaRef)
    .not("lead_id", "is", null);

  const geradasNoCiclo = new Map<string, string>();
  for (const op of opsCiclo ?? []) {
    const lead = op.crm_leads as { id?: string; status?: string } | null;
    if (!lead?.id) continue;
    const k = op.company_id
      ? `company:${op.company_id}`
      : op.contact_id
        ? `contact:${op.contact_id}`
        : "";
    if (k && op.lead_id) geradasNoCiclo.set(k, op.lead_id as string);
  }

  const gruposPendentes = grupos.filter((g) => !geradasNoCiclo.has(g.key));

  const oportunidadesEnriquecidas = await Promise.all(
    gruposPendentes.map(async (g) => {
      let resolvedContactId = g.contact_id;
      let resolvedContactName: string | null = null;
      if (resolvedContactId) {
        const firstCt = g.itens[0]?.eq.contacts as
          | { display_name?: string | null; name?: string | null }
          | null;
        resolvedContactName =
          firstCt?.display_name || firstCt?.name || "Contato vinculado";
      } else if (g.company_id) {
        const ct = await resolverContatoDaEmpresa(
          supabase,
          organizationId,
          g.company_id,
        );
        if (ct) {
          resolvedContactId = ct.id;
          resolvedContactName = ct.nome;
        }
      }

      // Agrupa equipamentos por (serviço + tipo + subtipo + capacidade) para prévia de orçamento
      const budgetMap = new Map<
        string,
        {
          group_key: string;
          tipo_servico: TipoServicoAbnt;
          servico_label: string;
          tipo: string;
          tipo_nome: string;
          subtipo: string;
          capacidade: string;
          quantidade: number;
          equipment_ids: string[];
          product_id: string | null;
          product_name: string | null;
          unit_price_cents: number | null;
        }
      >();

      for (const { eq, calc } of g.itens) {
        const tipo = eq.tipo as string;
        const subtipo = (eq.subtipo as string | null) ?? "";
        const capacidade = (eq.capacidade as string | null) ?? "";
        const servicos = inferirServicosPendentes(calc.servicos_pendentes);
        for (const tipoServico of servicos) {
          const gk = chaveGrupoOrcamento(tipoServico, tipo, subtipo, capacidade);
          const existing = budgetMap.get(gk);
          if (existing) {
            existing.quantidade += 1;
            existing.equipment_ids.push(eq.id as string);
          } else {
            const match = resolverMapeamentoCatalogo(
              catalogMaps,
              tipo,
              subtipo,
              capacidade,
              tipoServico,
            );
            const prod = match?.catalog_products?.active
              ? match.catalog_products
              : null;
            budgetMap.set(gk, {
              group_key: gk,
              tipo_servico: tipoServico,
              servico_label: ROTULO_SERVICO[tipoServico],
              tipo,
              tipo_nome: nomeParaTipo(tipo),
              subtipo,
              capacidade,
              quantidade: 1,
              equipment_ids: [eq.id as string],
              product_id: prod?.id ?? null,
              product_name: prod?.name ?? null,
              unit_price_cents: prod?.price_cents ?? null,
            });
          }
        }
      }

      return {
        key: g.key,
        company_id: g.company_id,
        contact_id: g.contact_id,
        resolved_contact_id: resolvedContactId,
        resolved_contact_name: resolvedContactName,
        cliente_nome: g.clienteNome,
        already_generated_in_cycle: geradasNoCiclo.has(g.key),
        existing_lead_id: geradasNoCiclo.get(g.key) ?? null,
        budget_groups: Array.from(budgetMap.values()),
        equipments: g.itens.map(({ eq, calc }) => ({
          id: eq.id as string,
          tipo: eq.tipo as string,
          tipo_nome: nomeParaTipo(eq.tipo as string),
          subtipo: (eq.subtipo as string | null) ?? null,
          capacidade: (eq.capacidade as string | null) ?? null,
          capacidade_extintora: (eq.capacidade_extintora as string | null) ?? null,
          localizacao: (eq.localizacao as string | null) ?? null,
          status_vencimento: calc.status_vencimento,
          proximo_vencimento: calc.proximo_vencimento,
          servicos_pendentes: calc.servicos_pendentes,
        })),
      };
    }),
  );

  return {
    janela_referencia: janelaRef,
    proposals_enabled: proposalsEnabled,
    moeda,
    catalog_products: (products ?? [])
      .map((p) => normalizarProduto(p as unknown as Record<string, unknown>))
      .filter(Boolean),
    pipelines: (pipelines ?? []).map((p) => ({
      id: p.id as string,
      name: p.name as string,
      is_default: Boolean(p.is_default),
      stages: stagesPorPipeline.get(p.id as string) ?? [],
    })),
    oportunidades: oportunidadesEnriquecidas,
  };
}

export async function generateOpportunitiesHandler(
  supabase: SB,
  organizationId: string,
  actorUserId: string | null = null,
  options: GenerateOpportunitiesOptions = {},
) {
  const grupos = await loadPendingGroups(supabase, organizationId, options.equipment_ids);
  if (grupos.length === 0) {
    return { created_leads: 0, skipped: 0, reason: "no_pending_equipments" };
  }

  // Busca funil (informado ou padrão da org)
  let pipelineId = options.pipeline_id;
  if (pipelineId) {
    const { data: pip } = await supabase
      .from("crm_pipelines")
      .select("id")
      .eq("organization_id", organizationId)
      .eq("id", pipelineId)
      .eq("is_archived", false)
      .maybeSingle();
    if (!pip) pipelineId = undefined;
  }
  if (!pipelineId) {
    const { data: pipelines } = await supabase
      .from("crm_pipelines")
      .select("id, is_default")
      .eq("organization_id", organizationId)
      .eq("is_archived", false)
      .order("is_default", { ascending: false })
      .order("position", { ascending: true })
      .limit(1);
    pipelineId = pipelines?.[0]?.id as string | undefined;
  }
  if (!pipelineId) {
    return { created_leads: 0, skipped: grupos.length, reason: "no_pipeline" };
  }

  // Busca etapa (informada ou primeira etapa aberta do funil)
  let stageId = options.stage_id;
  if (stageId) {
    const { data: st } = await supabase
      .from("crm_stages")
      .select("id")
      .eq("organization_id", organizationId)
      .eq("pipeline_id", pipelineId)
      .eq("id", stageId)
      .eq("is_archived", false)
      .maybeSingle();
    if (!st) stageId = undefined;
  }
  if (!stageId) {
    const { data: stages } = await supabase
      .from("crm_stages")
      .select("id")
      .eq("organization_id", organizationId)
      .eq("pipeline_id", pipelineId)
      .eq("is_archived", false)
      .eq("is_won", false)
      .eq("is_lost", false)
      .order("position", { ascending: true })
      .limit(1);
    stageId = stages?.[0]?.id as string | undefined;
  }
  if (!stageId) {
    return { created_leads: 0, skipped: grupos.length, reason: "no_stage" };
  }

  const janelaRef = new Date().toISOString().slice(0, 7); // YYYY-MM
  const admin = createAdminClient();
  const [{ data: maps }, capacidades, moeda, padroesProposta, fusoOrg] =
    await Promise.all([
      supabase
        .from("fire_equipment_catalog_map")
        .select(
          "tipo, subtipo, capacidade, tipo_servico, product_id, catalog_products:product_id(id, nome, preco_cents, moeda, ativo)",
        )
        .eq("organization_id", organizationId),
      capacidadesDaOrganizacao(admin, organizationId),
      moedaDaOrganizacao(admin, organizationId),
      buscarPadroesDaOrganizacao(admin, organizationId),
      fusoDaOrganizacao(admin, organizationId),
    ]);

  const catalogMaps = ((maps ?? []) as unknown as Array<Record<string, unknown>>).map(
    (m) => ({
      ...(m as unknown as CatalogMapRow),
      catalog_products: normalizarProduto(
        m.catalog_products as Record<string, unknown> | null,
      ),
    }),
  );
  const proposalsEnabled = capacidades.includes("propostas");

  let createdLeads = 0;
  let createdProposals = 0;
  let skipped = 0;
  const errors: string[] = [];

  for (const g of grupos) {
    if (!options.force_duplicate_cycle) {
      let dupQ = supabase
        .from("fire_equipment_opportunities")
        .select("id")
        .eq("organization_id", organizationId)
        .eq("janela_referencia", janelaRef)
        .not("lead_id", "is", null);
      if (g.company_id) dupQ = dupQ.eq("company_id", g.company_id);
      else if (g.contact_id) dupQ = dupQ.eq("contact_id", g.contact_id);

      const { data: dup } = await dupQ.maybeSingle();
      if (dup) {
        skipped += 1;
        continue;
      }
    }

    // Prioridade: contato informado no modal -> contato direto/via pessoa -> null
    let resolvedContactId = options.contact_overrides?.[g.key] ?? g.contact_id;
    if (!resolvedContactId && g.company_id) {
      const ct = await resolverContatoDaEmpresa(
        supabase,
        organizationId,
        g.company_id,
      );
      if (ct) resolvedContactId = ct.id;
    }

    // Agrupa itens do orçamento por (serviço + tipo + subtipo + capacidade)
    const gruposOrc = new Map<
      string,
      {
        tipoServico: TipoServicoAbnt;
        tipo: string;
        subtipo: string;
        capacidade: string;
        quantidade: number;
        detalhes: string[];
      }
    >();

    const linhas = g.itens.map(({ eq, calc }) => {
      const tipo = eq.tipo as string;
      const subtipo = (eq.subtipo as string | null) ?? "";
      const capacidade = (eq.capacidade as string | null) ?? "";
      const servicos = inferirServicosPendentes(calc.servicos_pendentes);
      const locInfo = [
        eq.localizacao ? String(eq.localizacao) : null,
        eq.numero_patrimonio ? `Pat. ${eq.numero_patrimonio}` : null,
      ]
        .filter(Boolean)
        .join(" / ");

      for (const tipoServico of servicos) {
        const gk = chaveGrupoOrcamento(tipoServico, tipo, subtipo, capacidade);
        const ex = gruposOrc.get(gk);
        if (ex) {
          ex.quantidade += 1;
          if (locInfo) ex.detalhes.push(locInfo);
        } else {
          gruposOrc.set(gk, {
            tipoServico,
            tipo,
            subtipo,
            capacidade,
            quantidade: 1,
            detalhes: locInfo ? [locInfo] : [],
          });
        }
      }

      const label = [
        nomeParaTipo(tipo),
        subtipo,
        capacidade,
        eq.capacidade_extintora,
        eq.localizacao ? `(${eq.localizacao})` : null,
      ]
        .filter(Boolean)
        .join(" ");
      return `• ${label}: ${calc.servicos_pendentes.join(", ")}`;
    });

    const itensInput: ProposalItemInput[] = [];
    let pos = 1000;
    for (const [gk, go] of gruposOrc.entries()) {
      const overrideProd = options.catalog_overrides?.[gk];
      const matchMap = resolverMapeamentoCatalogo(
        catalogMaps,
        go.tipo,
        go.subtipo,
        go.capacidade,
        go.tipoServico,
      );
      const productId =
        overrideProd ??
        (matchMap?.catalog_products?.active ? matchMap.product_id : null);

      const descBase = [
        ROTULO_SERVICO[go.tipoServico],
        nomeParaTipo(go.tipo),
        go.subtipo || null,
        go.capacidade || null,
      ]
        .filter(Boolean)
        .join(" — ");
      const descLoc =
        go.detalhes.length > 0 ? ` (${go.detalhes.slice(0, 5).join("; ")}${go.detalhes.length > 5 ? "..." : ""})` : "";
      const descricao = `${descBase}${descLoc}`.slice(0, 500);

      itensInput.push({
        product_id: productId,
        descricao,
        quantidade: go.quantidade,
        preco_unitario_cents: null,
        desconto_cents: 0,
        position: pos,
      });
      pos += 1000;
    }

    const itensResolvidos = await resolverItensDaProposta(
      supabase,
      organizationId,
      itensInput,
      moeda,
    );
    const totalCents = itensResolvidos.ok ? itensResolvidos.totalCents : 0;

    const title = `${g.clienteNome} — Manutenção Incêndio (ABNT) (${g.itens.length} ${
      g.itens.length === 1 ? "item" : "itens"
    })`;
    const description = `Equipamentos com inspeção/recarga/teste vencidos ou próximos do vencimento (${janelaRef}):\n\n${linhas.join("\n")}`;

    const leadInsert: Record<string, unknown> = {
      organization_id: organizationId,
      pipeline_id: pipelineId,
      stage_id: stageId,
      contact_id: resolvedContactId,
      company_id: g.company_id,
      title,
      description,
      status: "open",
      position_in_stage: 1000,
      value_cents: totalCents > 0 ? totalCents : null,
      currency: moeda,
      source: "fire_abnt",
      source_metadata: {
        janela_referencia: janelaRef,
        total_equipamentos: g.itens.length,
        company_id: g.company_id,
        equipment_ids: g.itens.map((i) => i.eq.id as string),
        orcamento_itens: itensResolvidos.ok ? itensResolvidos.itens : [],
      },
      custom_fields: {},
      tags: ["abnt", "incendio"],
      created_by_user_id: actorUserId,
      valor_pelas_vendas: false,
      billing_to: g.company_id ? "company" : resolvedContactId ? "contact" : null,
      billing_company_name: g.company_nome,
      billing_tax_id: g.company_cnpj,
      billing_address: g.company_endereco,
      billing_address_same_as_delivery: true,
    };

    if (options.owner_user_id) {
      leadInsert.owner_user_id = options.owner_user_id;
      leadInsert.owner_kind = "user";
      leadInsert.assigned_at = new Date().toISOString();
    }

    const { data: lead, error: leadErr } = await supabase
      .from("crm_leads")
      .insert(leadInsert)
      .select("id")
      .single();

    if (leadErr || !lead) {
      errors.push(
        leadErr?.message || `Falha ao criar oportunidade para ${g.clienteNome}`,
      );
      continue;
    }

    await supabase.from("fire_equipment_opportunities").insert({
      organization_id: organizationId,
      company_id: g.company_id,
      contact_id: resolvedContactId,
      janela_referencia: janelaRef,
      lead_id: lead.id,
      equipment_ids: g.itens.map((i) => i.eq.id as string),
    });

    // Cria rascunho de Proposta Comercial automaticamente se o módulo estiver ligado
    if (proposalsEnabled && itensResolvidos.ok && itensResolvidos.itens.length > 0) {
      const validUntil = somarDiasNoFuso(
        new Date(),
        padroesProposta.defaultValidDays,
        fusoOrg,
      );
      const { data: proposal, error: propErr } = await supabase
        .from("crm_proposals")
        .insert({
          organization_id: organizationId,
          lead_id: lead.id,
          contact_id: resolvedContactId,
          status: "rascunho",
          titulo: `Orçamento ABNT — ${g.clienteNome}`,
          condicoes: padroesProposta.defaultConditions,
          total_cents: itensResolvidos.totalCents,
          moeda,
          valid_until: validUntil,
          pricing_status: itensResolvidos.pricingStatus,
          destinatario_nome: g.clienteNome,
        })
        .select("id")
        .single();

      if (!propErr && proposal) {
        await supabase.from("crm_proposal_items").insert(
          itensResolvidos.itens.map((it) => ({
            proposal_id: proposal.id,
            organization_id: organizationId,
            product_id: it.product_id,
            descricao: it.descricao,
            quantidade: it.quantidade,
            preco_unitario_cents: it.preco_unitario_cents,
            desconto_cents: it.desconto_cents,
            position: it.position,
          })),
        );
        createdProposals += 1;
      }
    }

    createdLeads += 1;
  }

  return {
    created_leads: createdLeads,
    created_proposals: createdProposals,
    proposals_enabled: proposalsEnabled,
    skipped,
    ...(errors.length > 0 ? { errors } : {}),
  };
}

export async function getInspectionForPrintOrPublic(
  tokenOrId: string,
  by: "token" | "id",
  organizationId?: string,
) {
  const admin = createAdminClient();
  let q = admin
    .from("fire_equipment_inspections")
    .select(
      "*, fire_equipments:equipment_id(*, companies:company_id(id, trade_name, legal_name, cnpj, phone, email, street, number, district, city, state, zip_code), contacts:contact_id(id, display_name, name, phone_number, email))",
    );

  if (by === "token") q = q.eq("signature_token", tokenOrId);
  else {
    q = q.eq("id", tokenOrId);
    if (organizationId) q = q.eq("organization_id", organizationId);
  }

  const { data: ins, error } = await q.maybeSingle();
  if (error || !ins) return null;

  const { data: attachments } = await admin
    .from("fire_equipment_attachments")
    .select("*")
    .eq("inspection_id", ins.id)
    .order("created_at", { ascending: true });

  const attachmentsSigned = await Promise.all(
    (attachments ?? []).map(async (att) => {
      const { data: signed } = await admin.storage
        .from(FIRE_INSPECTIONS_BUCKET)
        .createSignedUrl(att.storage_path as string, 3600);
      return { ...att, url: signed?.signedUrl ?? null };
    }),
  );

  let signatureUrl: string | null = null;
  if (ins.signature_storage_path) {
    const { data: signedSig } = await admin.storage
      .from(FIRE_INSPECTIONS_BUCKET)
      .createSignedUrl(ins.signature_storage_path as string, 3600);
    signatureUrl = signedSig?.signedUrl ?? null;
  }

  // Dados da empresa do tenant (para cabeçalho timbrado A4 e página pública)
  const { data: org } = await admin
    .from("organizations")
    .select("id, settings")
    .eq("id", ins.organization_id)
    .maybeSingle();

  const { data: platformCfg } = await admin
    .from("platform_config")
    .select("chave, valor")
    .in("chave", ["APP_NAME", "APP_LOGO_URL"]);

  const cfgMap = new Map((platformCfg ?? []).map((c) => [c.chave, c.valor]));
  const settings = (org?.settings ?? {}) as Record<string, unknown>;
  const tenantBranding = {
    nome:
      (settings.company_name as string | undefined) ||
      (settings.brand_name as string | undefined) ||
      cfgMap.get("APP_NAME") ||
      "Empresa",
    cnpj: (settings.cnpj as string | undefined) || null,
    telefone: (settings.phone as string | undefined) || null,
    email: (settings.email as string | undefined) || null,
    endereco: (settings.address as string | undefined) || null,
    logo_url:
      (settings.logo_url as string | undefined) || cfgMap.get("APP_LOGO_URL") || null,
  };

  return {
    inspection: ins,
    attachments: attachmentsSigned,
    signature_url: signatureUrl,
    tenant: tenantBranding,
  };
}

export async function signPublicInspectionHandler(
  token: string,
  raw: unknown,
  ip: string | null,
) {
  const body = publicSignatureSchema.parse(raw);
  const admin = createAdminClient();

  const { data: ins, error } = await admin
    .from("fire_equipment_inspections")
    .select("id, organization_id, equipment_id, signed_at")
    .eq("signature_token", token)
    .maybeSingle();

  if (error || !ins) {
    throw new ApiError(404, "not_found", undefined, "public-signature", "Inspeção não encontrada.");
  }

  const base64 = body.signature_data_url.replace(/^data:image\/png;base64,/, "");
  const buffer = Buffer.from(base64, "base64");
  const sigPath = `${ins.organization_id}/${ins.equipment_id}/${ins.id}/assinatura-${Date.now()}.png`;

  const { error: upErr } = await admin.storage
    .from(FIRE_INSPECTIONS_BUCKET)
    .upload(sigPath, buffer, { contentType: "image/png", upsert: true });

  if (upErr) {
    throw new ApiError(500, "internal_error", undefined, "public-signature", upErr.message);
  }

  const { data: updated, error: updErr } = await admin
    .from("fire_equipment_inspections")
    .update({
      signed_at: new Date().toISOString(),
      signer_name: body.signer_name,
      signer_document: body.signer_document || null,
      signature_storage_path: sigPath,
      signature_ip: ip,
    })
    .eq("id", ins.id)
    .select("*")
    .single();

  if (updErr) {
    throw new ApiError(500, "internal_error", undefined, "public-signature", updErr.message);
  }

  return updated;
}
