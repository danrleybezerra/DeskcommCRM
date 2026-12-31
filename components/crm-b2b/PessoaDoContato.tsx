"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { BuscarEEscolher, mensagemDeErro, type Opcao } from "@/components/crm-b2b/BuscarEEscolher";
import {
  CamposDoVinculo,
  VINCULO_VAZIO,
  type Vinculo,
} from "@/components/crm-b2b/CamposDoVinculo";
import { useT } from "@/hooks/i18n/useT";

interface Estado {
  person: { id: string; full_name: string; email: string | null } | null;
  companies: Array<{
    id: string;
    job_title: string | null;
    is_decision_maker: boolean;
    companies: { id: string; trade_name: string | null; legal_name: string | null } | null;
  }>;
}

function opcaoDePessoa(linha: Record<string, unknown>): Opcao {
  return {
    id: linha.id as string,
    titulo: linha.full_name as string,
    detalhe:
      (Array.isArray(linha.emails) ? (linha.emails as string[]).join(" · ") : null) ||
      (linha.email as string) ||
      null,
  };
}

function opcaoDeEmpresa(linha: Record<string, unknown>): Opcao {
  const nome =
    (linha.trade_name as string | null) ||
    (linha.legal_name as string | null) ||
    (linha.id as string);
  const cnpj = (linha.cnpj as string | null) || null;
  const cidade = [linha.city, linha.state].filter(Boolean).join("/");
  return {
    id: linha.id as string,
    titulo: nome,
    detalhe: [cnpj, cidade].filter(Boolean).join(" · ") || null,
  };
}

/**
 * De quem é este telefone (issue #3198). Só existe com o módulo "Empresas e
 * pessoas" ligado: a página decide no servidor e, desligado, este cartão não
 * é montado — nenhum botão, nenhum campo, nenhuma chamada.
 *
 * `podeEditar` segue o piso do PATCH contacts/:id/person (`agent`);
 * `podeCriarPessoa`, o do POST /api/v1/people (`agent`, migration 9370).
 */
