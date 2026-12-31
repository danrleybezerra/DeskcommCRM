"use client";

import { useEffect, useState } from "react";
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
import { precoParaCentavos } from "@/lib/schemas/produtos";

export interface CatalogProductOption {
  id: string;
  name: string;
  price_cents: number | null;
  currency: string;
  active: boolean;
}

export function QuickCatalogItemDialog({
  open,
  onOpenChange,
  sugestaoNome = "",
  onCreated,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  sugestaoNome?: string;
  onCreated: (item: CatalogProductOption) => void;
}) {
  const [nome, setNome] = useState("");
  const [codigo, setCodigo] = useState("");
  const [preco, setPreco] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setErro(null);
    setNome(sugestaoNome);
    setCodigo(`ABNT-${Date.now().toString(36).toUpperCase().slice(-6)}`);
    setPreco("");
  }, [open, sugestaoNome]);

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    const nomeLimpo = nome.trim();
    if (nomeLimpo.length < 2) {
      setErro("Informe o nome do serviço/produto (mínimo 2 caracteres).");
      return;
    }
    const precoCents = preco.trim() ? precoParaCentavos(preco.trim()) : 0;
    if (precoCents === null) {
      setErro("Preço inválido. Ex.: 80,00 ou 150.00");
      return;
    }

    setSalvando(true);
    try {
      const res = await fetch("/api/v1/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          codigo: codigo.trim() || `ABNT-${Date.now().toString(36).toUpperCase()}`,
          nome: nomeLimpo,
          categoria: "ABNT / Incêndio",
          preco_cents: precoCents,
          controla_estoque: false,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setErro(
          json?.error?.message ||
            "Não foi possível criar o item no Catálogo (verifique permissão de gestor/admin).",
        );
        return;
      }

      const criado = json?.data as
        | {
            id: string;
            nome?: string;
            name?: string;
            preco_cents?: number | null;
            price_cents?: number | null;
            moeda?: string;
            currency?: string;
          }
        | undefined;
      if (!criado?.id) {
        setErro("Resposta inesperada ao criar item.");
        return;
      }
      const nomeCriado = criado.nome ?? criado.name ?? nomeLimpo;
      const precoCriado = criado.preco_cents ?? criado.price_cents ?? precoCents;
      toast.success(`"${nomeCriado}" adicionado ao Catálogo!`);
      onCreated({
        id: criado.id,
        name: nomeCriado,
        price_cents: precoCriado,
        currency: criado.moeda ?? criado.currency ?? "BRL",
        active: true,
      });
      onOpenChange(false);
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Novo item no Catálogo</DialogTitle>
        </DialogHeader>
        <form onSubmit={(e) => void salvar(e)} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="qc-nome">Nome do serviço / produto</Label>
            <Input
              id="qc-nome"
              required
              value={nome}
              disabled={salvando}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex.: Recarga Extintor PQS ABC 4kg"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="qc-preco">Preço unitário (R$)</Label>
              <Input
                id="qc-preco"
                value={preco}
                disabled={salvando}
                onChange={(e) => setPreco(e.target.value)}
                placeholder="Ex.: 80,00"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="qc-cod">Código / SKU</Label>
              <Input
                id="qc-cod"
                value={codigo}
                disabled={salvando}
                onChange={(e) => setCodigo(e.target.value)}
              />
            </div>
          </div>
          {erro ? (
            <p className="text-xs text-destructive" role="alert">
              {erro}
            </p>
          ) : null}
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              disabled={salvando}
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={salvando}>
              {salvando ? "Salvando..." : "Cadastrar no Catálogo"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
