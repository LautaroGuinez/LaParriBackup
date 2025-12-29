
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
import { PlusCircle, Edit, Trash2, UserCog } from 'lucide-react';
import type { User } from '@/lib/types';
import { getUsers, deleteUser as deleteUserFromService } from '@/lib/user-service';
import { useToast } from "@/hooks/use-toast";
import { Badge } from '@/components/ui/badge';
import Image from 'next/image';
import { useAuth } from '@/context/auth-context';

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const { toast } = useToast();
  const { user: currentUser } = useAuth();

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const result = await getUsers();
      if (result.success && Array.isArray(result.data)) {
        setUsers(result.data);
      } else {
        throw new Error(result.message || "Failed to load users.");
      }
    } catch (error: any) {
      console.error("[UsersPage] Error during user loading:", error);
      toast({
        title: "Error de Carga",
        description: error.message || "Hubo un problema al cargar los usuarios.",
        variant: "destructive",
      });
      setUsers([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [toast]);

  const handleDeleteUser = async (userToDelete: User) => {
    if (currentUser && currentUser.id === userToDelete.id) {
        toast({
            title: "Acción no permitida",
            description: "No puedes eliminar tu propia cuenta.",
            variant: "destructive",
        });
        return;
    }
    
    const success = await deleteUserFromService(userToDelete.id);
    if (success) {
      await fetchUsers(); 
      toast({
        title: "Usuario Eliminado",
        description: `El usuario "${userToDelete.firstName} ${userToDelete.lastName}" ha sido eliminado.`,
      });
    } else {
      toast({
        title: "Error al Eliminar",
        description: "No se pudo eliminar el usuario.",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return <div className="text-center py-10">Cargando usuarios...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:justify-between sm:items-center">
        <h2 className="text-2xl font-semibold text-foreground text-center sm:text-left">Lista de Usuarios</h2>
        <Button asChild className="w-full sm:w-auto">
          <Link href="/admin/users/new">
            <PlusCircle className="mr-2 h-5 w-5" />
            Añadir Usuario
          </Link>
        </Button>
      </div>

      {!Array.isArray(users) || users.length === 0 ? (
        <div className="text-center py-10 bg-card p-6 rounded-lg shadow">
          <UserCog className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground">No hay usuarios registrados.</p>
          <p className="text-muted-foreground mt-2">Empieza añadiendo tu primer usuario.</p>
        </div>
      ) : (
        <div className="border rounded-lg shadow-sm overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[50px] sm:w-[60px] p-2 sm:p-4">Avatar</TableHead>
                <TableHead className="p-2 sm:p-4">Nombre Completo</TableHead>
                <TableHead className="hidden md:table-cell p-2 sm:p-4">DNI</TableHead>
                <TableHead className="p-2 sm:p-4">Usuario</TableHead>
                <TableHead className="hidden sm:table-cell p-2 sm:p-4">Rol</TableHead>
                <TableHead className="w-auto text-center p-2 sm:p-4">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="p-2 sm:p-4">
                     <Image
                      src={`https://placehold.co/64x64.png?text=${user.firstName.charAt(0)}${user.lastName.charAt(0)}`}
                      alt={`${user.firstName} ${user.lastName}`}
                      width={40}
                      height={40}
                      className="rounded-full object-cover aspect-square"
                      data-ai-hint={`${user.role.toLowerCase()} avatar`}
                    />
                  </TableCell>
                  <TableCell className="font-medium p-2 sm:p-4">{user.firstName} {user.lastName}</TableCell>
                  <TableCell className="hidden md:table-cell p-2 sm:p-4">{user.dni}</TableCell>
                  <TableCell className="p-2 sm:p-4">{user.username}</TableCell>
                  <TableCell className="hidden sm:table-cell p-2 sm:p-4">
                    <Badge variant={user.role === 'Administrador' ? 'default' : 'secondary'}>
                      {user.role}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center space-y-1 sm:space-y-0 sm:space-x-1 p-2 sm:p-4">
                    <Button variant="outline" size="sm" className="w-full sm:w-auto" onClick={() => router.push(`/admin/users/${user.id}/edit`)}>
                      <Edit className="h-4 w-4 mr-1" /> Editar
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="destructive" size="sm" className="w-full sm:w-auto" disabled={currentUser?.id === user.id}>
                          <Trash2 className="h-4 w-4 mr-1" /> Eliminar
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Esta acción no se puede deshacer. Esto eliminará permanentemente al usuario &quot;{user.firstName} {user.lastName}&quot;.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDeleteUser(user)}>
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
