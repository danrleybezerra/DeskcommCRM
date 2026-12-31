import { type NextRequest } from "next/server";

import { handleRouteError, ok } from "@/lib/crm-b2b/route-helpers";
import {
  generateOpportunitiesHandler,
  previewOpportunitiesHandler,
} from "@/lib/fire-equipments/handler";
import { resolveFireAuth } from "@/lib/fire-equipments/route-auth";
import { generateOpportunitiesSchema } from "@/lib/fire-equipments/schemas";
import { requireSupportWrite } from "@/lib/impersonate/support";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest): Promise<Response> {
  const auth = await resolveFireAuth(req, "agent", "mcp:read");
  if (!auth.ok) return auth.response;

  try {
    const data = await previewOpportunitiesHandler(
      auth.supabase,
      auth.organizationId,
    );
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
    const raw = await req.json().catch(() => ({}));
    const options = generateOpportunitiesSchema.parse(raw ?? {});
    const data = await generateOpportunitiesHandler(
      auth.supabase,
      auth.organizationId,
      auth.actorUserId,
      options,
    );
    return ok(data, { requestId: auth.ctx.requestId });
  } catch (e) {
    return handleRouteError(e, auth.ctx.requestId);
  }
}
