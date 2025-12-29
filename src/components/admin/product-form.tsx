
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import type { Product } from "@/lib/types";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

const baseProductSchema = z.object({
  name: z.string().min(3, { message: "El nombre debe tener al menos 3 caracteres." }),
  isStockable: z.boolean().default(false),
  quantity: z.coerce.number().optional().or(z.literal('')),
});

// Schema for creating a new product
export const createNewProductSchema = (allProducts: Product[]) => baseProductSchema.superRefine((data, ctx) => {
  if (data.isStockable) {
    if (data.quantity === '' || data.quantity === undefined || isNaN(Number(data.quantity)) || Number(data.quantity) < 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Si es inventariable, la cantidad es requerida y debe ser 0 o más.",
        path: ["quantity"],
      });
    }
  }
  const normalizedName = data.name.trim().toLowerCase();
  const isNameTaken = allProducts.some(
    product => product.name.trim().toLowerCase() === normalizedName
  );
  if (isNameTaken) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Este nombre de producto ya está en uso.",
      path: ["name"],
    });
  }
});
export const newProductSchema = baseProductSchema; // Default export for type inference

// Schema for editing an existing product
export const createEditProductSchema = (allProducts: Product[], currentProductId?: string) => baseProductSchema.superRefine((data, ctx) => {
  if (data.isStockable) {
     if (data.quantity === '' || data.quantity === undefined || isNaN(Number(data.quantity)) || Number(data.quantity) < 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Si es inventariable, la cantidad es requerida y debe ser 0 o más.",
        path: ["quantity"],
      });
    }
  }
  
  const normalizedName = data.name.trim().toLowerCase();
  const isNameTaken = allProducts.some(
    product =>
      product.name.trim().toLowerCase() === normalizedName &&
      String(product.id) !== String(currentProductId)
  );

  if (isNameTaken) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Este nombre de producto ya está en uso.",
      path: ["name"],
    });
  }
});

type ProductFormValues = z.infer<typeof baseProductSchema>;

interface ProductFormProps {
  onSubmit: (data: ProductFormValues) => void;
  initialData?: Product;
  isEditing?: boolean;
  allProducts?: Product[];
}

export function ProductForm({ onSubmit, initialData, isEditing = false, allProducts = [] }: ProductFormProps) {
  const router = useRouter();
  
  const productSchema = isEditing 
    ? createEditProductSchema(allProducts, initialData?.id)
    : createNewProductSchema(allProducts);


  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: initialData ? {
        name: initialData.name || "",
        isStockable: initialData.isStockable ?? false,
        quantity: initialData.quantity === undefined || initialData.quantity === null ? '' : initialData.quantity,
    } : {
      name: "",
      isStockable: false,
      quantity: '',
    },
    mode: 'onChange' 
  });

  const isStockable = form.watch("isStockable");

  useEffect(() => {
    if (!isStockable) {
      form.setValue("quantity", '');
    }
  }, [isStockable, form]);
  
  const handleFormSubmit = (data: ProductFormValues) => {
    const trimmedData = {
        ...data,
        name: data.name.trim(),
    };
    onSubmit(trimmedData);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-8">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nombre del Producto</FormLabel>
              <FormControl>
                <Input placeholder="Ej: Bife de Chorizo" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="isStockable"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
              <div className="space-y-0.5">
                <FormLabel>Inventariable</FormLabel>
                <FormDescription>
                  ¿Este producto tiene stock controlable?
                </FormDescription>
              </div>
              <FormControl>
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </FormControl>
            </FormItem>
          )}
        />

        {isStockable && (
          <FormField
            control={form.control}
            name="quantity"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Cantidad en Stock</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    placeholder={"Ej: 100 o 0 si no hay stock"}
                    {...field}
                    onChange={e => field.onChange(e.target.value === '' ? '' : Number(e.target.value))}
                  />
                </FormControl>
                <FormDescription>
                  Ingrese la cantidad actual. 0 para indicar sin stock.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        )}

        <div className="flex gap-2">
          <Button type="submit">{isEditing ? "Guardar Cambios" : "Añadir Producto"}</Button>
          <Button type="button" variant="outline" onClick={() => router.push("/admin/products")}>
            Cancelar
          </Button>
        </div>
      </form>
    </Form>
  );
}
