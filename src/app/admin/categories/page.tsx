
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
import { PlusCircle, Edit, Trash2, Search } from 'lucide-react';
import type { Category } from '@/lib/types';
import { deleteCategory as deleteCategoryFromService } from '@/lib/category-service';
import Image from 'next/image';
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { useAppData } from '@/context/app-data-context';

export default function CategoriesPage() {
  const { categories, isLoading, refetchData } = useAppData();
  const [searchTerm, setSearchTerm] = useState('');
  const router = useRouter();
  const { toast } = useToast();

  const handleDeleteCategory = async (categoryId: string) => {
    const success = await deleteCategoryFromService(categoryId);
    if (success) {
      await refetchData('categories');
      toast({
        title: "Categoría Eliminada",
        description: "La categoría ha sido eliminada correctamente.",
      });
    } else {
      toast({
        title: "Error al Eliminar",
        description: "No se pudo eliminar la categoría. Revisa la consola.",
        variant: "destructive",
      });
    }
  };

  const filteredCategories = categories.filter(category =>
    category.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (isLoading) {
    return <div className="text-center py-10">Cargando categorías...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:justify-between sm:items-center">
        <h2 className="text-2xl font-semibold text-foreground text-center sm:text-left">Lista de Categorías</h2>
        <div className="flex flex-col sm:flex-row items-center gap-2 w-full sm:w-auto">
          <div className="relative w-full sm:w-auto sm:flex-grow">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Buscar por nombre..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full sm:min-w-[200px] pl-8"
            />
          </div>
          <Button asChild className="w-full sm:w-auto mt-2 sm:mt-0">
            <Link href="/admin/categories/new">
              <PlusCircle className="mr-2 h-5 w-5" />
              Añadir Categoría
            </Link>
          </Button>
        </div>
      </div>

      {filteredCategories.length === 0 ? (
        <div className="text-center py-10 bg-card p-6 rounded-lg shadow">
           {searchTerm ? (
             <p className="text-muted-foreground">No se encontraron categorías que coincidan con &quot;{searchTerm}&quot;.</p>
          ) : (
            <>
              <p className="text-muted-foreground">No hay categorías registradas.</p>
              <p className="text-muted-foreground mt-2">Empieza añadiendo tu primera categoría.</p>
            </>
          )}
        </div>
      ) : (
        <div className="border rounded-lg shadow-sm overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[60px] sm:w-[80px] p-2 sm:p-4">Imagen</TableHead>
                <TableHead className="p-2 sm:p-4">Nombre</TableHead>
                <TableHead className="w-auto text-center p-2 sm:p-4">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCategories.map((category) => (
                  <TableRow key={category.id}>
                    <TableCell className="p-2 sm:p-4">
                      <Image
                        src={category.imageUrl || `https://placehold.co/64x64.png?text=${category.name.charAt(0)}`}
                        alt={category.name}
                        width={64}
                        height={64}
                        className="rounded object-cover aspect-square"
                      />
                    </TableCell>
                    <TableCell className="font-medium p-2 sm:p-4">{category.name}</TableCell>
                    <TableCell className="text-center space-y-1 sm:space-y-0 sm:space-x-1 p-2 sm:p-4">
                      <Button variant="outline" size="sm" className="w-full sm:w-auto" onClick={() => router.push(`/admin/categories/${category.id}/edit`)}>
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
                              Esta acción no se puede deshacer. Esto eliminará permanentemente la categoría &quot;{category.name}&quot;.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDeleteCategory(String(category.id))}>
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