export function PessoaDoContato({
  contactId,
  podeEditar,
  podeCriarPessoa = false,
  nomeSugerido = "",
}: {
  contactId: string;
  podeEditar: boolean;
  podeCriarPessoa?: boolean;
  /** O nome do contato, já na busca: o caminho comum é achar ou criar com ele. */
  nomeSugerido?: string;
}) {
  const t = useT();
  const [estado, setEstado] = useState<Estado | null>(null);
  const [aberto, setAberto] = useState(false);
  const [empresaAberta, setEmpresaAberta] = useState(false);
  const [vinculo, setVinculo] = useState<Vinculo>(VINCULO_VAZIO);
  const [erro, setErro] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/v1/contacts/${contactId}/person`);
    const json = await res.json().catch(() => null);
    if (res.ok) setEstado(json.data as Estado);
  }, [contactId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function ligar(personId: string | null) {
    const res = await fetch(`/api/v1/contacts/${contactId}/person`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ person_id: personId }),
    });
    const falha = await mensagemDeErro(res, t("Não foi possível salvar."));
    if (!falha) void load();
    return falha;
  }

  /**
   * O lead do WhatsApp ainda não tem pessoa: cria com o nome digitado e liga
   * este telefone a ela. Se a ligação falhar, a pessoa fica criada sem
   * telefone e a mensagem diz o motivo.
   */
  async function criarPessoa(nome: string) {
    const res = await fetch("/api/v1/people", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ full_name: nome }),
    });
    const falha = await mensagemDeErro(res, t("Não foi possível salvar."));
    if (falha) return falha;
    const json = await res.json().catch(() => null);
    const novoId = json?.data?.id as string | undefined;
    if (!novoId) return t("Não foi possível salvar.");
    return ligar(novoId);
  }

  async function desligar() {
    setErro(null);
    const falha = await ligar(null);
    if (falha) setErro(falha);
  }

  async function vincularEmpresa(empresa: Opcao) {
    const res = await fetch(`/api/v1/contacts/${contactId}/companies`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        company_id: empresa.id,
        job_title: vinculo.job_title.trim() || null,
        is_decision_maker: vinculo.is_decision_maker,
      }),
    });
    const falha = await mensagemDeErro(res, t("Não foi possível salvar."));
    if (!falha) {
      setVinculo(VINCULO_VAZIO);
      void load();
    }
    return falha;
  }

  async function criarEVincularEmpresa(texto: string) {
    const digitos = texto.replace(/\D/g, "");
    const payload =
      digitos.length === 14
        ? { cnpj: texto }
        : { trade_name: texto, legal_name: texto };
    const res = await fetch("/api/v1/companies", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const falha = await mensagemDeErro(res, t("Não foi possível cadastrar a empresa."));
    if (falha) return falha;
    const json = await res.json().catch(() => null);
    const novaId = json?.data?.id as string | undefined;
    if (!novaId) return t("Não foi possível cadastrar a empresa.");
    return vincularEmpresa({ id: novaId, titulo: texto });
  }

  async function desvincularEmpresa(linkId: string) {
    setErro(null);
    const res = await fetch(
      `/api/v1/contacts/${contactId}/companies?link_id=${encodeURIComponent(linkId)}`,
      { method: "DELETE" },
    );
    const falha = await mensagemDeErro(res, t("Não foi possível salvar."));
    if (falha) setErro(falha);
    else void load();
  }

  if (!estado) return null;

  return (
    <Card className="space-y-2 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-medium">{t("Pessoa e empresas")}</h2>
        {podeEditar ? (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => setEmpresaAberta(true)}>
              {t("Vincular empresa")}
            </Button>
            <Button size="sm" variant="outline" onClick={() => setAberto(true)}>
              {estado.person ? t("Trocar pessoa") : t("Ligar a uma pessoa")}
            </Button>
            {estado.person ? (
              <Button size="sm" variant="ghost" onClick={() => void desligar()}>
                {t("Desvincular")}
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
      {estado.person ? (
        <div className="space-y-1 text-sm">
          <Link href={`/app/people/${estado.person.id}`} className="font-medium hover:underline">
            {estado.person.full_name}
          </Link>
          {estado.companies.length > 0 ? (
            <ul className="space-y-1 text-muted-foreground">
              {estado.companies.map((l) => (
                <li key={l.id} className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {l.companies ? (
                      <Link href={`/app/companies/${l.companies.id}`} className="hover:underline">
                        {l.companies.trade_name || l.companies.legal_name || l.companies.id}
                      </Link>
                    ) : null}
                    {l.job_title ? <span>· {l.job_title}</span> : null}
                    {l.is_decision_maker ? <Badge variant="secondary">{t("Decisor")}</Badge> : null}
                  </div>
                  {podeEditar ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-6 px-2 text-xs"
                      onClick={() => void desvincularEmpresa(l.id)}
                    >
                      {t("Desvincular")}
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">{t("Sem vínculo empresarial.")}</p>
          )}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          {t("Sem empresas vinculadas. Use \"Vincular empresa\" para associar a uma ou mais empresas.")}
        </p>
      )}
      {erro ? (
        <p className="text-sm text-destructive" role="alert">
          {erro}
        </p>
      ) : null}

      <BuscarEEscolher
        aberto={empresaAberta}
        onAbertoChange={(a) => {
          setEmpresaAberta(a);
          if (!a) setVinculo(VINCULO_VAZIO);
        }}
        titulo={t("Vincular empresa")}
        endpoint="/api/v1/companies"
        mapear={opcaoDeEmpresa}
        ocultar={estado.companies
          .map((c) => c.companies?.id)
          .filter((x): x is string => Boolean(x))}
        placeholder={t("Buscar empresa por nome ou CNPJ")}
        rotuloConfirmar={t("Vincular")}
        onConfirmar={vincularEmpresa}
        criarNovo={{ rotulo: t("Cadastrar nova empresa"), acao: criarEVincularEmpresa }}
      >
        <CamposDoVinculo valor={vinculo} onChange={setVinculo} />
      </BuscarEEscolher>

      <BuscarEEscolher
        aberto={aberto}
        onAbertoChange={setAberto}
        titulo={t("Ligar a uma pessoa")}
        endpoint="/api/v1/people"
        mapear={opcaoDePessoa}
        ocultar={estado.person ? [estado.person.id] : []}
        placeholder={t("Buscar pessoa por nome ou e-mail")}
        buscaInicial={estado.person ? "" : nomeSugerido}
        rotuloConfirmar={t("Vincular")}
        onConfirmar={(p) => ligar(p.id)}
        criarNovo={
          podeCriarPessoa ? { rotulo: t("Criar nova pessoa"), acao: criarPessoa } : undefined
        }
      />
    </Card>
  );
}
