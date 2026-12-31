"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Buildings, Trash } from "@/lib/ui/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

interface EmpresaResumo {
  id: string;
  trade_name?: string | null;
  legal_name?: string | null;
  cnpj?: string | null;
}

export function EmpresaDoNegocio({
  leadId,
  companyId,
  podeEditar = false,
}: {
  leadId: string;
  companyId: string | null | undefined;
  podeEditar?: boolean;
}) {
  const [vinculadaId, setVinculadaId] = useState<string | null>(companyId ?? null);
  const [empresa, setEmpresa] = useState<EmpresaResumo | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [termo, setTermo] = useState("");
  const [opcoes, setOpcoes] = useState<EmpresaResumo[]>([]);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    setVinculadaId(companyId ?? null);
  }, [companyId]);

  useEffect(() => {
    if (!vinculadaId) {
      setEmpresa(null);
      return;
    }
    let cancelado = false;
    void fetch(`/api/v1/companies/${encodeURIComponent(vinculadaId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!cancelado && j?.data?.company) {
          setEmpresa(j.data.company as EmpresaResumo);
        }
      })
      .catch(() => {});
    return () => {
      cancelado = true;
    };
  }, [vinculadaId]);

  useEffect(() => {
    if (!buscando || termo.trim().length < 2) {
      setOpcoes([]);
      return;
    }
    const timer = setTimeout(() => {
      void fetch(
        `/api/v1/companies?search=${encodeURIComponent(termo.trim())}&limit=8`,
      )
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => {
          const rows = Array.isArray(j?.data) ? (j.data as EmpresaResumo[]) : [];
          setOpcoes(rows);
        })
        .catch(() => {});
    }, 250);
    return () => clearTimeout(timer);
  }, [buscando, termo]);

  async function atualizarVinculo(novoId: string | null) {
    setSalvando(true);
    try {
      const res = await fetch(`/api/v1/leads/${encodeURIComponent(leadId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ company_id: novoId }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => null);
        toast.error(j?.error?.message || "Não foi possível atualizar a empresa.");
        return;
      }
      setVinculadaId(novoId);
      setBuscando(false);
      setTermo("");
      toast.success(novoId ? "Empresa vinculada ao negócio!" : "Empresa desvinculada.");
    } finally {
      setSalvando(false);
    }
  }

  const nomeEmpresa =
    empresa?.trade_name || empresa?.legal_name || (vinculadaId ? "Carregando empresa..." : null);

  return (
    <Card className="space-y-2 p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          <Buildings className="h-3.5 w-3.5" />
          <span>Empresa vinculada</span>
        </div>
        {podeEditar ? (
          <div className="flex items-center gap-1">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-6 px-2 text-xs"
              disabled={salvando}
              onClick={() => setBuscando((v) => !v)}
            >
              {vinculadaId ? "Trocar" : "Vincular empresa"}
            </Button>
            {vinculadaId ? (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-6 w-6 p-0 text-destructive"
                disabled={salvando}
                onClick={() => void atualizarVinculo(null)}
                title="Desvincular empresa"
              >
                <Trash className="h-3 w-3" />
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>

      {vinculadaId ? (
        <div className="space-y-0.5">
          <Link
            href={`/app/companies/${vinculadaId}`}
            className="font-medium text-primary hover:underline"
          >
            {nomeEmpresa}
          </Link>
          {empresa?.cnpj ? (
            <p className="font-mono text-xs text-muted-foreground">{empresa.cnpj}</p>
          ) : null}
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">
          Nenhuma empresa vinculada a este negócio.
        </p>
      )}

      {buscando ? (
        <div className="space-y-1.5 border-t pt-2">
          <Input
            value={termo}
            onChange={(e) => setTermo(e.target.value)}
            placeholder="Buscar empresa por nome ou CNPJ..."
            className="h-8 text-xs"
          />
          {opcoes.length > 0 ? (
            <div className="max-h-32 space-y-1 overflow-y-auto rounded border bg-background p-1">
              {opcoes.map((emp) => (
                <button
                  key={emp.id}
                  type="button"
                  disabled={salvando}
                  onClick={() => void atualizarVinculo(emp.id)}
                  className="flex w-full items-center justify-between rounded px-2 py-1 text-left text-xs hover:bg-muted"
                >
                  <span className="truncate font-medium">
                    {emp.trade_name || emp.legal_name}
                  </span>
                  {emp.cnpj ? (
                    <span className="ml-2 shrink-0 font-mono text-muted-foreground">
                      {emp.cnpj}
                    </span>
                  ) : null}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </Card>
  );
}
