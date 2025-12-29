
"use client";

import { ArticleForm, articleSchema } from "@/components/admin/article-form";
import { addArticle } from "@/lib/article-service";
import { useRouter } from "next/navigation";
import type { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useState } from "react";
import type { Category, Product } from "@/lib/types";
import { getCategories } from "@/lib/category-service";
import { getProducts } from "@/lib/product-service";
import Link from "next/link"; // Added import for Link

export default function NewArticlePage() {
  const router = useRouter();
  const { toast } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
        setIsLoading(true);
        try {
            const [cats, prods] = await Promise.all([
                getCategories(),
                getProducts()
            ]);
            setCategories(cats);
            setProducts(prods);
        } catch (error) {
            toast({
                title: "Error",
                description: "No se pudieron cargar las categorías o productos.",
                variant: "destructive"
            });
        } finally {
            setIsLoading(false);
        }
    }
    fetchData();
  }, [toast]);

  const handleSubmit = async (data: z.infer<typeof articleSchema>) => {
    const result = await addArticle(data);
    if (result) {
      toast({
        title: "Artículo Creado",
        description: `El artículo "${data.name}" ha sido añadido correctamente.`,
      });
      router.push("/admin/articles");
    } else {
      toast({
        title: "Error al Crear",
        description: "No se pudo guardar el nuevo artículo. Revisa la consola para más detalles.",
        variant: "destructive",
      });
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
                No se pueden crear artículos porque no hay categorías o productos definidos.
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
        <h2 className="text-2xl font-semibold text-foreground">Añadir Nuevo Artículo</h2>
        <p className="text-muted-foreground">Completa el formulario para añadir un nuevo artículo.</p>
      </div>
      <div className="bg-card p-6 rounded-lg shadow-md">
        <ArticleForm 
          onSubmit={handleSubmit} 
          isEditing={false} 
          categories={categories}
          products={products}
        />
      </div>
    </div>
  );
}
