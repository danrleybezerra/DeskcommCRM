"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Fire, ListChecks, PencilSimple, Plus, Trash } from "@/lib/ui/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  EquipamentoFormDialog,
  type EquipamentoItem,
  type RegraAbnt,
} from "@/components/fire-equipments/EquipamentoFormDialog";
import { InspecaoDialog } from "@/components/fire-equipments/InspecaoDialog";
import { HistoricoInspecoesDialog } from "@/components/fire-equipments/HistoricoInspecoesDialog";
import { RegrasAbntDialog } from "@/components/fire-equipments/RegrasAbntDialog";

export function EquipamentosClient() {
  const [equipamentos, setEquipamentos] = useState<EquipamentoItem[]>([]);
  const [resumo, setResumo] = useState({
    vencidos: 0,
    a_vencer: 0,
    em_dia: 0,
    sem_data: 0,
    total: 0,
  });
  const [regras, setRegras] = useState<RegraAbnt[]>([]);
  const [filtroStatus, setFiltroStatus] = useState<string>("");
  const [busca, setBusca] = useState("");
  const [carregando, setCarregando] = useState(true);

  const [formAberto, setFormAberto] = useState(false);
  const [emEdicao, setEmEdicao] = useState<EquipamentoItem | null>(null);
  const [emInspecao, setEmInspecao] = useState<EquipamentoItem | null>(null);
  const [emHistorico, setEmHistorico] = useState<EquipamentoItem | null>(null);
  const [regrasAberto, setRegrasAberto] = useState(false);
  const [gerandoOps, setGerandoOps] = useState(false);

  const load = useCallback(async () => {
    setCarregando(true);
    try {
      const qs = new URLSearchParams();
      if (filtroStatus) qs.set("status_vencimento", filtroStatus);
      if (busca.trim()) qs.set("search", busca.trim());

      const [resEq, resReg] = await Promise.all([
        fetch(`/api/v1/fire-equipments?${qs.toString()}`),
        fetch("/api/v1/fire-equipments/regras"),
      ]);
      if (resEq.ok) {
        const j = await resEq.json().catch(() => null);
        setEquipamentos(j?.data?.equipments ?? []);
        if (j?.data?.resumo) setResumo(j.data.resumo);
      }
      if (resReg.ok) {
        const j = await resReg.json().catch(() => null);
        setRegras(j?.data?.rules ?? []);
      }
    } finally {
      setCarregando(false);
    }
  }, [filtroStatus, busca]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 200);
    return () => clearTimeout(timer);
  }, [load]);

  async function gerarOportunidades() {
    setGerandoOps(true);
    try {
      const res = await fetch("/api/v1/fire-equipments/gerar-oportunidades", {
        method: "POST",
      });
      const j = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(j?.error?.message || "Erro ao gerar oportunidades.");
        return;
      }
      const criadas = j?.data?.created_leads ?? 0;
      toast.success(
        criadas > 0
          ? `${criadas} oportunidade(s) criada(s) no Funil!`
          : "Nenhuma nova oportunidade pendente para gerar neste ciclo.",
      );
    } finally {
      setGerandoOps(false);
    }
  }

  async function excluir(id: string) {
    if (!confirm("Remover este equipamento e seu histórico?")) return;
    const res = await fetch(`/api/v1/fire-equipments/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Equipamento removido.");
      void load();
    } else {
      toast.error("Não foi possível remover.");
    }
  }

  return (
    <div className="flex flex-col gap-4 p-4 md:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight md:text-2xl">
            <Fire className="h-6 w-6 text-orange-600" />
            Equipamentos de Incêndio (ABNT)
          </h1>
          <p className="text-sm text-muted-foreground">
            Monitoramento de inspeções, recargas, testes hidrostáticos e oportunidades recorrentes.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => setRegrasAberto(true)}>
            <ListChecks className="mr-1.5 h-4 w-4" />
            Regras ABNT
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={gerandoOps}
            onClick={() => void gerarOportunidades()}
          >
            {gerandoOps ? "Gerando..." : "Gerar oportunidades no Funil"}
          </Button>
          <Button
            size="sm"
            onClick={() => {
              setEmEdicao(null);
              setFormAberto(true);
            }}
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Novo equipamento
          </Button>
        </div>
      </div>

      {/* KPIs Mobile-first */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card
          onClick={() => setFiltroStatus(filtroStatus === "vencido" ? "" : "vencido")}
          className={`cursor-pointer p-3 transition-colors ${
            filtroStatus === "vencido" ? "border-destructive bg-destructive/5" : ""
          }`}
        >
          <p className="text-xs text-muted-foreground">Vencidos</p>
          <p className="text-2xl font-bold text-destructive">{resumo.vencidos}</p>
        </Card>
        <Card
          onClick={() => setFiltroStatus(filtroStatus === "a_vencer" ? "" : "a_vencer")}
          className={`cursor-pointer p-3 transition-colors ${
            filtroStatus === "a_vencer" ? "border-amber-500 bg-amber-500/5" : ""
          }`}
        >
          <p className="text-xs text-muted-foreground">A vencer (janela)</p>
          <p className="text-2xl font-bold text-amber-600">{resumo.a_vencer}</p>
        </Card>
        <Card
          onClick={() => setFiltroStatus(filtroStatus === "em_dia" ? "" : "em_dia")}
          className={`cursor-pointer p-3 transition-colors ${
            filtroStatus === "em_dia" ? "border-emerald-600 bg-emerald-600/5" : ""
          }`}
        >
          <p className="text-xs text-muted-foreground">Em dia</p>
          <p className="text-2xl font-bold text-emerald-600">{resumo.em_dia}</p>
        </Card>
        <Card
          onClick={() => setFiltroStatus("")}
          className="cursor-pointer p-3"
        >
          <p className="text-xs text-muted-foreground">Total ativos</p>
          <p className="text-2xl font-bold">{resumo.total}</p>
        </Card>
      </div>

      {/* Filtros */}
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por localização, nº de série, selo INMETRO, subtipo..."
          className="sm:max-w-sm"
        />
        <div className="flex flex-wrap gap-1.5">
          {[
            { v: "", l: "Todos" },
            { v: "vencido", l: "Vencidos" },
            { v: "a_vencer", l: "A vencer" },
            { v: "em_dia", l: "Em dia" },
          ].map((f) => (
            <Button
              key={f.v || "all"}
              size="sm"
              variant={filtroStatus === f.v ? "default" : "outline"}
              onClick={() => setFiltroStatus(f.v)}
            >
              {f.l}
            </Button>
          ))}
        </div>
      </div>

      {/* Lista responsiva */}
      {carregando ? (
        <p className="text-sm text-muted-foreground">Carregando equipamentos...</p>
      ) : equipamentos.length === 0 ? (
        <Card className="p-6 text-center text-sm text-muted-foreground">
          Nenhum equipamento encontrado. Clique em <strong>Novo equipamento</strong> para cadastrar.
        </Card>
      ) : (
        <div className="grid gap-3">
          {equipamentos.map((eq) => {
            const empresaNome =
              eq.companies?.trade_name || eq.companies?.legal_name || null;
            const contatoNome =
              eq.contacts?.display_name || eq.contacts?.name || eq.contacts?.phone_number || null;

            return (
              <Card
                key={eq.id}
                className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold uppercase">{eq.tipo}</span>
                    {eq.subtipo ? (
                      <span className="text-sm font-medium">{eq.subtipo}</span>
                    ) : null}
                    {eq.norma_abnt ? (
                      <Badge variant="outline">{eq.norma_abnt}</Badge>
                    ) : null}
                    <Badge
                      variant={
                        eq.status_vencimento === "vencido"
                          ? "destructive"
                          : eq.status_vencimento === "a_vencer"
                            ? "outline"
                            : "secondary"
                      }
                    >
                      {eq.status_vencimento === "vencido"
                        ? "Vencido"
                        : eq.status_vencimento === "a_vencer"
                          ? "A vencer"
                          : eq.status_vencimento === "em_dia"
                            ? "Em dia"
                            : "Sem data"}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    {empresaNome && eq.companies ? (
                      <Link
                        href={`/app/companies/${eq.companies.id}`}
                        className="font-medium text-foreground hover:underline"
                      >
                        Empresa: {empresaNome}
                      </Link>
                    ) : null}
                    {contatoNome && eq.contacts ? (
                      <Link
                        href={`/app/contacts/${eq.contacts.id}`}
                        className="font-medium text-foreground hover:underline"
                      >
                        Contato: {contatoNome}
                      </Link>
                    ) : null}
                    {eq.localizacao ? <span>Local: {eq.localizacao}</span> : null}
                    {eq.numero_serie ? <span>Série: {eq.numero_serie}</span> : null}
                    {eq.selo_inmetro ? <span>INMETRO: {eq.selo_inmetro}</span> : null}
                  </div>

                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    {eq.proxima_inspecao_em ? (
                      <span>Próx. inspeção: {eq.proxima_inspecao_em}</span>
                    ) : null}
                    {eq.proxima_recarga_em ? (
                      <span>Próx. recarga/manut.: {eq.proxima_recarga_em}</span>
                    ) : null}
                    {eq.proximo_teste_hidrostatico_em ? (
                      <span>Próx. teste hidrost.: {eq.proximo_teste_hidrostatico_em}</span>
                    ) : null}
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <Button size="sm" onClick={() => setEmInspecao(eq)}>
                    Inspecionar
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setEmHistorico(eq)}>
                    Histórico / A4
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setEmEdicao(eq);
                      setFormAberto(true);
                    }}
                    title="Editar"
                  >
                    <PencilSimple className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive"
                    onClick={() => void excluir(eq.id)}
                    title="Excluir"
                  >
                    <Trash className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <EquipamentoFormDialog
        open={formAberto}
        onOpenChange={setFormAberto}
        regras={regras}
        inicial={emEdicao}
        onSalvo={() => void load()}
      />

      <InspecaoDialog
        open={Boolean(emInspecao)}
        onOpenChange={(v) => {
          if (!v) setEmInspecao(null);
        }}
        equipamento={emInspecao}
        regras={regras}
        onConcluido={() => void load()}
      />

      <HistoricoInspecoesDialog
        open={Boolean(emHistorico)}
        onOpenChange={(v) => {
          if (!v) setEmHistorico(null);
        }}
        equipamento={emHistorico}
      />

      <RegrasAbntDialog
        open={regrasAberto}
        onOpenChange={setRegrasAberto}
        regras={regras}
        onSalvo={() => void load()}
      />
    </div>
  );
}
