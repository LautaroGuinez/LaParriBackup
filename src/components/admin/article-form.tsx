
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, Controller } from "react-hook-form";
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
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Article, Category, Product } from "@/lib/types";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";

export const articleSchema = z.object({
  name: z.string().min(3, { message: "El nombre debe tener al menos 3 caracteres." }),
  description: z.string().min(10, { message: "La descripción debe tener al menos 10 caracteres." }),
  price: z.coerce.number().positive({ message: "El precio debe ser un número positivo." }),
  imageUrl: z.string().url({ message: "URL de imagen inválida." }).optional().or(z.literal('')),
  dataAiHint: z.string().max(50, { message: "Sugerencia IA no debe exceder 50 caracteres."}).optional().or(z.literal('')),
  categoryId: z.string().min(1, { message: "Debe seleccionar una categoría." }),
  productIds: z.array(z.string()).min(1, { message: "Debe seleccionar al menos un producto." }),
  isCustomizable: z.boolean().default(false),
});

type ArticleFormValues = z.infer<typeof articleSchema>;

interface ArticleFormProps {
  onSubmit: (data: ArticleFormValues) => void;
  initialData?: Article;
  isEditing?: boolean;
  categories: Category[];
  products: Product[];
}

export function ArticleForm({ onSubmit, initialData, isEditing = false, categories, products }: ArticleFormProps) {
  const router = useRouter();
  const form = useForm<ArticleFormValues>({
    resolver: zodResolver(articleSchema),
    defaultValues: initialData ? {
        ...initialData,
        price: initialData.price || 0,
        imageUrl: initialData.imageUrl || '',
        dataAiHint: initialData.dataAiHint || '',
        productIds: initialData.productIds || [],
    } : {
      name: "",
      description: "",
      price: 0,
      imageUrl: "",
      dataAiHint: "",
      categoryId: "",
      productIds: [],
      isCustomizable: false,
    },
  });

  const currentImageUrl = form.watch("imageUrl");
  const selectedProductIds = form.watch("productIds");

  // For DropdownMenu checkbox items
  const handleProductSelect = (productId: string) => {
    const currentProductIds = form.getValues("productIds") || [];
    const newProductIds = currentProductIds.includes(productId)
      ? currentProductIds.filter(id => id !== productId)
      : [...currentProductIds, productId];
    form.setValue("productIds", newProductIds, { shouldValidate: true });
  };
  
  const getSelectedProductNames = () => {
    if (!selectedProductIds || selectedProductIds.length === 0) return "Seleccionar productos";
    return products
      .filter(p => selectedProductIds.includes(p.id))
      .map(p => p.name)
      .join(', ') || "Seleccionar productos";
  };


  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nombre del Artículo</FormLabel>
              <FormControl>
                <Input placeholder="Ej: Combo Parrillero" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Descripción</FormLabel>
              <FormControl>
                <Textarea placeholder="Breve descripción del artículo..." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="price"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Precio</FormLabel>
              <FormControl>
                <Input type="number" step="0.01" placeholder="Ej: 35.50" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="categoryId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Categoría</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccione una categoría" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {categories.map(category => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="productIds"
          render={() => ( // field is not directly used here due to custom DropdownMenu logic
            <FormItem>
              <FormLabel>Productos Incluidos</FormLabel>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="w-full justify-between">
                    {getSelectedProductNames()}
                    <ChevronDown className="ml-2 h-4 w-4 opacity-50" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-[--radix-dropdown-menu-trigger-width]">
                  <DropdownMenuLabel>Seleccionar Productos</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {products.map(product => (
                    <DropdownMenuCheckboxItem
                      key={product.id}
                      checked={selectedProductIds?.includes(product.id)}
                      onCheckedChange={() => handleProductSelect(product.id)}
                      onSelect={(e) => e.preventDefault()} // Prevents menu closing on item select
                    >
                      {product.name}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="imageUrl"
          render={({ field }) => (
            <FormItem>
              <FormLabel>URL de la Imagen (Opcional)</FormLabel>
              <FormControl>
                <Input placeholder="https://ejemplo.com/imagen-articulo.jpg" {...field} />
              </FormControl>
              {currentImageUrl && (
                <div className="mt-2">
                  <Image
                    src={currentImageUrl}
                    alt="Vista previa de la imagen del artículo"
                    width={100}
                    height={100}
                    className="rounded-md object-cover"
                    data-ai-hint={form.getValues("dataAiHint") || "article image"}
                  />
                </div>
              )}
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="dataAiHint"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Sugerencia para IA de Imagen (Opcional)</FormLabel>
              <FormControl>
                <Input placeholder="Ej: food combo" {...field} />
              </FormControl>
              <FormDescription>Una o dos palabras clave para buscar imágenes (ej: "meal deal", "plate food").</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="isCustomizable"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
              <div className="space-y-0.5">
                <FormLabel>Personalizable</FormLabel>
                <FormDescription>
                  ¿Este artículo permite personalizaciones por el cliente?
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
        <div className="flex gap-2">
          <Button type="submit">{isEditing ? "Guardar Cambios" : "Añadir Artículo"}</Button>
          <Button type="button" variant="outline" onClick={() => router.push("/admin/articles")}>
            Cancelar
          </Button>
        </div>
      </form>
    </Form>
  );
}
