
"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import { getCajaItemById, updateCajaItem } from "@/lib/caja-item-service";
import type { CajaItem } from "@/lib/types";
import { CajaItemForm, cajaItemSchema } from "@/components/admin/caja-item-form";
import type { z } from "zod";

export default function EditCajaItemPage() {
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();

  const [item, setItem] = useState<CajaItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const itemId = params.itemId as string;

  useEffect(() => {
    const fetchItem = async () => {
      if (!itemId) return;
      setIsLoading(true);
      try {
        const fetchedItem = await getCajaItemById(itemId);
        if (fetchedItem) {
          setItem(fetchedItem);
        } else {
          toast({ title: "Error", description: "Ítem de caja no encontrado.", variant: "destructive" });
          router.push("/admin/caja-items");
        }
      } catch (error) {
        console.error("Error al cargar ítem:", error);
        toast({ title: "Error", description: "Ocurrió un error al cargar el ítem.", variant: "destructive" });
        router.push("/admin/caja-items");
      } finally {
        setIsLoading(false);
      }
    };

    fetchItem();
  }, [itemId, router, toast]);

  const handleSubmit = async (data: z.infer<typeof cajaItemSchema>) => {
    if (!item) return;

    try {
      const updatedData: CajaItem = {
        ...item,
        name: data.name,
        description: data.description,
        operationType: data.operationType,
      };

      const result = await updateCajaItem(updatedData);
      if (result) {
        toast({ title: "Ítem Actualizado", description: `El ítem "${data.name}" ha sido actualizado.` });
        router.push("/admin/caja-items");
      } else {
        toast({ title: "Error", description: "No se pudo actualizar el ítem.", variant: "destructive" });
      }
    } catch (error) {
      console.error("Error en handleSubmit:", error);
      toast({ title: "Error", description: "Ocurrió un error inesperado.", variant: "destructive" });
    }
  };

  if (isLoading) {
    return <div className="text-center py-10">Cargando datos del ítem...</div>;
  }

  if (!item) {
    return <div className="text-center py-10 text-destructive">Error al cargar el ítem de caja.</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-foreground">Editar Ítem de Caja</h2>
        <p className="text-muted-foreground">Modifica los detalles del ítem.</p>
      </div>
      <div className="bg-card p-6 rounded-lg shadow-md">
        <CajaItemForm onSubmit={handleSubmit} isEditing={true} initialData={item} />
      </div>
    </div>
  );
}
