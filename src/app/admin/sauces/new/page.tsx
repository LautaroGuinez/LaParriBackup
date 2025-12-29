
"use client";

import { SauceForm, sauceSchema } from "@/components/admin/sauce-form";
import { addSauce } from "@/lib/sauce-service";
import { useRouter } from "next/navigation";
import type { z } from "zod";
import { useToast } from "@/hooks/use-toast";

export default function NewSaucePage() {
  const router = useRouter();
  const { toast } = useToast();

  const handleSubmit = async (data: z.infer<typeof sauceSchema>) => {
    const result = await addSauce(data);
    if (result) {
      toast({
        title: "Salsa Creada",
        description: `La salsa "${data.name}" ha sido añadida correctamente.`,
      });
      router.push("/admin/sauces");
    } else {
      toast({
        title: "Error al Crear Salsa",
        description: "No se pudo guardar la nueva salsa. Verifica que el nombre no esté duplicado.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-foreground">Añadir Nueva Salsa</h2>
        <p className="text-muted-foreground">Completa el formulario para añadir una nueva salsa.</p>
      </div>
      <div className="bg-card p-6 rounded-lg shadow-md">
        <SauceForm onSubmit={handleSubmit} isEditing={false} />
      </div>
    </div>
  );
}
