
"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter, useParams } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import { updateCategory } from "@/lib/category-service";
import type { Category } from "@/lib/types";
import { CategoryForm, categorySchema } from "@/components/admin/category-form";
import type { z } from "zod";
import { useAppData } from "@/context/app-data-context";
import { Button } from "@/components/ui/button";

export default function EditCategoryPage() {
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();
  const { categories, isLoading, refetchData } = useAppData();
  
  const categoryId = params.categoryId as string;
  
  const category = useMemo(() => {
    // This find operation is now safe because we wait for isLoading to be false.
    return categories.find(c => c.id === categoryId);
  }, [categories, categoryId]);

  const handleSubmit = async (data: z.infer<typeof categorySchema>) => {
    if (!categoryId) return;
    
    const file = data.image && data.image.length > 0 ? data.image[0] : null;
    const result = await updateCategory(categoryId, { name: data.name }, file);

    if (result) {
      toast({
        title: "Categoría Actualizada",
        description: `La categoría "${data.name}" ha sido actualizada correctamente.`,
      });
      await refetchData('categories');
      router.push("/admin/categories");
    } else {
      toast({
        title: "Error al Actualizar",
        description: "No se pudo guardar la categoría. Revisa la consola para más detalles.",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return <div className="text-center py-10">Cargando datos de la categoría...</div>;
  }

  if (!category) {
    return (
      <div className="text-center py-10 text-destructive">
        Error: Categoría no encontrada. Puede haber sido eliminada.
        <Button variant="link" onClick={() => router.push("/admin/categories")}>
            Volver a la lista
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-foreground">Editar Categoría</h2>
        <p className="text-muted-foreground">Modifica los detalles de la categoría.</p>
      </div>
      <div className="bg-card p-6 rounded-lg shadow-md">
        <CategoryForm 
            onSubmit={handleSubmit} 
            isEditing={true} 
            initialData={category} 
        />
      </div>
    </div>
  );
}
