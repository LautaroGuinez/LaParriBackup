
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
import type { Product } from "@/lib/types";
import { ScrollArea } from "@/components/ui/scroll-area";

const addProductToCajaSchema = z.object({
  productId: z.string().min(1, { message: "Debe seleccionar un producto." }),
  quantity: z.coerce.number().min(1, { message: "La cantidad debe ser al menos 1." }),
  unitPrice: z.coerce.number().nonnegative({ message: "El precio unitario no puede ser negativo." }),
});

type AddProductToCajaFormValues = z.infer<typeof addProductToCajaSchema>;

interface AddProductToCajaDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onAddProduct: (data: { productId: string; quantity: number; unitPrice: number }) => void;
  availableProducts: Product[];
}

export function AddProductToCajaDialog({
  isOpen,
  onOpenChange,
  onAddProduct,
  availableProducts,
}: AddProductToCajaDialogProps) {
  const form = useForm<AddProductToCajaFormValues>({
    resolver: zodResolver(addProductToCajaSchema),
    defaultValues: {
      productId: "",
      quantity: 1,
      unitPrice: 0,
    },
  });

  const handleSubmit = (data: AddProductToCajaFormValues) => {
    onAddProduct(data);
    form.reset(); // Reset form for next use
    onOpenChange(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Añadir Producto a la Caja</DialogTitle>
          <DialogDescription>
            Selecciona un producto, la cantidad y el precio de venta manual.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="productId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Producto</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Seleccione un producto" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <ScrollArea className="h-[200px]">
                        {availableProducts.map(product => (
                          <SelectItem key={product.id} value={product.id}>
                            {product.name}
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
              <Button type="submit">Añadir a Caja</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
