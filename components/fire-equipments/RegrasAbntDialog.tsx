"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, Trash } from "@/lib/ui/icons";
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
import type { RegraAbnt } from "./EquipamentoFormDialog";

export function RegrasAbntDialog({
  open,
  onOpenChange,
  regras,
  onSalvo,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  regras: RegraAbnt[];
  onSalvo: () => void;
}) {
  const [tipoSel, setTipoSel] = useState("extintor");
  const [inspecaoMeses, setInspecaoMeses] = useState("");
  const [recargaMeses, setRecargaMeses] = useState("");
  const [testeMeses, setTesteMeses] = useState("");
  const [antecedenciaDias, setAntecedenciaDias] = useState("30");
  const [checklist, setChecklist] = useState<
    Array<{ id: string; grupo: string; titulo: string; obrigatorio: boolean }>
  >([]);
  const [novoGrupo, setNovoGrupo] = useState("Condições gerais");
  const [novoTitulo, setNovoTitulo] = useState("");
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!open || regras.length === 0) return;
    const atual = regras.find((r) => r.tipo === tipoSel) ?? regras[0]!;
    setTipoSel(atual.tipo);
    setInspecaoMeses(atual.inspecao_meses ? String(atual.inspecao_meses) : "");
    setRecargaMeses(atual.recarga_meses ? String(atual.recarga_meses) : "");
    setTesteMeses(atual.teste_hidrostatico_meses ? String(atual.teste_hidrostatico_meses) : "");
    setAntecedenciaDias(String(atual.antecedencia_dias ?? 30));
    setChecklist(atual.checklist_template ?? []);
  }, [open, regras, tipoSel]);

  function adicionarItem() {
    if (!novoTitulo.trim()) return;
    setChecklist((prev) => [
      ...prev,
      {
        id: `custom-${Date.now()}`,
        grupo: novoGrupo.trim() || "Geral",
        titulo: novoTitulo.trim(),
        obrigatorio: true,
      },
    ]);
    setNovoTitulo("");
  }

  async function salvar() {
    setSalvando(true);
    try {
      const res = await fetch("/api/v1/fire-equipments/regras", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tipo: tipoSel,
          inspecao_meses: inspecaoMeses ? Number(inspecaoMeses) : null,
          recarga_meses: recargaMeses ? Number(recargaMeses) : null,
          teste_hidrostatico_meses: testeMeses ? Number(testeMeses) : null,
          antecedencia_dias: Number(antecedenciaDias) || 30,
          checklist_template: checklist,
        }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => null);
        toast.error(j?.error?.message || "Erro ao salvar regra ABNT.");
        return;
      }
      toast.success("Regra e checklist ABNT atualizados!");
      onSalvo();
      onOpenChange(false);
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Regras e Checklists ABNT (editáveis)</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Tipo de equipamento</Label>
            <select
              value={tipoSel}
              onChange={(e) => setTipoSel(e.target.value)}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              {regras.map((r) => (
                <option key={r.tipo} value={r.tipo}>
                  {r.nome} ({r.norma_abnt})
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <div className="space-y-1">
              <Label className="text-xs">Inspeção (meses)</Label>
              <Input
                type="number"
                min={1}
                value={inspecaoMeses}
                onChange={(e) => setInspecaoMeses(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Recarga/Manut. (meses)</Label>
              <Input
                type="number"
                min={1}
                value={recargaMeses}
                onChange={(e) => setRecargaMeses(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Teste Hidrost. (meses)</Label>
              <Input
                type="number"
                min={1}
                value={testeMeses}
                onChange={(e) => setTesteMeses(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Antecedência (dias)</Label>
              <Input
                type="number"
                min={1}
                max={365}
                value={antecedenciaDias}
                onChange={(e) => setAntecedenciaDias(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2 rounded-md border p-3">
            <Label className="text-sm font-semibold">
              Itens do Checklist ({checklist.length})
            </Label>
            <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
              {checklist.map((item, idx) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded border px-2 py-1.5 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <span className="font-semibold text-muted-foreground">[{item.grupo}]</span>{" "}
                    <span>{item.titulo}</span>
                  </div>
                  <label className="flex shrink-0 items-center gap-1">
                    <input
                      type="checkbox"
                      checked={item.obrigatorio}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setChecklist((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, obrigatorio: checked } : x)),
                        );
                      }}
                    />
                    <span>Obrig.</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setChecklist((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-destructive hover:opacity-80"
                    title="Remover item"
                  >
                    <Trash className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="grid gap-2 pt-2 sm:grid-cols-3">
              <Input
                value={novoGrupo}
                onChange={(e) => setNovoGrupo(e.target.value)}
                placeholder="Grupo"
                className="h-8 text-xs"
              />
              <Input
                value={novoTitulo}
                onChange={(e) => setNovoTitulo(e.target.value)}
                placeholder="Novo ponto de verificação..."
                className="h-8 text-xs sm:col-span-2"
              />
            </div>
            <Button type="button" size="sm" variant="outline" onClick={adicionarItem}>
              <Plus className="mr-1 h-3.5 w-3.5" />
              Adicionar item ao checklist
            </Button>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button type="button" disabled={salvando} onClick={() => void salvar()}>
            {salvando ? "Salvando..." : "Salvar regra ABNT"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
