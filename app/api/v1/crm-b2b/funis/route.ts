import { randomUUID } from "node:crypto";
import { type NextRequest } from "next/server";

import { resolveAuthDual, tetoDeEscritaDoToken } from "@/lib/api/auth-dual";
import { fail, ok } from "@/lib/api/wrappers";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest): Promise<Response> {
  const requestId = randomUUID();
  const authz = await resolveAuthDual(req, {
    requestId,
    resource: "pipelines",
    role: "agent",
    scope: "mcp:read",
    tokenRole: "agent",
  });
  if (!authz.ok) return authz.response;
  const teto = await tetoDeEscritaDoToken(authz, "pipelines", requestId);
  if (teto) return teto;

  const orgId = authz.organizationId;
  const [{ data: pipelines, error: pipErr }, { data: stages, error: stErr }] =
    await Promise.all([
      authz.supabase
        .from("crm_pipelines")
        .select("id, name, is_default, position")
        .eq("organization_id", orgId)
        .eq("is_archived", false)
        .order("is_default", { ascending: false })
        .order("position", { ascending: true }),
      authz.supabase
        .from("crm_stages")
        .select("id, pipeline_id, name, position, is_won, is_lost")
        .eq("organization_id", orgId)
        .eq("is_archived", false)
        .order("position", { ascending: true }),
    ]);

  if (pipErr) return fail("internal_error", pipErr.message, 500, { requestId });
  if (stErr) return fail("internal_error", stErr.message, 500, { requestId });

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

  return ok(
    {
      pipelines: (pipelines ?? []).map((p) => ({
        id: p.id as string,
        name: p.name as string,
        is_default: Boolean(p.is_default),
        stages: stagesPorPipeline.get(p.id as string) ?? [],
      })),
    },
    { requestId },
  );
}
