
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Sauce } from "@/lib/types";
import { useRouter } from "next/navigation";

export const sauceSchema = z.object({
  name: z.string().min(2, { message: "El nombre debe tener al menos 2 caracteres." }),
  description: z.string().min(5, { message: "La descripción debe tener al menos 5 caracteres." }),
});

type SauceFormValues = z.infer<typeof sauceSchema>;

interface SauceFormProps {
  onSubmit: (data: SauceFormValues) => void;
  initialData?: Sauce;
  isEditing?: boolean;
}

export function SauceForm({ onSubmit, initialData, isEditing = false }: SauceFormProps) {
  const router = useRouter();
  const form = useForm<SauceFormValues>({
    resolver: zodResolver(sauceSchema),
    defaultValues: {
      name: initialData?.name || "",
      description: initialData?.description || "",
    },
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nombre de la Salsa</FormLabel>
              <FormControl>
                <Input placeholder="Ej: Chimichurri" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Descripción</FormLabel>
              <FormControl>
                <Textarea placeholder="Breve descripción de la salsa..." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="flex gap-2">
          <Button type="submit">{isEditing ? "Guardar Cambios" : "Añadir Salsa"}</Button>
          <Button type="button" variant="outline" onClick={() => router.push("/admin/sauces")}>
            Cancelar
          </Button>
        </div>
      </form>
    </Form>
  );
}
