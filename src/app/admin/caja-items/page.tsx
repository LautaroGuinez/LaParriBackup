
"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHeader, TableRow } from '@/components/ui/table';
import { Trash2, Edit, PlusCircle, TrendingUp, TrendingDown } from 'lucide-react';
import { getCajaItems, deleteCajaItem as deleteItemService } from '@/lib/caja-item-service';
import { useToast } from "@/hooks/use-toast";
import { CajaItem } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from "@/components/ui/alert-dialog";

export default function CajaItemsPage() {
  const [items, setItems] = useState<CajaItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const { toast } = useToast();

  const fetchItems = async () => {
      setIsLoading(true);
      try {
        const result = await getCajaItems();
        if (result.success && result.data) {
           setItems(result.data);
        } else {
            throw new Error(result.message || "Failed to load caja items.");
        }
      } catch (error: any) {
        console.error("[CajaItemsPage] Error fetching items:", error);
        toast({
          title: "Error de Carga",
          description: "No se pudieron cargar los ítems de caja. Revisa la consola.",
          variant: "destructive",
        });
        setItems([]);
      } finally {
        setIsLoading(false);
      }
    };

  useEffect(() => {
    fetchItems();
  }, [toast]);

  const handleDeleteItem = async (itemId: string) => {
    try {
      const success = await deleteItemService(itemId);
      if (success) {
        await fetchItems();
        toast({ title: "Ítem Eliminado", description: "El ítem se eliminó correctamente." });
      } else {
        toast({ title: "Error al Eliminar", description: "No se pudo eliminar el ítem.", variant: "destructive" });
      }
    } catch (error) {
      console.error("Error deleting item:", error);
      toast({ title: "Error", description: "Ocurrió un error inesperado al eliminar.", variant: "destructive" });
    }
  };

  if (isLoading) {
    return <div className="text-center py-10">Cargando ítems de caja...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:justify-between sm:items-center">
        <h2 className="text-2xl font-semibold text-foreground text-center sm:text-left">Lista de Ítems de Caja</h2>
        <Button asChild className="w-full sm:w-auto">
          <Link href="/admin/caja-items/new">
            <PlusCircle className="mr-2 h-5 w-5" />
            Añadir Ítem
          </Link>
        </Button>
      </div>

      {items.length === 0 ? (
        <div className="text-center py-10 bg-card p-6 rounded-lg shadow">
          <p className="text-muted-foreground">No hay ítems registrados.</p>
        </div>
      ) : (
        <div className="border rounded-lg shadow-sm overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableCell className="p-2 sm:p-4">Nombre</TableCell>
                <TableCell className="hidden md:table-cell p-2 sm:p-4">Descripción</TableCell>
                <TableCell className="text-center p-2 sm:p-4">Tipo Operación</TableCell>
                <TableCell className="w-auto text-center p-2 sm:p-4">Acciones</TableCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map(item => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium p-2 sm:p-4">{item.name}</TableCell>
                  <TableCell className="hidden md:table-cell p-2 sm:p-4">{item.description}</TableCell>
                  <TableCell className="text-center p-2 sm:p-4">
                    <Badge
                      variant={item.operationType === 'add' ? 'default' : 'destructive'}
                      className={`${item.operationType === 'add' ? 'bg-green-500 hover:bg-green-600' : 'bg-red-500 hover:bg-red-600'} text-primary-foreground`}
                    >
                      {item.operationType === 'add' ? <TrendingUp className="mr-1 h-3 w-3" /> : <TrendingDown className="mr-1 h-3 w-3" />}
                      {item.operationType === 'add' ? 'Suma' : 'Resta'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center space-y-1 sm:space-y-0 sm:space-x-1 p-2 sm:p-4">
                    <Button variant="outline" size="sm" className="w-full sm:w-auto" onClick={() => router.push(`/admin/caja-items/${item.id}/edit`)}>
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
                          <AlertDialogTitle>¿Eliminar ítem?</AlertDialogTitle>
                          <AlertDialogDescription>Esta acción no se puede deshacer. Se eliminará el ítem "{item.name}".</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDeleteItem(item.id)}>Sí, eliminar</AlertDialogAction>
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
