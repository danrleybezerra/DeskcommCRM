"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { CaretLeft, CaretRight, Trash } from "@/lib/ui/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface EquipamentoDoNegocioItem {
  id: string;
  tipo: string;
  tipo_nome: string;
  subtipo?: string | null;
  capacidade?: string | null;
  capacidade_extintora?: string | null;
  localizacao?: string | null;
  numero_patrimonio?: string | null;
  numero_serie?: string | null;
  status_vencimento?: string;
  proximo_vencimento?: string | null;
}

export function EquipamentosDoNegocio({
  leadId,
  podeEditar = false,
}: {
  leadId: string;
  podeEditar?: boolean;
}) {
  const [items, setItems] = useState<EquipamentoDoNegocioItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [carregando, setCarregando] = useState(true);
  const [removendoId, setRemovendoId] = useState<string | null>(null);

  const load = useCallback(
    async (pagina: number) => {
      setCarregando(true);
      try {
        const res = await fetch(
          `/api/v1/leads/${encodeURIComponent(leadId)}/equipamentos?page=${pagina}&limit=5`,
        );
        const json = await res.json().catch(() => null);
        if (res.ok && json?.data) {
          setItems((json.data.items ?? []) as EquipamentoDoNegocioItem[]);
          setTotal(Number(json.data.total ?? 0));
          setPage(Number(json.data.page ?? 1));
          setTotalPages(Number(json.data.total_pages ?? 0));
        }
      } finally {
        setCarregando(false);
      }
    },
    [leadId],
  );

  useEffect(() => {
    void load(1);
  }, [load]);

  async function remover(equipmentId: string) {
    setRemovendoId(equipmentId);
    try {
      const res = await fetch(
        `/api/v1/leads/${encodeURIComponent(leadId)}/equipamentos?equipment_id=${encodeURIComponent(equipmentId)}`,
        { method: "DELETE" },
      );
      if (!res.ok) {
        const j = await res.json().catch(() => null);
        toast.error(j?.error?.message || "Não foi possível remover o equipamento.");
        return;
      }
      toast.success("Equipamento removido deste negócio.");
      const novaPagina = items.length === 1 && page > 1 ? page - 1 : page;
      await load(novaPagina);
    } finally {
      setRemovendoId(null);
    }
  }

  if (carregando && total === 0) return null;
  if (!carregando && total === 0) return null;

  return (
    <Card className="space-y-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold">
            Equipamentos vinculados ({total})
          </h3>
          <p className="text-xs text-muted-foreground">
            Itens ABNT incluídos nesta oportunidade.
          </p>
        </div>
        <Link
          href="/app/equipamentos"
          className="text-xs text-primary hover:underline"
        >
          Ver painel ABNT
        </Link>
      </div>

      {/* Desktop: tabela */}
      <div className="hidden overflow-x-auto sm:block">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="border-b bg-muted/40 text-left text-muted-foreground">
              <th className="p-2 font-medium">Equipamento</th>
              <th className="p-2 font-medium">Local / Patrimônio</th>
              <th className="p-2 font-medium">Status</th>
              {podeEditar ? (
                <th className="p-2 text-right font-medium">Remover</th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {items.map((eq) => (
              <tr key={eq.id} className="border-b last:border-b-0">
                <td className="p-2 align-middle">
                  <div className="font-medium">{eq.tipo_nome}</div>
                  <div className="text-muted-foreground">
                    {[eq.subtipo, eq.capacidade, eq.capacidade_extintora]
                      .filter(Boolean)
                      .join(" · ") || "—"}
                  </div>
                </td>
                <td className="p-2 align-middle text-muted-foreground">
                  <div>{eq.localizacao || "—"}</div>
                  {eq.numero_patrimonio ? (
                    <div>Pat.: {eq.numero_patrimonio}</div>
                  ) : null}
                </td>
                <td className="p-2 align-middle">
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
                        : "Em dia"}
                  </Badge>
                </td>
                {podeEditar ? (
                  <td className="p-2 text-right align-middle">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-7 w-7 p-0 text-destructive"
                      disabled={removendoId === eq.id}
                      onClick={() => void remover(eq.id)}
                      title="Remover do negócio"
                    >
                      <Trash className="h-3.5 w-3.5" />
                    </Button>
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile: cards empilhados */}
      <div className="space-y-2 sm:hidden">
        {items.map((eq) => (
          <div
            key={eq.id}
            className="flex items-start justify-between gap-2 rounded border p-2.5 text-xs"
          >
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-medium">{eq.tipo_nome}</span>
                <Badge
                  variant={
                    eq.status_vencimento === "vencido"
                      ? "destructive"
                      : eq.status_vencimento === "a_vencer"
                        ? "outline"
                        : "secondary"
                  }
                  className="text-[10px]"
                >
                  {eq.status_vencimento === "vencido"
                    ? "Vencido"
                    : eq.status_vencimento === "a_vencer"
                      ? "A vencer"
                      : "Em dia"}
                </Badge>
              </div>
              <p className="text-muted-foreground">
                {[eq.subtipo, eq.capacidade, eq.capacidade_extintora]
                  .filter(Boolean)
                  .join(" · ") || "—"}
              </p>
              {eq.localizacao || eq.numero_patrimonio ? (
                <p className="text-muted-foreground">
                  {[eq.localizacao, eq.numero_patrimonio ? `Pat. ${eq.numero_patrimonio}` : null]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              ) : null}
            </div>
            {podeEditar ? (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-7 w-7 shrink-0 p-0 text-destructive"
                disabled={removendoId === eq.id}
                onClick={() => void remover(eq.id)}
                title="Remover do negócio"
              >
                <Trash className="h-3.5 w-3.5" />
              </Button>
            ) : null}
          </div>
        ))}
      </div>

      {/* Paginação */}
      {totalPages > 1 ? (
        <div className="flex items-center justify-between border-t pt-2 text-xs text-muted-foreground">
          <span>
            Página {page} de {totalPages}
          </span>
          <div className="flex gap-1">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-7 px-2"
              disabled={page <= 1 || carregando}
              onClick={() => void load(page - 1)}
            >
              <CaretLeft className="h-3.5 w-3.5" />
              Anterior
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-7 px-2"
              disabled={page >= totalPages || carregando}
              onClick={() => void load(page + 1)}
            >
              Próxima
              <CaretRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      ) : null}
    </Card>
  );
}
