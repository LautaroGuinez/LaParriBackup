
"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter, useParams } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import { updateProduct } from "@/lib/product-service";
import type { Product, ProductUpdateData } from "@/lib/types";
import { ProductForm, createEditProductSchema } from "@/components/admin/product-form";
import type { z } from "zod";
import { useAppData } from "@/context/app-data-context";
import { Button } from "@/components/ui/button";

export default function EditProductPage() {
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();
  const { products, isLoading, refetchData } = useAppData();

  const productId = params.productId as string;
  
  const product = useMemo(() => {
    return products.find(p => p.id === productId);
  }, [products, productId]);

  const handleSubmit = async (data: z.infer<typeof createEditProductSchema>) => {
    if (!product) return;

    try {
        const productData: ProductUpdateData = {
            name: data.name,
            isStockable: data.isStockable,
            quantity: data.isStockable ? Number(data.quantity) : undefined
        };

        const result = await updateProduct(productId, productData, null);
        if (result) {
            toast({ title: "Éxito", description: "Producto actualizado correctamente." });
            await refetchData('products');
            router.push("/admin/products");
        } else {
            toast({ title: "Error", description: "No se pudo actualizar el producto.", variant: "destructive" });
        }
    } catch (error) {
        console.error("Error in handleSubmit:", error);
        toast({ title: "Error", description: "Ocurrió un error inesperado.", variant: "destructive" });
    }
  };

  if (isLoading) {
    return <div className="text-center py-10">Cargando datos del producto...</div>;
  }

  if (!product) {
    return (
        <div className="text-center py-10 text-destructive">
          Error: Producto no encontrado. Puede haber sido eliminado.
          <Button variant="link" onClick={() => router.push("/admin/products")}>
              Volver a la lista
          </Button>
        </div>
      );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-foreground">Editar Producto</h2>
        <p className="text-muted-foreground">Modifica los detalles del producto.</p>
      </div>
      <div className="bg-card p-6 rounded-lg shadow-md">
        <ProductForm onSubmit={handleSubmit} isEditing={true} initialData={product} allProducts={products} />
      </div>
    </div>
  );
}
