"use client";

import { useEffect, useState } from "react";
import { Plus, X } from "@/lib/ui/icons";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { mensagemDeErro } from "@/components/crm-b2b/BuscarEEscolher";
import { useT } from "@/hooks/i18n/useT";

export interface EmpresaSelecionada {
  id: string;
  nome: string;
  email?: string | null;
  phone?: string | null;
  street?: string | null;
  number?: string | null;
  complement?: string | null;
  district?: string | null;
  city?: string | null;
  state?: string | null;
  zip_code?: string | null;
}

interface EmpresaApi {
  id: string;
  trade_name?: string | null;
  legal_name?: string | null;
  cnpj?: string | null;
  email?: string | null;
  phone?: string | null;
  street?: string | null;
  number?: string | null;
  complement?: string | null;
  district?: string | null;
  city?: string | null;
  state?: string | null;
  zip_code?: string | null;
}

export function SeletorDeEmpresas({
  selecionadas,
  onChange,
  disabled = false,
}: {
  selecionadas: EmpresaSelecionada[];
  onChange: (proximas: EmpresaSelecionada[]) => void;
  disabled?: boolean;
}) {
  const t = useT();
  const [busca, setBusca] = useState("");
  const [opcoes, setOpcoes] = useState<EmpresaApi[]>([]);
  const [moduloAtivo, setModuloAtivo] = useState<boolean | null>(null);
  const [aberto, setAberto] = useState(false);
  const [criando, setCriando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let cancelado = false;
    const timer = setTimeout(() => {
      const qs = new URLSearchParams({ limit: "15" });
      if (busca.trim()) qs.set("search", busca.trim());
      void fetch(`/api/v1/companies?${qs.toString()}`)
        .then(async (res) => {
          if (cancelado) return;
          if (res.status === 404) {
            setModuloAtivo(false);
            return;
          }
          if (!res.ok) return;
          setModuloAtivo(true);
          const json = await res.json().catch(() => null);
          const linhas = Array.isArray(json?.data) ? (json.data as EmpresaApi[]) : [];
          setOpcoes(linhas);
        })
        .catch(() => {
          // Mantém estado atual em falha transitória
        });
    }, 200);

    return () => {
      cancelado = true;
      clearTimeout(timer);
    };
  }, [busca]);

  if (moduloAtivo === false) return null;

  const idsSelecionados = new Set(selecionadas.map((e) => e.id));
  const disponiveis = opcoes.filter((o) => !idsSelecionados.has(o.id));

  function adicionar(empresa: EmpresaApi) {
    const nome = empresa.trade_name || empresa.legal_name || empresa.id;
    onChange([
      ...selecionadas,
      {
        id: empresa.id,
        nome,
        email: empresa.email ?? null,
        phone: empresa.phone ?? null,
        street: empresa.street ?? null,
        number: empresa.number ?? null,
        complement: empresa.complement ?? null,
        district: empresa.district ?? null,
        city: empresa.city ?? null,
        state: empresa.state ?? null,
        zip_code: empresa.zip_code ?? null,
      },
    ]);
    setBusca("");
    setAberto(false);
  }

  function remover(id: string) {
    onChange(selecionadas.filter((e) => e.id !== id));
  }

  async function cadastrarEmpresa() {
    const texto = busca.trim();
    if (!texto || criando) return;
    setCriando(true);
    setErro(null);
    const digitos = texto.replace(/\D/g, "");
    const payload =
      digitos.length === 14
        ? { cnpj: texto }
        : { trade_name: texto, legal_name: texto };
    try {
      const res = await fetch("/api/v1/companies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const falha = await mensagemDeErro(res, t("Não foi possível cadastrar a empresa."));
      if (falha) {
        setErro(falha);
        return;
      }
      const json = await res.json().catch(() => null);
      const nova = json?.data as EmpresaApi | undefined;
      if (nova?.id) {
        adicionar(nova);
      }
    } finally {
      setCriando(false);
    }
  }

  const termo = busca.trim();

  return (
    <div className="space-y-2">
      <Label htmlFor="nc-empresas">
        {t("Empresas")} ({t("opcional")})
      </Label>
      {selecionadas.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {selecionadas.map((emp) => (
            <Badge key={emp.id} variant="secondary" className="gap-1 pr-1">
              <span>{emp.nome}</span>
              <button
                type="button"
                disabled={disabled}
                onClick={() => remover(emp.id)}
                className="rounded-sm p-0.5 hover:bg-muted"
                aria-label={`${t("Remover")} ${emp.nome}`}
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      ) : null}
      <div className="relative">
        <Input
          id="nc-empresas"
          value={busca}
          disabled={disabled || criando}
          onFocus={() => setAberto(true)}
          onBlur={() => setTimeout(() => setAberto(false), 150)}
          onChange={(e) => {
            setBusca(e.target.value);
            setErro(null);
            setAberto(true);
          }}
          placeholder={t("Buscar empresa por nome ou CNPJ...")}
        />
        {aberto && (disponiveis.length > 0 || termo.length > 0) ? (
          <ul className="absolute z-50 mt-1 max-h-48 w-full overflow-auto rounded-md border bg-popover p-1 text-sm shadow-md">
            {disponiveis.map((emp) => {
              const nome = emp.trade_name || emp.legal_name || emp.id;
              return (
                <li key={emp.id}>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      adicionar(emp);
                    }}
                    className="flex w-full items-center justify-between rounded-sm px-2 py-1.5 text-left hover:bg-accent"
                  >
                    <span className="truncate font-medium">{nome}</span>
                    {emp.cnpj ? (
                      <span className="ml-2 shrink-0 text-xs text-muted-foreground">
                        {emp.cnpj}
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
            {termo.length > 0 ? (
              <li>
                <button
                  type="button"
                  disabled={criando}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    void cadastrarEmpresa();
                  }}
                  className="flex w-full items-center gap-1.5 rounded-sm px-2 py-1.5 text-left text-primary hover:bg-accent"
                >
                  <Plus className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">
                    {criando ? t("Cadastrando...") : `${t("Cadastrar empresa")}: "${termo}"`}
                  </span>
                </button>
              </li>
            ) : null}
          </ul>
        ) : null}
      </div>
      {erro ? (
        <p className="text-xs text-destructive" role="alert">
          {erro}
        </p>
      ) : null}
    </div>
  );
}
