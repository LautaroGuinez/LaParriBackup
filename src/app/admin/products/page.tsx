
"use client";

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { PlusCircle, Edit, Trash2, Package, Search, CheckCircle, XCircle, ChevronLeft, ChevronRight, ListFilter } from 'lucide-react';
import { deleteProduct as deleteProductFromService } from '@/lib/product-service';
import { useToast } from "@/hooks/use-toast";
import type { Product } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useAppData } from '@/context/app-data-context';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuCheckboxItem,
} from "@/components/ui/dropdown-menu";

const ITEMS_PER_PAGE = 10;
type SortOption = 'name-asc' | 'name-desc' | 'quantity-asc' | 'quantity-desc';


export default function ProductsPage() {
  const { products, isLoading, refetchData } = useAppData();
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [sortOption, setSortOption] = useState<SortOption>('name-asc');
  const [showOnlyStockable, setShowOnlyStockable] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  const handleDeleteProduct = async (productId: string) => {
    const success = await deleteProductFromService(productId);
    if (success) {
      toast({
        title: "Producto Eliminado",
        description: "El producto ha sido eliminado correctamente.",
      });
      await refetchData('products');
    } else {
      toast({
        title: "Error al Eliminar",
        description: "No se pudo eliminar el producto.",
        variant: "destructive",
      });
    }
  };
  
  const filteredAndSortedProducts = useMemo(() => {
    let filtered = products.filter(product =>
      product.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (showOnlyStockable) {
      filtered = filtered.filter(product => product.isStockable);
    }

    switch (sortOption) {
      case 'name-asc':
        filtered.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'name-desc':
        filtered.sort((a, b) => b.name.localeCompare(a.name));
        break;
      case 'quantity-asc':
        filtered.sort((a, b) => (a.quantity ?? -1) - (b.quantity ?? -1));
        break;
      case 'quantity-desc':
        filtered.sort((a, b) => (b.quantity ?? -1) - (a.quantity ?? -1));
        break;
      default:
        break;
    }
    return filtered;
  }, [products, searchTerm, sortOption, showOnlyStockable]);


  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, sortOption, showOnlyStockable]);

  const totalPages = Math.ceil(filteredAndSortedProducts.length / ITEMS_PER_PAGE);

  const paginatedProducts = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    return filteredAndSortedProducts.slice(startIndex, endIndex);
  }, [filteredAndSortedProducts, currentPage]);

  const handlePreviousPage = () => {
    setCurrentPage(prev => Math.max(prev - 1, 1));
  };
  
  const handleNextPage = () => {
    setCurrentPage(prev => Math.min(prev + 1, totalPages));
  };

  if (isLoading) {
    return <div className="text-center py-10">Cargando productos...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:justify-between sm:items-center">
        <h2 className="text-2xl font-semibold text-foreground text-center sm:text-left">Lista de Productos</h2>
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
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="outline" className="w-full sm:w-auto">
                <ListFilter className="mr-2 h-4 w-4" />
                Ordenar y Filtrar
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56">
                <DropdownMenuLabel>Ordenar Por</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuRadioGroup value={sortOption} onValueChange={(value) => setSortOption(value as SortOption)}>
                <DropdownMenuRadioItem value="name-asc">Alfabéticamente (A-Z)</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="name-desc">Alfabéticamente (Z-A)</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="quantity-desc">Cantidad (Mayor a Menor)</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="quantity-asc">Cantidad (Menor a Mayor)</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
                <DropdownMenuSeparator />
                <DropdownMenuLabel>Filtrar</DropdownMenuLabel>
                <DropdownMenuCheckboxItem
                    checked={showOnlyStockable}
                    onCheckedChange={setShowOnlyStockable}
                >
                    Sólo Inventariables
                </DropdownMenuCheckboxItem>
            </DropdownMenuContent>
            </DropdownMenu>

          <Button asChild className="w-full sm:w-auto mt-2 sm:mt-0">
            <Link href="/admin/products/new">
              <PlusCircle className="mr-2 h-5 w-5" />
              Añadir Producto
            </Link>
          </Button>
        </div>
      </div>

       {filteredAndSortedProducts.length === 0 ? (
        <div className="text-center py-10 bg-card p-6 rounded-lg shadow">
          <Package className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
          {searchTerm ? (
             <p className="text-muted-foreground">No se encontraron productos que coincidan con &quot;{searchTerm}&quot;.</p>
          ) : (
            <>
              <p className="text-muted-foreground">No hay productos registrados.</p>
              <p className="text-muted-foreground mt-2">Empieza añadiendo tu primer producto base.</p>
            </>
          )}
        </div>
      ) : (
        <>
          <div className="border rounded-lg shadow-sm overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="p-2 sm:p-4">Nombre</TableHead>
                  <TableHead className="text-center p-2 sm:p-4">Inventariable</TableHead>
                  <TableHead className="text-right p-2 sm:p-4">Cantidad</TableHead>
                  <TableHead className="w-auto text-center p-2 sm:p-4">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedProducts.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell className="font-medium p-2 sm:p-4">{product.name}</TableCell>
                    <TableCell className="text-center p-2 sm:p-4">
                       {product.isStockable ? (
                        <Badge variant="default" className="bg-green-500 hover:bg-green-600">
                          <CheckCircle className="mr-1 h-3 w-3" /> Sí
                        </Badge>
                      ) : (
                        <Badge variant="secondary">
                          <XCircle className="mr-1 h-3 w-3" /> No
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right p-2 sm:p-4">
                      {product.isStockable ? (product.quantity ?? "N/A") : "N/A"}
                    </TableCell>
                    <TableCell className="text-center space-y-1 sm:space-y-0 sm:space-x-1 p-2 sm:p-4">
                      <Button variant="outline" size="sm" className="w-full sm:w-auto" onClick={() => router.push(`/admin/products/${product.id}/edit`)}>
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
                              Esta acción no se puede deshacer. Esto eliminará permanentemente el producto &quot;{product.name}&quot;.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDeleteProduct(product.id)}>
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

          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <div className="text-sm text-muted-foreground">
                Página {currentPage} de {totalPages}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePreviousPage}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft className="mr-1 h-4 w-4" />
                  Anterior
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleNextPage}
                  disabled={currentPage === totalPages}
                >
                  Siguiente
                  <ChevronRight className="ml-1 h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </>
       )}
    </div>
  );
}
