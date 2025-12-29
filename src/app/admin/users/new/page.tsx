
"use client";

import { UserForm, newUserSchema } from "@/components/admin/user-form"; // Usa newUserSchema
import { addUser } from "@/lib/user-service"; // Mantén el servicio
import { useRouter } from "next/navigation";
import type { z } from "zod";
import { useToast } from "@/hooks/use-toast";

export default function NewUserPage() {
  const router = useRouter();
  const { toast } = useToast();

  const handleSubmit = async (data: z.infer<typeof newUserSchema>) => {
    const result = await addUser(data);  // Llamamos a addUser que ahora usa el backend

    if (result) {
      toast({
        title: "Usuario Creado",
        description: `El usuario "${data.firstName} ${data.lastName}" ha sido añadido correctamente.`,
      });
      router.push("/admin/users");
    } else {
      toast({
        title: "Error al Crear Usuario",
        description: "No se pudo guardar el nuevo usuario. Verifica que el nombre de usuario no esté duplicado o revisa la consola.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-foreground">Añadir Nuevo Usuario</h2>
        <p className="text-muted-foreground">Completa el formulario para añadir un nuevo usuario al sistema.</p>
      </div>
      <div className="bg-card p-6 rounded-lg shadow-md">
        <UserForm onSubmit={handleSubmit} isEditing={false} />
      </div>
    </div>
  );
}
