
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { User, UserRole } from "@/lib/types";
import { useRouter } from "next/navigation";

const roles: UserRole[] = ["Administrador", "Cajero", "Cocinero"];

export const userSchema = z.object({
  firstName: z.string().min(2, { message: "El nombre debe tener al menos 2 caracteres." }),
  lastName: z.string().min(2, { message: "El apellido debe tener al menos 2 caracteres." }),
  dni: z.string().min(7, { message: "El DNI debe tener al menos 7 caracteres." }).regex(/^\d+$/, "El DNI solo debe contener números."),
  email: z.string().email({ message: "Por favor, ingrese un email válido." }),
  role: z.enum(roles, { errorMap: () => ({ message: "Debe seleccionar un rol válido." }) }),
  username: z.string().min(3, { message: "El nombre de usuario debe tener al menos 3 caracteres." }),
  password: z.string().optional(),
});

export const newUserSchema = userSchema.extend({
  password: z.string().min(6, { message: "La contraseña debe tener al menos 6 caracteres." }),
});

export const editUserSchema = userSchema.extend({
  password: z.string().min(6, { message: "La nueva contraseña debe tener al menos 6 caracteres." }).optional().or(z.literal('')),
});


type UserFormValues = z.infer<typeof userSchema>;

interface UserFormProps {
  onSubmit: (data: UserFormValues) => void;
  initialData?: Partial<User>;
  isEditing?: boolean;
}

export function UserForm({ onSubmit, initialData, isEditing = false }: UserFormProps) {
  const router = useRouter();
  const formSchemaToUse = isEditing ? editUserSchema : newUserSchema;

  const form = useForm<UserFormValues>({
    resolver: zodResolver(formSchemaToUse),
    defaultValues: initialData ? {
      ...initialData,
      password: "",
    } : {
      firstName: "",
      lastName: "",
      dni: "",
      email: "",
      role: "Cajero",
      username: "",
      password: "",
    },
  });

  const handleFormSubmit = (data: UserFormValues) => {
    const dataToSubmit = { ...data };
    if (isEditing && (!data.password || data.password.trim() === "")) {
      delete dataToSubmit.password;
    }
    onSubmit(dataToSubmit);
  };


  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField
            control={form.control}
            name="firstName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nombre</FormLabel>
                <FormControl>
                  <Input placeholder="Ej: Juan" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="lastName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Apellido</FormLabel>
                <FormControl>
                  <Input placeholder="Ej: Pérez" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <FormField
          control={form.control}
          name="dni"
          render={({ field }) => (
            <FormItem>
              <FormLabel>DNI</FormLabel>
              <FormControl>
                <Input 
                  placeholder="Ej: 12345678" 
                  {...field} 
                  onChange={(e) => {
                    const numericValue = e.target.value.replace(/\D/g, '');
                    field.onChange(numericValue);
                  }}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input type="email" placeholder="ej: jperez@ejemplo.com" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="role"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Rol</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccione un rol" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {roles.map(role => (
                    <SelectItem key={role} value={role}>
                      {role}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="username"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nombre de Usuario</FormLabel>
              <FormControl>
                <Input placeholder="Ej: jperez" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{isEditing ? "Nueva Contraseña (opcional)" : "Contraseña"}</FormLabel>
              <FormControl>
                <Input type="password" placeholder={isEditing ? "Dejar vacío para no cambiar" : "Ingrese contraseña"} {...field} />
              </FormControl>
              <FormDescription>
                {isEditing ? "Si deja este campo vacío, la contraseña actual no se modificará." : "Mínimo 6 caracteres."}
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="flex gap-2">
          <Button type="submit">{isEditing ? "Guardar Cambios" : "Crear Usuario"}</Button>
          <Button type="button" variant="outline" onClick={() => router.push("/admin/users")}>
            Cancelar
          </Button>
        </div>
      </form>
    </Form>
  );
}
