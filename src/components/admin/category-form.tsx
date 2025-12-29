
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
import type { Category } from "@/lib/types";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useState, useRef, useEffect } from "react";
import { UploadCloud } from "lucide-react";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

export const categorySchema = z.object({
  name: z.string().min(2, { message: "El nombre debe tener al menos 2 caracteres." }),
  image: z
    .any()
    .refine((files) => {
        if (!files || files.length === 0) return true; // Allow no file
        return files?.[0]?.size <= MAX_FILE_SIZE;
    }, `El tamaño máximo de la imagen es 5MB.`)
    .refine(
      (files) => {
        if (!files || files.length === 0) return true; // Allow no file
        return ACCEPTED_IMAGE_TYPES.includes(files?.[0]?.type);
      },
      "Solo se aceptan formatos .jpg, .jpeg, .png y .webp."
    )
    .optional(),
});

type CategoryFormValues = z.infer<typeof categorySchema>;

interface CategoryFormProps {
  onSubmit: (data: CategoryFormValues) => Promise<void>;
  initialData?: Category;
  isEditing?: boolean;
}

export function CategoryForm({ onSubmit, initialData, isEditing = false }: CategoryFormProps) {
  const router = useRouter();
  const [preview, setPreview] = useState<string | null>(initialData?.imageUrl || null);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  
  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: initialData?.name || "",
      image: undefined, // IMPORTANT: The form's `image` field is for NEW uploads, so it starts undefined.
    },
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFileName(file.name);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
      form.setValue("image", event.target.files as FileList, { shouldValidate: true });
    } else {
      setSelectedFileName(null);
      setPreview(initialData?.imageUrl || null);
      form.setValue("image", undefined);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nombre de la Categoría</FormLabel>
              <FormControl>
                <Input placeholder="Ej: Parrilla" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="image"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Imagen de la Categoría (Opcional)</FormLabel>
              <FormControl>
                <div className="flex flex-col gap-2">
                  <Input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                    ref={fileInputRef}
                    id="file-upload"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full sm:w-auto"
                  >
                    <UploadCloud className="mr-2 h-4 w-4" />
                    {isEditing && preview ? "Cambiar Imagen" : "Seleccionar Archivo"}
                  </Button>
                </div>
              </FormControl>
              {selectedFileName && (
                <p className="text-sm text-muted-foreground mt-2">
                  Archivo seleccionado: <span className="font-medium">{selectedFileName}</span>
                </p>
              )}
              <FormMessage />
            </FormItem>
          )}
        />
        
        {preview && (
          <div className="mt-2">
             <p className="text-sm font-medium text-muted-foreground mb-2">Vista Previa:</p>
             <Image
                src={preview}
                alt="Vista previa de la imagen"
                width={100}
                height={100}
                className="rounded-md object-cover"
              />
          </div>
        )}

        <div className="flex gap-2">
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? "Guardando..." : (isEditing ? "Guardar Cambios" : "Añadir Categoría")}
          </Button>
          <Button type="button" variant="outline" onClick={() => router.push("/admin/categories")}>
            Cancelar
          </Button>
        </div>
      </form>
    </Form>
  );
}
