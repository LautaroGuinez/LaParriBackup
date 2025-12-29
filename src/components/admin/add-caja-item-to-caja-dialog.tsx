
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
  DialogClose,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { CajaItem } from "@/lib/types";
import { ScrollArea } from "@/components/ui/scroll-area";

const addCajaItemToCajaSchema = z.object({
  cajaItemId: z.string().min(1, { message: "Debe seleccionar un ítem de caja." }),
  quantity: z.coerce.number().min(1, { message: "La cantidad debe ser al menos 1." }),
  unitPrice: z.coerce.number().nonnegative({ message: "El precio unitario no puede ser negativo." }),
});

type AddCajaItemToCajaFormValues = z.infer<typeof addCajaItemToCajaSchema>;

interface AddCajaItemToCajaDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onAddItem: (data: { cajaItemId: string; quantity: number; unitPrice: number }) => void;
  availableCajaItems: CajaItem[];
}

export function AddCajaItemToCajaDialog({
  isOpen,
  onOpenChange,
  onAddItem,
  availableCajaItems,
}: AddCajaItemToCajaDialogProps) {
  const form = useForm<AddCajaItemToCajaFormValues>({
    resolver: zodResolver(addCajaItemToCajaSchema),
    defaultValues: {
      cajaItemId: "",
      quantity: 1,
      unitPrice: 0,
    },
  });

  const handleSubmit = (data: AddCajaItemToCajaFormValues) => {
    onAddItem(data);
    form.reset(); 
    onOpenChange(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Añadir Ítem Manual a la Caja</DialogTitle>
          <DialogDescription>
            Selecciona un ítem de caja, la cantidad y el precio de venta manual.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="cajaItemId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Ítem de Caja</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Seleccione un ítem de caja" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <ScrollArea className="h-[200px]">
                        {availableCajaItems.map(item => (
                          <SelectItem key={item.id} value={String(item.id)}>
                            {item.name}
                          </SelectItem>
                        ))}
                      </ScrollArea>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="quantity"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Cantidad</FormLabel>
                  <FormControl>
                    <Input type="number" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="unitPrice"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Precio Unitario de Venta ($)</FormLabel>
                  <FormControl>
                    <Input type="number" step="0.01" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  Cancelar
                </Button>
              </DialogClose>
              <Button type="submit">Añadir Ítem a Caja</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
