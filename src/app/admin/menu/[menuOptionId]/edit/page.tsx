
"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter, useParams } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import { updateMenuOption } from "@/lib/menu-option-service";
import type { MenuOption, MenuOptionUpdateData } from "@/lib/types";
import Link from "next/link";
import { MenuOptionForm, menuOptionSchema } from "@/components/admin/menu-option-form";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { useAppData } from "@/context/app-data-context";

export default function EditMenuOptionPage() {
    const router = useRouter();
    const params = useParams();
    const { toast } = useToast();
    const { menuOptions, categories, products, isLoading, refetchData } = useAppData();

    const menuId = params.menuOptionId as string; 

    const menuOption = useMemo(() => {
        return menuOptions.find(mo => mo.id === menuId);
    }, [menuOptions, menuId]);

    const handleSubmit = async (data: z.infer<typeof menuOptionSchema>) => {
        if (!menuOption) return;

        try {
            const file = data.imageUrl instanceof FileList && data.imageUrl.length > 0 ? data.imageUrl[0] : null;

            const menuOptionData: MenuOptionUpdateData = {
                name: data.name,
                price: Number(data.price),
                isCustomizable: Boolean(data.isCustomizable),
                hasSauces: Boolean(data.hasSauces),
                categoryId: data.categoryId,
                products: data.products,
            };
            
            const result = await updateMenuOption(menuId, menuOptionData, file);

            if (result) {
                toast({ title: "Éxito", description: "Elemento del menú actualizado correctamente." });
                await refetchData('menuOptions');
                router.push("/admin/menu");
            } else {
                toast({ title: "Error", description: "No se pudo actualizar el elemento del menú.", variant: "destructive" });
            }
        } catch (error) {
            console.error("Error in handleSubmit:", error);
            toast({ title: "Error", description: "Ocurrió un error inesperado.", variant: "destructive" });
        }
    };

    if (isLoading) {
        return <div className="text-center py-10">Cargando datos del menú...</div>;
    }
    
    if (!menuOption) {
      return (
        <div className="text-center py-10 text-destructive">
          Error: Elemento de menú no encontrado. Puede haber sido eliminado.
           <Button variant="link" onClick={() => router.push("/admin/menu")}>
                Volver a la lista
            </Button>
        </div>
      );
    }

    if (categories.length === 0 || products.length === 0) {
        return (
            <div className="text-center py-10 bg-card p-6 rounded-lg shadow">
                <h2 className="text-xl font-semibold text-destructive mb-4">Faltan Datos Esenciales</h2>
                <p className="text-muted-foreground">
                    No se pueden editar elementos del menú porque no hay categorías o productos definidos.
                </p>
                <p className="text-muted-foreground mt-2">
                    Por favor, añade primero <Link href="/admin/categories/new" className="text-primary underline">categorías</Link> y <Link href="/admin/products/new" className="text-primary underline">productos</Link>.
                </p>
                 <Button onClick={() => router.push("/admin/menu")} className="mt-4">Volver al Menú</Button>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-semibold text-foreground">Editar Elemento del Menú</h2>
                <p className="text-muted-foreground">Modifica los detalles del elemento.</p>
            </div>
            <div className="bg-card p-6 rounded-lg shadow-md">
                <MenuOptionForm 
                    onSubmit={handleSubmit} 
                    isEditing={true}
                    initialData={menuOption}
                    categories={categories}
                    products={products}
                />
            </div>
        </div>
    );
}
