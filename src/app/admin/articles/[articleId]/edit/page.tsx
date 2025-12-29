
"use client";

import { useEffect, useState } from "react";
import { ArticleForm, articleSchema } from "@/components/admin/article-form";
import { getArticleById, updateArticle } from "@/lib/article-service";
import type { Article, Category, Product } from "@/lib/types";
import { useRouter, useParams } from "next/navigation";
import type { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { getCategories } from "@/lib/category-service";
import { getProducts } from "@/lib/product-service";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function EditArticlePage() {
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();
  const [article, setArticle] = useState<Article | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorLoading, setErrorLoading] = useState<string | null>(null);

  const articleId = params.articleId as string;

  useEffect(() => {
    const fetchData = async () => {
        if (!articleId) {
            setIsLoading(false);
            return;
        }
        setIsLoading(true);
        try {
            const [fetchedArticle, fetchedCategories, fetchedProducts] = await Promise.all([
                getArticleById(articleId),
                getCategories(),
                getProducts()
            ]);

            if (!fetchedArticle) {
                toast({
                    title: "Error",
                    description: "Artículo no encontrado.",
                    variant: "destructive",
                });
                router.push("/admin/articles");
                return;
            }
             if (fetchedCategories.length === 0 || fetchedProducts.length === 0) {
                setErrorLoading("No se pueden editar artículos porque no hay categorías o productos definidos.");
                setIsLoading(false);
                return;
            }

            setArticle(fetchedArticle);
            setCategories(fetchedCategories);
            setProducts(fetchedProducts);

        } catch (error) {
             setErrorLoading("Hubo un error al cargar los datos necesarios.");
             console.error(error);
        } finally {
            setIsLoading(false);
        }
    };
    fetchData();
  }, [articleId, router, toast]);

  const handleSubmit = async (data: z.infer<typeof articleSchema>) => {
    if (!article) {
      toast({
        title: "Error",
        description: "No se pudo cargar el artículo original para actualizar.",
        variant: "destructive",
      });
      return;
    }
    const updatedArticleData: Article = {
      ...article,
      ...data,
    };
    
    const result = await updateArticle(updatedArticleData);

    if (result) {
      toast({
        title: "Artículo Actualizado",
        description: `El artículo "${data.name}" ha sido actualizado correctamente.`,
      });
      router.push("/admin/articles");
    } else {
      toast({
        title: "Error al Actualizar",
        description: "No se pudo guardar el artículo. Revisa la consola para más detalles.",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return <div className="text-center py-10">Cargando datos del artículo...</div>;
  }

  if (errorLoading) {
    return (
        <div className="text-center py-10 bg-card p-6 rounded-lg shadow">
            <h2 className="text-xl font-semibold text-destructive mb-4">Error al Cargar Datos</h2>
            <p className="text-muted-foreground">{errorLoading}</p>
            <p className="text-muted-foreground mt-2">
                 Por favor, añade primero <Link href="/admin/categories/new" className="text-primary underline">categorías</Link> y <Link href="/admin/products/new" className="text-primary underline">productos</Link>.
            </p>
             <Button onClick={() => router.push("/admin/articles")} className="mt-4">Volver a Artículos</Button>
        </div>
    );
  }

  if (!article) {
    return <div className="text-center py-10 text-destructive">Error: El artículo no está disponible para editar.</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-foreground">Editar Artículo</h2>
        <p className="text-muted-foreground">Modifica los detalles del artículo.</p>
      </div>
      <div className="bg-card p-6 rounded-lg shadow-md">
        <ArticleForm 
          onSubmit={handleSubmit} 
          initialData={article} 
          isEditing={true}
          categories={categories}
          products={products} 
        />
      </div>
    </div>
  );
}
