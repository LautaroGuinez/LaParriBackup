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
import { PlusCircle, Edit, Trash2, CheckCircle, XCircle, ListOrdered, Search, Soup } from 'lucide-react';
import type { MenuOption, Category, Product } from '@/lib/types';
import { deleteMenuOption as deleteMenuOptionFromService } from '@/lib/menu-option-service';
import Image from 'next/image';
import { useToast } from "@/hooks/use-toast";
import { Badge } from '@/components/ui/badge';
import { Input } from "@/components/ui/input";
import { useAppData } from '@/context/app-data-context';

export default function MenuOptionsPage() {
  const { menuOptions, categories, products, isLoading, refetchData } = useAppData();
  const [searchTerm, setSearchTerm] = useState('');
  const router = useRouter();
  const { toast } = useToast();

  const handleDeleteMenuOption = async (menuOptionId: string) => {
    const success = await deleteMenuOptionFromService(menuOptionId);
    if (success) {
      toast({
        title: "Elemento del Menú Eliminado",
        description: "El elemento del menú ha sido eliminado correctamente.",
      });
      await refetchData('menuOptions');
    } else {
      toast({
        title: "Error al Eliminar",
        description: "No se pudo eliminar el elemento del menú.",
        variant: "destructive",
      });
    }
  };

  const getCategoryName = (categoryId: string) => {
    const category = categories.find(c => String(c.id) === String(categoryId));
    return category?.name || 'Desconocida';
  };

  const getProductNamesWithQuantities = (menuOption: MenuOption) => {
    if (!menuOption.menuoption_products || menuOption.menuoption_products.length === 0) return 'N/A';
    return menuOption.menuoption_products.map(mp => {
      const product = products.find(p => Number(p.id) === mp.productId);
      return `${product?.name || 'Desconocido'} (x${mp.quantity})`;
    }).join(', ');
  };


  const filteredMenuOptions = menuOptions.filter(menuOption =>
    menuOption.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (isLoading) {
    return <div className="text-center py-10">Cargando elementos del menú...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:justify-between sm:items-center">
        <h2 className="text-2xl font-semibold text-foreground text-center sm:text-left">Elementos del Menú</h2>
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
            <Link href="/admin/menu/new">
              <PlusCircle className="mr-2 h-5 w-5" />
              Añadir Elemento
            </Link>
          </Button>
        </div>
      </div>

      {filteredMenuOptions.length === 0 ? (
        <div className="text-center py-10 bg-card p-6 rounded-lg shadow">
          <ListOrdered className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
          {searchTerm ? (
            <p className="text-muted-foreground">No se encontraron elementos del menú que coincidan con &quot;{searchTerm}&quot;.</p>
          ) : (
            <>
              <p className="text-muted-foreground">No hay elementos en el menú registrados.</p>
              <p className="text-muted-foreground mt-2">Empieza añadiendo tu primer elemento al menú.</p>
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
                <TableHead className="hidden md:table-cell p-2 sm:p-4">Categoría</TableHead>
                <TableHead className="hidden lg:table-cell p-2 sm:p-4 max-w-xs">Productos (Cant.)</TableHead>
                <TableHead className="text-right p-2 sm:p-4">Precio</TableHead>
                <TableHead className="hidden sm:table-cell text-center p-2 sm:p-4">Personalizable</TableHead>
                <TableHead className="hidden sm:table-cell text-center p-2 sm:p-4">Salsas</TableHead>
                <TableHead className="w-auto text-center p-2 sm:p-4">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredMenuOptions.map((menuOption) => (
                <TableRow key={menuOption.id}>
                  <TableCell className="p-2 sm:p-4">
                    <Image
                      src={menuOption.imageUrl as string || "https://placehold.co/64x64.png"}
                      alt={menuOption.name}
                      width={64}
                      height={64}
                      className="rounded object-cover aspect-square"
                      data-ai-hint={`${menuOption.name.split(' ')[0].toLowerCase()} food`}
                    />
                  </TableCell>
                  <TableCell className="font-medium p-2 sm:p-4">{menuOption.name}</TableCell>
                  <TableCell className="hidden md:table-cell p-2 sm:p-4">{getCategoryName(menuOption.categoryId)}</TableCell>
                  <TableCell className="hidden lg:table-cell text-xs max-w-xs truncate p-2 sm:p-4" title={getProductNamesWithQuantities(menuOption)}>
                    {getProductNamesWithQuantities(menuOption)}
                  </TableCell>
                  <TableCell className="text-right p-2 sm:p-4">${menuOption.price.toFixed(2)}</TableCell>
                  <TableCell className="hidden sm:table-cell text-center p-2 sm:p-4">
                    {menuOption.isCustomizable ? (
                      <Badge variant="default" className="bg-green-500 hover:bg-green-600">
                        <CheckCircle className="mr-1 h-3 w-3" /> Sí
                      </Badge>
                    ) : (
                      <Badge variant="secondary">
                        <XCircle className="mr-1 h-3 w-3" /> No
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell text-center p-2 sm:p-4">
                    {menuOption.hasSauces ? (
                      <Badge variant="default" className="bg-blue-500 hover:bg-blue-600">
                        <Soup className="mr-1 h-3 w-3" /> Sí
                      </Badge>
                    ) : (
                      <Badge variant="secondary">
                        <XCircle className="mr-1 h-3 w-3" /> No
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-center space-y-1 sm:space-y-0 sm:space-x-1 p-2 sm:p-4">
                    <Button variant="outline" size="sm" className="w-full sm:w-auto" onClick={() => router.push(`/admin/menu/${menuOption.id}/edit`)}>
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
                            Esta acción no se puede deshacer. Esto eliminará permanentemente el elemento del menú &quot;{menuOption.name}&quot;.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDeleteMenuOption(String(menuOption.id))}>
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
