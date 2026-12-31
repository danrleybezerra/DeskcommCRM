"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Plus } from "@/lib/ui/icons";
import { Badge } from "@/components/ui/badge";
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
  QuickCatalogItemDialog,
  type CatalogProductOption,
} from "./QuickCatalogItemDialog";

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

interface BudgetGroup {
  group_key: string;
  tipo_servico: "inspecao" | "recarga" | "teste_hidrostatico" | "manutencao";
  servico_label: string;
  tipo: string;
  tipo_nome: string;
  subtipo: string;
  capacidade: string;
  quantidade: number;
  equipment_ids: string[];
  product_id: string | null;
  product_name: string | null;
  unit_price_cents: number | null;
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
  resolved_contact_id: string | null;
  resolved_contact_name: string | null;
  cliente_nome: string;
  already_generated_in_cycle: boolean;
  existing_lead_id: string | null;
  budget_groups: BudgetGroup[];
  equipments: PendingEquipment[];
}

interface ContactSearchRow {
  id: string;
  display_name?: string | null;
  name?: string | null;
  phone_number?: string | null;
  email?: string | null;
}

function formatarMoeda(cents: number | null | undefined, moeda = "BRL"): string {
  if (cents === null || cents === undefined) return "—";
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: moeda,
  });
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
  const [proposalsEnabled, setProposalsEnabled] = useState(true);
  const [moeda, setMoeda] = useState("BRL");
  const [products, setProducts] = useState<CatalogProductOption[]>([]);
  const [pipelines, setPipelines] = useState<PipelineOption[]>([]);
  const [members, setMembers] = useState<AssignableMember[]>([]);
  const [oportunidades, setOportunidades] = useState<PendingOpportunity[]>([]);

  const [pipelineId, setPipelineId] = useState("");
  const [stageId, setStageId] = useState("");
  const [ownerUserId, setOwnerUserId] = useState("");
  const [selectedEqIds, setSelectedEqIds] = useState<Set<string>>(new Set());
  const [forceDuplicate, setForceDuplicate] = useState(false);

  // Overrides escolhidos no modal
  const [catalogOverrides, setCatalogOverrides] = useState<Record<string, string>>({});
  const [contactOverrides, setContactOverrides] = useState<
    Record<string, { id: string; nome: string }>
  >({});

  // Cadastro / busca rápida de contato para empresa sem contato
  const [contatoEditandoKey, setContatoEditandoKey] = useState<string | null>(null);
  const [buscaContato, setBuscaContato] = useState("");
  const [resultadosContato, setResultadosContato] = useState<ContactSearchRow[]>([]);
  const [novoContatoNome, setNovoContatoNome] = useState("");
  const [novoContatoTel, setNovoContatoTel] = useState("");
  const [novoContatoEmail, setNovoContatoEmail] = useState("");
  const [criandoContato, setCriandoContato] = useState(false);

  // Cadastro rápido de item no Catálogo
  const [quickCatalogTarget, setQuickCatalogTarget] = useState<BudgetGroup | null>(null);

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
      setProposalsEnabled(Boolean(jsonPrev?.data?.proposals_enabled));
      setMoeda(String(jsonPrev?.data?.moeda ?? "BRL"));
      setProducts((jsonPrev?.data?.catalog_products ?? []) as CatalogProductOption[]);
      setPipelines(pips);
      setOportunidades(ops);

      const pipPadrao = pips.find((p) => p.is_default) ?? pips[0];
      setPipelineId(pipPadrao?.id ?? "");
      setStageId(pipPadrao ? primeiraStageAberta(pipPadrao.stages) : "");

      const iniciais = new Set<string>();
      for (const op of ops) {
        if (!op.already_generated_in_cycle) {
          for (const eq of op.equipments) iniciais.add(eq.id);
        }
      }
      setSelectedEqIds(iniciais);
      setForceDuplicate(false);
      setOwnerUserId("");
      setCatalogOverrides({});
      setContactOverrides({});
      setContatoEditandoKey(null);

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

  useEffect(() => {
    if (!contatoEditandoKey || buscaContato.trim().length < 2) {
      setResultadosContato([]);
      return;
    }
    const timer = setTimeout(() => {
      void fetch(
        `/api/v1/contacts?search=${encodeURIComponent(buscaContato.trim())}&limit=8`,
      )
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => {
          const rows = Array.isArray(j?.data) ? (j.data as ContactSearchRow[]) : [];
          setResultadosContato(rows);
        })
        .catch(() => {});
    }, 250);
    return () => clearTimeout(timer);
  }, [contatoEditandoKey, buscaContato]);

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

  async function vincularContatoExistente(op: PendingOpportunity, ct: ContactSearchRow) {
    const nome =
      ct.display_name || ct.name || ct.phone_number || ct.email || "Contato";
    if (op.company_id) {
      await fetch(`/api/v1/companies/${op.company_id}/vincular-contato`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contact_id: ct.id }),
      }).catch(() => {});
    }
    setContactOverrides((prev) => ({
      ...prev,
      [op.key]: { id: ct.id, nome },
    }));
    setContatoEditandoKey(null);
    setBuscaContato("");
    toast.success(`Contato "${nome}" vinculado!`);
  }

  async function criarContatoRapido(op: PendingOpportunity) {
    if (!novoContatoNome.trim() || (!novoContatoTel.trim() && !novoContatoEmail.trim())) {
      toast.error("Informe o nome e pelo menos telefone ou e-mail.");
      return;
    }
    setCriandoContato(true);
    try {
      const res = await fetch("/api/v1/contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: novoContatoNome.trim(),
          display_name: novoContatoNome.trim(),
          phone_number: novoContatoTel.trim() || null,
          email: novoContatoEmail.trim() || null,
          company_id: op.company_id || null,
        }),
      });
      const j = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(j?.error?.message || "Erro ao criar contato.");
        return;
      }
      const ct = j?.data as ContactSearchRow | undefined;
      if (ct?.id) {
        setContactOverrides((prev) => ({
          ...prev,
          [op.key]: { id: ct.id, nome: novoContatoNome.trim() },
        }));
        setContatoEditandoKey(null);
        setNovoContatoNome("");
        setNovoContatoTel("");
        setNovoContatoEmail("");
        toast.success("Contato criado e vinculado!");
      }
    } finally {
      setCriandoContato(false);
    }
  }

  function resolverProdutoDoGrupo(bg: BudgetGroup): CatalogProductOption | null {
    const overrideId = catalogOverrides[bg.group_key];
    if (overrideId) {
      return products.find((p) => p.id === overrideId) ?? null;
    }
    if (bg.product_id) {
      return (
        products.find((p) => p.id === bg.product_id) ?? {
          id: bg.product_id,
          name: bg.product_name ?? "Item",
          price_cents: bg.unit_price_cents,
          currency: moeda,
          active: true,
        }
      );
    }
    return null;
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

    const contactOverridesPayload: Record<string, string> = {};
    for (const [k, v] of Object.entries(contactOverrides)) {
      contactOverridesPayload[k] = v.id;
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
          contact_overrides: contactOverridesPayload,
          catalog_overrides: catalogOverrides,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setErro(json?.error?.message || "Erro ao alocar oportunidades no funil.");
        return;
      }

      const criadas = Number(json?.data?.created_leads ?? 0);
      const propostas = Number(json?.data?.created_proposals ?? 0);
      const ignoradas = Number(json?.data?.skipped ?? 0);
      const errosApi = (json?.data?.errors ?? []) as string[];

      if (errosApi.length > 0 && criadas === 0) {
        setErro(errosApi[0] ?? "Falha ao criar oportunidades no funil.");
        return;
      }

      if (criadas > 0) {
        toast.success(
          `${criadas} oportunidade(s) alocada(s) no funil${
            propostas > 0 ? ` e ${propostas} rascunho(s) de proposta criado(s)` : ""
          }${ignoradas > 0 ? ` (${ignoradas} ignorada(s))` : ""}!`,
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
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Alocar oportunidades no Funil e Orçamento</DialogTitle>
          </DialogHeader>

          {carregando ? (
            <p className="py-4 text-sm text-muted-foreground">
              Carregando funis, carteiras, catálogo e equipamentos pendentes...
            </p>
          ) : (
            <div className="space-y-4">
              {!proposalsEnabled ? (
                <div className="rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
                  O módulo de <strong>Propostas Comerciais</strong> está desativado nas configurações desta organização. Os negócios serão criados com o valor calculado, mas o rascunho da proposta só é criado automaticamente quando o módulo está ativo.{" "}
                  <Link href="/app/settings" className="font-semibold underline">
                    Abrir Configurações
                  </Link>
                </div>
              ) : null}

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
                      Selecione os clientes/equipamentos, vincule um contato (se necessário) e escolha os itens do Catálogo para o orçamento.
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
                  <div className="max-h-[45vh] space-y-3 overflow-y-auto pr-1">
                    {oportunidades.map((op) => {
                      const todosMarcados = op.equipments.every((e) =>
                        selectedEqIds.has(e.id),
                      );
                      const algunsMarcados =
                        !todosMarcados &&
                        op.equipments.some((e) => selectedEqIds.has(e.id));

                      const contatoAtual =
                        contactOverrides[op.key] ??
                        (op.resolved_contact_id
                          ? {
                              id: op.resolved_contact_id,
                              nome: op.resolved_contact_name ?? "Contato",
                            }
                          : null);

                      // Calcula total estimado considerando apenas grupos com equipamentos selecionados
                      let totalClienteCents = 0;
                      const gruposAtivos = op.budget_groups.filter((bg) =>
                        bg.equipment_ids.some((id) => selectedEqIds.has(id)),
                      );
                      for (const bg of gruposAtivos) {
                        const qtdSel = bg.equipment_ids.filter((id) =>
                          selectedEqIds.has(id),
                        ).length;
                        const prod = resolverProdutoDoGrupo(bg);
                        if (prod?.price_cents) {
                          totalClienteCents += prod.price_cents * qtdSel;
                        }
                      }

                      return (
                        <div key={op.key} className="space-y-3 rounded-md border p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label className="flex cursor-pointer items-center gap-2">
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
                            </label>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {totalClienteCents > 0 ? (
                                <Badge variant="secondary">
                                  Total: {formatarMoeda(totalClienteCents, moeda)}
                                </Badge>
                              ) : null}
                              <Badge variant="outline">
                                {op.equipments.length}{" "}
                                {op.equipments.length === 1 ? "item" : "itens"}
                              </Badge>
                              {op.already_generated_in_cycle ? (
                                <Badge variant="outline">
                                  Já gerada em {janelaRef}
                                </Badge>
                              ) : null}
                            </div>
                          </div>

                          {/* Contato vinculado / seleção rápida */}
                          <div className="rounded border bg-muted/20 p-2 text-xs">
                            {contatoAtual ? (
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span>
                                  Contato vinculado:{" "}
                                  <strong>{contatoAtual.nome}</strong>
                                </span>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  className="h-6 px-2 text-xs"
                                  onClick={() =>
                                    setContatoEditandoKey(
                                      contatoEditandoKey === op.key ? null : op.key,
                                    )
                                  }
                                >
                                  Trocar contato
                                </Button>
                              </div>
                            ) : (
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-amber-700 dark:text-amber-300">
                                  Nenhum contato vinculado a esta empresa.
                                </span>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  className="h-7 text-xs"
                                  onClick={() =>
                                    setContatoEditandoKey(
                                      contatoEditandoKey === op.key ? null : op.key,
                                    )
                                  }
                                >
                                  Vincular ou criar contato
                                </Button>
                              </div>
                            )}

                            {contatoEditandoKey === op.key ? (
                              <div className="mt-2 space-y-2 border-t pt-2">
                                <Input
                                  value={buscaContato}
                                  onChange={(e) => setBuscaContato(e.target.value)}
                                  placeholder="Buscar contato existente por nome ou telefone..."
                                  className="h-8 text-xs"
                                />
                                {resultadosContato.length > 0 ? (
                                  <div className="max-h-28 space-y-1 overflow-y-auto rounded border bg-background p-1">
                                    {resultadosContato.map((ct) => (
                                      <button
                                        key={ct.id}
                                        type="button"
                                        onClick={() =>
                                          void vincularContatoExistente(op, ct)
                                        }
                                        className="flex w-full items-center justify-between rounded px-2 py-1 text-left text-xs hover:bg-muted"
                                      >
                                        <span>
                                          {ct.display_name ||
                                            ct.name ||
                                            ct.phone_number ||
                                            ct.id}
                                        </span>
                                        <span className="text-muted-foreground">
                                          {ct.phone_number || ct.email || ""}
                                        </span>
                                      </button>
                                    ))}
                                  </div>
                                ) : null}

                                <div className="grid gap-1.5 sm:grid-cols-3">
                                  <Input
                                    value={novoContatoNome}
                                    onChange={(e) => setNovoContatoNome(e.target.value)}
                                    placeholder="Novo contato: Nome *"
                                    className="h-8 text-xs"
                                  />
                                  <Input
                                    value={novoContatoTel}
                                    onChange={(e) => setNovoContatoTel(e.target.value)}
                                    placeholder="Telefone (ex. +55...)"
                                    className="h-8 text-xs"
                                  />
                                  <Input
                                    value={novoContatoEmail}
                                    onChange={(e) => setNovoContatoEmail(e.target.value)}
                                    placeholder="E-mail"
                                    className="h-8 text-xs"
                                  />
                                </div>
                                <div className="flex justify-end">
                                  <Button
                                    type="button"
                                    size="sm"
                                    disabled={criandoContato}
                                    onClick={() => void criarContatoRapido(op)}
                                    className="h-7 text-xs"
                                  >
                                    {criandoContato
                                      ? "Criando..."
                                      : "Criar contato e vincular"}
                                  </Button>
                                </div>
                              </div>
                            ) : null}
                          </div>

                          {/* Itens agrupados para Orçamento / Catálogo */}
                          {gruposAtivos.length > 0 ? (
                            <div className="space-y-2 rounded border bg-background p-2.5">
                              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                Itens do orçamento (Catálogo)
                              </p>
                              {gruposAtivos.map((bg) => {
                                const qtdSel = bg.equipment_ids.filter((id) =>
                                  selectedEqIds.has(id),
                                ).length;
                                const prod = resolverProdutoDoGrupo(bg);
                                return (
                                  <div
                                    key={bg.group_key}
                                    className="flex flex-col gap-2 border-b pb-2 text-xs last:border-b-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                                  >
                                    <div className="min-w-0 flex-1">
                                      <p className="font-medium">
                                        {qtdSel}x {bg.servico_label} — {bg.tipo_nome}
                                      </p>
                                      <p className="text-muted-foreground">
                                        {[bg.subtipo, bg.capacidade]
                                          .filter(Boolean)
                                          .join(" · ") || "Padrão"}
                                      </p>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <select
                                        value={prod?.id ?? ""}
                                        onChange={(e) => {
                                          const val = e.target.value;
                                          setCatalogOverrides((prev) => {
                                            const next = { ...prev };
                                            if (val) next[bg.group_key] = val;
                                            else delete next[bg.group_key];
                                            return next;
                                          });
                                        }}
                                        className="h-8 max-w-[230px] rounded-md border border-input bg-background px-2 text-xs"
                                      >
                                        <option value="">
                                          Sem item do catálogo (pendente)
                                        </option>
                                        {products.map((p) => (
                                          <option key={p.id} value={p.id}>
                                            {p.name} ({formatarMoeda(p.price_cents, moeda)})
                                          </option>
                                        ))}
                                      </select>
                                      <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        className="h-8 px-2 text-xs"
                                        title="Cadastrar novo item no Catálogo"
                                        onClick={() => setQuickCatalogTarget(bg)}
                                      >
                                        <Plus className="mr-1 h-3 w-3" />
                                        Novo
                                      </Button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : null}

                          {/* Lista de equipamentos individuais */}
                          <div className="space-y-1.5 pl-4">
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
              disabled={
                carregando ||
                enviando ||
                selectedEqIds.size === 0 ||
                !pipelineId ||
                !stageId
              }
              onClick={() => void confirmarAlocacao()}
            >
              {enviando
                ? "Alocando..."
                : `Alocar no Funil (${totalClientesSelecionados})`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <QuickCatalogItemDialog
        open={Boolean(quickCatalogTarget)}
        onOpenChange={(v) => {
          if (!v) setQuickCatalogTarget(null);
        }}
        sugestaoNome={
          quickCatalogTarget
            ? [
                quickCatalogTarget.servico_label,
                quickCatalogTarget.tipo_nome,
                quickCatalogTarget.subtipo || null,
                quickCatalogTarget.capacidade || null,
              ]
                .filter(Boolean)
                .join(" — ")
            : ""
        }
        onCreated={(item) => {
          setProducts((prev) => [...prev, item]);
          if (quickCatalogTarget) {
            const target = quickCatalogTarget;
            setCatalogOverrides((prev) => ({
              ...prev,
              [target.group_key]: item.id,
            }));
            // Salva automaticamente o vínculo para futuras gerações
            void fetch("/api/v1/fire-equipments/catalogo-map", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                tipo: target.tipo,
                subtipo: target.subtipo,
                capacidade: target.capacidade,
                tipo_servico: target.tipo_servico,
                product_id: item.id,
              }),
            }).catch(() => {});
          }
        }}
      />
    </>
  );
}
