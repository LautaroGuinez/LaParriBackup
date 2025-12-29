
"use client";

import { useEffect, useState } from "react";
import { SauceForm, sauceSchema } from "@/components/admin/sauce-form";
import { getSauceById, updateSauce } from "@/lib/sauce-service";
import type { Sauce } from "@/lib/types";
import { useRouter, useParams } from "next/navigation";
import type { z } from "zod";
import { useToast } from "@/hooks/use-toast";

export default function EditSaucePage() {
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();
  const [sauce, setSauce] = useState<Sauce | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const sauceId = params.sauceId as string;

  useEffect(() => {
    if (sauceId) {
      const fetchSauce = async () => {
        setIsLoading(true);
        const fetchedSauce = await getSauceById(sauceId);
        if (fetchedSauce) {
          setSauce(fetchedSauce);
        } else {
          toast({
            title: "Error",
            description: "Salsa no encontrada.",
            variant: "destructive",
          });
          router.push("/admin/sauces");
        }
        setIsLoading(false);
      };
      fetchSauce();
    }
  }, [sauceId, router, toast]);

  const handleSubmit = async (data: z.infer<typeof sauceSchema>) => {
    if (!sauce || !sauceId) {
        toast({ title: "Error", description: "Falta información de la salsa para actualizar.", variant: "destructive" });
        return;
    };
    
    const result = await updateSauce(sauceId, data);
    if (result) {
      toast({
        title: "Salsa Actualizada",
        description: `La salsa "${data.name}" ha sido actualizada correctamente.`,
      });
      router.push("/admin/sauces");
    } else {
      toast({
        title: "Error al Actualizar",
        description: "No se pudo guardar la salsa. Verifica que el nombre no esté duplicado.",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return <div className="text-center py-10">Cargando datos de la salsa...</div>;
  }

  if (!sauce) {
    return <div className="text-center py-10 text-destructive">Error al cargar la salsa.</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-foreground">Editar Salsa</h2>
        <p className="text-muted-foreground">Modifica los detalles de la salsa.</p>
      </div>
      <div className="bg-card p-6 rounded-lg shadow-md">
        <SauceForm onSubmit={handleSubmit} initialData={sauce} isEditing={true} />
      </div>
    </div>
  );
}
