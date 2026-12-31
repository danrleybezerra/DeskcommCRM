import { timingSafeEqual } from "node:crypto";
import { type NextRequest } from "next/server";

import { fail, ok } from "@/lib/api/wrappers";
import { env } from "@/lib/env";
import { generateOpportunitiesHandler } from "@/lib/fire-equipments/handler";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

function autorizado(req: NextRequest): boolean {
  const secret = env.INTERNAL_CRON_SECRET || env.INTERNAL_SECRET;
  const auth = req.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!secret || !token) return false;
  const a = Buffer.from(token);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function executar(req: NextRequest): Promise<Response> {
  if (!autorizado(req)) {
    return fail("unauthorized", "Unauthorized", 401);
  }

  const admin = createAdminClient();
  const { data: orgs } = await admin
    .from("fire_equipments")
    .select("organization_id")
    .eq("status", "ativo");

  const orgIds = [...new Set((orgs ?? []).map((o) => o.organization_id as string))];
  let totalLeads = 0;
  for (const orgId of orgIds) {
    const res = await generateOpportunitiesHandler(admin, orgId, null);
    totalLeads += res.created_leads;
  }

  return ok({ organizations_checked: orgIds.length, created_leads: totalLeads });
}

export async function GET(req: NextRequest): Promise<Response> {
  return executar(req);
}

export async function POST(req: NextRequest): Promise<Response> {
  return executar(req);
}
