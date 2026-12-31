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
import { REGRAS_ABNT_PADRAO, adicionarMeses } from "@/lib/fire-equipments/abnt-defaults";

export interface EquipamentoItem {
  id: string;
  company_id?: string | null;
  contact_id?: string | null;
  tipo: string;
  subtipo?: string | null;
  norma_abnt?: string | null;
  numero_serie?: string | null;
  selo_inmetro?: string | null;
  numero_patrimonio?: string | null;
  localizacao?: string | null;
  capacidade?: string | null;
  capacidade_extintora?: string | null;
  fabricante?: string | null;
  ano_fabricacao?: number | null;
  status: "ativo" | "inativo" | "substituido";
  observacoes?: string | null;
  ultima_inspecao_em?: string | null;
  proxima_inspecao_em?: string | null;
  ultima_recarga_em?: string | null;
  proxima_recarga_em?: string | null;
  ultimo_teste_hidrostatico_em?: string | null;
  proximo_teste_hidrostatico_em?: string | null;
  antecedencia_dias?: number | null;
  status_vencimento?: string;
  proximo_vencimento?: string | null;
  servicos_pendentes?: string[];
  companies?: { id: string; trade_name?: string | null; legal_name?: string | null; cnpj?: string | null } | null;
  contacts?: { id: string; display_name?: string | null; name?: string | null; phone_number?: string | null } | null;
}

export interface RegraAbnt {
  id?: string;
  tipo: string;
  nome: string;
  norma_abnt: string;
  inspecao_meses: number | null;
  recarga_meses: number | null;
  teste_hidrostatico_meses: number | null;
  antecedencia_dias: number;
  checklist_template: Array<{ id: string; grupo: string; titulo: string; obrigatorio: boolean }>;
}

interface OpcaoSimples {
  id: string;
  label: string;
}

