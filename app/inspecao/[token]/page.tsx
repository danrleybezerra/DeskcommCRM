"use client";

import { use, useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle } from "@/lib/ui/icons";
import { nomeParaTipo } from "@/lib/fire-equipments/abnt-defaults";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface PublicPayload {
  inspection: {
    id: string;
    tipo_servico: string;
    realizado_em: string;
    tecnico_nome?: string | null;
    certificado_numero?: string | null;
    resultado: string;
    observacoes?: string | null;
    signed_at?: string | null;
    signer_name?: string | null;
    signer_document?: string | null;
    checklist_respostas?: Array<{
      item_id: string;
      grupo?: string;
      titulo: string;
      status: "ok" | "nao_conforme" | "na";
      observacao?: string | null;
    }>;
    fire_equipments?: {
      tipo?: string;
      subtipo?: string | null;
      norma_abnt?: string | null;
      capacidade?: string | null;
      capacidade_extintora?: string | null;
      localizacao?: string | null;
      numero_serie?: string | null;
      numero_patrimonio?: string | null;
      companies?: { trade_name?: string | null; legal_name?: string | null } | null;
      contacts?: { display_name?: string | null; name?: string | null } | null;
    } | null;
  };
  attachments: Array<{ id: string; file_name: string; url: string | null; caption?: string | null }>;
  signature_url: string | null;
  tenant: { nome: string; logo_url: string | null };
}

export default function AssinarInspecaoPublicaPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = use(params);
  const [data, setData] = useState<PublicPayload | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [nome, setNome] = useState("");
  const [documento, setDocumento] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [desenhou, setDesenhou] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const desenhandoRef = useRef(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/public/inspecao/${encodeURIComponent(token)}`);
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      setErro(json?.error?.message || "Inspeção não encontrada.");
      return;
    }
    setData(json.data as PublicPayload);
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  function pos(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * e.currentTarget.width) / rect.width,
      y: ((e.clientY - rect.top) * e.currentTarget.height) / rect.height,
    };
  }

  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = pos(e);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#111827";
    desenhandoRef.current = true;
    setDesenhou(true);
  }

  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!desenhandoRef.current) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const p = pos(e);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }

  function onPointerUp() {
    desenhandoRef.current = false;
  }

  function limparAssinatura() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setDesenhou(false);
  }

  async function enviarAssinatura(e: React.FormEvent) {
    e.preventDefault();
    if (!canvasRef.current || !desenhou) {
      setErro("Por favor, assine no quadro antes de confirmar.");
      return;
    }
    setErro(null);
    setEnviando(true);
    try {
      const dataUrl = canvasRef.current.toDataURL("image/png");
      const res = await fetch(`/api/public/inspecao/${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          signer_name: nome.trim(),
          signer_document: documento.trim() || null,
          signature_data_url: dataUrl,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setErro(json?.error?.message || "Não foi possível registrar a assinatura.");
        return;
      }
      await load();
    } finally {
      setEnviando(false);
    }
  }

  if (erro && !data) {
    return (
      <main className="mx-auto max-w-xl p-6 text-center">
        <Card className="p-6">
          <p className="text-sm text-destructive">{erro}</p>
        </Card>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="mx-auto max-w-xl p-6 text-center text-sm text-muted-foreground">
        Carregando relatório de inspeção...
      </main>
    );
  }

  const { inspection: ins, attachments, signature_url, tenant } = data;
  const eq = ins.fire_equipments;
  const cliente =
    eq?.companies?.trade_name ||
    eq?.companies?.legal_name ||
    eq?.contacts?.display_name ||
    eq?.contacts?.name ||
    "Cliente";

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col gap-4 p-4">
      <Card className="flex items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-3">
          {tenant.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={tenant.logo_url} alt={tenant.nome} className="h-10 w-auto object-contain" />
          ) : null}
          <div>
            <h1 className="font-semibold">{tenant.nome}</h1>
            <p className="text-xs text-muted-foreground">
              Relatório de Inspeção Técnica ({eq?.norma_abnt || "ABNT"})
            </p>
          </div>
        </div>
        <Badge variant="outline">{ins.realizado_em}</Badge>
      </Card>

      <Card className="space-y-1.5 p-4 text-sm">
        <p>
          <strong>Cliente:</strong> {cliente}
        </p>
        <p>
          <strong>Equipamento:</strong> {nomeParaTipo(eq?.tipo || "")}{" "}
          {eq?.subtipo ? `— ${eq.subtipo}` : ""}{" "}
          {eq?.capacidade ? `· ${eq.capacidade}` : ""}{" "}
          {eq?.capacidade_extintora ? `· Cap. Ext.: ${eq.capacidade_extintora}` : ""}{" "}
          {eq?.localizacao ? `(${eq.localizacao})` : ""}
        </p>
        {eq?.numero_patrimonio || eq?.numero_serie ? (
          <p>
            {eq?.numero_patrimonio ? (
              <span>
                <strong>Patrimônio:</strong> {eq.numero_patrimonio}
              </span>
            ) : null}
            {eq?.numero_patrimonio && eq?.numero_serie ? " · " : null}
            {eq?.numero_serie ? (
              <span>
                <strong>Série:</strong> {eq.numero_serie}
              </span>
            ) : null}
          </p>
        ) : null}
        <p>
          <strong>Serviço:</strong> <span className="uppercase">{ins.tipo_servico}</span> ·{" "}
          <strong>Resultado:</strong> <span className="uppercase">{ins.resultado}</span>
        </p>
        {ins.tecnico_nome ? (
          <p>
            <strong>Técnico:</strong> {ins.tecnico_nome}
          </p>
        ) : null}
      </Card>

      <Card className="space-y-2 p-4">
        <h2 className="text-sm font-semibold">Checklist verificado</h2>
        <ul className="divide-y text-xs">
          {(ins.checklist_respostas ?? []).map((it) => (
            <li key={it.item_id} className="flex items-center justify-between gap-2 py-1.5">
              <span>{it.titulo}</span>
              <Badge
                variant={
                  it.status === "ok"
                    ? "secondary"
                    : it.status === "nao_conforme"
                      ? "destructive"
                      : "outline"
                }
              >
                {it.status === "ok" ? "Conforme" : it.status === "nao_conforme" ? "Não conf." : "N/A"}
              </Badge>
            </li>
          ))}
        </ul>
      </Card>

      {attachments.length > 0 ? (
        <Card className="space-y-2 p-4">
          <h2 className="text-sm font-semibold">Fotos anexadas</h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {attachments.map((att) =>
              att.url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={att.id}
                  src={att.url}
                  alt={att.file_name}
                  className="h-28 w-full rounded border object-cover"
                />
              ) : null,
            )}
          </div>
        </Card>
      ) : null}

      <Card className="space-y-3 p-4">
        {ins.signed_at ? (
          <div className="space-y-2 text-center">
            <div className="flex items-center justify-center gap-1.5 text-emerald-600">
              <CheckCircle className="h-5 w-5" />
              <span className="font-semibold">Inspeção assinada</span>
            </div>
            {signature_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={signature_url}
                alt="Assinatura"
                className="mx-auto max-h-24 rounded border bg-white p-2"
              />
            ) : null}
            <p className="text-xs text-muted-foreground">
              Assinado por <strong>{ins.signer_name}</strong> em{" "}
              {new Date(ins.signed_at).toLocaleString("pt-BR")}
            </p>
          </div>
        ) : (
          <form onSubmit={(e) => void enviarAssinatura(e)} className="space-y-3">
            <h2 className="text-sm font-semibold">Assinatura do cliente</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Nome completo</Label>
                <Input
                  required
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Seu nome completo"
                />
              </div>
              <div className="space-y-1">
                <Label>CPF ou RG (opcional)</Label>
                <Input
                  value={documento}
                  onChange={(e) => setDocumento(e.target.value)}
                  placeholder="Opcional"
                />
              </div>
            </div>
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <Label>Assine no quadro abaixo (dedo ou mouse)</Label>
                <Button type="button" size="sm" variant="ghost" onClick={limparAssinatura}>
                  Limpar
                </Button>
              </div>
              <canvas
                ref={canvasRef}
                width={560}
                height={180}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                className="w-full touch-none rounded border bg-white"
              />
            </div>
            {erro ? (
              <p className="text-xs text-destructive" role="alert">
                {erro}
              </p>
            ) : null}
            <Button type="submit" className="w-full" disabled={enviando}>
              {enviando ? "Enviando..." : "Confirmar e assinar inspeção"}
            </Button>
          </form>
        )}
      </Card>
    </main>
  );
}
