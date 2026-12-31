"use client";

import { useState } from "react";
import { MagnifyingGlass } from "@/lib/ui/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CamposDeEndereco } from "@/components/contacts/CamposDeEndereco";
import {
  ENDERECO_VAZIO,
  type EnderecoDoContato,
} from "@/lib/contacts/endereco-por-cep";
import type { PerfilDoPais } from "@/lib/legal/perfil-do-pais";
import { useT } from "@/hooks/i18n/useT";

export interface DadosEmpresaForm {
  cnpj: string;
  legal_name: string;
  trade_name: string;
  email: string;
  phone: string;
  endereco: EnderecoDoContato;
}

export const EMPRESA_FORM_VAZIA: DadosEmpresaForm = {
  cnpj: "",
  legal_name: "",
  trade_name: "",
  email: "",
  phone: "",
  endereco: ENDERECO_VAZIO,
};

export interface SyncEmpresaParaContato {
  email: boolean;
  phone: boolean;
  endereco: boolean;
}

export const SYNC_PADRAO: SyncEmpresaParaContato = {
  email: false,
  phone: false,
  endereco: false,
};

function extrairEndereco(obj: Record<string, unknown>): EnderecoDoContato {
  return {
    zip_code: (obj.zip_code as string | null) ?? "",
    street: (obj.street as string | null) ?? "",
    number: (obj.number as string | null) ?? "",
    complement: (obj.complement as string | null) ?? "",
    district: (obj.district as string | null) ?? "",
    city: (obj.city as string | null) ?? "",
    state: (obj.state as string | null) ?? "",
  };
}