export function EquipamentoFormDialog({
  open,
  onOpenChange,
  regras,
  inicial,
  fixedCompanyId,
  fixedContactId,
  onSalvo,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  regras: RegraAbnt[];
  inicial?: EquipamentoItem | null;
  fixedCompanyId?: string;
  fixedContactId?: string;
  onSalvo: () => void;
}) {
  const listaRegras = regras.length > 0 ? regras : REGRAS_ABNT_PADRAO;
  const [tipo, setTipo] = useState("extintor");
  const [subtipo, setSubtipo] = useState("");
  const [normaAbnt, setNormaAbnt] = useState("ABNT NBR 12962");
  const [numeroSerie, setNumeroSerie] = useState("");
  const [seloInmetro, setSeloInmetro] = useState("");
  const [localizacao, setLocalizacao] = useState("");
  const [capacidade, setCapacidade] = useState("");
  const [fabricante, setFabricante] = useState("");
  const [anoFabricacao, setAnoFabricacao] = useState("");
  const [quantidade, setQuantidade] = useState("1");
  const [antecedenciaDias, setAntecedenciaDias] = useState("30");
  const [ultimaInspecao, setUltimaInspecao] = useState("");
  const [proximaInspecao, setProximaInspecao] = useState("");
  const [ultimaRecarga, setUltimaRecarga] = useState("");
  const [proximaRecarga, setProximaRecarga] = useState("");
  const [ultimoTeste, setUltimoTeste] = useState("");
  const [proximoTeste, setProximoTeste] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [companyId, setCompanyId] = useState(fixedCompanyId ?? "");
  const [contactId, setContactId] = useState(fixedContactId ?? "");
  const [empresas, setEmpresas] = useState<OpcaoSimples[]>([]);
  const [contatos, setContatos] = useState<OpcaoSimples[]>([]);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setErro(null);
    if (inicial) {
      setTipo(inicial.tipo);
      setSubtipo(inicial.subtipo ?? "");
      setNormaAbnt(inicial.norma_abnt ?? "");
      setNumeroSerie(inicial.numero_serie ?? "");
      setSeloInmetro(inicial.selo_inmetro ?? "");
      setLocalizacao(inicial.localizacao ?? "");
      setCapacidade(inicial.capacidade ?? "");
      setFabricante(inicial.fabricante ?? "");
      setAnoFabricacao(inicial.ano_fabricacao ? String(inicial.ano_fabricacao) : "");
      setAntecedenciaDias(String(inicial.antecedencia_dias ?? 30));
      setUltimaInspecao(inicial.ultima_inspecao_em ?? "");
      setProximaInspecao(inicial.proxima_inspecao_em ?? "");
      setUltimaRecarga(inicial.ultima_recarga_em ?? "");
      setProximaRecarga(inicial.proxima_recarga_em ?? "");
      setUltimoTeste(inicial.ultimo_teste_hidrostatico_em ?? "");
      setProximoTeste(inicial.proximo_teste_hidrostatico_em ?? "");
      setObservacoes(inicial.observacoes ?? "");
      setCompanyId(inicial.company_id ?? fixedCompanyId ?? "");
      setContactId(inicial.contact_id ?? fixedContactId ?? "");
      setQuantidade("1");
    } else {
      const r = listaRegras.find((x) => x.tipo === "extintor") ?? listaRegras[0];
      setTipo(r?.tipo ?? "extintor");
      setNormaAbnt(r?.norma_abnt ?? "ABNT NBR 12962");
      setAntecedenciaDias(String(r?.antecedencia_dias ?? 30));
      setSubtipo("");
      setNumeroSerie("");
      setSeloInmetro("");
      setLocalizacao("");
      setCapacidade("");
      setFabricante("");
      setAnoFabricacao("");
      setUltimaInspecao("");
      setProximaInspecao("");
      setUltimaRecarga("");
      setProximaRecarga("");
      setUltimoTeste("");
      setProximoTeste("");
      setObservacoes("");
      setCompanyId(fixedCompanyId ?? "");
      setContactId(fixedContactId ?? "");
      setQuantidade("1");
    }
  }, [open, inicial, fixedCompanyId, fixedContactId, listaRegras]);

  useEffect(() => {
    if (!open || (fixedCompanyId && fixedContactId)) return;
    if (!fixedCompanyId) {
      void fetch("/api/v1/companies?limit=100")
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => {
          const rows = Array.isArray(j?.data) ? (j.data as Array<Record<string, unknown>>) : [];
          setEmpresas(
            rows.map((e) => ({
              id: String(e.id),
              label: String(e.trade_name || e.legal_name || e.id),
            })),
          );
        })
        .catch(() => {});
    }
    if (!fixedContactId) {
      void fetch("/api/v1/contacts?limit=100")
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => {
          const rows = Array.isArray(j?.data) ? (j.data as Array<Record<string, unknown>>) : [];
          setContatos(
            rows.map((c) => ({
              id: String(c.id),
              label: String(c.display_name || c.name || c.phone_number || c.id),
            })),
          );
        })
        .catch(() => {});
    }
  }, [open, fixedCompanyId, fixedContactId]);

  const regraAtual = listaRegras.find((r) => r.tipo === tipo);

  function aoTrocarTipo(novoTipo: string) {
    setTipo(novoTipo);
    const r = listaRegras.find((x) => x.tipo === novoTipo);
    if (r) {
      setNormaAbnt(r.norma_abnt);
      setAntecedenciaDias(String(r.antecedencia_dias));
      if (ultimaInspecao) setProximaInspecao(adicionarMeses(ultimaInspecao, r.inspecao_meses) ?? "");
      if (ultimaRecarga) setProximaRecarga(adicionarMeses(ultimaRecarga, r.recarga_meses) ?? "");
      if (ultimoTeste) setProximoTeste(adicionarMeses(ultimoTeste, r.teste_hidrostatico_meses) ?? "");
    }
  }

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    if (!companyId && !contactId) {
      setErro("Selecione pelo menos uma empresa ou um contato.");
      return;
    }
    setSalvando(true);
    try {
      const payload: Record<string, unknown> = {
        company_id: companyId || null,
        contact_id: contactId || null,
        tipo,
        subtipo: subtipo.trim() || null,
        norma_abnt: normaAbnt.trim() || null,
        numero_serie: numeroSerie.trim() || null,
        selo_inmetro: seloInmetro.trim() || null,
        localizacao: localizacao.trim() || null,
        capacidade: capacidade.trim() || null,
        fabricante: fabricante.trim() || null,
        ano_fabricacao: anoFabricacao ? Number(anoFabricacao) : null,
        antecedencia_dias: Number(antecedenciaDias) || 30,
        ultima_inspecao_em: ultimaInspecao || null,
        proxima_inspecao_em: proximaInspecao || null,
        ultima_recarga_em: ultimaRecarga || null,
        proxima_recarga_em: proximaRecarga || null,
        ultimo_teste_hidrostatico_em: ultimoTeste || null,
        proximo_teste_hidrostatico_em: proximoTeste || null,
        observacoes: observacoes.trim() || null,
      };
      if (!inicial) payload.quantidade = Math.max(1, Math.min(100, Number(quantidade) || 1));

      const url = inicial ? `/api/v1/fire-equipments/${inicial.id}` : "/api/v1/fire-equipments";
      const res = await fetch(url, {
        method: inicial ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setErro(json?.error?.message || "Não foi possível salvar o equipamento.");
        return;
      }
      toast.success(inicial ? "Equipamento atualizado" : "Equipamento(s) cadastrado(s)");
      onOpenChange(false);
      onSalvo();
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {inicial ? "Editar equipamento" : "Novo equipamento (ABNT)"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={(e) => void salvar(e)} className="space-y-4">
          {!fixedCompanyId || !fixedContactId ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {!fixedCompanyId ? (
                <div className="space-y-1.5">
                  <Label htmlFor="eq-company">Empresa (opcional se tiver contato)</Label>
                  <select
                    id="eq-company"
                    value={companyId}
                    onChange={(e) => setCompanyId(e.target.value)}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="">Nenhuma</option>
                    {empresas.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}
              {!fixedContactId ? (
                <div className="space-y-1.5">
                  <Label htmlFor="eq-contact">Contato (opcional se tiver empresa)</Label>
                  <select
                    id="eq-contact"
                    value={contactId}
                    onChange={(e) => setContactId(e.target.value)}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="">Nenhum</option>
                    {contatos.map((ct) => (
                      <option key={ct.id} value={ct.id}>
                        {ct.label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}
            </div>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="eq-tipo">Tipo de equipamento</Label>
              <select
                id="eq-tipo"
                value={tipo}
                onChange={(e) => aoTrocarTipo(e.target.value)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                {listaRegras.map((r) => (
                  <option key={r.tipo} value={r.tipo}>
                    {r.nome}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="eq-norma">Norma ABNT</Label>
              <Input
                id="eq-norma"
                value={normaAbnt}
                onChange={(e) => setNormaAbnt(e.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="eq-subtipo">Subtipo / Agente (ex.: PQS ABC 6kg)</Label>
              <Input
                id="eq-subtipo"
                value={subtipo}
                onChange={(e) => setSubtipo(e.target.value)}
                placeholder="PQS ABC / CO2 / Tipo 2 15m"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="eq-local">Localização</Label>
              <Input
                id="eq-local"
                value={localizacao}
                onChange={(e) => setLocalizacao(e.target.value)}
                placeholder="Ex.: Hall 2º andar"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="eq-serie">Nº de Série</Label>
              <Input
                id="eq-serie"
                value={numeroSerie}
                onChange={(e) => setNumeroSerie(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="eq-selo">Selo INMETRO</Label>
              <Input
                id="eq-selo"
                value={seloInmetro}
                onChange={(e) => setSeloInmetro(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="eq-cap">Capacidade</Label>
              <Input
                id="eq-cap"
                value={capacidade}
                onChange={(e) => setCapacidade(e.target.value)}
                placeholder="6kg / 10L"
              />
            </div>
          </div>

          <div className="space-y-2 rounded-md border p-3">
            <p className="text-xs font-medium text-muted-foreground">
              Datas e periodicidade ABNT (calculadas automaticamente ao informar a última data, mas editáveis)
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label className="text-xs">Última inspeção</Label>
                <Input
                  type="date"
                  value={ultimaInspecao}
                  onChange={(e) => {
                    const v = e.target.value;
                    setUltimaInspecao(v);
                    if (v && regraAtual?.inspecao_meses) {
                      setProximaInspecao(adicionarMeses(v, regraAtual.inspecao_meses) ?? "");
                    }
                  }}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Próxima inspeção</Label>
                <Input
                  type="date"
                  value={proximaInspecao}
                  onChange={(e) => setProximaInspecao(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Última recarga / manutenção</Label>
                <Input
                  type="date"
                  value={ultimaRecarga}
                  onChange={(e) => {
                    const v = e.target.value;
                    setUltimaRecarga(v);
                    if (v && regraAtual?.recarga_meses) {
                      setProximaRecarga(adicionarMeses(v, regraAtual.recarga_meses) ?? "");
                    }
                  }}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Próxima recarga / manutenção</Label>
                <Input
                  type="date"
                  value={proximaRecarga}
                  onChange={(e) => setProximaRecarga(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Último teste hidrostático</Label>
                <Input
                  type="date"
                  value={ultimoTeste}
                  onChange={(e) => {
                    const v = e.target.value;
                    setUltimoTeste(v);
                    if (v && regraAtual?.teste_hidrostatico_meses) {
                      setProximoTeste(adicionarMeses(v, regraAtual.teste_hidrostatico_meses) ?? "");
                    }
                  }}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Próximo teste hidrostático</Label>
                <Input
                  type="date"
                  value={proximoTeste}
                  onChange={(e) => setProximoTeste(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="eq-ant">Antecedência do alerta (dias)</Label>
              <Input
                id="eq-ant"
                type="number"
                min={1}
                max={365}
                value={antecedenciaDias}
                onChange={(e) => setAntecedenciaDias(e.target.value)}
              />
            </div>
            {!inicial ? (
              <div className="space-y-1.5">
                <Label htmlFor="eq-qtd">Quantidade (cadastro em lote)</Label>
                <Input
                  id="eq-qtd"
                  type="number"
                  min={1}
                  max={100}
                  value={quantidade}
                  onChange={(e) => setQuantidade(e.target.value)}
                />
              </div>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="eq-obs">Observações</Label>
            <Input
              id="eq-obs"
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
            />
          </div>

          {erro ? (
            <p className="text-sm text-destructive" role="alert">
              {erro}
            </p>
          ) : null}

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={salvando}>
              {salvando ? "Salvando..." : inicial ? "Salvar alterações" : "Cadastrar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
