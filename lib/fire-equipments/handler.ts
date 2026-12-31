import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

import { ApiError } from "@/lib/api/types";
import type { HandlerCtx } from "@/lib/api/handlers/types";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  REGRAS_ABNT_PADRAO,
  adicionarMeses,
  calcularStatusEquipamento,
  nomeParaTipo,
  regraPadraoParaTipo,
} from "./abnt-defaults";
import {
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

export async function generateOpportunitiesHandler(
  supabase: SB,
  organizationId: string,
  actorUserId: string | null = null,
) {
  const { data: equipments, error } = await supabase
    .from("fire_equipments")
    .select(
      "*, companies:company_id(id, trade_name, legal_name), contacts:contact_id(id, display_name, name)",
    )
    .eq("organization_id", organizationId)
    .eq("status", "ativo");

  if (error) throw new Error(error.message);

  const pendentes = (equipments ?? [])
    .map((eq) => ({ eq, calc: calcularStatusEquipamento(eq) }))
    .filter(
      ({ calc }) => calc.status_vencimento === "vencido" || calc.status_vencimento === "a_vencer",
    );

  if (pendentes.length === 0) {
    return { created_leads: 0, skipped: 0 };
  }

  // Busca funil padrão e primeiro estágio
  const { data: pipelines } = await supabase
    .from("pipelines")
    .select("id, is_default")
    .eq("organization_id", organizationId)
    .order("is_default", { ascending: false })
    .limit(1);
  const pipelineId = pipelines?.[0]?.id as string | undefined;
  if (!pipelineId) return { created_leads: 0, skipped: pendentes.length, reason: "no_pipeline" };

  const { data: stages } = await supabase
    .from("pipeline_stages")
    .select("id")
    .eq("pipeline_id", pipelineId)
    .order("position", { ascending: true })
    .limit(1);
  const stageId = stages?.[0]?.id as string | undefined;
  if (!stageId) return { created_leads: 0, skipped: pendentes.length, reason: "no_stage" };

  const janelaRef = new Date().toISOString().slice(0, 7); // YYYY-MM

  // Agrupa por (company_id ?? contact_id)
  const grupos = new Map<
    string,
    {
      company_id: string | null;
      contact_id: string | null;
      clienteNome: string;
      itens: typeof pendentes;
    }
  >();

  for (const item of pendentes) {
    const cid = (item.eq.company_id as string | null) ?? null;
    const ctid = (item.eq.contact_id as string | null) ?? null;
    const key = cid ? `company:${cid}` : `contact:${ctid}`;
    const existing = grupos.get(key);
    const comp = item.eq.companies as { trade_name?: string; legal_name?: string } | null;
    const cont = item.eq.contacts as { display_name?: string; name?: string } | null;
    const nome =
      comp?.trade_name || comp?.legal_name || cont?.display_name || cont?.name || "Cliente";
    if (existing) {
      existing.itens.push(item);
      if (!existing.contact_id && ctid) existing.contact_id = ctid;
    } else {
      grupos.set(key, {
        company_id: cid,
        contact_id: ctid,
        clienteNome: nome,
        itens: [item],
      });
    }
  }

  let createdLeads = 0;
  let skipped = 0;

  for (const g of grupos.values()) {
    let dupQ = supabase
      .from("fire_equipment_opportunities")
      .select("id")
      .eq("organization_id", organizationId)
      .eq("janela_referencia", janelaRef);
    if (g.company_id) dupQ = dupQ.eq("company_id", g.company_id);
    else if (g.contact_id) dupQ = dupQ.eq("contact_id", g.contact_id);

    const { data: dup } = await dupQ.maybeSingle();
    if (dup) {
      skipped += 1;
      continue;
    }

    const linhas = g.itens.map(({ eq, calc }) => {
      const label = [
        nomeParaTipo(eq.tipo as string),
        eq.subtipo,
        eq.capacidade,
        eq.capacidade_extintora,
        eq.localizacao ? `(${eq.localizacao})` : null,
      ]
        .filter(Boolean)
        .join(" ");
      return `• ${label}: ${calc.servicos_pendentes.join(", ")}`;
    });

    const title = `Manutenção Incêndio (ABNT) — ${g.clienteNome} (${g.itens.length} ${
      g.itens.length === 1 ? "item" : "itens"
    })`;
    const description = `Equipamentos com inspeção/recarga/teste vencidos ou próximos do vencimento (${janelaRef}):\n\n${linhas.join("\n")}`;

    const { data: lead, error: leadErr } = await supabase
      .from("crm_leads")
      .insert({
        organization_id: organizationId,
        pipeline_id: pipelineId,
        stage_id: stageId,
        company_id: g.company_id,
        contact_id: g.contact_id,
        title,
        description,
        status: "open",
        position_in_stage: 0,
        source: "fire_abnt",
        source_metadata: { janela_referencia: janelaRef, total_equipamentos: g.itens.length },
        custom_fields: {},
        tags: ["abnt", "incendio"],
        created_by: actorUserId,
        valor_pelas_vendas: false,
        billing_address_same_as_delivery: true,
      })
      .select("id")
      .single();

    if (leadErr || !lead) continue;

    await supabase.from("fire_equipment_opportunities").insert({
      organization_id: organizationId,
      company_id: g.company_id,
      contact_id: g.contact_id,
      janela_referencia: janelaRef,
      lead_id: lead.id,
      equipment_ids: g.itens.map((i) => i.eq.id as string),
    });

    createdLeads += 1;
  }

  return { created_leads: createdLeads, skipped };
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
