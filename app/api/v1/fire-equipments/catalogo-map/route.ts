import { type NextRequest } from "next/server";

import { handleRouteError, ok } from "@/lib/crm-b2b/route-helpers";
import {
  deleteCatalogMapHandler,
  listCatalogMapHandler,
  upsertCatalogMapHandler,
} from "@/lib/fire-equipments/handler";
import { resolveFireAuth } from "@/lib/fire-equipments/route-auth";
import { requireSupportWrite } from "@/lib/impersonate/support";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest): Promise<Response> {
  const auth = await resolveFireAuth(req, "viewer", "mcp:read");
  if (!auth.ok) return auth.response;

  try {
    const data = await listCatalogMapHandler(auth.supabase, auth.ctx);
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
    const row = await upsertCatalogMapHandler(auth.supabase, auth.ctx, body);
    return ok(row, { status: 201, requestId: auth.ctx.requestId });
  } catch (e) {
    return handleRouteError(e, auth.ctx.requestId);
  }
}

export async function DELETE(req: NextRequest): Promise<Response> {
  const supportDenied = await requireSupportWrite();
  if (supportDenied) return supportDenied;

  const auth = await resolveFireAuth(req, "agent", "mcp:write");
  if (!auth.ok) return auth.response;

  try {
    const id = req.nextUrl.searchParams.get("id") ?? "";
    const data = await deleteCatalogMapHandler(auth.supabase, auth.ctx, id);
    return ok(data, { requestId: auth.ctx.requestId });
  } catch (e) {
    return handleRouteError(e, auth.ctx.requestId);
  }
}
