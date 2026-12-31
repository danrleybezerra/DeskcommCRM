import { type NextRequest } from "next/server";

import { handleRouteError, ok } from "@/lib/crm-b2b/route-helpers";
import { ensureOrgRulesHandler, patchRuleHandler } from "@/lib/fire-equipments/handler";
import { resolveFireAuth } from "@/lib/fire-equipments/route-auth";
import { requireSupportWrite } from "@/lib/impersonate/support";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest): Promise<Response> {
  const auth = await resolveFireAuth(req, "viewer", "mcp:read");
  if (!auth.ok) return auth.response;

  try {
    const rules = await ensureOrgRulesHandler(auth.supabase, auth.organizationId);
    return ok({ rules }, { requestId: auth.ctx.requestId });
  } catch (e) {
    return handleRouteError(e, auth.ctx.requestId);
  }
}

export async function PATCH(req: NextRequest): Promise<Response> {
  const supportDenied = await requireSupportWrite();
  if (supportDenied) return supportDenied;

  const auth = await resolveFireAuth(req, "admin", "mcp:write");
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const rule = await patchRuleHandler(auth.supabase, auth.ctx, body);
    return ok({ rule }, { requestId: auth.ctx.requestId });
  } catch (e) {
    return handleRouteError(e, auth.ctx.requestId);
  }
}