export function DadosEmpresaNoContato({
  valor,
  onChange,
  empresaExistenteId,
  onEmpresaExistenteIdChange,
  sync,
  onSyncChange,
  onAplicarTudo,
  perfil,
  disabled = false,
}: {
  valor: DadosEmpresaForm;
  onChange: (proximo: DadosEmpresaForm) => void;
  empresaExistenteId: string | null;
  onEmpresaExistenteIdChange: (id: string | null) => void;
  sync: SyncEmpresaParaContato;
  onSyncChange: (proximo: SyncEmpresaParaContato) => void;
  onAplicarTudo: (empresa: DadosEmpresaForm) => void;
  perfil: PerfilDoPais;
  disabled?: boolean;
}) {
  const t = useT();
  const [buscando, setBuscando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [erroBusca, setErroBusca] = useState<string | null>(null);

  async function buscarPorCnpj(cnpjTexto: string) {
    const digitos = cnpjTexto.replace(/\D/g, "");
    if (digitos.length !== 14) {
      setErroBusca(t("Informe um CNPJ com 14 dígitos para buscar."));
      return;
    }
    setBuscando(true);
    setErroBusca(null);
    setAviso(null);
    try {
      // 1. Verifica se já existe empresa cadastrada com este CNPJ na organização
      const resExist = await fetch(`/api/v1/companies?limit=10&search=${encodeURIComponent(digitos)}`);
      if (resExist.ok) {
        const jsonExist = await resExist.json().catch(() => null);
        const lista = Array.isArray(jsonExist?.data)
          ? (jsonExist.data as Array<Record<string, unknown>>)
          : [];
        const encontrada = lista.find(
          (item) =>
            String(item.normalized_cnpj ?? item.cnpj ?? "").replace(/\D/g, "") === digitos,
        );
        if (encontrada?.id) {
          onEmpresaExistenteIdChange(String(encontrada.id));
          const preenchida: DadosEmpresaForm = {
            cnpj: (encontrada.cnpj as string | null) ?? cnpjTexto,
            legal_name: (encontrada.legal_name as string | null) ?? "",
            trade_name: (encontrada.trade_name as string | null) ?? "",
            email: (encontrada.email as string | null) ?? "",
            phone: (encontrada.phone as string | null) ?? "",
            endereco: extrairEndereco(encontrada),
          };
          onChange(preenchida);
          setAviso(t("Empresa já cadastrada — será vinculada automaticamente."));
          return;
        }
      }

      onEmpresaExistenteIdChange(null);

      // 2. Consulta dados públicos na BrasilAPI
      const resLookup = await fetch(`/api/v1/companies/lookup?cnpj=${encodeURIComponent(digitos)}`);
      const jsonLookup = await resLookup.json().catch(() => null);
      if (!resLookup.ok) {
        const msg =
          jsonLookup?.error?.message ||
          jsonLookup?.error?.details?.dica ||
          t("Não foi possível consultar o CNPJ.");
        setErroBusca(msg);
        return;
      }
      const fields = (jsonLookup?.data?.fields ?? {}) as Record<string, unknown>;
      const preenchida: DadosEmpresaForm = {
        cnpj: (jsonLookup?.data?.cnpj as string | null) ?? cnpjTexto,
        legal_name: (fields.legal_name as string | null) ?? "",
        trade_name: (fields.trade_name as string | null) ?? "",
        email: (fields.email as string | null) ?? "",
        phone: (fields.phone as string | null) ?? "",
        endereco: extrairEndereco(fields),
      };
      onChange(preenchida);
      setAviso(t("Dados preenchidos pela consulta do CNPJ."));
    } finally {
      setBuscando(false);
    }
  }

  function atualizarCampo<K extends keyof DadosEmpresaForm>(campo: K, v: DadosEmpresaForm[K]) {
    if (campo === "cnpj") {
      onEmpresaExistenteIdChange(null);
      setAviso(null);
      setErroBusca(null);
    }
    onChange({ ...valor, [campo]: v });
  }

  return (
    <div className="space-y-3 rounded-md border border-border bg-muted/20 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium">{t("Dados da empresa")}</span>
        {empresaExistenteId ? (
          <Badge variant="secondary">{t("Empresa existente")}</Badge>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="nc-emp-cnpj">{t("CNPJ (opcional)")}</Label>
        <div className="flex gap-2">
          <Input
            id="nc-emp-cnpj"
            value={valor.cnpj}
            disabled={disabled || buscando}
            placeholder="00.000.000/0000-00"
            onChange={(e) => {
              const texto = e.target.value;
              atualizarCampo("cnpj", texto);
              if (texto.replace(/\D/g, "").length === 14) {
                void buscarPorCnpj(texto);
              }
            }}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || buscando || valor.cnpj.replace(/\D/g, "").length !== 14}
            onClick={() => void buscarPorCnpj(valor.cnpj)}
          >
            <MagnifyingGlass className="mr-1 h-3.5 w-3.5" />
            {buscando ? t("Buscando...") : t("Buscar")}
          </Button>
        </div>
        {aviso ? <p className="text-xs text-muted-foreground">{aviso}</p> : null}
        {erroBusca ? (
          <p className="text-xs text-destructive" role="alert">
            {erroBusca}
          </p>
        ) : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="nc-emp-trade">{t("Nome fantasia")}</Label>
          <Input
            id="nc-emp-trade"
            value={valor.trade_name}
            disabled={disabled}
            onChange={(e) => atualizarCampo("trade_name", e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="nc-emp-legal">{t("Razão social")}</Label>
          <Input
            id="nc-emp-legal"
            value={valor.legal_name}
            disabled={disabled}
            onChange={(e) => atualizarCampo("legal_name", e.target.value)}
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="nc-emp-email">{t("Email da empresa")}</Label>
          <Input
            id="nc-emp-email"
            type="email"
            value={valor.email}
            disabled={disabled}
            onChange={(e) => atualizarCampo("email", e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="nc-emp-phone">{t("Telefone da empresa")}</Label>
          <Input
            id="nc-emp-phone"
            value={valor.phone}
            disabled={disabled}
            placeholder={perfil.telefoneExemplo}
            onChange={(e) => atualizarCampo("phone", e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <span className="text-xs font-medium text-muted-foreground">
          {t("Endereço da empresa")}
        </span>
        <CamposDeEndereco
          idPrefix="nc-emp"
          valores={valor.endereco}
          onCampo={(campo, v) =>
            atualizarCampo("endereco", { ...valor.endereco, [campo]: v })
          }
          consultarCep={perfil.codigo === "BR"}
          perfil={perfil}
          disabled={disabled}
        />
      </div>

      <div className="space-y-2 border-t border-border pt-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            {t("Reaproveitar no contato")}
          </span>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={disabled}
            onClick={() => onAplicarTudo(valor)}
          >
            {t("Usar tudo da empresa")}
          </Button>
        </div>
        <div className="flex flex-wrap gap-4 text-xs">
          <label className="flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={sync.email}
              disabled={disabled}
              onChange={(e) => onSyncChange({ ...sync, email: e.target.checked })}
            />
            <span>{t("Mesmo email")}</span>
          </label>
          <label className="flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={sync.phone}
              disabled={disabled}
              onChange={(e) => onSyncChange({ ...sync, phone: e.target.checked })}
            />
            <span>{t("Mesmo telefone")}</span>
          </label>
          <label className="flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={sync.endereco}
              disabled={disabled}
              onChange={(e) => onSyncChange({ ...sync, endereco: e.target.checked })}
            />
            <span>{t("Mesmo endereço")}</span>
          </label>
        </div>
      </div>
    </div>
  );
}
