"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Copy, Plus, Trash } from "@/lib/ui/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  REGRAS_ABNT_PADRAO,
  adicionarMeses,
  capacidadesExtintorasPara,
  especificacaoDoSubtipo,
  opcoesParaTipo,
} from "@/lib/fire-equipments/abnt-defaults";
import type { EquipamentoItem, RegraAbnt } from "./EquipamentoFormDialog";
import { SeletorDeCliente } from "./SeletorDeCliente";

const OPCAO_OUTRO = "__outro__";

interface ItemLote {
  localId: string;
  tipo: string;
  tipoNome: string;
  subtipo: string;
  capacidade: string;
  capacidade_extintora: string;
  numero_serie: string;
  selo_inmetro: string;
  numero_patrimonio: string;
  localizacao: string;
  antecedencia_dias: number;
  ultima_inspecao_em: string;
  proxima_inspecao_em: string;
  ultima_recarga_em: string;
  proxima_recarga_em: string;
  ultimo_teste_hidrostatico_em: string;
  proximo_teste_hidrostatico_em: string;
  observacoes: string;
}

export function EquipamentoEditorPage({
  mode,
  equipmentId,
  initialCompanyId,
  initialContactId,
}: {
  mode: "create" | "edit";
  equipmentId?: string;
  initialCompanyId?: string;
  initialContactId?: string;
}) {
  const router = useRouter();
  const [regras, setRegras] = useState<RegraAbnt[]>([]);
  const [carregando, setCarregando] = useState(mode === "edit");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  // Cliente no cabeçalho
  const [companyId, setCompanyId] = useState<string | null>(initialCompanyId || null);
  const [contactId, setContactId] = useState<string | null>(initialContactId || null);

  // Campos do formulário de equipamento
  const [tipo, setTipo] = useState("extintor");
  const [subtipoSel, setSubtipoSel] = useState("");
  const [subtipoOutro, setSubtipoOutro] = useState("");
  const [capacidadeSel, setCapacidadeSel] = useState("");
  const [capacidadeOutro, setCapacidadeOutro] = useState("");
  const [capacidadeExtintoraSel, setCapacidadeExtintoraSel] = useState("");
  const [capacidadeExtintoraOutro, setCapacidadeExtintoraOutro] = useState("");
  const [numeroSerie, setNumeroSerie] = useState("");
  const [seloInmetro, setSeloInmetro] = useState("");
  const [numeroPatrimonio, setNumeroPatrimonio] = useState("");
  const [localizacao, setLocalizacao] = useState("");
  const [antecedenciaDias, setAntecedenciaDias] = useState("30");
  const [ultimaInspecao, setUltimaInspecao] = useState("");
  const [proximaInspecao, setProximaInspecao] = useState("");
  const [ultimaRecarga, setUltimaRecarga] = useState("");
  const [proximaRecarga, setProximaRecarga] = useState("");
  const [ultimoTeste, setUltimoTeste] = useState("");
  const [proximoTeste, setProximoTeste] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [quantidade, setQuantidade] = useState("1");

  // Tabela de lote (apenas no modo create)
  const [itensLote, setItensLote] = useState<ItemLote[]>([]);

  const listaRegras = useMemo(
    () => (regras.length > 0 ? regras : REGRAS_ABNT_PADRAO),
    [regras],
  );
  const regraAtual = listaRegras.find((r) => r.tipo === tipo);
  const opcoes = opcoesParaTipo(tipo);
  const specSubtipo =
    subtipoSel && subtipoSel !== OPCAO_OUTRO
      ? especificacaoDoSubtipo(tipo, subtipoSel)
      : null;
  const subtipoCustom = subtipoSel === OPCAO_OUTRO;
  const mostrarCapacidade = Boolean(
    specSubtipo?.usaCapacidade ||
      opcoes.sempreUsaCapacidade ||
      (subtipoCustom &&
        (tipo === "extintor" ||
          tipo === "mangueira" ||
          tipo === "hidrante" ||
          tipo === "iluminacao" ||
          tipo === "sprinkler" ||
          tipo === "porta_corta_fogo" ||
          tipo === "spda")),
  );
  const labelCapacidade =
    specSubtipo?.labelCapacidade ?? opcoes.labelCapacidadePadrao;
  const listaCapacidades = specSubtipo?.capacidades ?? [];
  const mostrarCapacidadeExtintora = Boolean(opcoes.usaCapacidadeExtintora);
  const listaCapExtintora = specSubtipo
    ? capacidadesExtintorasPara(
        tipo,
        specSubtipo.nome,
        capacidadeSel === OPCAO_OUTRO ? "" : capacidadeSel,
      )
    : [];

  useEffect(() => {
    void fetch("/api/v1/fire-equipments/regras")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (Array.isArray(j?.data?.rules)) {
          setRegras(j.data.rules as RegraAbnt[]);
        }
      })
      .catch(() => {});
  }, []);

  // Hidrata no modo edit
  useEffect(() => {
    if (mode !== "edit" || !equipmentId) return;
    let cancelado = false;
    setCarregando(true);
    void fetch(`/api/v1/fire-equipments/${encodeURIComponent(equipmentId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (cancelado) return;
        const eq = j?.data as EquipamentoItem | undefined;
        if (!eq) {
          setErro("Equipamento não encontrado.");
          return;
        }
        setCompanyId(eq.company_id ?? null);
        setContactId(eq.contact_id ?? null);
        setTipo(eq.tipo);

        const opc = opcoesParaTipo(eq.tipo);
        const sub = eq.subtipo ?? "";
        const spec = sub ? opc.subtipos.find((s) => s.nome === sub) : undefined;
        if (!sub) {
          setSubtipoSel("");
          setSubtipoOutro("");
        } else if (spec) {
          setSubtipoSel(sub);
          setSubtipoOutro("");
        } else {
          setSubtipoSel(OPCAO_OUTRO);
          setSubtipoOutro(sub);
        }

        const cap = eq.capacidade ?? "";
        if (!cap) {
          setCapacidadeSel("");
          setCapacidadeOutro("");
        } else if (spec?.capacidades.includes(cap)) {
          setCapacidadeSel(cap);
          setCapacidadeOutro("");
        } else {
          setCapacidadeSel(OPCAO_OUTRO);
          setCapacidadeOutro(cap);
        }

        const capExt = eq.capacidade_extintora ?? "";
        const opcsExt = spec
          ? capacidadesExtintorasPara(eq.tipo, spec.nome, cap)
          : [];
        if (!capExt) {
          setCapacidadeExtintoraSel("");
          setCapacidadeExtintoraOutro("");
        } else if (opcsExt.includes(capExt)) {
          setCapacidadeExtintoraSel(capExt);
          setCapacidadeExtintoraOutro("");
        } else {
          setCapacidadeExtintoraSel(OPCAO_OUTRO);
          setCapacidadeExtintoraOutro(capExt);
        }

        setNumeroSerie(eq.numero_serie ?? "");
        setSeloInmetro(eq.selo_inmetro ?? "");
        setNumeroPatrimonio(eq.numero_patrimonio ?? "");
        setLocalizacao(eq.localizacao ?? "");
        setAntecedenciaDias(String(eq.antecedencia_dias ?? 30));
        setUltimaInspecao(eq.ultima_inspecao_em ?? "");
        setProximaInspecao(eq.proxima_inspecao_em ?? "");
        setUltimaRecarga(eq.ultima_recarga_em ?? "");
        setProximaRecarga(eq.proxima_recarga_em ?? "");
        setUltimoTeste(eq.ultimo_teste_hidrostatico_em ?? "");
        setProximoTeste(eq.proximo_teste_hidrostatico_em ?? "");
        setObservacoes(eq.observacoes ?? "");
      })
      .catch(() => {
        if (!cancelado) setErro("Não foi possível carregar o equipamento.");
      })
      .finally(() => {
        if (!cancelado) setCarregando(false);
      });

    return () => {
      cancelado = true;
    };
  }, [mode, equipmentId]);

  function aoTrocarTipo(novoTipo: string) {
    setTipo(novoTipo);
    setSubtipoSel("");
    setSubtipoOutro("");
    setCapacidadeSel("");
    setCapacidadeOutro("");
    setCapacidadeExtintoraSel("");
    setCapacidadeExtintoraOutro("");
    const opc = opcoesParaTipo(novoTipo);
    if (!opc.usaSeloInmetro) {
      setSeloInmetro("");
    }
    const r = listaRegras.find((x) => x.tipo === novoTipo);
    if (r) setAntecedenciaDias(String(r.antecedencia_dias));
    if (!opc.datas.inspecao) {
      setUltimaInspecao("");
      setProximaInspecao("");
    } else if (ultimaInspecao && r?.inspecao_meses) {
      setProximaInspecao(adicionarMeses(ultimaInspecao, r.inspecao_meses) ?? "");
    }
    if (!opc.datas.recarga) {
      setUltimaRecarga("");
      setProximaRecarga("");
    } else if (ultimaRecarga && r?.recarga_meses) {
      setProximaRecarga(adicionarMeses(ultimaRecarga, r.recarga_meses) ?? "");
    }
    if (!opc.datas.teste) {
      setUltimoTeste("");
      setProximoTeste("");
    } else if (ultimoTeste && r?.teste_hidrostatico_meses) {
      setProximoTeste(adicionarMeses(ultimoTeste, r.teste_hidrostatico_meses) ?? "");
    }
  }

  function aoTrocarSubtipo(novoSub: string) {
    setSubtipoSel(novoSub);
    setSubtipoOutro("");
    setCapacidadeSel("");
    setCapacidadeOutro("");
    setCapacidadeExtintoraSel("");
    setCapacidadeExtintoraOutro("");
  }

  function aoTrocarCapacidade(novaCap: string) {
    setCapacidadeSel(novaCap);
    setCapacidadeOutro("");
    if (mostrarCapacidadeExtintora) {
      if (novaCap && novaCap !== OPCAO_OUTRO && specSubtipo) {
        const opcsExt = capacidadesExtintorasPara(tipo, specSubtipo.nome, novaCap);
        if (opcsExt.length === 1 && opcsExt[0]) {
          setCapacidadeExtintoraSel(opcsExt[0]);
          setCapacidadeExtintoraOutro("");
        } else if (
          capacidadeExtintoraSel &&
          capacidadeExtintoraSel !== OPCAO_OUTRO &&
          !opcsExt.includes(capacidadeExtintoraSel)
        ) {
          setCapacidadeExtintoraSel("");
        }
      } else {
        setCapacidadeExtintoraSel("");
        setCapacidadeExtintoraOutro("");
      }
    }
  }

  function resolverSubtipo(): string {
    if (opcoes.subtipos.length === 0) return subtipoOutro.trim();
    return subtipoSel === OPCAO_OUTRO ? subtipoOutro.trim() : subtipoSel.trim();
  }

  function resolverCapacidade(): string {
    if (!mostrarCapacidade) return "";
    if (subtipoCustom || listaCapacidades.length === 0) {
      return capacidadeOutro.trim();
    }
    return capacidadeSel === OPCAO_OUTRO
      ? capacidadeOutro.trim()
      : capacidadeSel.trim();
  }

  function resolverCapacidadeExtintora(): string {
    if (!mostrarCapacidadeExtintora) return "";
    if (subtipoCustom || listaCapExtintora.length === 0) {
      return capacidadeExtintoraOutro.trim();
    }
    return capacidadeExtintoraSel === OPCAO_OUTRO
      ? capacidadeExtintoraOutro.trim()
      : capacidadeExtintoraSel.trim();
  }

  function montarItensDoFormulario(): ItemLote[] {
    const qtd = Math.max(1, Math.min(100, Number(quantidade) || 1));
    const sub = resolverSubtipo();
    const cap = resolverCapacidade();
    const capExt = resolverCapacidadeExtintora();
    const ant = Number(antecedenciaDias) || 30;
    const tipoNome = regraAtual?.nome ?? tipo;
    const baseId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    return Array.from({ length: qtd }, (_, idx) => {
      const loc =
        qtd > 1 && localizacao.trim()
          ? `${localizacao.trim()} #${idx + 1}`
          : localizacao.trim();
      const serie =
        qtd === 1
          ? numeroSerie.trim()
          : numeroSerie.trim()
            ? `${numeroSerie.trim()}-${idx + 1}`
            : "";
      return {
        localId: `${baseId}-${idx}`,
        tipo,
        tipoNome,
        subtipo: sub,
        capacidade: cap,
        capacidade_extintora: capExt,
        numero_serie: serie,
        selo_inmetro:
          qtd === 1 && opcoes.usaSeloInmetro ? seloInmetro.trim() : "",
        numero_patrimonio: qtd === 1 ? numeroPatrimonio.trim() : "",
        localizacao: loc,
        antecedencia_dias: ant,
        ultima_inspecao_em: ultimaInspecao,
        proxima_inspecao_em: proximaInspecao,
        ultima_recarga_em: ultimaRecarga,
        proxima_recarga_em: proximaRecarga,
        ultimo_teste_hidrostatico_em: ultimoTeste,
        proximo_teste_hidrostatico_em: proximoTeste,
        observacoes: observacoes.trim(),
      };
    });
  }

  function adicionarALista() {
    setErro(null);
    const novos = montarItensDoFormulario();
    setItensLote((prev) => [...prev, ...novos]);
    setNumeroSerie("");
    setSeloInmetro("");
    setNumeroPatrimonio("");
    setLocalizacao("");
    setQuantidade("1");
    toast.success(
      novos.length === 1
        ? "Equipamento adicionado à lista."
        : `${novos.length} equipamentos adicionados à lista.`,
    );
  }

  function atualizarLinha(localId: string, patch: Partial<ItemLote>) {
    setItensLote((prev) =>
      prev.map((item) => (item.localId === localId ? { ...item, ...patch } : item)),
    );
  }

  function duplicarLinha(item: ItemLote) {
    setItensLote((prev) => [
      ...prev,
      {
        ...item,
        localId: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        numero_serie: "",
        selo_inmetro: "",
        numero_patrimonio: "",
      },
    ]);
  }

  function removerLinha(localId: string) {
    setItensLote((prev) => prev.filter((item) => item.localId !== localId));
  }

  async function salvarTodos() {
    setErro(null);
    if (!companyId && !contactId) {
      setErro("Selecione um cliente (empresa ou contato) no cabeçalho antes de salvar.");
      return;
    }

    const listaFinal =
      itensLote.length > 0 ? itensLote : montarItensDoFormulario();

    setSalvando(true);
    try {
      const payload = {
        items: listaFinal.map((it) => ({
          company_id: companyId,
          contact_id: contactId,
          tipo: it.tipo,
          subtipo: it.subtipo || null,
          capacidade: it.capacidade || null,
          capacidade_extintora: it.capacidade_extintora || null,
          numero_serie: it.numero_serie || null,
          selo_inmetro: opcoesParaTipo(it.tipo).usaSeloInmetro
            ? it.selo_inmetro || null
            : null,
          numero_patrimonio: it.numero_patrimonio || null,
          localizacao: it.localizacao || null,
          antecedencia_dias: it.antecedencia_dias || 30,
          ultima_inspecao_em: it.ultima_inspecao_em || null,
          proxima_inspecao_em: it.proxima_inspecao_em || null,
          ultima_recarga_em: it.ultima_recarga_em || null,
          proxima_recarga_em: it.proxima_recarga_em || null,
          ultimo_teste_hidrostatico_em: it.ultimo_teste_hidrostatico_em || null,
          proximo_teste_hidrostatico_em: it.proximo_teste_hidrostatico_em || null,
          observacoes: it.observacoes || null,
          quantidade: 1,
        })),
      };

      const res = await fetch("/api/v1/fire-equipments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setErro(json?.error?.message || "Não foi possível salvar os equipamentos.");
        return;
      }
      const total = json?.data?.count ?? listaFinal.length;
      toast.success(
        total === 1
          ? "Equipamento cadastrado com sucesso!"
          : `${total} equipamentos cadastrados com sucesso!`,
      );
      router.push("/app/equipamentos");
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  async function salvarEdicao() {
    if (!equipmentId) return;
    setErro(null);
    if (!companyId && !contactId) {
      setErro("Selecione um cliente (empresa ou contato) no cabeçalho antes de salvar.");
      return;
    }

    setSalvando(true);
    try {
      const payload = {
        company_id: companyId,
        contact_id: contactId,
        tipo,
        subtipo: resolverSubtipo() || null,
        capacidade: resolverCapacidade() || null,
        capacidade_extintora: resolverCapacidadeExtintora() || null,
        numero_serie: numeroSerie.trim() || null,
        selo_inmetro: opcoes.usaSeloInmetro ? seloInmetro.trim() || null : null,
        numero_patrimonio: numeroPatrimonio.trim() || null,
        localizacao: localizacao.trim() || null,
        antecedencia_dias: Number(antecedenciaDias) || 30,
        ultima_inspecao_em: ultimaInspecao || null,
        proxima_inspecao_em: proximaInspecao || null,
        ultima_recarga_em: ultimaRecarga || null,
        proxima_recarga_em: proximaRecarga || null,
        ultimo_teste_hidrostatico_em: ultimoTeste || null,
        proximo_teste_hidrostatico_em: proximoTeste || null,
        observacoes: observacoes.trim() || null,
      };

      const res = await fetch(`/api/v1/fire-equipments/${encodeURIComponent(equipmentId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setErro(json?.error?.message || "Não foi possível atualizar o equipamento.");
        return;
      }
      toast.success("Equipamento atualizado!");
      router.push("/app/equipamentos");
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  const temDatas =
    Boolean(opcoes.datas.inspecao) ||
    Boolean(opcoes.datas.recarga) ||
    Boolean(opcoes.datas.teste);
  const algumUsaInmetro = itensLote.some(
    (i) => opcoesParaTipo(i.tipo).usaSeloInmetro,
  );

  if (carregando) {
    return (
      <div className="p-4 text-sm text-muted-foreground md:p-6">
        Carregando equipamento...
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 p-4 md:p-6">
      {/* Barra superior */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            href="/app/equipamentos"
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar para Equipamentos
          </Link>
          <h1 className="text-xl font-semibold tracking-tight md:text-2xl">
            {mode === "edit" ? "Editar equipamento" : "Cadastrar equipamentos"}
          </h1>
        </div>
        {mode === "create" ? (
          <Button
            type="button"
            disabled={salvando || (!companyId && !contactId)}
            onClick={() => void salvarTodos()}
          >
            {salvando
              ? "Salvando..."
              : itensLote.length > 0
                ? `Salvar todos (${itensLote.length})`
                : "Salvar equipamento"}
          </Button>
        ) : (
          <Button
            type="button"
            disabled={salvando || (!companyId && !contactId)}
            onClick={() => void salvarEdicao()}
          >
            {salvando ? "Salvando..." : "Salvar alterações"}
          </Button>
        )}
      </div>

      {erro ? (
        <div
          className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          role="alert"
        >
          {erro}
        </div>
      ) : null}

      {/* Cabeçalho do Cliente */}
      <Card className="p-4">
        <SeletorDeCliente
          companyId={companyId}
          contactId={contactId}
          disabled={salvando}
          onChange={({ companyId: cid, contactId: ctid }) => {
            setCompanyId(cid);
            setContactId(ctid);
            setErro(null);
          }}
        />
      </Card>

      {/* Formulário do equipamento */}
      <Card className="space-y-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">
            {mode === "edit" ? "Dados do equipamento" : "Adicionar equipamento à lista"}
          </h2>
          {regraAtual ? (
            <Badge variant="outline" className="text-[11px]">
              Regra aplicada automaticamente
            </Badge>
          ) : null}
        </div>

        {/* Linha 1: Tipo | Subtipo/Agente | Carga/Especificação | Capacidade Extintora */}
        <div
          className={`grid gap-3 ${
            mostrarCapacidade && mostrarCapacidadeExtintora
              ? "sm:grid-cols-2 lg:grid-cols-4"
              : mostrarCapacidade
                ? "sm:grid-cols-3"
                : "sm:grid-cols-2"
          }`}
        >
          <div className="space-y-1.5">
            <Label htmlFor="eq-tipo">Tipo de equipamento</Label>
            <select
              id="eq-tipo"
              value={tipo}
              disabled={salvando}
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
            <Label htmlFor="eq-subtipo">{opcoes.labelSubtipo}</Label>
            {opcoes.subtipos.length > 0 ? (
              <div className="space-y-1.5">
                <select
                  id="eq-subtipo"
                  value={subtipoSel}
                  disabled={salvando}
                  onChange={(e) => aoTrocarSubtipo(e.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="">Selecione...</option>
                  {opcoes.subtipos.map((s) => (
                    <option key={s.nome} value={s.nome}>
                      {s.nome}
                    </option>
                  ))}
                  <option value={OPCAO_OUTRO}>Outro (digitar)</option>
                </select>
                {subtipoSel === OPCAO_OUTRO ? (
                  <Input
                    value={subtipoOutro}
                    disabled={salvando}
                    onChange={(e) => setSubtipoOutro(e.target.value)}
                    placeholder="Especifique o subtipo/agente"
                  />
                ) : null}
              </div>
            ) : (
              <Input
                id="eq-subtipo"
                value={subtipoOutro}
                disabled={salvando}
                onChange={(e) => setSubtipoOutro(e.target.value)}
                placeholder="Descreva o subtipo"
              />
            )}
          </div>

          {mostrarCapacidade ? (
            <div className="space-y-1.5">
              <Label htmlFor="eq-cap">{labelCapacidade}</Label>
              {!subtipoSel && opcoes.subtipos.length > 0 ? (
                <select
                  id="eq-cap"
                  disabled
                  value=""
                  className="h-10 w-full rounded-md border border-input bg-muted/50 px-3 text-sm text-muted-foreground"
                >
                  <option value="">Selecione o subtipo primeiro...</option>
                </select>
              ) : listaCapacidades.length > 0 ? (
                <div className="space-y-1.5">
                  <select
                    id="eq-cap"
                    value={capacidadeSel}
                    disabled={salvando}
                    onChange={(e) => aoTrocarCapacidade(e.target.value)}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="">Selecione...</option>
                    {listaCapacidades.map((cap) => (
                      <option key={cap} value={cap}>
                        {cap}
                      </option>
                    ))}
                    <option value={OPCAO_OUTRO}>Outro (digitar)</option>
                  </select>
                  {capacidadeSel === OPCAO_OUTRO ? (
                    <Input
                      value={capacidadeOutro}
                      disabled={salvando}
                      onChange={(e) => setCapacidadeOutro(e.target.value)}
                      placeholder="Ex.: 10 kg / 40 m"
                    />
                  ) : null}
                </div>
              ) : (
                <Input
                  id="eq-cap"
                  value={capacidadeOutro}
                  disabled={salvando}
                  onChange={(e) => setCapacidadeOutro(e.target.value)}
                  placeholder="Informe a especificação"
                />
              )}
            </div>
          ) : null}

          {mostrarCapacidadeExtintora ? (
            <div className="space-y-1.5">
              <Label htmlFor="eq-cap-ext">Capacidade Extintora (ABNT)</Label>
              {!subtipoSel ? (
                <select
                  id="eq-cap-ext"
                  disabled
                  value=""
                  className="h-10 w-full rounded-md border border-input bg-muted/50 px-3 text-sm text-muted-foreground"
                >
                  <option value="">Selecione o agente primeiro...</option>
                </select>
              ) : subtipoCustom ? (
                <Input
                  id="eq-cap-ext"
                  value={capacidadeExtintoraOutro}
                  disabled={salvando}
                  onChange={(e) => setCapacidadeExtintoraOutro(e.target.value)}
                  placeholder="Ex.: 2-A:20-B:C"
                />
              ) : specSubtipo && !capacidadeSel ? (
                <select
                  id="eq-cap-ext"
                  disabled
                  value=""
                  className="h-10 w-full rounded-md border border-input bg-muted/50 px-3 text-sm text-muted-foreground"
                >
                  <option value="">Selecione a carga primeiro...</option>
                </select>
              ) : listaCapExtintora.length > 0 ? (
                <div className="space-y-1.5">
                  <select
                    id="eq-cap-ext"
                    value={capacidadeExtintoraSel}
                    disabled={salvando}
                    onChange={(e) => {
                      setCapacidadeExtintoraSel(e.target.value);
                      if (e.target.value !== OPCAO_OUTRO) {
                        setCapacidadeExtintoraOutro("");
                      }
                    }}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="">Selecione...</option>
                    {listaCapExtintora.map((ce) => (
                      <option key={ce} value={ce}>
                        {ce}
                      </option>
                    ))}
                    <option value={OPCAO_OUTRO}>Outro (digitar)</option>
                  </select>
                  {capacidadeExtintoraSel === OPCAO_OUTRO ? (
                    <Input
                      value={capacidadeExtintoraOutro}
                      disabled={salvando}
                      onChange={(e) => setCapacidadeExtintoraOutro(e.target.value)}
                      placeholder="Ex.: 2-A:20-B:C"
                    />
                  ) : null}
                </div>
              ) : (
                <Input
                  id="eq-cap-ext"
                  value={capacidadeExtintoraOutro}
                  disabled={salvando}
                  onChange={(e) => setCapacidadeExtintoraOutro(e.target.value)}
                  placeholder="Ex.: 2-A:20-B:C"
                />
              )}
            </div>
          ) : null}
        </div>

        {/* Linha 2: Identificadores */}
        <div
          className={`grid gap-3 ${
            opcoes.usaSeloInmetro ? "sm:grid-cols-3" : "sm:grid-cols-2"
          }`}
        >
          <div className="space-y-1.5">
            <Label htmlFor="eq-serie">Nº de Série</Label>
            <Input
              id="eq-serie"
              value={numeroSerie}
              disabled={salvando}
              onChange={(e) => setNumeroSerie(e.target.value)}
            />
          </div>
          {opcoes.usaSeloInmetro ? (
            <div className="space-y-1.5">
              <Label htmlFor="eq-selo">Selo INMETRO</Label>
              <Input
                id="eq-selo"
                value={seloInmetro}
                disabled={salvando}
                onChange={(e) => setSeloInmetro(e.target.value)}
              />
            </div>
          ) : null}
          <div className="space-y-1.5">
            <Label htmlFor="eq-patrimonio">Nº Patrimônio</Label>
            <Input
              id="eq-patrimonio"
              value={numeroPatrimonio}
              disabled={salvando}
              onChange={(e) => setNumeroPatrimonio(e.target.value)}
            />
          </div>
        </div>

        {/* Linha 3: Localização 100% */}
        <div className="space-y-1.5">
          <Label htmlFor="eq-local">Localização</Label>
          <Input
            id="eq-local"
            value={localizacao}
            disabled={salvando}
            onChange={(e) => setLocalizacao(e.target.value)}
            placeholder="Ex.: Hall do 2º andar, próximo à escada de emergência"
          />
        </div>

        {/* Datas dinâmicas por tipo */}
        {temDatas ? (
          <div className="space-y-2 rounded-md border border-border bg-muted/20 p-3">
            <p className="text-xs font-medium text-muted-foreground">
              Datas de vencimento (calculadas automaticamente ao informar a última data, mas editáveis)
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {opcoes.datas.inspecao ? (
                <>
                  <div className="space-y-1">
                    <Label className="text-xs">Última {opcoes.datas.inspecao}</Label>
                    <Input
                      type="date"
                      value={ultimaInspecao}
                      disabled={salvando}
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
                    <Label className="text-xs">Próxima {opcoes.datas.inspecao}</Label>
                    <Input
                      type="date"
                      value={proximaInspecao}
                      disabled={salvando}
                      onChange={(e) => setProximaInspecao(e.target.value)}
                    />
                  </div>
                </>
              ) : null}

              {opcoes.datas.recarga ? (
                <>
                  <div className="space-y-1">
                    <Label className="text-xs">Última {opcoes.datas.recarga}</Label>
                    <Input
                      type="date"
                      value={ultimaRecarga}
                      disabled={salvando}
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
                    <Label className="text-xs">Próxima {opcoes.datas.recarga}</Label>
                    <Input
                      type="date"
                      value={proximaRecarga}
                      disabled={salvando}
                      onChange={(e) => setProximaRecarga(e.target.value)}
                    />
                  </div>
                </>
              ) : null}

              {opcoes.datas.teste ? (
                <>
                  <div className="space-y-1">
                    <Label className="text-xs">Último {opcoes.datas.teste}</Label>
                    <Input
                      type="date"
                      value={ultimoTeste}
                      disabled={salvando}
                      onChange={(e) => {
                        const v = e.target.value;
                        setUltimoTeste(v);
                        if (v && regraAtual?.teste_hidrostatico_meses) {
                          setProximoTeste(
                            adicionarMeses(v, regraAtual.teste_hidrostatico_meses) ?? "",
                          );
                        }
                      }}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Próximo {opcoes.datas.teste}</Label>
                    <Input
                      type="date"
                      value={proximoTeste}
                      disabled={salvando}
                      onChange={(e) => setProximoTeste(e.target.value)}
                    />
                  </div>
                </>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* Antecedência / Observações / Quantidade */}
        <div
          className={`grid gap-3 ${
            mode === "create" ? "sm:grid-cols-4" : "sm:grid-cols-3"
          }`}
        >
          <div className="space-y-1.5">
            <Label htmlFor="eq-ant">Antecedência do alerta (dias)</Label>
            <Input
              id="eq-ant"
              type="number"
              min={1}
              max={365}
              value={antecedenciaDias}
              disabled={salvando}
              onChange={(e) => setAntecedenciaDias(e.target.value)}
            />
          </div>
          {mode === "create" ? (
            <div className="space-y-1.5">
              <Label htmlFor="eq-qtd">Quantidade</Label>
              <Input
                id="eq-qtd"
                type="number"
                min={1}
                max={100}
                value={quantidade}
                disabled={salvando}
                onChange={(e) => setQuantidade(e.target.value)}
              />
            </div>
          ) : null}
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="eq-obs">Observações</Label>
            <Input
              id="eq-obs"
              value={observacoes}
              disabled={salvando}
              onChange={(e) => setObservacoes(e.target.value)}
              placeholder="Anotações opcionais"
            />
          </div>
        </div>

        {mode === "create" ? (
          <div className="flex justify-end">
            <Button
              type="button"
              variant="secondary"
              disabled={salvando}
              onClick={adicionarALista}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Adicionar à lista
            </Button>
          </div>
        ) : null}
      </Card>

      {/* Tabela de revisão em lote (apenas modo create) */}
      {mode === "create" ? (
        <Card className="space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold">
                Equipamentos na lista ({itensLote.length})
              </h2>
              <p className="text-xs text-muted-foreground">
                Você pode editar Nº de Série, Selo INMETRO, Nº Patrimônio e Localização direto na lista antes de salvar.
              </p>
            </div>
            {itensLote.length > 0 ? (
              <Button
                type="button"
                disabled={salvando || (!companyId && !contactId)}
                onClick={() => void salvarTodos()}
              >
                {salvando ? "Salvando..." : `Salvar todos (${itensLote.length})`}
              </Button>
            ) : null}
          </div>

          {itensLote.length === 0 ? (
            <p className="rounded-md border border-dashed p-6 text-center text-xs text-muted-foreground">
              Nenhum item na lista ainda. Preencha o formulário acima e clique em{" "}
              <strong>Adicionar à lista</strong> para cadastrar vários equipamentos de uma vez (ou clique em{" "}
              <strong>Salvar equipamento</strong> no topo para salvar um único item).
            </p>
          ) : (
            <>
              {/* Desktop: tabela */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="border-b bg-muted/40 text-left text-muted-foreground">
                      <th className="p-2 font-medium">Tipo / Especificação</th>
                      <th className="p-2 font-medium">Nº de Série</th>
                      {algumUsaInmetro ? (
                        <th className="p-2 font-medium">Selo INMETRO</th>
                      ) : null}
                      <th className="p-2 font-medium">Nº Patrimônio</th>
                      <th className="p-2 font-medium">Localização</th>
                      <th className="p-2 text-right font-medium">Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {itensLote.map((item) => {
                      const usaInmetro = opcoesParaTipo(item.tipo).usaSeloInmetro;
                      return (
                        <tr key={item.localId} className="border-b last:border-b-0">
                          <td className="p-2 align-middle">
                            <div className="font-medium">{item.tipoNome}</div>
                            <div className="text-muted-foreground">
                              {[
                                item.subtipo,
                                item.capacidade,
                                item.capacidade_extintora,
                              ]
                                .filter(Boolean)
                                .join(" · ") || "—"}
                            </div>
                          </td>
                          <td className="p-1.5">
                            <Input
                              value={item.numero_serie}
                              onChange={(e) =>
                                atualizarLinha(item.localId, { numero_serie: e.target.value })
                              }
                              className="h-8 text-xs"
                            />
                          </td>
                          {algumUsaInmetro ? (
                            <td className="p-1.5">
                              {usaInmetro ? (
                                <Input
                                  value={item.selo_inmetro}
                                  onChange={(e) =>
                                    atualizarLinha(item.localId, { selo_inmetro: e.target.value })
                                  }
                                  className="h-8 text-xs"
                                />
                              ) : (
                                <span className="px-2 text-muted-foreground">—</span>
                              )}
                            </td>
                          ) : null}
                          <td className="p-1.5">
                            <Input
                              value={item.numero_patrimonio}
                              onChange={(e) =>
                                atualizarLinha(item.localId, {
                                  numero_patrimonio: e.target.value,
                                })
                              }
                              className="h-8 text-xs"
                            />
                          </td>
                          <td className="p-1.5">
                            <Input
                              value={item.localizacao}
                              onChange={(e) =>
                                atualizarLinha(item.localId, { localizacao: e.target.value })
                              }
                              className="h-8 text-xs"
                            />
                          </td>
                          <td className="p-1.5 text-right whitespace-nowrap">
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              title="Duplicar linha"
                              onClick={() => duplicarLinha(item)}
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              className="text-destructive"
                              title="Remover linha"
                              onClick={() => removerLinha(item.localId)}
                            >
                              <Trash className="h-3.5 w-3.5" />
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile: cards empilhados */}
              <div className="space-y-3 md:hidden">
                {itensLote.map((item) => {
                  const usaInmetro = opcoesParaTipo(item.tipo).usaSeloInmetro;
                  return (
                    <div key={item.localId} className="space-y-2 rounded-md border p-3 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold">{item.tipoNome}</p>
                          <p className="text-muted-foreground">
                            {[
                              item.subtipo,
                              item.capacidade,
                              item.capacidade_extintora,
                            ]
                              .filter(Boolean)
                              .join(" · ") || "—"}
                          </p>
                        </div>
                        <div className="flex gap-1">
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => duplicarLinha(item)}
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="text-destructive"
                            onClick={() => removerLinha(item.localId)}
                          >
                            <Trash className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <Input
                          value={item.numero_serie}
                          placeholder="Nº de Série"
                          onChange={(e) =>
                            atualizarLinha(item.localId, { numero_serie: e.target.value })
                          }
                          className="h-8 text-xs"
                        />
                        {usaInmetro ? (
                          <Input
                            value={item.selo_inmetro}
                            placeholder="Selo INMETRO"
                            onChange={(e) =>
                              atualizarLinha(item.localId, { selo_inmetro: e.target.value })
                            }
                            className="h-8 text-xs"
                          />
                        ) : null}
                        <Input
                          value={item.numero_patrimonio}
                          placeholder="Nº Patrimônio"
                          onChange={(e) =>
                            atualizarLinha(item.localId, { numero_patrimonio: e.target.value })
                          }
                          className="h-8 text-xs"
                        />
                        <Input
                          value={item.localizacao}
                          placeholder="Localização"
                          onChange={(e) =>
                            atualizarLinha(item.localId, { localizacao: e.target.value })
                          }
                          className={`h-8 text-xs ${usaInmetro ? "" : "col-span-2"}`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </Card>
      ) : null}
    </div>
  );
}
