
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, Controller, useFieldArray } from "react-hook-form";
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
import { Switch } from "@/components/ui/switch";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { MenuOption, Category, Product } from "@/lib/types";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { ChevronDown, UploadCloud, Trash2 } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { ScrollArea } from "../ui/scroll-area";
import { Checkbox } from "../ui/checkbox";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

const productWithQuantitySchema = z.object({
  productId: z.number().min(1, "Debe seleccionar un producto."),
  quantity: z.coerce.number().min(1, { message: "La cantidad debe ser al menos 1." }),
});

export const menuOptionSchema = z.object({
    name: z.string().min(3, { message: "El nombre debe tener al menos 3 caracteres." }),
    price: z.coerce.number().positive({ message: "El precio debe ser un número positivo." }),
    imageUrl: z.any()
        .refine((files) => !files || (files instanceof FileList && files.length === 0) || files[0].size <= MAX_FILE_SIZE, `El tamaño máximo es 5MB.`)
        .refine((files) => !files || (files instanceof FileList && files.length === 0) || ACCEPTED_IMAGE_TYPES.includes(files[0].type), "Solo se aceptan .jpg, .jpeg, .png y .webp.")
        .optional(),
    categoryId: z.string().min(1, { message: "Debe seleccionar una categoría." }),
    products: z.array(productWithQuantitySchema).min(1, { message: "Debe seleccionar y configurar al menos un producto base." }),
    isCustomizable: z.boolean().default(false),
    hasSauces: z.boolean().default(false),
});

type MenuOptionFormValues = z.infer<typeof menuOptionSchema>;

interface MenuOptionFormProps {
    onSubmit: (data: MenuOptionFormValues) => void;
    initialData?: MenuOption;
    isEditing?: boolean;
    categories: Category[];
    products: Product[];
}

