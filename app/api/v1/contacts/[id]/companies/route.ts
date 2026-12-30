import { type NextRequest } from "next/server";
import { z } from "zod";

import { requireRole } from "@/lib/auth/require-role";
import {
  linkContactToCompanyHandler,
  unlinkContactFromCompanyHandler,
} from "@/lib/crm-b2b/people-handler";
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

const postSchema = z.object({
  company_id: z.string().uuid(),
  job_title: z.string().trim().max(120).nullable().optional(),
  department: z.string().trim().max(120).nullable().optional(),
  is_decision_maker: z.boolean().optional(),
  is_primary: z.boolean().optional(),
  notes: z.string().trim().max(500).nullable().optional(),
});

const deleteQuerySchema = z.object({
  link_id: z.string().uuid(),
});

/** POST /api/v1/contacts/:id/companies — vincula o contato diretamente a uma empresa (N:N). */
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
    const body = postSchema.parse(await req.json());
    const supabase = await createClient();
    const data = await linkContactToCompanyHandler(
      supabase,
      ctxFromAuthz(authz, requestId),
      authz.user.id,
      id,
      body,
    );
    return ok(data, { requestId, status: 201 });
  } catch (e) {
    return handleRouteError(e, requestId);
  }
}

/** DELETE /api/v1/contacts/:id/companies?link_id=... — remove o vínculo do contato com uma empresa. */
export async function DELETE(req: NextRequest, { params }: Ctx): Promise<Response> {
  const requestId = requestIdOf(req);
  const desligado = await seModuloB2bDesligado(requestId);
  if (desligado) return desligado;
  const supportDenied = await requireSupportWrite();
  if (supportDenied) return supportDenied;
  const authz = await requireRole("agent", { requestId, resource: "company_people" });
  if (!authz.ok) return authz.response;
  const { id } = await params;

  try {
    const url = new URL(req.url);
    const parsed = deleteQuerySchema.parse({
      link_id: url.searchParams.get("link_id"),
    });
    const supabase = await createClient();
    const data = await unlinkContactFromCompanyHandler(
      supabase,
      ctxFromAuthz(authz, requestId),
      authz.user.id,
      id,
      parsed.link_id,
    );
    return ok(data, { requestId });
  } catch (e) {
    return handleRouteError(e, requestId);
  }
}
