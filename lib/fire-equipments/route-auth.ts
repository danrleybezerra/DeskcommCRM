import type { NextRequest } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";

import { resolveAuthDual } from "@/lib/api/auth-dual";
import type { HandlerCtx } from "@/lib/api/handlers/types";
import { autorDe, ctxDeToken } from "@/lib/api/token-operacao";
import { requireRole } from "@/lib/auth/require-role";
import { ctxFromAuthz, requestIdOf } from "@/lib/crm-b2b/route-helpers";
import { extractBearer } from "@/lib/mcp/auth";
import { createClient } from "@/lib/supabase/server";

export type FireAuthResult =
  | {
      ok: true;
      supabase: SupabaseClient;
      ctx: HandlerCtx;
      actorUserId: string | null;
      organizationId: string;
    }
  | { ok: false; response: Response };

export async function resolveFireAuth(
  req: NextRequest,
  role: "viewer" | "agent" | "admin",
  scope: "mcp:read" | "mcp:write",
): Promise<FireAuthResult> {
  const requestId = requestIdOf(req);
  if (extractBearer(req.headers.get("authorization"))) {
    const authz = await resolveAuthDual(req, {
      requestId,
      resource: "contacts",
      role,
      scope,
    });
    if (!authz.ok) return { ok: false, response: authz.response };
    return {
      ok: true,
      supabase: authz.supabase,
      ctx: ctxDeToken(authz, requestId),
      actorUserId: autorDe(authz),
      organizationId: authz.organizationId,
    };
  }

  const authz = await requireRole(role, { requestId, resource: "contacts" });
  if (!authz.ok) return { ok: false, response: authz.response };
  const supabase = await createClient();
  return {
    ok: true,
    supabase,
    ctx: ctxFromAuthz(authz, requestId),
    actorUserId: authz.user.id,
    organizationId: authz.org.orgId,
  };
}
