import { type NextRequest } from "next/server";

import { handleRouteError, ok } from "@/lib/crm-b2b/route-helpers";
import { createEquipmentsHandler, listEquipmentsHandler } from "@/lib/fire-equipments/handler";
import { resolveFireAuth } from "@/lib/fire-equipments/route-auth";
import { requireSupportWrite } from "@/lib/impersonate/support";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest): Promise<Response> {
  const auth = await resolveFireAuth(req, "viewer", "mcp:read");
  if (!auth.ok) return auth.response;

  try {
    const sp = req.nextUrl.searchParams;
    const data = await listEquipmentsHandler(auth.supabase, auth.ctx, {
      company_id: sp.get("company_id") ?? undefined,
      contact_id: sp.get("contact_id") ?? undefined,
      tipo: sp.get("tipo") ?? undefined,
      status_vencimento: sp.get("status_vencimento") ?? undefined,
      search: sp.get("search") ?? undefined,
    });
    return ok(data, { requestId: auth.ctx.requestId });
  } catch (e) {
    return handleRouteError(e, auth.ctx.requestId);
  }
}

export async function POST(req: NextRequest): Promise<Response> {
  const supportDenied = await requireSupportWrite();
  if (supportDenied) return supportDenied;

  const auth = await resolveFireAuth(req, "agent", "mcp:write");
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const data = await createEquipmentsHandler(
      auth.supabase,
      auth.ctx,
      auth.actorUserId,
      body,
    );
    return ok(data, { requestId: auth.ctx.requestId, status: 201 });
  } catch (e) {
    return handleRouteError(e, auth.ctx.requestId);
  }
}
