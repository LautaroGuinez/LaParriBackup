
"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { PlusCircle, Edit, Trash2, Soup } from 'lucide-react';
import { getSauces, deleteSauce as deleteSauceFromService } from '@/lib/sauce-service';
import { useToast } from "@/hooks/use-toast";
import type { Sauce } from '@/lib/types'; 

export default function SaucesPage() {
  const [sauces, setSauces] = useState<Sauce[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const { toast } = useToast();

  const fetchSauces = async () => {
    setIsLoading(true);
    try {
      const result = await getSauces();
      if (result.success && result.data) {
        setSauces(result.data);
      } else {
        throw new Error(result.message || "Failed to load sauces.");
      }
    } catch (error: any) {
       toast({
        title: "Error de Carga",
        description: "No se pudieron cargar las salsas. Revisa la consola.",
        variant: "destructive",
      });
      setSauces([]); // Ensure sauces is an array on error
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSauces();
  }, [toast]);

  const handleDeleteSauce = async (sauceId: number) => {
    const success = await deleteSauceFromService(sauceId);
    if (success) {
      toast({
        title: "Salsa Eliminada",
        description: "La salsa ha sido eliminada correctamente.",
      });
      fetchSauces();
    } else {
      toast({
        title: "Error al Eliminar Salsa",
        description: "No se pudo eliminar la salsa.",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return <div className="text-center py-10">Cargando salsas...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:justify-between sm:items-center">
        <h2 className="text-2xl font-semibold text-foreground text-center sm:text-left">Lista de Salsas</h2>
        <Button asChild className="w-full sm:w-auto">
          <Link href="/admin/sauces/new">
            <PlusCircle className="mr-2 h-5 w-5" />
            Añadir Salsa
          </Link>
        </Button>
      </div>

      {sauces.length === 0 ? (
         <div className="text-center py-10 bg-card p-6 rounded-lg shadow">
          <Soup className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground">No hay salsas registradas.</p>
        </div>
      ) : (
        <div className="border rounded-lg shadow-sm overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="p-2 sm:p-4">Nombre</TableHead>
                <TableHead className="p-2 sm:p-4">Descripción</TableHead>
                <TableHead className="w-auto text-center p-2 sm:p-4">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sauces.map((sauce) => (
                <TableRow key={sauce.id}>
                  <TableCell className="font-medium p-2 sm:p-4">{sauce.name}</TableCell>
                  <TableCell className="p-2 sm:p-4">{sauce.description}</TableCell>
                  <TableCell className="text-center space-y-1 sm:space-y-0 sm:space-x-1 p-2 sm:p-4">
                    <Button variant="outline" size="sm" className="w-full sm:w-auto" onClick={() => router.push(`/admin/sauces/${sauce.id}/edit`)}>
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
                                <AlertDialogTitle>¿Eliminar salsa?</AlertDialogTitle>
                                <AlertDialogDescription>Esta acción no se puede deshacer. Se eliminará la salsa "{sauce.name}".</AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleDeleteSauce(sauce.id)}>Sí, eliminar</AlertDialogAction>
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
