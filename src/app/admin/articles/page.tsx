
"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { PlusCircle, Edit, Trash2, CheckCircle, XCircle } from 'lucide-react';
import type { Article, Category, Product as ProductType } from '@/lib/types';
import { getArticles, deleteArticle as deleteArticleFromService } from '@/lib/article-service';
import { getCategories } from '@/lib/category-service';
import { getProducts } from '@/lib/product-service';
import Image from 'next/image';
import { useToast } from "@/hooks/use-toast";
import { Badge } from '@/components/ui/badge';

export default function ArticlesPage() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [productsData, setProductsData] = useState<ProductType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    const fetchAllData = async () => {
        setIsLoading(true);
        try {
            const [currentArticles, currentCategories, currentProducts] = await Promise.all([
                getArticles(),
                getCategories(),
                getProducts()
            ]);

            setArticles(currentArticles);
            setCategories(currentCategories);
            setProductsData(currentProducts);
        } catch (error) {
            console.error("[ArticlesPage] Error during initial data loading:", error);
            toast({
                title: "Error de Carga",
                description: "Hubo un problema al cargar los datos iniciales. Revisa la consola.",
                variant: "destructive",
            });
        } finally {
            setIsLoading(false);
        }
    };
    fetchAllData();
  }, [toast]);

  const handleDeleteArticle = async (articleId: string) => {
    const success = await deleteArticleFromService(articleId);
    if (success) {
      setArticles(await getArticles());
      toast({
        title: "Artículo Eliminado",
        description: "El artículo ha sido eliminado correctamente.",
      });
    } else {
      toast({
        title: "Error al Eliminar",
        description: "No se pudo eliminar el artículo. Revisa la consola.",
        variant: "destructive",
      });
    }
  };

  const getCategoryName = (categoryId: string) => {
    return categories.find(c => c.id === categoryId)?.name || 'Desconocida';
  };

  const getProductNames = (productIds: string[]) => {
    if (!productIds || productIds.length === 0) return 'N/A';
    return productIds.map(id => productsData.find(p => p.id === id)?.name || 'Producto Desconocido').join(', ');
  };

  if (isLoading) {
    return <div className="text-center py-10">Cargando artículos...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:justify-between sm:items-center">
        <h2 className="text-2xl font-semibold text-foreground text-center sm:text-left">Lista de Artículos</h2>
        <Button asChild className="w-full sm:w-auto">
          <Link href="/admin/articles/new">
            <PlusCircle className="mr-2 h-5 w-5" />
            Añadir Artículo
          </Link>
        </Button>
      </div>

      {articles.length === 0 ? (
        <div className="text-center py-10 bg-card p-6 rounded-lg shadow">
          <p className="text-muted-foreground">No hay artículos registrados.</p>
          <p className="text-muted-foreground mt-2">Empieza añadiendo tu primer artículo.</p>
        </div>
      ) : (
        <div className="border rounded-lg shadow-sm overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[60px] sm:w-[80px] p-2 sm:p-4">Imagen</TableHead>
                <TableHead className="p-2 sm:p-4">Nombre</TableHead>
                <TableHead className="hidden md:table-cell p-2 sm:p-4">Categoría</TableHead>
                <TableHead className="hidden lg:table-cell p-2 sm:p-4 max-w-xs">Productos</TableHead>
                <TableHead className="text-right p-2 sm:p-4">Precio</TableHead>
                <TableHead className="hidden sm:table-cell text-center p-2 sm:p-4">Personalizable</TableHead>
                <TableHead className="w-auto text-center p-2 sm:p-4">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {articles.map((article) => (
                <TableRow key={article.id}>
                  <TableCell className="p-2 sm:p-4">
                    <Image
                      src={article.imageUrl || `https://placehold.co/64x64.png`}
                      alt={article.name}
                      width={64}
                      height={64}
                      className="rounded object-cover aspect-square"
                      data-ai-hint={`${article.name.split(' ')[0].toLowerCase()} food`}
                    />
                  </TableCell>
                  <TableCell className="font-medium p-2 sm:p-4">{article.name}</TableCell>
                  <TableCell className="hidden md:table-cell p-2 sm:p-4">{getCategoryName(article.categoryId)}</TableCell>
                  <TableCell className="hidden lg:table-cell text-xs max-w-xs truncate p-2 sm:p-4" title={getProductNames(article.productIds)}>
                    {getProductNames(article.productIds)}
                  </TableCell>
                  <TableCell className="text-right p-2 sm:p-4">${article.price.toFixed(2)}</TableCell>
                  <TableCell className="hidden sm:table-cell text-center p-2 sm:p-4">
                    {article.isCustomizable ? (
                      <Badge variant="default" className="bg-green-500 hover:bg-green-600">
                        <CheckCircle className="mr-1 h-3 w-3" /> Sí
                      </Badge>
                    ) : (
                      <Badge variant="secondary">
                        <XCircle className="mr-1 h-3 w-3" /> No
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-center space-y-1 sm:space-y-0 sm:space-x-1 p-2 sm:p-4">
                    <Button variant="outline" size="sm" className="w-full sm:w-auto" onClick={() => router.push(`/admin/articles/${article.id}/edit`)}>
                      <Edit className="h-4 w-4 mr-1" /> Editar
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="destructive" size="sm" className="w-full sm:w-auto">
                          <Trash2 className="h-4 w-4 mr-1" /> Eliminar
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Esta acción no se puede deshacer. Esto eliminará permanentemente el artículo &quot;{article.name}&quot;.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDeleteArticle(article.id)}>
                            Sí, eliminar
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