export function MenuOptionForm({ onSubmit, initialData, isEditing = false, categories, products }: MenuOptionFormProps) {
    const router = useRouter();
    const [preview, setPreview] = useState<string | null>(initialData?.imageUrl as string || null);
    const [fileName, setFileName] = useState<string | null>(null);

    const form = useForm<MenuOptionFormValues>({
        resolver: zodResolver(menuOptionSchema),
        defaultValues: {
            name: initialData?.name || "",
            price: initialData?.price || 0,
            imageUrl: undefined,
            products: initialData?.menuoption_products?.map(mp => ({
                productId: mp.productId,
                quantity: mp.quantity || 1
            })) || [],
            isCustomizable: initialData?.isCustomizable ?? false,
            hasSauces: initialData?.hasSauces ?? false,
            categoryId: initialData?.categoryId ? String(initialData.categoryId) : "",
        },
        mode: "onChange"
    });

    const { fields, append, remove, update } = useFieldArray({
      control: form.control,
      name: "products"
    });

    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleProductSelect = (productId: number) => {
      const existingProductIndex = fields.findIndex(field => field.productId === productId);
      if (existingProductIndex > -1) {
        // remove(existingProductIndex); // Don't remove, just uncheck/hide maybe? Let's just remove for now.
      } else {
        append({ productId, quantity: 1 });
      }
    };
    
    const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            setFileName(file.name);
            const reader = new FileReader();
            reader.onloadend = () => {
                setPreview(reader.result as string);
            };
            reader.readAsDataURL(file);
            form.setValue("imageUrl", event.target.files as FileList);
        } else {
            setFileName(null);
            setPreview(initialData?.imageUrl as string || null);
            form.setValue("imageUrl", undefined);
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
                            <FormLabel>Nombre del Elemento del Menú</FormLabel>
                            <FormControl>
                                <Input placeholder="Ej: Hamburguesa Completa" {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="price"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Precio</FormLabel>
                            <FormControl>
                                <Input type="number" step="0.01" placeholder="Ej: 35.50" {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="categoryId"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Categoría</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Seleccione una categoría" />
                                    </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                    {categories.map(category => (
                                        <SelectItem key={category.id} value={String(category.id)}>
                                            {category.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <FormItem>
                  <FormLabel>Productos Base Incluidos</FormLabel>
                  <div className="space-y-2 p-3 border rounded-md">
                      {fields.map((field, index) => {
                        const product = products.find(p => String(p.id) === String(field.productId));
                        return (
                          <div key={field.id} className="flex items-center gap-3">
                            <span className="flex-grow font-medium">{product?.name || `Producto ID: ${field.productId}`}</span>
                             <FormField
                                control={form.control}
                                name={`products.${index}.quantity`}
                                render={({ field: quantityField }) => (
                                  <FormItem className="flex-shrink-0 w-24">
                                      <FormControl>
                                        <Input type="number" {...quantityField} placeholder="Cant." className="h-8"/>
                                      </FormControl>
                                      <FormMessage className="text-xs"/>
                                  </FormItem>
                                )}
                              />
                            <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => remove(index)}>
                                <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        );
                      })}
                      <FormMessage>{form.formState.errors.products?.message || form.formState.errors.products?.root?.message}</FormMessage>
                  </div>
                  <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                          <Button variant="outline" className="mt-2">
                            <ChevronDown className="mr-2 h-4 w-4" /> Seleccionar Productos
                          </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent className="w-[--radix-dropdown-menu-trigger-width] max-h-[200px] overflow-y-auto">
                          <DropdownMenuLabel>Añadir Productos al Menú</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          {products.map(product => {
                            const isSelected = fields.some(f => f.productId === Number(product.id));
                            return (
                                <DropdownMenuCheckboxItem
                                    key={product.id}
                                    checked={isSelected}
                                    onCheckedChange={(checked) => {
                                      if (checked) {
                                        append({ productId: Number(product.id), quantity: 1 });
                                      } else {
                                        const idx = fields.findIndex(f => f.productId === Number(product.id));
                                        if (idx > -1) remove(idx);
                                      }
                                    }}
                                >
                                    {product.name}
                                </DropdownMenuCheckboxItem>
                            )
                          })}
                      </DropdownMenuContent>
                  </DropdownMenu>
                </FormItem>


                <FormField
                    control={form.control}
                    name="imageUrl"
                    render={() => (
                        <FormItem>
                            <FormLabel>Imagen (Opcional)</FormLabel>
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
                                    Seleccionar Archivo
                                  </Button>
                                </div>
                              </FormControl>
                              {fileName && <p className="text-sm text-muted-foreground mt-2">Archivo: {fileName}</p>}
                              {preview && (
                                <div className="mt-2">
                                     <Image src={preview} alt="Vista previa" width={100} height={100} className="rounded-md object-cover" />
                                </div>
                               )}
                            <FormMessage />
                        </FormItem>
                    )}
                />
                
                <FormField
                    control={form.control}
                    name="isCustomizable"
                    render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                            <div className="space-y-0.5">
                                <FormLabel>Personalizable</FormLabel>
                                <FormDescription>
                                    ¿Permite al cliente quitar o añadir componentes base?
                                </FormDescription>
                            </div>
                            <FormControl>
                                <Switch checked={field.value} onCheckedChange={field.onChange} />
                            </FormControl>
                        </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="hasSauces"
                    render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                            <div className="space-y-0.5">
                                <FormLabel>Permite Salsas</FormLabel>
                                <FormDescription>
                                    ¿Se pueden añadir salsas a este elemento del menú?
                                </FormDescription>
                            </div>
                            <FormControl>
                                <Switch checked={field.value} onCheckedChange={field.onChange} />
                            </FormControl>
                        </FormItem>
                    )}
                />
                <div className="flex gap-2">
                    <Button type="submit">{isEditing ? "Guardar Cambios" : "Añadir Elemento"}</Button>
                    <Button type="button" variant="outline" onClick={() => router.push("/admin/menu")}>
                        Cancelar
                    </Button>
                </div>
            </form>
        </Form>
    );
}
