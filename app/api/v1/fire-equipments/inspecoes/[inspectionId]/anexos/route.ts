import { type NextRequest } from "next/server";

import { fail } from "@/lib/api/wrappers";
import { handleRouteError, ok } from "@/lib/crm-b2b/route-helpers";
import { attachInspectionImageHandler } from "@/lib/fire-equipments/handler";
import { resolveFireAuth } from "@/lib/fire-equipments/route-auth";
import { requireSupportWrite } from "@/lib/impersonate/support";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ inspectionId: string }> };

const MAX_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

/**
 * POST /api/v1/fire-equipments/inspecoes/:inspectionId/anexos
 * Aceita `multipart/form-data` (`file`, `checklist_item_id?`, `caption?`)
 * ou JSON `{ file_name, mime_type, base64, checklist_item_id?, caption? }`.
 */
export async function POST(req: NextRequest, { params }: Ctx): Promise<Response> {
  const supportDenied = await requireSupportWrite();
  if (supportDenied) return supportDenied;

  const auth = await resolveFireAuth(req, "agent", "mcp:write");
  if (!auth.ok) return auth.response;
  const { inspectionId } = await params;

  try {
    const ct = req.headers.get("content-type") ?? "";
    let buffer: Buffer;
    let fileName = "foto.jpg";
    let mimeType = "image/jpeg";
    let checklistItemId: string | null = null;
    let caption: string | null = null;

    if (ct.includes("multipart/form-data")) {
      const form = await req.formData();
      const file = form.get("file");
      if (!(file instanceof File)) {
        return fail("validation_failed", "Envie o arquivo no campo 'file'.", 422, {
          requestId: auth.ctx.requestId,
        });
      }
      if (file.size > MAX_SIZE_BYTES) {
        return fail("validation_failed", "Imagem excede o limite de 10 MB.", 422, {
          requestId: auth.ctx.requestId,
        });
      }
      buffer = Buffer.from(await file.arrayBuffer());
      fileName = file.name || "foto.jpg";
      mimeType = file.type || "image/jpeg";
      const itemVal = form.get("checklist_item_id");
      const capVal = form.get("caption");
      checklistItemId = typeof itemVal === "string" && itemVal.trim() ? itemVal.trim() : null;
      caption = typeof capVal === "string" && capVal.trim() ? capVal.trim() : null;
    } else {
      const json = (await req.json()) as {
        file_name?: string;
        mime_type?: string;
        base64?: string;
        checklist_item_id?: string | null;
        caption?: string | null;
      };
      if (!json?.base64 || typeof json.base64 !== "string") {
        return fail("validation_failed", "Campo 'base64' é obrigatório.", 422, {
          requestId: auth.ctx.requestId,
        });
      }
      const clean = json.base64.replace(/^data:[^;]+;base64,/, "");
      buffer = Buffer.from(clean, "base64");
      if (buffer.byteLength > MAX_SIZE_BYTES) {
        return fail("validation_failed", "Imagem excede o limite de 10 MB.", 422, {
          requestId: auth.ctx.requestId,
        });
      }
      fileName = json.file_name || "foto.jpg";
      mimeType = json.mime_type || "image/jpeg";
      checklistItemId = json.checklist_item_id || null;
      caption = json.caption || null;
    }

    const data = await attachInspectionImageHandler(
      auth.supabase,
      auth.ctx,
      auth.actorUserId,
      inspectionId,
      {
        buffer,
        fileName,
        mimeType,
        checklistItemId,
        caption,
      },
    );
    return ok(data, { requestId: auth.ctx.requestId, status: 201 });
  } catch (e) {
    return handleRouteError(e, auth.ctx.requestId);
  }
}
