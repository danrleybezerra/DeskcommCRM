import { randomUUID } from "node:crypto";
import { type NextRequest } from "next/server";

import { resolveAuthDual, tetoDeEscritaDoToken } from "@/lib/api/auth-dual";
import { fail, ok } from "@/lib/api/wrappers";
import {
  calcularStatusEquipamento,
  nomeParaTipo,
} from "@/lib/fire-equipments/abnt-defaults";
import { requireSupportWrite } from "@/lib/impersonate/support";

export const dynamic = "force-dynamic";

async function collectEquipmentIds(
  supabase: Parameters<typeof resolveAuthDual>[0] extends never
    ? never
    : Awaited<ReturnType<typeof resolveAuthDual>> extends infer R
      ? R extends { ok: true; supabase: infer S }
        ? S
        : never
      : never,
  organizationId: string,
  leadId: string,
): Promise<{ ids: string[]; sourceMetadata: Record<string, unknown> } | null> {
  const [{ data: lead, error: leadErr }, { data: ops }] = await Promise.all([
    supabase
      .from("crm_leads")
      .select("id, source_metadata")
      .eq("organization_id", organizationId)
      .eq("id", leadId)
      .maybeSingle(),
    supabase
      .from("fire_equipment_opportunities")
      .select("id, equipment_ids")
      .eq("organization_id", organizationId)
      .eq("lead_id", leadId),
  ]);

  if (leadErr) throw new Error(leadErr.message);
  if (!lead) return null;

  const meta = (lead.source_metadata ?? {}) as Record<string, unknown>;
  const idSet = new Set<string>();

  for (const op of ops ?? []) {
    if (Array.isArray(op.equipment_ids)) {
      for (const eid of op.equipment_ids) {
        if (typeof eid === "string" && eid) idSet.add(eid);
      }
    }
  }
  if (Array.isArray(meta.equipment_ids)) {
    for (const eid of meta.equipment_ids) {
      if (typeof eid === "string" && eid) idSet.add(eid);
    }
  }

  return { ids: Array.from(idSet), sourceMetadata: meta };
}

export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
): Promise<Response> {
  const requestId = randomUUID();
  const authz = await resolveAuthDual(req, {
    requestId,
    resource: "crm_leads",
    role: "viewer",
    scope: "mcp:read",
  });
  if (!authz.ok) return authz.response;
  const teto = await tetoDeEscritaDoToken(authz, "leads_equipamentos", requestId);
  if (teto) return teto;

  const { id } = await ctx.params;
  const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") ?? 1) || 1);
  const limit = Math.min(
    50,
    Math.max(1, Number(req.nextUrl.searchParams.get("limit") ?? 5) || 5),
  );

  try {
    const collected = await collectEquipmentIds(
      authz.supabase,
      authz.organizationId,
      id,
    );
    if (!collected) {
      return fail("resource_not_found", "Negócio não encontrado.", 404, { requestId });
    }

    const total = collected.ids.length;
    if (total === 0) {
      return ok(
        { items: [], total: 0, page: 1, limit, total_pages: 0 },
        { requestId },
      );
    }

    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * limit;
    const pageIds = collected.ids.slice(start, start + limit);

    const { data: rows, error } = await authz.supabase
      .from("fire_equipments")
      .select(
        "id, tipo, subtipo, norma_abnt, capacidade, capacidade_extintora, localizacao, numero_serie, numero_patrimonio, selo_inmetro, proxima_inspecao_em, proxima_recarga_em, proximo_teste_hidrostatico_em, antecedencia_dias",
      )
      .eq("organization_id", authz.organizationId)
      .in("id", pageIds);

    if (error) {
      return fail("internal_error", error.message, 500, { requestId });
    }

    const byId = new Map((rows ?? []).map((r) => [r.id as string, r]));
    const items = pageIds
      .map((eid) => byId.get(eid))
      .filter((r): r is NonNullable<typeof r> => Boolean(r))
      .map((eq) => ({
        ...eq,
        tipo_nome: nomeParaTipo(eq.tipo as string),
        ...calcularStatusEquipamento(eq),
      }));

    return ok(
      {
        items,
        total,
        page: safePage,
        limit,
        total_pages: totalPages,
      },
      { requestId },
    );
  } catch (e) {
    return fail(
      "internal_error",
      e instanceof Error ? e.message : "Erro ao carregar equipamentos do negócio.",
      500,
      { requestId },
    );
  }
}

export async function DELETE(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
): Promise<Response> {
  const supportDenied = await requireSupportWrite();
  if (supportDenied) return supportDenied;

  const requestId = randomUUID();
  const authz = await resolveAuthDual(req, {
    requestId,
    resource: "crm_leads",
    role: "agent",
    scope: "mcp:write",
  });
  if (!authz.ok) return authz.response;
  const teto = await tetoDeEscritaDoToken(authz, "leads_equipamentos", requestId);
  if (teto) return teto;

  const { id } = await ctx.params;
  const equipmentId = req.nextUrl.searchParams.get("equipment_id") ?? "";
  if (!equipmentId) {
    return fail("invalid_request", "Informe equipment_id.", 400, { requestId });
  }

  try {
    const collected = await collectEquipmentIds(
      authz.supabase,
      authz.organizationId,
      id,
    );
    if (!collected) {
      return fail("resource_not_found", "Negócio não encontrado.", 404, { requestId });
    }

    const { data: ops } = await authz.supabase
      .from("fire_equipment_opportunities")
      .select("id, equipment_ids")
      .eq("organization_id", authz.organizationId)
      .eq("lead_id", id);

    for (const op of ops ?? []) {
      const atual = Array.isArray(op.equipment_ids)
        ? (op.equipment_ids as string[])
        : [];
      if (atual.includes(equipmentId)) {
        const filtrado = atual.filter((x) => x !== equipmentId);
        await authz.supabase
          .from("fire_equipment_opportunities")
          .update({ equipment_ids: filtrado })
          .eq("organization_id", authz.organizationId)
          .eq("id", op.id);
      }
    }

    if (Array.isArray(collected.sourceMetadata.equipment_ids)) {
      const filtradoMeta = (collected.sourceMetadata.equipment_ids as string[]).filter(
        (x) => x !== equipmentId,
      );
      await authz.supabase
        .from("crm_leads")
        .update({
          source_metadata: {
            ...collected.sourceMetadata,
            equipment_ids: filtradoMeta,
            total_equipamentos: filtradoMeta.length,
          },
        })
        .eq("organization_id", authz.organizationId)
        .eq("id", id);
    }

    return ok({ removed_id: equipmentId }, { requestId });
  } catch (e) {
    return fail(
      "internal_error",
      e instanceof Error ? e.message : "Erro ao desvincular equipamento.",
      500,
      { requestId },
    );
  }
}
