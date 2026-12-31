import { notFound } from "next/navigation";
import { requireAuth, resolveActiveOrg } from "@/lib/auth/server";
import { nomeParaTipo } from "@/lib/fire-equipments/abnt-defaults";
import { getInspectionForPrintOrPublic } from "@/lib/fire-equipments/handler";
import { BotaoImprimir } from "./_botao-imprimir";

export const dynamic = "force-dynamic";

export default async function ImprimirInspecaoA4Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireAuth();
  const org = await resolveActiveOrg(user);
  const { id } = await params;

  const data = await getInspectionForPrintOrPublic(id, "id", org?.orgId);
  if (!data) notFound();

  const { inspection: ins, attachments, signature_url, tenant } = data;
  const eq = ins.fire_equipments as Record<string, unknown> | null;
  const company = (eq?.companies as Record<string, unknown> | null) ?? null;
  const contact = (eq?.contacts as Record<string, unknown> | null) ?? null;
  const checklist = (ins.checklist_respostas ?? []) as Array<{
    item_id: string;
    grupo?: string;
    titulo: string;
    status: "ok" | "nao_conforme" | "na";
    observacao?: string | null;
  }>;

  const grupos = new Map<string, typeof checklist>();
  for (const item of checklist) {
    const g = item.grupo || "Geral";
    const arr = grupos.get(g) ?? [];
    arr.push(item);
    grupos.set(g, arr);
  }

  return (
    <div className="min-h-screen bg-neutral-100 p-4 text-black print:bg-white print:p-0">
      <div className="mx-auto mb-4 flex max-w-[210mm] items-center justify-between print:hidden">
        <p className="text-sm text-neutral-600">
          Visualização de impressão — Folha A4 Timbrada
        </p>
        <BotaoImprimir />
      </div>

      {/* Folha A4 */}
      <div className="mx-auto w-full max-w-[210mm] bg-white p-8 shadow-sm print:max-w-none print:p-6 print:shadow-none">
        {/* Cabeçalho Timbrado do Tenant */}
        <header className="flex items-start justify-between border-b-2 border-neutral-800 pb-4">
          <div className="flex items-center gap-4">
            {tenant.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={tenant.logo_url}
                alt={tenant.nome}
                className="h-14 w-auto max-w-[140px] object-contain"
              />
            ) : null}
            <div>
              <h1 className="text-lg font-bold uppercase tracking-tight">{tenant.nome}</h1>
              {tenant.cnpj ? (
                <p className="text-xs text-neutral-600">CNPJ: {tenant.cnpj}</p>
              ) : null}
              {tenant.endereco ? (
                <p className="text-xs text-neutral-600">{tenant.endereco}</p>
              ) : null}
              {(tenant.telefone || tenant.email) ? (
                <p className="text-xs text-neutral-600">
                  {[tenant.telefone, tenant.email].filter(Boolean).join(" · ")}
                </p>
              ) : null}
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs font-semibold uppercase text-neutral-500">
              Relatório de Inspeção Técnica
            </p>
            <p className="text-sm font-bold">{(eq?.norma_abnt as string) || "ABNT"}</p>
            <p className="text-xs text-neutral-600">Data: {ins.realizado_em}</p>
            {ins.certificado_numero ? (
              <p className="text-xs text-neutral-600">OS / Cert.: {ins.certificado_numero}</p>
            ) : null}
          </div>
        </header>

        {/* Dados do Cliente e Equipamento */}
        <section className="mt-4 grid grid-cols-2 gap-4 rounded border border-neutral-300 p-3 text-xs">
          <div className="space-y-1">
            <h2 className="font-bold uppercase text-neutral-700">Cliente</h2>
            {company ? (
              <>
                <p className="font-semibold">
                  {(company.trade_name as string) || (company.legal_name as string)}
                </p>
                {company.cnpj ? <p>CNPJ: {String(company.cnpj)}</p> : null}
                {company.street ? (
                  <p>
                    {[company.street, company.number, company.district, company.city, company.state]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                ) : null}
              </>
            ) : null}
            {contact ? (
              <p>
                Contato:{" "}
                {String(contact.display_name || contact.name || contact.phone_number || "—")}
              </p>
            ) : null}
          </div>
          <div className="space-y-1">
            <h2 className="font-bold uppercase text-neutral-700">Equipamento</h2>
            <p>
              <strong>{nomeParaTipo(String(eq?.tipo || ""))}</strong>{" "}
              {eq?.subtipo ? `— ${String(eq.subtipo)}` : ""}
            </p>
            {eq?.capacidade ? <p>Especificação / Carga: {String(eq.capacidade)}</p> : null}
            {eq?.capacidade_extintora ? (
              <p>Capacidade Extintora: {String(eq.capacidade_extintora)}</p>
            ) : null}
            {eq?.localizacao ? <p>Localização: {String(eq.localizacao)}</p> : null}
            {eq?.numero_serie ? <p>Nº Série: {String(eq.numero_serie)}</p> : null}
            {eq?.numero_patrimonio ? (
              <p>Nº Patrimônio: {String(eq.numero_patrimonio)}</p>
            ) : null}
            {eq?.selo_inmetro ? <p>Selo INMETRO: {String(eq.selo_inmetro)}</p> : null}
            <p>
              Serviço: <strong className="uppercase">{ins.tipo_servico}</strong> · Resultado:{" "}
              <strong className="uppercase">{ins.resultado}</strong>
            </p>
          </div>
        </section>

        {/* Checklist Minucioso */}
        <section className="mt-5 space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wide text-neutral-800">
            Checklist de Verificação
          </h2>
          {[...grupos.entries()].map(([grupo, itens]) => (
            <table key={grupo} className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-neutral-100 text-left">
                  <th className="border border-neutral-300 px-2 py-1.5 font-semibold" colSpan={4}>
                    {grupo}
                  </th>
                </tr>
                <tr className="bg-neutral-50 text-[11px] text-neutral-600">
                  <th className="border border-neutral-300 px-2 py-1">Item verificado</th>
                  <th className="w-16 border border-neutral-300 px-1 py-1 text-center">Conf.</th>
                  <th className="w-16 border border-neutral-300 px-1 py-1 text-center">Não conf.</th>
                  <th className="w-14 border border-neutral-300 px-1 py-1 text-center">N/A</th>
                </tr>
              </thead>
              <tbody>
                {itens.map((it) => (
                  <tr key={it.item_id}>
                    <td className="border border-neutral-300 px-2 py-1">
                      <span>{it.titulo}</span>
                      {it.observacao ? (
                        <span className="block text-[10px] text-neutral-500">
                          Obs.: {it.observacao}
                        </span>
                      ) : null}
                    </td>
                    <td className="border border-neutral-300 px-1 py-1 text-center font-bold">
                      {it.status === "ok" ? "X" : ""}
                    </td>
                    <td className="border border-neutral-300 px-1 py-1 text-center font-bold">
                      {it.status === "nao_conforme" ? "X" : ""}
                    </td>
                    <td className="border border-neutral-300 px-1 py-1 text-center font-bold">
                      {it.status === "na" ? "X" : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
        </section>

        {ins.observacoes ? (
          <section className="mt-4 rounded border border-neutral-300 p-2.5 text-xs">
            <strong>Observações gerais:</strong> {ins.observacoes}
          </section>
        ) : null}

        {attachments.length > 0 ? (
          <section className="mt-5 space-y-2 break-inside-avoid">
            <h2 className="text-sm font-bold uppercase tracking-wide text-neutral-800">
              Registros Fotográficos
            </h2>
            <div className="grid grid-cols-3 gap-2">
              {attachments.map((att) =>
                att.url ? (
                  <div key={att.id} className="rounded border border-neutral-300 p-1">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={att.url}
                      alt={att.file_name}
                      className="h-28 w-full object-cover"
                    />
                    <p className="mt-1 truncate text-[10px] text-neutral-600">
                      {att.caption || att.file_name}
                    </p>
                  </div>
                ) : null,
              )}
            </div>
          </section>
        ) : null}

        {/* Assinaturas */}
        <footer className="mt-8 grid grid-cols-2 gap-8 break-inside-avoid pt-4 text-xs">
          <div className="text-center">
            <div className="h-16 border-b border-neutral-800" />
            <p className="mt-1 font-semibold">{ins.tecnico_nome || "Técnico Responsável"}</p>
            <p className="text-neutral-500">Responsável pela inspeção</p>
          </div>
          <div className="text-center">
            <div className="flex h-16 items-end justify-center border-b border-neutral-800 pb-1">
              {signature_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={signature_url}
                  alt="Assinatura do cliente"
                  className="max-h-14 object-contain"
                />
              ) : null}
            </div>
            <p className="mt-1 font-semibold">
              {ins.signer_name || "Assinatura do Cliente / Responsável"}
            </p>
            {ins.signed_at ? (
              <p className="text-[10px] text-neutral-500">
                Assinado digitalmente em {new Date(ins.signed_at).toLocaleString("pt-BR")}
                {ins.signer_document ? ` · Doc: ${ins.signer_document}` : ""}
              </p>
            ) : (
              <p className="text-neutral-500">Aceite e conferência do cliente</p>
            )}
          </div>
        </footer>
      </div>
    </div>
  );
}
