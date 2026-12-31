"use client";

import { Button } from "@/components/ui/button";

export function BotaoImprimir() {
  return (
    <Button type="button" onClick={() => window.print()}>
      Imprimir / Salvar PDF (A4)
    </Button>
  );
}
