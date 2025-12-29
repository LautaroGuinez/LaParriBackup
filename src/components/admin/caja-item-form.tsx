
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
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { CajaItem, CajaItemOperationType } from "@/lib/types";
import { useRouter } from "next/navigation";

const operationTypes: CajaItemOperationType[] = ['add', 'subtract'];

export const cajaItemSchema = z.object({
  name: z.string().min(3, { message: "El nombre debe tener al menos 3 caracteres." }).max(100, { message: "El nombre no debe exceder los 100 caracteres."}),
  description: z.string().min(5, { message: "La descripción debe tener al menos 5 caracteres." }).max(250, { message: "La descripción no debe exceder los 250 caracteres."}),
  operationType: z.enum(operationTypes, { errorMap: () => ({ message: "Debe seleccionar un tipo de operación."}) }),
});

type CajaItemFormValues = z.infer<typeof cajaItemSchema>;

interface CajaItemFormProps {
  onSubmit: (data: CajaItemFormValues) => void;
  initialData?: CajaItem;
  isEditing?: boolean;
}

export function CajaItemForm({ onSubmit, initialData, isEditing = false }: CajaItemFormProps) {
  const router = useRouter();
  const form = useForm<CajaItemFormValues>({
    resolver: zodResolver(cajaItemSchema),
    defaultValues: initialData || {
      name: "",
      description: "",
      operationType: "add",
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
              <FormLabel>Nombre del Ítem de Caja</FormLabel>
              <FormControl>
                <Input placeholder="Ej: Servicio de Mesa" {...field} />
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
                <Textarea placeholder="Breve descripción del ítem..." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="operationType"
          render={({ field }) => (
            <FormItem className="space-y-3">
              <FormLabel>Tipo de Operación</FormLabel>
              <FormControl>
                <RadioGroup
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                  className="flex flex-col space-y-1"
                >
                  <FormItem className="flex items-center space-x-3 space-y-0">
                    <FormControl>
                      <RadioGroupItem value="add" />
                    </FormControl>
                    <FormLabel className="font-normal">
                      Suma (Agrega valor a la caja)
                    </FormLabel>
                  </FormItem>
                  <FormItem className="flex items-center space-x-3 space-y-0">
                    <FormControl>
                      <RadioGroupItem value="subtract" />
                    </FormControl>
                    <FormLabel className="font-normal">
                      Resta (Disminuye valor de la caja, ej: Gasto, Retiro)
                    </FormLabel>
                  </FormItem>
                </RadioGroup>
              </FormControl>
              <FormDescription>Define si este ítem incrementa o decrementa el total de la caja.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="flex gap-2">
          <Button type="submit">{isEditing ? "Guardar Cambios" : "Añadir Ítem"}</Button>
          <Button type="button" variant="outline" onClick={() => router.push("/admin/caja-items")}>
            Cancelar
          </Button>
        </div>
      </form>
    </Form>
  );
}
