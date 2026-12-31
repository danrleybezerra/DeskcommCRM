"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, Trash } from "@/lib/ui/icons";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  especificacaoDoSubtipo,
  nomeParaTipo,
  opcoesParaTipo,
} from "@/lib/fire-equipments/abnt-defaults";
import type { RegraAbnt } from "./EquipamentoFormDialog";
import {
  QuickCatalogItemDialog,
  type CatalogProductOption,
} from "./QuickCatalogItemDialog";

interface CatalogMapItem {
  id: string;
  tipo: string;
  subtipo: string;
  capacidade: string;
  tipo_servico: "inspecao" | "recarga" | "teste_hidrostatico" | "manutencao";
  product_id: string;
  catalog_products?: CatalogProductOption | null;
}

const SERVICO_LABEL: Record<string, string> = {
  inspecao: "Inspeção",
  recarga: "Recarga",
  teste_hidrostatico: "Teste Hidrostático",
  manutencao: "Manutenção",
};

function formatarCentavos(cents: number | null | undefined): string {
  if (cents === null || cents === undefined) return "Sem preço";
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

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

  // Aba Catálogo & Preços ABNT
  const [aba, setAba] = useState("regras");
  const [mappings, setMappings] = useState<CatalogMapItem[]>([]);
  const [products, setProducts] = useState<CatalogProductOption[]>([]);
  const [mapTipo, setMapTipo] = useState("extintor");
  const [mapSubtipo, setMapSubtipo] = useState("");
  const [mapCapacidade, setMapCapacidade] = useState("");
  const [mapServico, setMapServico] = useState<
    "inspecao" | "recarga" | "teste_hidrostatico" | "manutencao"
  >("recarga");
  const [mapProductId, setMapProductId] = useState("");
  const [salvandoMap, setSalvandoMap] = useState(false);
  const [quickCatalogOpen, setQuickCatalogOpen] = useState(false);

  const carregarCatalogoMap = useCallback(async () => {
    const res = await fetch("/api/v1/fire-equipments/catalogo-map");
    if (!res.ok) return;
    const j = await res.json().catch(() => null);
    setMappings((j?.data?.mappings ?? []) as CatalogMapItem[]);
    setProducts((j?.data?.products ?? []) as CatalogProductOption[]);
  }, []);

  useEffect(() => {
    if (open) void carregarCatalogoMap();
  }, [open, carregarCatalogoMap]);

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

  async function salvarVinculoCatalogo() {
    if (!mapProductId) {
      toast.error("Selecione um item do Catálogo.");
      return;
    }
    setSalvandoMap(true);
    try {
      const res = await fetch("/api/v1/fire-equipments/catalogo-map", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tipo: mapTipo,
          subtipo: mapSubtipo,
          capacidade: mapCapacidade,
          tipo_servico: mapServico,
          product_id: mapProductId,
        }),
      });
      const j = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(j?.error?.message || "Erro ao vincular item do Catálogo.");
        return;
      }
      toast.success("Vínculo salvo!");
      void carregarCatalogoMap();
    } finally {
      setSalvandoMap(false);
    }
  }

  async function removerVinculoCatalogo(id: string) {
    const res = await fetch(
      `/api/v1/fire-equipments/catalogo-map?id=${encodeURIComponent(id)}`,
      { method: "DELETE" },
    );
    if (res.ok) {
      toast.success("Vínculo removido.");
      void carregarCatalogoMap();
    }
  }

  const mapOpcoes = opcoesParaTipo(mapTipo);
  const mapSpec = mapSubtipo ? especificacaoDoSubtipo(mapTipo, mapSubtipo) : null;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Regras, Checklists e Catálogo ABNT</DialogTitle>
          </DialogHeader>

          <Tabs value={aba} onValueChange={setAba}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="regras">Periodicidade e Checklist</TabsTrigger>
              <TabsTrigger value="catalogo">Catálogo e Preços ABNT</TabsTrigger>
            </TabsList>

            <TabsContent value="regras" className="space-y-4 pt-3">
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

              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                  Cancelar
                </Button>
                <Button type="button" disabled={salvando} onClick={() => void salvar()}>
                  {salvando ? "Salvando..." : "Salvar regra ABNT"}
                </Button>
              </DialogFooter>
            </TabsContent>

            <TabsContent value="catalogo" className="space-y-4 pt-3">
              <div className="space-y-3 rounded-md border bg-muted/20 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-muted-foreground">
                    Vincule cada equipamento e serviço a um item do Catálogo para gerar o valor e a Proposta Comercial automaticamente.
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setQuickCatalogOpen(true)}
                  >
                    <Plus className="mr-1 h-3.5 w-3.5" />
                    Novo item no Catálogo
                  </Button>
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label className="text-xs">Tipo</Label>
                    <select
                      value={mapTipo}
                      onChange={(e) => {
                        setMapTipo(e.target.value);
                        setMapSubtipo("");
                        setMapCapacidade("");
                      }}
                      className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs"
                    >
                      {regras.map((r) => (
                        <option key={r.tipo} value={r.tipo}>
                          {r.nome}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Serviço</Label>
                    <select
                      value={mapServico}
                      onChange={(e) =>
                        setMapServico(e.target.value as typeof mapServico)
                      }
                      className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs"
                    >
                      <option value="inspecao">Inspeção</option>
                      <option value="recarga">Recarga</option>
                      <option value="teste_hidrostatico">Teste Hidrostático</option>
                      <option value="manutencao">Manutenção</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Subtipo / Agente (opcional = qualquer)</Label>
                    <select
                      value={mapSubtipo}
                      onChange={(e) => {
                        setMapSubtipo(e.target.value);
                        setMapCapacidade("");
                      }}
                      className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs"
                    >
                      <option value="">Qualquer subtipo</option>
                      {mapOpcoes.subtipos.map((s) => (
                        <option key={s.nome} value={s.nome}>
                          {s.nome}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Carga / Especificação (opcional)</Label>
                    <select
                      value={mapCapacidade}
                      disabled={!mapSpec || mapSpec.capacidades.length === 0}
                      onChange={(e) => setMapCapacidade(e.target.value)}
                      className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs disabled:opacity-60"
                    >
                      <option value="">Qualquer especificação</option>
                      {(mapSpec?.capacidades ?? []).map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                  <div className="flex-1 space-y-1">
                    <Label className="text-xs">Item do Catálogo (Produtos/Serviços)</Label>
                    <select
                      value={mapProductId}
                      onChange={(e) => setMapProductId(e.target.value)}
                      className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs"
                    >
                      <option value="">Selecione um item...</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({formatarCentavos(p.price_cents)})
                        </option>
                      ))}
                    </select>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    disabled={salvandoMap || !mapProductId}
                    onClick={() => void salvarVinculoCatalogo()}
                  >
                    {salvandoMap ? "Vinculando..." : "Salvar vínculo"}
                  </Button>
                </div>
              </div>

              <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
                {mappings.length === 0 ? (
                  <p className="rounded border border-dashed p-4 text-center text-xs text-muted-foreground">
                    Nenhum vínculo cadastrado ainda.
                  </p>
                ) : (
                  mappings.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-2 rounded border p-2 text-xs"
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="outline">{SERVICO_LABEL[m.tipo_servico] ?? m.tipo_servico}</Badge>
                          <span className="font-medium">{nomeParaTipo(m.tipo)}</span>
                          {m.subtipo ? <span className="text-muted-foreground">· {m.subtipo}</span> : null}
                          {m.capacidade ? <span className="text-muted-foreground">· {m.capacidade}</span> : null}
                        </div>
                        <p className="text-muted-foreground">
                          Catálogo:{" "}
                          <strong className="text-foreground">
                            {m.catalog_products?.name || m.product_id}
                          </strong>{" "}
                          ({formatarCentavos(m.catalog_products?.price_cents)})
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void removerVinculoCatalogo(m.id)}
                        className="text-destructive hover:opacity-80"
                        title="Remover vínculo"
                      >
                        <Trash className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>

      <QuickCatalogItemDialog
        open={quickCatalogOpen}
        onOpenChange={setQuickCatalogOpen}
        sugestaoNome={[
          SERVICO_LABEL[mapServico],
          nomeParaTipo(mapTipo),
          mapSubtipo || null,
          mapCapacidade || null,
        ]
          .filter(Boolean)
          .join(" — ")}
        onCreated={(item) => {
          setProducts((prev) => [...prev, item]);
          setMapProductId(item.id);
        }}
      />
    </>
  );
}
