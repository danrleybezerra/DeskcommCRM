import { type NextRequest } from "next/server";

import { handleRouteError, ok } from "@/lib/crm-b2b/route-helpers";
import { generateOpportunitiesHandler } from "@/lib/fire-equipments/handler";
import { resolveFireAuth } from "@/lib/fire-equipments/route-auth";
import { requireSupportWrite } from "@/lib/impersonate/support";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest): Promise<Response> {
  const supportDenied = await requireSupportWrite();
  if (supportDenied) return supportDenied;

  const auth = await resolveFireAuth(req, "agent", "mcp:write");
  if (!auth.ok) return auth.response;

  try {
    const data = await generateOpportunitiesHandler(
      auth.supabase,
      auth.organizationId,
      auth.actorUserId,
    );
    return ok(data, { requestId: auth.ctx.requestId });
  } catch (e) {
    return handleRouteError(e, auth.ctx.requestId);
  }
}
