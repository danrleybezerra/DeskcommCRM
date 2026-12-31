"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Copy, FileText, Plus } from "@/lib/ui/icons";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  REGRAS_ABNT_PADRAO,
  nomeParaTipo,
  type ChecklistItemTemplate,
} from "@/lib/fire-equipments/abnt-defaults";
import type { EquipamentoItem, RegraAbnt } from "./EquipamentoFormDialog";

interface RespostaItem {
  item_id: string;
  grupo: string;
  titulo: string;
  obrigatorio: boolean;
  status: "ok" | "nao_conforme" | "na";
  observacao: string;
}

export function InspecaoDialog({
  open,
  onOpenChange,
  equipamento,
  regras,
  onConcluido,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  equipamento: EquipamentoItem | null;
  regras: RegraAbnt[];
  onConcluido: () => void;
}) {
  const [tipoServico, setTipoServico] = useState<
    "inspecao" | "recarga" | "teste_hidrostatico" | "manutencao"
  >("inspecao");
  const [realizadoEm, setRealizadoEm] = useState(() => new Date().toISOString().slice(0, 10));
  const [tecnicoNome, setTecnicoNome] = useState("");
  const [certificado, setCertificado] = useState("");
  const [resultado, setResultado] = useState<"aprovado" | "reprovado" | "pendente_adequacao">(
    "aprovado",
  );
  const [observacoes, setObservacoes] = useState("");
  const [itens, setItens] = useState<RespostaItem[]>([]);
  const [arquivosPorItem, setArquivosPorItem] = useState<Record<string, File[]>>({});
  const [salvando, setSalvando] = useState(false);
  const [inspecaoSalva, setInspecaoSalva] = useState<{
    id: string;
    signature_token: string;
  } | null>(null);

  useEffect(() => {
    if (!open || !equipamento) return;
    const regra =
      regras.find((r) => r.tipo === equipamento.tipo) ??
      REGRAS_ABNT_PADRAO.find((r) => r.tipo === equipamento.tipo) ??
      REGRAS_ABNT_PADRAO[REGRAS_ABNT_PADRAO.length - 1]!;
    const template: ChecklistItemTemplate[] = regra.checklist_template ?? [];
    setItens(
      template.map((t) => ({
        item_id: t.id,
        grupo: t.grupo,
        titulo: t.titulo,
        obrigatorio: t.obrigatorio,
        status: t.obrigatorio ? "ok" : "na",
        observacao: "",
      })),
    );
    setArquivosPorItem({});
    setInspecaoSalva(null);
    setTipoServico("inspecao");
    setRealizadoEm(new Date().toISOString().slice(0, 10));
    setResultado("aprovado");
    setObservacoes("");
    setCertificado("");
  }, [open, equipamento, regras]);

  if (!equipamento) return null;

  // Agrupa os itens por seção mantendo a ordem original
  const gruposMap = new Map<string, RespostaItem[]>();
  for (const item of itens) {
    const arr = gruposMap.get(item.grupo) ?? [];
    arr.push(item);
    gruposMap.set(item.grupo, arr);
  }

  function atualizarItem(itemId: string, patch: Partial<RespostaItem>) {
    setItens((prev) => prev.map((it) => (it.item_id === itemId ? { ...it, ...patch } : it)));
  }

  function adicionarFoto(chave: string, files: FileList | null) {
    if (!files || files.length === 0) return;
    const novos = Array.from(files);
    setArquivosPorItem((prev) => ({
      ...prev,
      [chave]: [...(prev[chave] ?? []), ...novos],
    }));
  }

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    if (!equipamento) return;
    setSalvando(true);
    try {
      const res = await fetch(`/api/v1/fire-equipments/${equipamento.id}/inspecoes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tipo_servico: tipoServico,
          realizado_em: realizadoEm,
          tecnico_nome: tecnicoNome.trim() || null,
          certificado_numero: certificado.trim() || null,
          resultado,
          observacoes: observacoes.trim() || null,
          checklist_respostas: itens.map((it) => ({
            item_id: it.item_id,
            grupo: it.grupo,
            titulo: it.titulo,
            status: it.status,
            observacao: it.observacao.trim() || null,
          })),
          recalcular_datas: true,
        }),
      });

      const json = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(json?.error?.message || "Erro ao registrar inspeção.");
        return;
      }

      const criada = json?.data as { id: string; signature_token: string };

      // Upload de imagens anexadas (por item ou geral)
      const uploads: Array<Promise<unknown>> = [];
      for (const [chave, files] of Object.entries(arquivosPorItem)) {
        for (const file of files) {
          const fd = new FormData();
          fd.append("file", file);
          if (chave !== "__geral__") fd.append("checklist_item_id", chave);
          uploads.push(
            fetch(`/api/v1/fire-equipments/inspecoes/${criada.id}/anexos`, {
              method: "POST",
              body: fd,
            }),
          );
        }
      }
      if (uploads.length > 0) await Promise.allSettled(uploads);

      toast.success("Inspeção registrada e próximas datas ABNT recalculadas!");
      setInspecaoSalva(criada);
      onConcluido();
    } finally {
      setSalvando(false);
    }
  }

  const linkAssinatura =
    inspecaoSalva && typeof window !== "undefined"
      ? `${window.location.origin}/inspecao/${inspecaoSalva.signature_token}`
      : "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {inspecaoSalva
              ? "Inspeção registrada"
              : `Inspeção / Manutenção — ${nomeParaTipo(equipamento.tipo)}`}
          </DialogTitle>
        </DialogHeader>

        {inspecaoSalva ? (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Envie o link abaixo pelo WhatsApp para o cliente visualizar o checklist, fotos e assinar digitalmente:
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input readOnly value={linkAssinatura} />
              <Button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(linkAssinatura);
                  toast.success("Link copiado!");
                }}
              >
                <Copy className="mr-1.5 h-4 w-4" />
                Copiar link
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  window.open(
                    `/app/equipamentos/inspecoes/${inspecaoSalva.id}/imprimir`,
                    "_blank",
                  )
                }
              >
                <FileText className="mr-1.5 h-4 w-4" />
                Imprimir Folha A4 Timbrada
              </Button>
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                Fechar
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={(e) => void salvar(e)} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <Label>Tipo de serviço</Label>
                <select
                  value={tipoServico}
                  onChange={(e) => setTipoServico(e.target.value as typeof tipoServico)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="inspecao">Inspeção periódica</option>
                  <option value="recarga">Recarga (Nível 2)</option>
                  <option value="teste_hidrostatico">Teste Hidrostático (Nível 3)</option>
                  <option value="manutencao">Manutenção corretiva/preventiva</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label>Data de realização</Label>
                <Input
                  type="date"
                  value={realizadoEm}
                  onChange={(e) => setRealizadoEm(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>Resultado</Label>
                <select
                  value={resultado}
                  onChange={(e) => setResultado(e.target.value as typeof resultado)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="aprovado">Aprovado</option>
                  <option value="pendente_adequacao">Pendente de adequação</option>
                  <option value="reprovado">Reprovado</option>
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Técnico responsável</Label>
                <Input
                  value={tecnicoNome}
                  onChange={(e) => setTecnicoNome(e.target.value)}
                  placeholder="Nome do técnico"
                />
              </div>
              <div className="space-y-1">
                <Label>Nº Certificado / OS</Label>
                <Input
                  value={certificado}
                  onChange={(e) => setCertificado(e.target.value)}
                  placeholder="Opcional"
                />
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-semibold">
                  Checklist ABNT ({equipamento.norma_abnt || "Norma aplicável"})
                </Label>
              </div>
              {[...gruposMap.entries()].map(([grupo, lista]) => (
                <div key={grupo} className="space-y-2 rounded-md border p-3">
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {grupo}
                  </h4>
                  <div className="space-y-2.5">
                    {lista.map((it) => {
                      const fotosItem = arquivosPorItem[it.item_id] ?? [];
                      return (
                        <div
                          key={it.item_id}
                          className="space-y-1.5 border-b border-border/60 pb-2 last:border-b-0 last:pb-0"
                        >
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                            <span className="text-sm">
                              {it.titulo}
                              {!it.obrigatorio ? (
                                <span className="ml-1.5 text-xs text-muted-foreground">
                                  (opcional)
                                </span>
                              ) : null}
                            </span>
                            <div className="flex shrink-0 gap-1">
                              {(["ok", "nao_conforme", "na"] as const).map((st) => (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() => atualizarItem(it.item_id, { status: st })}
                                  className={`rounded px-2.5 py-1 text-xs font-medium border transition-colors ${
                                    it.status === st
                                      ? st === "ok"
                                        ? "border-emerald-600 bg-emerald-600 text-white"
                                        : st === "nao_conforme"
                                          ? "border-destructive bg-destructive text-destructive-foreground"
                                          : "border-slate-600 bg-slate-600 text-white"
                                      : "border-border bg-background text-muted-foreground hover:bg-muted"
                                  }`}
                                >
                                  {st === "ok" ? "Conforme" : st === "nao_conforme" ? "Não conf." : "N/A"}
                                </button>
                              ))}
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <Input
                              value={it.observacao}
                              onChange={(e) =>
                                atualizarItem(it.item_id, { observacao: e.target.value })
                              }
                              placeholder="Observação do item (opcional)"
                              className="h-8 flex-1 text-xs"
                            />
                            <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-input px-2 py-1 text-xs hover:bg-muted">
                              <Plus className="h-3 w-3" />
                              <span>Foto{fotosItem.length > 0 ? ` (${fotosItem.length})` : ""}</span>
                              <input
                                type="file"
                                accept="image/*"
                                multiple
                                className="hidden"
                                onChange={(e) => adicionarFoto(it.item_id, e.target.files)}
                              />
                            </label>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2 rounded-md border p-3">
              <Label>Fotos gerais do equipamento (opcional)</Label>
              <Input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => adicionarFoto("__geral__", e.target.files)}
              />
              {(arquivosPorItem.__geral__?.length ?? 0) > 0 ? (
                <p className="text-xs text-muted-foreground">
                  {arquivosPorItem.__geral__?.length} foto(s) geral(is) selecionada(s)
                </p>
              ) : null}
            </div>

            <div className="space-y-1">
              <Label>Observações gerais</Label>
              <Input
                value={observacoes}
                onChange={(e) => setObservacoes(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={salvando}>
                {salvando ? "Salvando..." : "Salvar inspeção"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
