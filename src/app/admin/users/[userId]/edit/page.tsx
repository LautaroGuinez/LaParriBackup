
"use client";

import { useEffect, useState } from "react";
import { UserForm, editUserSchema } from "@/components/admin/user-form";
import { getUserById, updateUser } from "@/lib/user-service";
import type { User } from "@/lib/types";
import { useRouter, useParams } from "next/navigation";
import type { z } from "zod";
import { useToast } from "@/hooks/use-toast";

export default function EditUserPage() {
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const userId = params.userId as string;

  useEffect(() => {
    const fetchUser = async () => {
        if (!userId) return;
        setIsLoading(true);
        const fetchedUser = await getUserById(userId);
        if (fetchedUser) {
            setUser(fetchedUser);
        } else {
            toast({
            title: "Error",
            description: "Usuario no encontrado.",
            variant: "destructive",
            });
            router.push("/admin/users");
        }
        setIsLoading(false);
    };
    fetchUser();
  }, [userId, router, toast]);

  const handleSubmit = async (data: z.infer<typeof editUserSchema>) => {
    if (!user) return;

    const userToUpdate: Partial<User> & { id: string } = {
      id: user.id,
      ...data,
    };

    if (!data.password || data.password.trim() === "") {
        delete userToUpdate.password;
    }
    
    const result = await updateUser(userToUpdate);
    if (result) {
      toast({
        title: "Usuario Actualizado",
        description: `El usuario "${result.firstName} ${result.lastName}" ha sido actualizado.`,
      });
      router.push("/admin/users");
    } else {
       toast({
        title: "Error al Actualizar Usuario",
        description: "No se pudo guardar el usuario. Verifica que el nombre de usuario no esté duplicado o revisa la consola.",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return <div className="text-center py-10">Cargando datos del usuario...</div>;
  }

  if (!user) {
    return <div className="text-center py-10 text-destructive">Error al cargar el usuario.</div>;
  }

  const { password, ...initialFormValues } = user;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-foreground">Editar Usuario</h2>
        <p className="text-muted-foreground">Modifica los detalles del usuario.</p>
      </div>
      <div className="bg-card p-6 rounded-lg shadow-md">
        <UserForm onSubmit={handleSubmit} initialData={initialFormValues} isEditing={true} />
      </div>
    </div>
  );
}
