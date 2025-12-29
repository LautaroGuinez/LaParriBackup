
"use client";

import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import { addCajaItem } from "@/lib/caja-item-service";
import { CajaItemForm, cajaItemSchema } from "@/components/admin/caja-item-form";
import type { z } from "zod";

export default function NewCajaItemPage() {
  const router = useRouter();
  const { toast } = useToast();

  const handleSubmit = async (data: z.infer<typeof cajaItemSchema>) => {
    try {
      const result = await addCajaItem(data);
      if (result) {
        toast({
          title: "Ítem creado",
          description: `Se creó el ítem de caja "${result.name}" correctamente.`,
        });
        router.push("/admin/caja-items");
      } else {
        toast({
          title: "Error",
          description: "No se pudo crear el ítem de caja.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error al crear ítem de caja:", error);
      toast({
        title: "Error",
        description: "Ocurrió un error inesperado.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-foreground">Crear Ítem de Caja</h2>
        <p className="text-muted-foreground">Completa el formulario para añadir un nuevo ítem de caja.</p>
      </div>
      <div className="bg-card p-6 rounded-lg shadow-md">
        <CajaItemForm onSubmit={handleSubmit} isEditing={false} />
      </div>
    </div>
  );
}
