"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus } from "@/lib/ui/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { nomeParaTipo } from "@/lib/fire-equipments/abnt-defaults";
import {
  type EquipamentoItem,
  type RegraAbnt,
} from "./EquipamentoFormDialog";
import { InspecaoDialog } from "./InspecaoDialog";
import { HistoricoInspecoesDialog } from "./HistoricoInspecoesDialog";

export function EquipamentosVinculadosCard({
  companyId,
  contactId,
  podeEditar = true,
}: {
  companyId?: string;
  contactId?: string;
  podeEditar?: boolean;
}) {
  const [equipamentos, setEquipamentos] = useState<EquipamentoItem[]>([]);
  const [regras, setRegras] = useState<RegraAbnt[]>([]);
  const [emInspecao, setEmInspecao] = useState<EquipamentoItem | null>(null);
  const [emHistorico, setEmHistorico] = useState<EquipamentoItem | null>(null);

  const novoHref = companyId
    ? `/app/equipamentos/novo?company_id=${encodeURIComponent(companyId)}`
    : contactId
      ? `/app/equipamentos/novo?contact_id=${encodeURIComponent(contactId)}`
      : "/app/equipamentos/novo";

  const load = useCallback(async () => {
    const qs = new URLSearchParams();
    if (companyId) qs.set("company_id", companyId);
    if (contactId) qs.set("contact_id", contactId);

    const [resEq, resReg] = await Promise.all([
      fetch(`/api/v1/fire-equipments?${qs.toString()}`),
      fetch("/api/v1/fire-equipments/regras"),
    ]);
    if (resEq.ok) {
      const j = await resEq.json().catch(() => null);
      setEquipamentos(j?.data?.equipments ?? []);
    }
    if (resReg.ok) {
      const j = await resReg.json().catch(() => null);
      setRegras(j?.data?.rules ?? []);
    }
  }, [companyId, contactId]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Card className="space-y-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-medium">Equipamentos de Incêndio (ABNT)</h2>
          <p className="text-xs text-muted-foreground">
            Monitoramento de inspeções, recargas e testes hidrostáticos.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/app/equipamentos">
            <Button size="sm" variant="ghost">
              Abrir painel
            </Button>
          </Link>
          {podeEditar ? (
            <Link href={novoHref}>
              <Button size="sm">
                <Plus className="mr-1 h-3.5 w-3.5" />
                Adicionar
              </Button>
            </Link>
          ) : null}
        </div>
      </div>

      {equipamentos.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nenhum equipamento de incêndio vinculado.
        </p>
      ) : (
        <ul className="space-y-2 text-sm">
          {equipamentos.map((eq) => (
            <li
              key={eq.id}
              className="flex flex-col gap-2 rounded-md border p-2.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{nomeParaTipo(eq.tipo)}</span>
                  {eq.subtipo ? <span className="text-muted-foreground">· {eq.subtipo}</span> : null}
                  {eq.capacidade ? (
                    <span className="text-xs text-muted-foreground">· {eq.capacidade}</span>
                  ) : null}
                  {eq.capacidade_extintora ? (
                    <Badge variant="outline" className="text-[11px]">
                      {eq.capacidade_extintora}
                    </Badge>
                  ) : null}
                  {eq.localizacao ? (
                    <span className="text-xs text-muted-foreground">({eq.localizacao})</span>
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
                {eq.proximo_vencimento ? (
                  <p className="text-xs text-muted-foreground">
                    Próximo vencimento: {eq.proximo_vencimento} ({eq.norma_abnt})
                  </p>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {podeEditar ? (
                  <>
                    <Link href={`/app/equipamentos/${eq.id}/editar`}>
                      <Button size="sm" variant="ghost">
                        Editar
                      </Button>
                    </Link>
                    <Button size="sm" variant="outline" onClick={() => setEmInspecao(eq)}>
                      Inspecionar
                    </Button>
                  </>
                ) : null}
                <Button size="sm" variant="ghost" onClick={() => setEmHistorico(eq)}>
                  Histórico
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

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
    </Card>
  );
}
