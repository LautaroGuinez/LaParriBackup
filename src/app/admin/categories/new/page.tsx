
"use client";

import { CategoryForm, categorySchema } from "@/components/admin/category-form";
import { addCategory } from "@/lib/category-service";
import { useRouter } from "next/navigation";
import type { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { useAppData } from "@/context/app-data-context";

export default function NewCategoryPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { refetchData } = useAppData();

  const handleSubmit = async (data: z.infer<typeof categorySchema>) => {
    const file = data.image && data.image.length > 0 ? data.image[0] : null;
    const result = await addCategory({ name: data.name }, file);

    if (result) {
      toast({
        title: "Categoría Creada",
        description: `La categoría "${data.name}" ha sido añadida correctamente.`,
      });
      // Aseguramos esperar a que los datos se recarguen ANTES de navegar
      await refetchData('categories');
      router.push("/admin/categories");
    } else {
      toast({
        title: "Error al Crear Categoría",
        description: "No se pudo guardar la nueva categoría. Revisa la consola para más detalles.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-foreground">Añadir Nueva Categoría</h2>
        <p className="text-muted-foreground">Completa el formulario para añadir una nueva categoría.</p>
      </div>
      <div className="bg-card p-6 rounded-lg shadow-md">
        <CategoryForm onSubmit={handleSubmit} isEditing={false} />
      </div>
    </div>
  );
}
