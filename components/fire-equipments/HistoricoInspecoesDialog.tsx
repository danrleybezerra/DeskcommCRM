"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Copy, FileText } from "@/lib/ui/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { nomeParaTipo } from "@/lib/fire-equipments/abnt-defaults";
import type { EquipamentoItem } from "./EquipamentoFormDialog";

interface InspectionAttachment {
  id: string;
  file_name: string;
  checklist_item_id?: string | null;
  caption?: string | null;
  url: string | null;
}

interface InspectionRow {
  id: string;
  tipo_servico: string;
  realizado_em: string;
  tecnico_nome?: string | null;
  certificado_numero?: string | null;
  resultado: string;
  observacoes?: string | null;
  signature_token: string;
  signed_at?: string | null;
  signer_name?: string | null;
  checklist_respostas?: Array<{
    item_id: string;
    grupo?: string;
    titulo: string;
    status: "ok" | "nao_conforme" | "na";
    observacao?: string | null;
  }>;
  attachments?: InspectionAttachment[];
}

export function HistoricoInspecoesDialog({
  open,
  onOpenChange,
  equipamento,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  equipamento: EquipamentoItem | null;
}) {
  const [lista, setLista] = useState<InspectionRow[]>([]);
  const [carregando, setCarregando] = useState(false);

  const load = useCallback(async () => {
    if (!equipamento) return;
    setCarregando(true);
    try {
      const res = await fetch(`/api/v1/fire-equipments/${equipamento.id}/inspecoes`);
      const json = await res.json().catch(() => null);
      if (res.ok) setLista(json?.data?.inspections ?? []);
    } finally {
      setCarregando(false);
    }
  }, [equipamento]);

  useEffect(() => {
    if (open && equipamento) void load();
  }, [open, equipamento, load]);

  if (!equipamento) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            Histórico de inspeções — {nomeParaTipo(equipamento.tipo)}{" "}
            {equipamento.subtipo ? `(${equipamento.subtipo})` : ""}
          </DialogTitle>
        </DialogHeader>

        {carregando ? (
          <p className="text-sm text-muted-foreground">Carregando histórico...</p>
        ) : lista.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nenhuma inspeção ou manutenção registrada ainda.
          </p>
        ) : (
          <div className="space-y-4">
            {lista.map((ins) => {
              const link =
                typeof window !== "undefined"
                  ? `${window.location.origin}/inspecao/${ins.signature_token}`
                  : "";
              const naoConformes = (ins.checklist_respostas ?? []).filter(
                (r) => r.status === "nao_conforme",
              ).length;
              return (
                <div key={ins.id} className="space-y-3 rounded-md border p-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold uppercase">{ins.tipo_servico}</span>
                      <span className="text-muted-foreground">{ins.realizado_em}</span>
                      <Badge
                        variant={
                          ins.resultado === "aprovado"
                            ? "secondary"
                            : ins.resultado === "reprovado"
                              ? "destructive"
                              : "outline"
                        }
                      >
                        {ins.resultado}
                      </Badge>
                      {ins.signed_at ? (
                        <Badge variant="secondary">Assinado por {ins.signer_name}</Badge>
                      ) : (
                        <Badge variant="outline">Aguardando assinatura</Badge>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          void navigator.clipboard.writeText(link);
                          toast.success("Link de assinatura copiado!");
                        }}
                      >
                        <Copy className="mr-1 h-3.5 w-3.5" />
                        Link WhatsApp
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          window.open(
                            `/app/equipamentos/inspecoes/${ins.id}/imprimir`,
                            "_blank",
                          )
                        }
                      >
                        <FileText className="mr-1 h-3.5 w-3.5" />
                        Imprimir A4
                      </Button>
                    </div>
                  </div>

                  <div className="text-xs text-muted-foreground">
                    {ins.tecnico_nome ? <span>Técnico: {ins.tecnico_nome} · </span> : null}
                    {ins.certificado_numero ? <span>OS/Cert.: {ins.certificado_numero} · </span> : null}
                    <span>
                      Checklist: {(ins.checklist_respostas ?? []).length} itens ({naoConformes} não
                      conforme)
                    </span>
                  </div>

                  {ins.observacoes ? (
                    <p className="text-xs text-muted-foreground">Obs.: {ins.observacoes}</p>
                  ) : null}

                  {(ins.attachments?.length ?? 0) > 0 ? (
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {ins.attachments!.map((att) =>
                        att.url ? (
                          <a
                            key={att.id}
                            href={att.url}
                            target="_blank"
                            rel="noreferrer"
                            className="overflow-hidden rounded border bg-muted/30"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={att.url}
                              alt={att.file_name}
                              className="h-24 w-full object-cover"
                            />
                          </a>
                        ) : null,
                      )}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
