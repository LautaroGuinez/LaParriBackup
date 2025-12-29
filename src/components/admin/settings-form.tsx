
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
import type { CompanySettings } from "@/lib/types";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useToast } from "@/hooks/use-toast";
import { useState, useRef } from "react";
import { UploadCloud } from "lucide-react";

const MAX_FILE_SIZE = 6 * 1024 * 1024; // 6MB
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

const fileSchema = z.instanceof(FileList)
    .optional()
    .refine((files) => !files || files.length === 0 || files[0].size <= MAX_FILE_SIZE, `El tamaño máximo es 6MB.`)
    .refine((files) => !files || files.length === 0 || ACCEPTED_IMAGE_TYPES.includes(files[0].type), "Solo se aceptan .jpg, .jpeg, .png y .webp.");


export const settingsSchema = z.object({
  companyName: z.string().min(3, { message: "El nombre debe tener al menos 3 caracteres." }),
  orderPhoneNumber: z.string().min(7, { message: "El número de teléfono debe tener al menos 7 dígitos." }).regex(/^[\d\s\-\+\(\)]+$/, "Formato de teléfono inválido."),
  logo: fileSchema,
  banner: fileSchema,
  DeliveryChargeMorning: z.coerce.number().nonnegative("El valor debe ser positivo.").optional(),
  DeliveryChargeNight: z.coerce.number().nonnegative("El valor debe ser positivo.").optional(),
});

type SettingsFormValues = z.infer<typeof settingsSchema>;

interface SettingsFormProps {
  onSubmit: (data: SettingsFormValues) => void;
  initialData: CompanySettings;
}

export function SettingsForm({ onSubmit, initialData }: SettingsFormProps) {
  const router = useRouter();
  
  const [logoPreview, setLogoPreview] = useState<string | null>(initialData.logoUrl || null);
  const [bannerPreview, setBannerPreview] = useState<string | null>(initialData.bannerUrl || null);
  const [logoFileName, setLogoFileName] = useState<string | null>(null);
  const [bannerFileName, setBannerFileName] = useState<string | null>(null);

  const logoInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);

  const form = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
        companyName: initialData.companyName || "",
        orderPhoneNumber: initialData.orderPhoneNumber || "",
        logo: undefined,
        banner: undefined,
        DeliveryChargeMorning: initialData.DeliveryChargeMorning ?? undefined,
        DeliveryChargeNight: initialData.DeliveryChargeNight ?? undefined,
    },
  });

  const handleFileChange = (
      event: React.ChangeEvent<HTMLInputElement>,
      setPreview: React.Dispatch<React.SetStateAction<string | null>>,
      setFileName: React.Dispatch<React.SetStateAction<string | null>>,
      fieldName: "logo" | "banner"
    ) => {
        const file = event.target.files?.[0];
        if (file) {
            setFileName(file.name);
            const reader = new FileReader();
            reader.onloadend = () => {
                setPreview(reader.result as string);
            };
            reader.readAsDataURL(file);
            form.setValue(fieldName, event.target.files as FileList, { shouldValidate: true });
        }
    };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <FormField
          control={form.control}
          name="companyName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nombre de la Empresa</FormLabel>
              <FormControl>
                <Input placeholder="La Parri de Leo" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="orderPhoneNumber"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Número de Teléfono para Pedidos</FormLabel>
              <FormControl>
                <Input type="tel" placeholder="Ej: +54 9 11 1234-5678" {...field} />
              </FormControl>
              <FormDescription>Este número se mostrará a los clientes para realizar pedidos.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
           <FormField
              control={form.control}
              name="DeliveryChargeMorning"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Costo de Envío Diurno (07:00 - 18:00 hs)</FormLabel>
                  <FormControl>
                    <Input type="number" step="0.01" placeholder="Ej: 5.50" {...field} />
                  </FormControl>
                  <FormDescription>Dejar en blanco si no hay costo de envío diurno.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="DeliveryChargeNight"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Costo de Envío Nocturno (18:01 - 06:59 hs)</FormLabel>
                  <FormControl>
                    <Input type="number" step="0.01" placeholder="Ej: 7.00" {...field} />
                  </FormControl>
                  <FormDescription>Dejar en blanco si no hay costo de envío nocturno.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
        </div>


        <FormField
          control={form.control}
          name="logo"
          render={() => (
            <FormItem>
              <FormLabel>Logo (Opcional)</FormLabel>
              <FormControl>
                 <Input
                    type="file"
                    accept={ACCEPTED_IMAGE_TYPES.join(",")}
                    ref={logoInputRef}
                    onChange={(e) => handleFileChange(e, setLogoPreview, setLogoFileName, "logo")}
                    className="hidden"
                  />
              </FormControl>
              <Button type="button" variant="outline" onClick={() => logoInputRef.current?.click()}>
                <UploadCloud className="mr-2 h-4 w-4" /> Cargar Logo
              </Button>
               {logoFileName && <p className="text-sm text-muted-foreground mt-2">Archivo: {logoFileName}</p>}
               {logoPreview && (
                <div className="mt-2 border p-2 rounded-md inline-block bg-muted/30">
                  <Image src={logoPreview} alt="Vista previa del logo" width={150} height={75} className="rounded-md object-contain" />
                </div>
              )}
              <FormMessage className="mt-2" />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="banner"
          render={() => (
            <FormItem>
              <FormLabel>Banner (Opcional)</FormLabel>
              <FormControl>
                 <Input
                    type="file"
                    accept={ACCEPTED_IMAGE_TYPES.join(",")}
                    ref={bannerInputRef}
                    onChange={(e) => handleFileChange(e, setBannerPreview, setBannerFileName, "banner")}
                    className="hidden"
                  />
              </FormControl>
              <Button type="button" variant="outline" onClick={() => bannerInputRef.current?.click()}>
                 <UploadCloud className="mr-2 h-4 w-4" /> Cargar Banner
              </Button>
               {bannerFileName && <p className="text-sm text-muted-foreground mt-2">Archivo: {bannerFileName}</p>}
               {bannerPreview && (
                <div className="mt-2 border p-2 rounded-md inline-block bg-muted/30">
                  <Image src={bannerPreview} alt="Vista previa del banner" width={300} height={100} className="rounded-md object-contain" />
                </div>
              )}
              <FormMessage className="mt-2" />
            </FormItem>
          )}
        />

        <div className="flex gap-2">
          <Button type="submit" disabled={form.formState.isSubmitting}>
             {form.formState.isSubmitting ? "Guardando..." : "Guardar Cambios"}
          </Button>
          <Button type="button" variant="outline" onClick={() => router.push("/admin")}>
            Cancelar
          </Button>
        </div>
      </form>
    </Form>
  );
}
