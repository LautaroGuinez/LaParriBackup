
"use client";

import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import { addProduct } from "@/lib/product-service";
import { ProductForm, newProductSchema } from "@/components/admin/product-form";
import type { z } from "zod";
import { useAppData } from "@/context/app-data-context";

export default function NewProductPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { products, refetchData } = useAppData();

  const handleSubmit = async (data: z.infer<typeof newProductSchema>) => {
    try {
      const result = await addProduct(data);

      if (result) {
        toast({
          title: "Producto Creado",
          description: "El producto ha sido creado correctamente.",
        });
        await refetchData('products');
        router.push("/admin/products");
      } else {
        toast({
          title: "Error al Crear Producto",
          description: "No se pudo guardar el nuevo producto. Revisa la consola para más detalles.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error al crear producto:", error);
      toast({
        title: "Error Inesperado",
        description: "Ocurrió un error al crear el producto.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-foreground">Añadir Nuevo Producto</h2>
        <p className="text-muted-foreground">Completa el formulario para añadir un nuevo producto base al sistema.</p>
      </div>
      <div className="bg-card p-6 rounded-lg shadow-md">
        <ProductForm onSubmit={handleSubmit} isEditing={false} allProducts={products} />
      </div>
    </div>
  );
}
