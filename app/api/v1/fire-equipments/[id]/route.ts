import { type NextRequest } from "next/server";

import { handleRouteError, ok } from "@/lib/crm-b2b/route-helpers";
import {
  deleteEquipmentHandler,
  getEquipmentHandler,
  patchEquipmentHandler,
} from "@/lib/fire-equipments/handler";
import { resolveFireAuth } from "@/lib/fire-equipments/route-auth";
import { requireSupportWrite } from "@/lib/impersonate/support";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Ctx): Promise<Response> {
  const auth = await resolveFireAuth(req, "viewer", "mcp:read");
  if (!auth.ok) return auth.response;
  const { id } = await params;

  try {
    const data = await getEquipmentHandler(auth.supabase, auth.ctx, id);
    return ok(data, { requestId: auth.ctx.requestId });
  } catch (e) {
    return handleRouteError(e, auth.ctx.requestId);
  }
}

export async function PATCH(req: NextRequest, { params }: Ctx): Promise<Response> {
  const supportDenied = await requireSupportWrite();
  if (supportDenied) return supportDenied;

  const auth = await resolveFireAuth(req, "agent", "mcp:write");
  if (!auth.ok) return auth.response;
  const { id } = await params;

  try {
    const body = await req.json();
    const data = await patchEquipmentHandler(auth.supabase, auth.ctx, id, body);
    return ok(data, { requestId: auth.ctx.requestId });
  } catch (e) {
    return handleRouteError(e, auth.ctx.requestId);
  }
}

export async function DELETE(req: NextRequest, { params }: Ctx): Promise<Response> {
  const supportDenied = await requireSupportWrite();
  if (supportDenied) return supportDenied;

  const auth = await resolveFireAuth(req, "agent", "mcp:write");
  if (!auth.ok) return auth.response;
  const { id } = await params;

  try {
    const data = await deleteEquipmentHandler(auth.supabase, auth.ctx, id);
    return ok(data, { requestId: auth.ctx.requestId });
  } catch (e) {
    return handleRouteError(e, auth.ctx.requestId);
  }
}
