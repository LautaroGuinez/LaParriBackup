
"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Clock, Sun, Moon } from "lucide-react";

interface DeliveryInfoDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onConfirm: () => void;
  chargeMorning?: number;
  chargeNight?: number;
}

const formatCurrency = (amount: number | undefined) => {
    if (amount === undefined || amount === null) return '$--.--';
    return `$${amount.toFixed(2)}`;
};

export function DeliveryInfoDialog({
  isOpen,
  onOpenChange,
  onConfirm,
  chargeMorning,
  chargeNight,
}: DeliveryInfoDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Clock className="h-6 w-6 text-primary" />
            Costos de Envío por Horario
          </DialogTitle>
          <DialogDescription>
            Estos son nuestros costos de envío según el horario en que realices tu pedido. También, tené en cuenta que el costo puede variar según la ubicación de entrega.
          </DialogDescription>
        </DialogHeader>

        <div className="my-4 space-y-3">
          <div className="flex items-center justify-between rounded-lg border p-3">
            <div className="flex items-center gap-3">
              <Sun className="h-5 w-5 text-yellow-500" />
              <div>
                <p className="font-semibold">Envío Diurno</p>
                <p className="text-xs text-muted-foreground">07:00 hs - 18:00 hs</p>
              </div>
            </div>
            <p className="font-bold text-lg">{formatCurrency(chargeMorning)}</p>
          </div>
          <div className="flex items-center justify-between rounded-lg border p-3">
            <div className="flex items-center gap-3">
              <Moon className="h-5 w-5 text-blue-400" />
              <div>
                <p className="font-semibold">Envío Nocturno</p>
                <p className="text-xs text-muted-foreground">18:01 hs - 06:59 hs</p>
              </div>
            </div>
            <p className="font-bold text-lg">{formatCurrency(chargeNight)}</p>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" onClick={onConfirm}>
            Aceptar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
