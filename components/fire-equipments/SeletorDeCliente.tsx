"use client";

import { useEffect, useState } from "react";
import { Buildings, MagnifyingGlass, Plus, UserCircle, X } from "@/lib/ui/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NewContactDialog } from "@/components/contacts/NewContactDialog";
import type { Contact } from "@/lib/types/contacts";

export interface ClienteSelecionado {
  tipo: "company" | "contact";
  id: string;
  nome: string;
  detalhe?: string | null;
}

interface ResultadoBusca {
  tipo: "company" | "contact";
  id: string;
  nome: string;
  detalhe: string | null;
}

interface ContatoVinculado {
  id: string;
  nome: string;
  detalhe: string | null;
}

export function SeletorDeCliente({
  companyId,
  contactId,
  onChange,
  disabled = false,
}: {
  companyId: string | null;
  contactId: string | null;
  onChange: (proximo: { companyId: string | null; contactId: string | null }) => void;
  disabled?: boolean;
}) {
  const [selecionado, setSelecionado] = useState<ClienteSelecionado | null>(null);
  const [busca, setBusca] = useState("");
  const [resultados, setResultados] = useState<ResultadoBusca[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [aberto, setAberto] = useState(false);
  const [novoContatoAberto, setNovoContatoAberto] = useState(false);

  const [empresaDetalhes, setEmpresaDetalhes] = useState<{
    nome: string;
    cnpj: string | null;
    endereco: string | null;
    telefone: string | null;
  } | null>(null);
  const [contatosDaEmpresa, setContatosDaEmpresa] = useState<ContatoVinculado[]>([]);

  // Hidrata estado inicial quando vem por query param ou modo edição
  useEffect(() => {
    let cancelado = false;
    if (companyId) {
      void fetch(`/api/v1/companies/${encodeURIComponent(companyId)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((json) => {
          if (cancelado || !json?.data?.company) return;
          const comp = json.data.company as Record<string, unknown>;
          const nome = String(comp.trade_name || comp.legal_name || comp.id);
          const cnpj = (comp.cnpj as string | null) ?? null;
          const enderecoParts = [
            comp.street,
            comp.number,
            comp.district,
            comp.city,
            comp.state,
          ].filter(Boolean);
          setSelecionado({ tipo: "company", id: companyId, nome, detalhe: cnpj });
          setEmpresaDetalhes({
            nome,
            cnpj,
            endereco: enderecoParts.length > 0 ? enderecoParts.join(", ") : null,
            telefone: (comp.phone as string | null) ?? null,
          });
          const vinculadosRaw = [
            ...((json.data.contacts as Array<Record<string, unknown>> | undefined) ?? []),
            ...((json.data.direct_contacts as Array<Record<string, unknown>> | undefined) ?? []),
          ];
          const vistos = new Set<string>();
          const unicos: ContatoVinculado[] = [];
          for (const ct of vinculadosRaw) {
            const id = String(ct.id ?? "");
            if (!id || vistos.has(id)) continue;
            vistos.add(id);
            unicos.push({
              id,
              nome: String(ct.display_name || ct.name || ct.phone_number || id),
              detalhe: (ct.phone_number as string | null) ?? (ct.email as string | null) ?? null,
            });
          }
          setContatosDaEmpresa(unicos);
        })
        .catch(() => {});
      return () => {
        cancelado = true;
      };
    }

    setEmpresaDetalhes(null);
    setContatosDaEmpresa([]);

    if (contactId) {
      void fetch(`/api/v1/contacts/${encodeURIComponent(contactId)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((json) => {
          if (cancelado) return;
          const ct = (json?.data?.contact ?? json?.data) as Record<string, unknown> | undefined;
          if (!ct?.id) return;
          const nome = String(ct.display_name || ct.name || ct.phone_number || ct.id);
          const detalhe =
            [ct.phone_number, ct.email].filter(Boolean).join(" · ") || null;
          setSelecionado({ tipo: "contact", id: contactId, nome, detalhe });
        })
        .catch(() => {});
    } else {
      setSelecionado(null);
    }

    return () => {
      cancelado = true;
    };
  }, [companyId, contactId]);

  // Busca unificada em Empresas e Contatos
  useEffect(() => {
    if (selecionado) return;
    let cancelado = false;
    const timer = setTimeout(() => {
      setBuscando(true);
      const qs = new URLSearchParams({ limit: "15" });
      const termo = busca.trim();
      if (termo) qs.set("search", termo);

      void Promise.all([
        fetch(`/api/v1/companies?${qs.toString()}`)
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
        fetch(`/api/v1/contacts?${qs.toString()}`)
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
      ])
        .then(([jsonComp, jsonCont]) => {
          if (cancelado) return;
          const comps = Array.isArray(jsonComp?.data)
            ? (jsonComp.data as Array<Record<string, unknown>>).map<ResultadoBusca>((e) => ({
                tipo: "company",
                id: String(e.id),
                nome: String(e.trade_name || e.legal_name || e.id),
                detalhe:
                  [e.cnpj, [e.city, e.state].filter(Boolean).join("/")].filter(Boolean).join(" · ") ||
                  null,
              }))
            : [];
          const conts = Array.isArray(jsonCont?.data)
            ? (jsonCont.data as Array<Record<string, unknown>>).map<ResultadoBusca>((c) => ({
                tipo: "contact",
                id: String(c.id),
                nome: String(c.display_name || c.name || c.phone_number || c.id),
                detalhe: [c.phone_number, c.email].filter(Boolean).join(" · ") || null,
              }))
            : [];
          setResultados([...comps, ...conts]);
        })
        .finally(() => {
          if (!cancelado) setBuscando(false);
        });
    }, 200);

    return () => {
      cancelado = true;
      clearTimeout(timer);
    };
  }, [busca, selecionado]);

  function escolher(item: ResultadoBusca) {
    setSelecionado({
      tipo: item.tipo,
      id: item.id,
      nome: item.nome,
      detalhe: item.detalhe,
    });
    setBusca("");
    setAberto(false);
    if (item.tipo === "company") {
      onChange({ companyId: item.id, contactId: null });
    } else {
      onChange({ companyId: null, contactId: item.id });
    }
  }

  function limpar() {
    setSelecionado(null);
    setEmpresaDetalhes(null);
    setContatosDaEmpresa([]);
    setBusca("");
    onChange({ companyId: null, contactId: null });
  }

  function aoCriarContato(contato: Contact) {
    const rec = contato as unknown as Record<string, unknown>;
    const nome = String(rec.display_name || rec.name || rec.phone_number || contato.id);
    const detalhe = [rec.phone_number, rec.email].filter(Boolean).join(" · ") || null;
    setSelecionado({ tipo: "contact", id: contato.id, nome, detalhe });
    setBusca("");
    setAberto(false);
    onChange({ companyId: null, contactId: contato.id });
  }

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <Label htmlFor="eq-cliente-busca">Cliente</Label>
        {selecionado ? (
          <div className="flex flex-col gap-2 rounded-md border border-border bg-muted/20 p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-2.5">
              {selecionado.tipo === "company" ? (
                <Buildings className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
              ) : (
                <UserCircle className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
              )}
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate font-medium">{selecionado.nome}</span>
                  <Badge variant="secondary">
                    {selecionado.tipo === "company" ? "Empresa" : "Contato"}
                  </Badge>
                </div>
                {selecionado.tipo === "company" && empresaDetalhes ? (
                  <p className="text-xs text-muted-foreground">
                    {[
                      empresaDetalhes.cnpj ? `CNPJ: ${empresaDetalhes.cnpj}` : null,
                      empresaDetalhes.telefone,
                      empresaDetalhes.endereco,
                    ]
                      .filter(Boolean)
                      .join(" · ") || "Sem dados adicionais"}
                  </p>
                ) : selecionado.detalhe ? (
                  <p className="text-xs text-muted-foreground">{selecionado.detalhe}</p>
                ) : null}
              </div>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={disabled}
              onClick={limpar}
            >
              <X className="mr-1 h-3.5 w-3.5" />
              Trocar cliente
            </Button>
          </div>
        ) : (
          <div className="relative">
            <div className="relative">
              <MagnifyingGlass className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="eq-cliente-busca"
                value={busca}
                disabled={disabled}
                onFocus={() => setAberto(true)}
                onBlur={() => setTimeout(() => setAberto(false), 180)}
                onChange={(e) => {
                  setBusca(e.target.value);
                  setAberto(true);
                }}
                placeholder="Buscar empresa ou contato por nome, CNPJ ou telefone..."
                className="pl-9"
              />
            </div>

            {aberto ? (
              <div className="absolute z-50 mt-1 max-h-72 w-full overflow-auto rounded-md border bg-popover p-1 text-sm shadow-md">
                {buscando ? (
                  <p className="px-3 py-2 text-xs text-muted-foreground">Buscando...</p>
                ) : resultados.length === 0 ? (
                  <div className="space-y-2 p-2">
                    <p className="text-xs text-muted-foreground">
                      Nenhuma empresa ou contato encontrado
                      {busca.trim() ? ` para "${busca.trim()}"` : ""}.
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      className="w-full"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setNovoContatoAberto(true);
                      }}
                    >
                      <Plus className="mr-1.5 h-4 w-4" />
                      Criar novo contato
                    </Button>
                  </div>
                ) : (
                  <ul className="space-y-0.5">
                    {resultados.map((item) => (
                      <li key={`${item.tipo}:${item.id}`}>
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            escolher(item);
                          }}
                          className="flex w-full items-center justify-between gap-2 rounded-sm px-2.5 py-2 text-left hover:bg-accent"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-medium">{item.nome}</p>
                            {item.detalhe ? (
                              <p className="truncate text-xs text-muted-foreground">
                                {item.detalhe}
                              </p>
                            ) : null}
                          </div>
                          <Badge variant="outline" className="shrink-0 text-[10px]">
                            {item.tipo === "company" ? "Empresa" : "Contato"}
                          </Badge>
                        </button>
                      </li>
                    ))}
                    <li className="border-t border-border pt-1">
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setNovoContatoAberto(true);
                        }}
                        className="flex w-full items-center gap-1.5 rounded-sm px-2.5 py-2 text-left text-xs font-medium text-primary hover:bg-accent"
                      >
                        <Plus className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          Criar novo contato
                          {busca.trim() ? `: "${busca.trim()}"` : ""}
                        </span>
                      </button>
                    </li>
                  </ul>
                )}
              </div>
            ) : null}
          </div>
        )}
      </div>

      {selecionado?.tipo === "company" && contatosDaEmpresa.length > 0 ? (
        <div className="space-y-1.5">
          <Label htmlFor="eq-contato-resp">Contato responsável (opcional)</Label>
          <select
            id="eq-contato-resp"
            value={contactId ?? ""}
            disabled={disabled}
            onChange={(e) =>
              onChange({
                companyId: selecionado.id,
                contactId: e.target.value || null,
              })
            }
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="">Nenhum selecionado</option>
            {contatosDaEmpresa.map((ct) => (
              <option key={ct.id} value={ct.id}>
                {ct.nome}
                {ct.detalhe ? ` (${ct.detalhe})` : ""}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      <NewContactDialog
        key={novoContatoAberto ? `nc-${busca.trim()}` : "nc-closed"}
        open={novoContatoAberto}
        onOpenChange={setNovoContatoAberto}
        nomeInicial={busca.trim() || undefined}
        permitirIniciarConversa={false}
        onCriado={aoCriarContato}
      />
    </div>
  );
}
