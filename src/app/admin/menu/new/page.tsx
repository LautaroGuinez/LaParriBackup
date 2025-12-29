
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import { addMenuOption } from "@/lib/menu-option-service";
import type { Category, Product, MenuOptionCreateData } from "@/lib/types";
import Link from "next/link";
import { MenuOptionForm, menuOptionSchema } from "@/components/admin/menu-option-form";
import type { z } from "zod";
import { useAppData } from "@/context/app-data-context";


export default function NewMenuOptionPage() {
    const router = useRouter();
    const { toast } = useToast();
    const { categories, products, isLoading, refetchData } = useAppData();

    const handleSubmit = async (data: z.infer<typeof menuOptionSchema>) => {
        try {
            const file = data.imageUrl instanceof FileList && data.imageUrl.length > 0 ? data.imageUrl[0] : null;
            const menuOptionData: MenuOptionCreateData = {
                name: data.name,
                price: data.price,
                isCustomizable: data.isCustomizable,
                hasSauces: data.hasSauces,
                categoryId: data.categoryId,
                products: data.products,
            };
            
            const result = await addMenuOption(menuOptionData, file);

            if (result) {
                toast({ title: "Éxito", description: "Elemento del menú añadido correctamente." });
                await refetchData('menuOptions');
                router.push("/admin/menu");
            } else {
                toast({ title: "Error", description: "No se pudo añadir el elemento del menú.", variant: "destructive" });
            }
        } catch (error) {
            console.error("Error in handleSubmit:", error);
            toast({ title: "Error", description: "Ocurrió un error inesperado.", variant: "destructive" });
        }
    };

    if (isLoading) {
        return <div className="text-center py-10">Cargando datos para el formulario...</div>;
    }

    if (categories.length === 0 || products.length === 0) {
        return (
            <div className="text-center py-10 bg-card p-6 rounded-lg shadow">
                <h2 className="text-xl font-semibold text-destructive mb-4">Faltan Datos Esenciales</h2>
                <p className="text-muted-foreground">
                    No se pueden crear elementos del menú porque no hay categorías o productos definidos.
                </p>
                <p className="text-muted-foreground mt-2">
                    Por favor, añade primero <Link href="/admin/categories/new" className="text-primary underline">categorías</Link> y <Link href="/admin/products/new" className="text-primary underline">productos</Link>.
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-semibold text-foreground">Añadir Nuevo Elemento al Menú</h2>
                <p className="text-muted-foreground">Completa el formulario para añadir un nuevo elemento al menú.</p>
            </div>
            <div className="bg-card p-6 rounded-lg shadow-md">
                 <MenuOptionForm 
                    onSubmit={handleSubmit} 
                    isEditing={false}
                    categories={categories}
                    products={products}
                />
            </div>
        </div>
    );
}
