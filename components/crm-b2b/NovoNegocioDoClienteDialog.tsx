"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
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
import { Textarea } from "@/components/ui/textarea";
import { useActiveOrg } from "@/hooks/auth/AuthProvider";
import { MOEDA_PADRAO, parseReaisToCents } from "@/lib/money";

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

export interface ContatoSimplesNegocio {
  id: string;
  label: string;
}

export interface EmpresaDadosNegocio {
  id: string;
  nome: string;
  cnpj?: string | null;
  endereco?: string | null;
}

export function NovoNegocioDoClienteDialog({
  open,
  onOpenChange,
  clienteNome,
  fixedContactId,
  contatosDisponiveis = [],
  empresa,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  clienteNome: string;
  fixedContactId?: string | null;
  contatosDisponiveis?: ContatoSimplesNegocio[];
  empresa?: EmpresaDadosNegocio | null;
  onCreated?: () => void;
}) {
  const router = useRouter();
  const org = useActiveOrg();
  const moeda = org?.currency ?? MOEDA_PADRAO;

  const [carregando, setCarregando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const [pipelines, setPipelines] = useState<PipelineOption[]>([]);
  const [members, setMembers] = useState<AssignableMember[]>([]);

  const [pipelineId, setPipelineId] = useState("");
  const [stageId, setStageId] = useState("");
  const [ownerUserId, setOwnerUserId] = useState("");
  const [contactId, setContactId] = useState(fixedContactId ?? "");

  const [title, setTitle] = useState("");
  const [valorTexto, setValorTexto] = useState("");
  const [expectedCloseDate, setExpectedCloseDate] = useState("");
  const [description, setDescription] = useState("");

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

  useEffect(() => {
    if (!open) return;
    setErro(null);
    setTitle(clienteNome ? `${clienteNome} — Nova Oportunidade` : "");
    setValorTexto("");
    setExpectedCloseDate("");
    setDescription("");
    setOwnerUserId("");
    setContactId(fixedContactId ?? contatosDisponiveis[0]?.id ?? "");

    let cancelado = false;
    setCarregando(true);
    void Promise.all([
      fetch("/api/v1/crm-b2b/funis"),
      fetch("/api/v1/team/assignable"),
    ])
      .then(async ([resFunis, resTeam]) => {
        if (cancelado) return;
        const jFunis = await resFunis.json().catch(() => null);
        if (resFunis.ok) {
          const pips = (jFunis?.data?.pipelines ?? []) as PipelineOption[];
          setPipelines(pips);
          const padrao = pips.find((p) => p.is_default) ?? pips[0];
          setPipelineId(padrao?.id ?? "");
          setStageId(padrao ? primeiraStageAberta(padrao.stages) : "");
        }
        const jTeam = await resTeam.json().catch(() => null);
        if (resTeam.ok && Array.isArray(jTeam?.data)) {
          setMembers(jTeam.data as AssignableMember[]);
        }
      })
      .finally(() => {
        if (!cancelado) setCarregando(false);
      });

    return () => {
      cancelado = true;
    };
  }, [open, clienteNome, fixedContactId, contatosDisponiveis, primeiraStageAberta]);

  function aoTrocarPipeline(novoPipelineId: string) {
    setPipelineId(novoPipelineId);
    const pip = pipelines.find((p) => p.id === novoPipelineId);
    setStageId(pip ? primeiraStageAberta(pip.stages) : "");
  }

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    const tituloLimpo = title.trim();
    if (tituloLimpo.length < 2) {
      setErro("Informe um título com pelo menos 2 caracteres.");
      return;
    }
    if (!pipelineId || !stageId) {
      setErro("Selecione o funil e a fase.");
      return;
    }

    const valueCents = valorTexto.trim()
      ? parseReaisToCents(valorTexto.trim(), moeda)
      : null;

    const payload: Record<string, unknown> = {
      pipeline_id: pipelineId,
      stage_id: stageId,
      title: tituloLimpo,
      description: description.trim() || null,
      contact_id: (fixedContactId ?? contactId) || null,
      value_cents: valueCents,
      expected_close_date: expectedCloseDate || null,
    };

    if (ownerUserId) {
      payload.owner_user_id = ownerUserId;
    }

    if (empresa) {
      payload.company_id = empresa.id;
      payload.billing_to = "company";
      payload.billing_company_name = empresa.nome;
      if (empresa.cnpj) payload.billing_tax_id = empresa.cnpj;
      if (empresa.endereco) payload.billing_address = empresa.endereco;
    }

    setSalvando(true);
    try {
      const res = await fetch("/api/v1/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setErro(
          json?.error?.message || "Não foi possível criar o negócio.",
        );
        return;
      }

      toast.success("Negócio criado no Funil!", {
        action: {
          label: "Abrir Funil",
          onClick: () => router.push(`/app/pipelines/${pipelineId}`),
        },
      });
      onOpenChange(false);
      onCreated?.();
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Novo negócio</DialogTitle>
        </DialogHeader>

        {carregando ? (
          <p className="py-4 text-sm text-muted-foreground">
            Carregando funis e equipe...
          </p>
        ) : (
          <form onSubmit={(e) => void salvar(e)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="nn-title">Título do negócio</Label>
              <Input
                id="nn-title"
                required
                minLength={2}
                maxLength={200}
                value={title}
                disabled={salvando}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex.: Contrato de manutenção anual"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="nn-pipeline">Funil</Label>
                <select
                  id="nn-pipeline"
                  value={pipelineId}
                  disabled={salvando || pipelines.length === 0}
                  onChange={(e) => aoTrocarPipeline(e.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  {pipelines.length === 0 ? (
                    <option value="">Nenhum funil disponível</option>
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
                <Label htmlFor="nn-stage">Fase</Label>
                <select
                  id="nn-stage"
                  value={stageId}
                  disabled={salvando || stagesDisponiveis.length === 0}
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
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="nn-owner">Carteira / Responsável</Label>
                <select
                  id="nn-owner"
                  value={ownerUserId}
                  disabled={salvando}
                  onChange={(e) => setOwnerUserId(e.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="">Automática</option>
                  {members.map((m) => (
                    <option key={m.user_id} value={m.user_id}>
                      {m.full_name || m.user_id.slice(0, 8)} ({m.role})
                    </option>
                  ))}
                </select>
              </div>

              {!fixedContactId && contatosDisponiveis.length > 0 ? (
                <div className="space-y-1.5">
                  <Label htmlFor="nn-contact">Contato vinculado (opcional)</Label>
                  <select
                    id="nn-contact"
                    value={contactId}
                    disabled={salvando}
                    onChange={(e) => setContactId(e.target.value)}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="">Nenhum</option>
                    {contatosDisponiveis.map((ct) => (
                      <option key={ct.id} value={ct.id}>
                        {ct.label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="nn-valor">Valor estimado (opcional)</Label>
                <Input
                  id="nn-valor"
                  value={valorTexto}
                  disabled={salvando}
                  onChange={(e) => setValorTexto(e.target.value)}
                  placeholder="Ex.: 1.500,00"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="nn-prazo">Previsão de fechamento</Label>
                <Input
                  id="nn-prazo"
                  type="date"
                  value={expectedCloseDate}
                  disabled={salvando}
                  onChange={(e) => setExpectedCloseDate(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="nn-desc">Descrição / Observações</Label>
              <Textarea
                id="nn-desc"
                rows={3}
                value={description}
                disabled={salvando}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Detalhes da oportunidade..."
              />
            </div>

            {erro ? (
              <p className="text-xs text-destructive" role="alert">
                {erro}
              </p>
            ) : null}

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="ghost"
                disabled={salvando}
                onClick={() => onOpenChange(false)}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={salvando || !pipelineId || !stageId}
              >
                {salvando ? "Criando..." : "Criar negócio"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
