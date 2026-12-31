"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

interface StageOption {
  id: string;
  name: string;
  position: number;
  is_won: boolean;
  is_lost: boolean;
}

interface PipelineOption {
  id: string;
  name: string;
  is_default: boolean;
  stages: StageOption[];
}

interface AssignableMember {
  user_id: string;
  role: string;
  full_name: string | null;
}

interface PendingEquipment {
  id: string;
  tipo: string;
  tipo_nome: string;
  subtipo: string | null;
  capacidade: string | null;
  capacidade_extintora: string | null;
  localizacao: string | null;
  status_vencimento: string;
  proximo_vencimento: string | null;
  servicos_pendentes: string[];
}

interface PendingOpportunity {
  key: string;
  company_id: string | null;
  contact_id: string | null;
  cliente_nome: string;
  already_generated_in_cycle: boolean;
  existing_lead_id: string | null;
  equipments: PendingEquipment[];
}

export function GerarOportunidadesDialog({
  open,
  onOpenChange,
  onConcluido,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onConcluido: () => void;
}) {
  const [carregando, setCarregando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const [janelaRef, setJanelaRef] = useState("");
  const [pipelines, setPipelines] = useState<PipelineOption[]>([]);
  const [members, setMembers] = useState<AssignableMember[]>([]);
  const [oportunidades, setOportunidades] = useState<PendingOpportunity[]>([]);

  const [pipelineId, setPipelineId] = useState("");
  const [stageId, setStageId] = useState("");
  const [ownerUserId, setOwnerUserId] = useState("");
  const [selectedEqIds, setSelectedEqIds] = useState<Set<string>>(new Set());
  const [forceDuplicate, setForceDuplicate] = useState(false);

  const pipelineAtual = useMemo(
    () => pipelines.find((p) => p.id === pipelineId) ?? pipelines[0] ?? null,
    [pipelines, pipelineId],
  );

  const stagesDisponiveis = useMemo(
    () => pipelineAtual?.stages ?? [],
    [pipelineAtual],
  );

  const primeiraStageAberta = useCallback((stages: StageOption[]): string => {
    const aberta = stages.find((s) => !s.is_won && !s.is_lost) ?? stages[0];
    return aberta?.id ?? "";
  }, []);

  const load = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const [resPreview, resTeam] = await Promise.all([
        fetch("/api/v1/fire-equipments/gerar-oportunidades"),
        fetch("/api/v1/team/assignable"),
      ]);
      const jsonPrev = await resPreview.json().catch(() => null);
      if (!resPreview.ok) {
        setErro(jsonPrev?.error?.message || "Erro ao carregar oportunidades pendentes.");
        return;
      }

      const pips = (jsonPrev?.data?.pipelines ?? []) as PipelineOption[];
      const ops = (jsonPrev?.data?.oportunidades ?? []) as PendingOpportunity[];
      setJanelaRef(String(jsonPrev?.data?.janela_referencia ?? ""));
      setPipelines(pips);
      setOportunidades(ops);

      const pipPadrao = pips.find((p) => p.is_default) ?? pips[0];
      setPipelineId(pipPadrao?.id ?? "");
      setStageId(pipPadrao ? primeiraStageAberta(pipPadrao.stages) : "");

      // Por padrão seleciona todos os equipamentos pendentes de clientes ainda não gerados neste ciclo
      const iniciais = new Set<string>();
      for (const op of ops) {
        if (!op.already_generated_in_cycle) {
          for (const eq of op.equipments) iniciais.add(eq.id);
        }
      }
      setSelectedEqIds(iniciais);
      setForceDuplicate(false);
      setOwnerUserId("");

      if (resTeam.ok) {
        const jsonTeam = await resTeam.json().catch(() => null);
        const rows = Array.isArray(jsonTeam?.data)
          ? (jsonTeam.data as AssignableMember[])
          : [];
        setMembers(rows);
      }
    } finally {
      setCarregando(false);
    }
  }, [primeiraStageAberta]);

  useEffect(() => {
    if (open) void load();
  }, [open, load]);

  function aoTrocarPipeline(novoPipelineId: string) {
    setPipelineId(novoPipelineId);
    const pip = pipelines.find((p) => p.id === novoPipelineId);
    setStageId(pip ? primeiraStageAberta(pip.stages) : "");
  }

  function alternarEquipamento(eqId: string) {
    setSelectedEqIds((prev) => {
      const next = new Set(prev);
      if (next.has(eqId)) next.delete(eqId);
      else next.add(eqId);
      return next;
    });
  }

  function alternarGrupo(op: PendingOpportunity) {
    const ids = op.equipments.map((e) => e.id);
    const todosMarcados = ids.every((id) => selectedEqIds.has(id));
    setSelectedEqIds((prev) => {
      const next = new Set(prev);
      for (const id of ids) {
        if (todosMarcados) next.delete(id);
        else next.add(id);
      }
      return next;
    });
  }

  function selecionarTodos(incluirJaGerados: boolean) {
    const next = new Set<string>();
    for (const op of oportunidades) {
      if (incluirJaGerados || !op.already_generated_in_cycle) {
        for (const eq of op.equipments) next.add(eq.id);
      }
    }
    setSelectedEqIds(next);
  }

  const totalClientesSelecionados = useMemo(() => {
    let count = 0;
    for (const op of oportunidades) {
      if (op.equipments.some((e) => selectedEqIds.has(e.id))) count += 1;
    }
    return count;
  }, [oportunidades, selectedEqIds]);

  const temJaGeradoSelecionado = useMemo(
    () =>
      oportunidades.some(
        (op) =>
          op.already_generated_in_cycle &&
          op.equipments.some((e) => selectedEqIds.has(e.id)),
      ),
    [oportunidades, selectedEqIds],
  );

  async function confirmarAlocacao() {
    setErro(null);
    if (!pipelineId || !stageId) {
      setErro("Selecione o funil e a fase de destino.");
      return;
    }
    if (selectedEqIds.size === 0) {
      setErro("Selecione pelo menos um equipamento / oportunidade para alocar.");
      return;
    }

    setEnviando(true);
    try {
      const res = await fetch("/api/v1/fire-equipments/gerar-oportunidades", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pipeline_id: pipelineId,
          stage_id: stageId,
          owner_user_id: ownerUserId || null,
          equipment_ids: Array.from(selectedEqIds),
          force_duplicate_cycle: forceDuplicate || temJaGeradoSelecionado,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setErro(json?.error?.message || "Erro ao alocar oportunidades no funil.");
        return;
      }

      const criadas = Number(json?.data?.created_leads ?? 0);
      const ignoradas = Number(json?.data?.skipped ?? 0);
      const errosApi = (json?.data?.errors ?? []) as string[];

      if (errosApi.length > 0 && criadas === 0) {
        setErro(errosApi[0] ?? "Falha ao criar oportunidades no funil.");
        return;
      }

      if (criadas > 0) {
        toast.success(
          `${criadas} oportunidade(s) alocada(s) no funil${
            ignoradas > 0 ? ` (${ignoradas} já existente(s) no ciclo)` : ""
          }!`,
        );
        onOpenChange(false);
        onConcluido();
      } else {
        setErro(
          ignoradas > 0
            ? "As oportunidades selecionadas já foram geradas neste ciclo. Marque a opção para gerar novamente, se desejar."
            : "Nenhuma oportunidade foi criada.",
        );
      }
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Alocar oportunidades no Funil</DialogTitle>
        </DialogHeader>

        {carregando ? (
          <p className="py-4 text-sm text-muted-foreground">
            Carregando funis, carteiras e equipamentos pendentes...
          </p>
        ) : (
          <div className="space-y-4">
            {/* Destino: Funil, Fase e Carteira */}
            <div className="space-y-3 rounded-md border bg-muted/20 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Destino no CRM
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="op-pipeline">Funil</Label>
                  <select
                    id="op-pipeline"
                    value={pipelineId}
                    disabled={enviando || pipelines.length === 0}
                    onChange={(e) => aoTrocarPipeline(e.target.value)}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    {pipelines.length === 0 ? (
                      <option value="">Nenhum funil encontrado</option>
                    ) : (
                      pipelines.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                          {p.is_default ? " (Padrão)" : ""}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="op-stage">Fase / Etapa</Label>
                  <select
                    id="op-stage"
                    value={stageId}
                    disabled={enviando || stagesDisponiveis.length === 0}
                    onChange={(e) => setStageId(e.target.value)}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    {stagesDisponiveis.length === 0 ? (
                      <option value="">Nenhuma fase disponível</option>
                    ) : (
                      stagesDisponiveis.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="op-owner">Carteira / Responsável</Label>
                  <select
                    id="op-owner"
                    value={ownerUserId}
                    disabled={enviando}
                    onChange={(e) => setOwnerUserId(e.target.value)}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="">Automática (carteira do contato)</option>
                    {members.map((m) => (
                      <option key={m.user_id} value={m.user_id}>
                        {m.full_name || m.user_id.slice(0, 8)} ({m.role})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Seleção de oportunidades pendentes */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold">
                    Oportunidades pendentes ({oportunidades.length})
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Equipamentos vencidos ou dentro da janela de alerta (ciclo {janelaRef || "atual"}).
                  </p>
                </div>
                {oportunidades.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => selecionarTodos(true)}
                    >
                      Selecionar todas
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setSelectedEqIds(new Set())}
                    >
                      Limpar
                    </Button>
                  </div>
                ) : null}
              </div>

              {oportunidades.length === 0 ? (
                <div className="rounded-md border border-dashed p-5 text-center text-xs text-muted-foreground">
                  Nenhum equipamento vencido ou a vencer encontrado.
                </div>
              ) : (
                <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
                  {oportunidades.map((op) => {
                    const todosMarcados = op.equipments.every((e) =>
                      selectedEqIds.has(e.id),
                    );
                    const algunsMarcados =
                      !todosMarcados &&
                      op.equipments.some((e) => selectedEqIds.has(e.id));

                    return (
                      <div key={op.key} className="space-y-2 rounded-md border p-3">
                        <label className="flex cursor-pointer flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={todosMarcados}
                              ref={(el) => {
                                if (el) el.indeterminate = algunsMarcados;
                              }}
                              onChange={() => alternarGrupo(op)}
                              className="h-4 w-4 accent-primary"
                            />
                            <span className="text-sm font-semibold">
                              {op.cliente_nome}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Badge variant="secondary">
                              {op.equipments.length}{" "}
                              {op.equipments.length === 1 ? "item" : "itens"}
                            </Badge>
                            {op.already_generated_in_cycle ? (
                              <Badge variant="outline">
                                Já gerada em {janelaRef}
                              </Badge>
                            ) : null}
                          </div>
                        </label>

                        <div className="space-y-1.5 pl-6">
                          {op.equipments.map((eq) => (
                            <label
                              key={eq.id}
                              className="flex cursor-pointer items-start gap-2 rounded border border-border/60 bg-muted/20 p-2 text-xs"
                            >
                              <input
                                type="checkbox"
                                checked={selectedEqIds.has(eq.id)}
                                onChange={() => alternarEquipamento(eq.id)}
                                className="mt-0.5 h-3.5 w-3.5 accent-primary"
                              />
                              <div className="min-w-0 flex-1 space-y-0.5">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="font-medium">{eq.tipo_nome}</span>
                                  {eq.subtipo ? (
                                    <span className="text-muted-foreground">
                                      · {eq.subtipo}
                                    </span>
                                  ) : null}
                                  {eq.capacidade ? (
                                    <span className="text-muted-foreground">
                                      · {eq.capacidade}
                                    </span>
                                  ) : null}
                                  {eq.capacidade_extintora ? (
                                    <Badge variant="outline" className="text-[10px]">
                                      {eq.capacidade_extintora}
                                    </Badge>
                                  ) : null}
                                  <Badge
                                    variant={
                                      eq.status_vencimento === "vencido"
                                        ? "destructive"
                                        : "outline"
                                    }
                                    className="text-[10px]"
                                  >
                                    {eq.status_vencimento === "vencido"
                                      ? "Vencido"
                                      : "A vencer"}
                                  </Badge>
                                </div>
                                {eq.localizacao ? (
                                  <p className="text-muted-foreground">
                                    Local: {eq.localizacao}
                                  </p>
                                ) : null}
                                <p className="text-muted-foreground">
                                  {eq.servicos_pendentes.join(" · ")}
                                </p>
                              </div>
                            </label>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {oportunidades.some((op) => op.already_generated_in_cycle) ? (
                <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={forceDuplicate || temJaGeradoSelecionado}
                    onChange={(e) => setForceDuplicate(e.target.checked)}
                    className="h-3.5 w-3.5 accent-primary"
                  />
                  <span>
                    Permitir gerar nova oportunidade mesmo se o cliente já recebeu uma neste mês ({janelaRef})
                  </span>
                </label>
              ) : null}
            </div>

            {erro ? (
              <p className="text-xs text-destructive" role="alert">
                {erro}
              </p>
            ) : null}
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="ghost"
            disabled={enviando}
            onClick={() => onOpenChange(false)}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            disabled={carregando || enviando || selectedEqIds.size === 0 || !pipelineId || !stageId}
            onClick={() => void confirmarAlocacao()}
          >
            {enviando
              ? "Alocando..."
              : `Alocar no Funil (${totalClientesSelecionados})`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
