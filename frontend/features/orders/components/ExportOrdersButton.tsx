"use client";

import { Download, Lock } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { ApiError } from "@/shared/api/client";
import { Button, buttonStyles, Input, Modal, useToast } from "@/shared/ui";

import { exportOrders } from "../api";
import { defaultExportRange, exportPath, type ExportRange, exportRangeErrors } from "../lib/export-range";

/**
 * Exportar pedidos a Excel (plan Pro). Sin el plan, el botón lleva a la página de plan con candado.
 * El archivo lo arma el back; aquí solo se elige el rango y se descarga.
 */
export function ExportOrdersButton({ locked = false }: { locked?: boolean }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [range, setRange] = useState<ExportRange>(defaultExportRange);
  const [errors, setErrors] = useState<Partial<Record<keyof ExportRange, string>>>({});
  const [busy, setBusy] = useState(false);

  if (locked) {
    return (
      <Link href="/panel/plan" className={buttonStyles({ variant: "secondary" })}>
        <Lock aria-hidden />
        Exportar
      </Link>
    );
  }

  async function download() {
    const found = exportRangeErrors(range);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setBusy(true);
    try {
      const { blob, filename } = await exportOrders(exportPath(range));
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.click();
      URL.revokeObjectURL(url);
      setOpen(false);
    } catch (error) {
      const fields = error instanceof ApiError ? (error.body.fields as typeof errors | undefined) : undefined;
      if (fields) setErrors(fields);
      toast({
        tone: "error",
        title: "No pudimos exportar tus pedidos",
        description: error instanceof ApiError ? error.message : "Revisa tu conexión e inténtalo otra vez.",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button
        variant="secondary"
        onClick={() => {
          setRange(defaultExportRange());
          setErrors({});
          setOpen(true);
        }}
      >
        <Download aria-hidden />
        Exportar
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Exportar pedidos"
        description="Un archivo para Excel con una fila por pedido: cliente, productos, entrega, pago y montos."
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={busy}>
              Cancelar
            </Button>
            <Button onClick={download} loading={busy}>
              <Download aria-hidden />
              Descargar
            </Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Desde"
            type="date"
            value={range.from}
            max={range.to}
            onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))}
            error={errors.from}
          />
          <Input
            label="Hasta"
            type="date"
            value={range.to}
            min={range.from}
            onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))}
            error={errors.to}
          />
        </div>
      </Modal>
    </>
  );
}
