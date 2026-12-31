import { type NextRequest } from "next/server";

import { fail, ok } from "@/lib/api/wrappers";
import { handleRouteError } from "@/lib/crm-b2b/route-helpers";
import {
  getInspectionForPrintOrPublic,
  signPublicInspectionHandler,
} from "@/lib/fire-equipments/handler";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ token: string }> };

export async function GET(_req: NextRequest, { params }: Ctx): Promise<Response> {
  const { token } = await params;
  const data = await getInspectionForPrintOrPublic(token, "token");
  if (!data) return fail("not_found", "Inspeção não encontrada.", 404);
  return ok(data);
}

export async function POST(req: NextRequest, { params }: Ctx): Promise<Response> {
  const { token } = await params;
  try {
    const body = await req.json();
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      null;
    const updated = await signPublicInspectionHandler(token, body, ip);
    return ok({ inspection: updated });
  } catch (e) {
    return handleRouteError(e, "public-signature");
  }
}
