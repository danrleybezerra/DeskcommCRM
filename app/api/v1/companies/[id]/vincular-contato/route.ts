import { type NextRequest } from "next/server";
import { z } from "zod";

import { requireRole } from "@/lib/auth/require-role";
import { linkContactToCompanyHandler } from "@/lib/crm-b2b/people-handler";
import {
  ctxFromAuthz,
  handleRouteError,
  ok,
  requestIdOf,
  seModuloB2bDesligado,
} from "@/lib/crm-b2b/route-helpers";
import { requireSupportWrite } from "@/lib/impersonate/support";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

const bodySchema = z.object({
  contact_id: z.string().uuid(),
  job_title: z.string().trim().max(120).nullable().optional(),
  department: z.string().trim().max(120).nullable().optional(),
  is_decision_maker: z.boolean().optional(),
  is_primary: z.boolean().optional(),
  notes: z.string().trim().max(500).nullable().optional(),
});

/** POST /api/v1/companies/:id/vincular-contato — vincula um contato existente à empresa (N:N). */
export async function POST(req: NextRequest, { params }: Ctx): Promise<Response> {
  const requestId = requestIdOf(req);
  const desligado = await seModuloB2bDesligado(requestId);
  if (desligado) return desligado;
  const supportDenied = await requireSupportWrite();
  if (supportDenied) return supportDenied;
  const authz = await requireRole("agent", { requestId, resource: "company_people" });
  if (!authz.ok) return authz.response;
  const { id } = await params;

  try {
    const body = bodySchema.parse(await req.json());
    const supabase = await createClient();
    const data = await linkContactToCompanyHandler(
      supabase,
      ctxFromAuthz(authz, requestId),
      authz.user.id,
      body.contact_id,
      {
        company_id: id,
        job_title: body.job_title,
        department: body.department,
        is_decision_maker: body.is_decision_maker,
        is_primary: body.is_primary,
        notes: body.notes,
      },
    );
    return ok(data, { requestId, status: 201 });
  } catch (e) {
    return handleRouteError(e, requestId);
  }
}
