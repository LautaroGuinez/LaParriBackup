
"use client";

import { v4 as uuidv4 } from 'uuid';
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useFieldArray } from "react-hook-form";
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
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Trash2, PlusCircle, LayoutGrid, MinusCircle, ShoppingBag, ShoppingCart } from "lucide-react";
import type { MenuOption, Product, OrderItem, Category, Sauce } from "@/lib/types";
import { useRouter } from "next/navigation";
import { useEffect, useState, useMemo, useCallback, forwardRef, useImperativeHandle } from "react";
import Image from "next/image";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CustomizeMenuOptionDialog } from "./customize-menu-option-dialog";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/use-mobile";
import { Separator } from "../ui/separator";

const orderItemSchema = z.object({
  id: z.string().uuid(),
  itemId: z.number().min(1, "Debe seleccionar un elemento del menú."),
  itemName: z.string(),
  itemType: z.literal("menuOption"),
  quantity: z.coerce.number().min(1, "La cantidad debe ser al menos 1."),
  unitPrice: z.coerce.number().nonnegative("El precio unitario no puede ser negativo."),
  customizationNotes: z.string().optional(),
  configuredProductIds: z.array(z.string()).optional(),
  sauces: z.array(z.string()).optional(),
});

export const orderFormSchema = z.object({
  items: z.array(orderItemSchema).min(1, "Debe añadir al menos un elemento del menú al pedido."),
  customerNotes: z.string().optional(),
});

export type OrderFormValues = z.infer<typeof orderFormSchema>;

interface OrderFormProps {
  onSubmit: (data: OrderFormValues) => void;
  initialData?: Partial<OrderFormValues>;
  availableMenuOptions: MenuOption[];
  availableProducts: Product[];
  availableCategories: Category[];
  allSauces: Sauce[];
  submitButtonText?: string;
  showCustomerNotesField?: boolean;
  onOpenCustomizeDialog: (item: MenuOption) => void;
  checkStockAndNotify: (menuOption: MenuOption, quantity: number, form: any, itemIndex?: number) => void;
  onItemsChange: (items: OrderFormValues['items']) => void;
  subtotal: number;
  deliveryCharge: number;
  totalAmount: number;
  isStoreOpen?: boolean;
}

export const OrderForm = forwardRef((props: Omit<OrderFormProps, 'ref'>, ref) => {
  const {
    onSubmit,
    initialData,
    availableMenuOptions,
    availableProducts,
    availableCategories,
    allSauces,
    submitButtonText = "Crear Pedido",
    showCustomerNotesField = true,
    onOpenCustomizeDialog,
    checkStockAndNotify,
    onItemsChange,
    subtotal,
    deliveryCharge,
    totalAmount,
    isStoreOpen = true,
  } = props;

  const router = useRouter();
  const { toast } = useToast();
  const isMobile = useIsMobile();
  const form = useForm<OrderFormValues>({
    resolver: zodResolver(orderFormSchema),
    defaultValues: initialData || { 
      items: [],
      customerNotes: "",
    },
  });

  const { fields, append, remove, update } = useFieldArray({
    control: form.control,
    name: "items",
    keyName: "id",
  });
  
  const getProductDetails = useCallback((productId: string): Product | undefined => {
    return availableProducts.find(p => String(p.id) === productId);
  }, [availableProducts]);

  useImperativeHandle(ref, () => ({
    getForm: () => form,
    handleSaveCustomizedItem: (
      itemToCustomize: MenuOption,
      newConfiguredProductIds: string[], 
      selectedSauceIds: string[],
      quantity: number
    ) => {
      checkStockAndNotify(itemToCustomize, quantity, form);
      
      const autoNotesParts = [];
  
      const originalProdIds = (itemToCustomize.menuoption_products || []).map(p => String(p.productId));
      
      const removedProdNames = originalProdIds
          .filter(opId => !newConfiguredProductIds.includes(opId))
          .map(opId => getProductDetails(opId)?.name)
          .filter(name => !!name);
  
      if (removedProdNames.length > 0) {
          autoNotesParts.push(`Sin: ${removedProdNames.join(', ')}.`);
      }
  
      const selectedSauceNames = selectedSauceIds
        .map(sId => allSauces.find(s => String(s.id) === sId)?.name)
        .filter(name => !!name);
      
      if (selectedSauceNames.length > 0) {
        autoNotesParts.push(`Salsas: ${selectedSauceNames.join(', ')}.`);
      }
  
      const finalNotes = autoNotesParts.join(" ").trim() || undefined;
      
      append({
          id: require('uuid').v4(),
          itemId: Number(itemToCustomize.id),
          itemName: itemToCustomize.name,
          itemType: "menuOption",
          quantity: quantity,
          unitPrice: itemToCustomize.price,
          customizationNotes: finalNotes,
          configuredProductIds: newConfiguredProductIds.map(String),
          sauces: selectedSauceIds,
      }, { shouldFocus: false });
      
      toast({
          title: "Producto Añadido",
          description: `${quantity}x ${itemToCustomize.name} añadido(s) al pedido.`,
      });
    }
  }));


  const [selectedCategoryFilterId, setSelectedCategoryFilterId] = useState<string | null>(null);

  const watchItems = form.watch("items") ?? [];

  useEffect(() => {
    onItemsChange(watchItems);
  }, [watchItems, onItemsChange]);

  const filteredMenuOptions = useMemo(() => {
    if (!selectedCategoryFilterId) {
      return availableMenuOptions;
    }
    return availableMenuOptions.filter(menuOption => String(menuOption.categoryId) === selectedCategoryFilterId);
  }, [availableMenuOptions, selectedCategoryFilterId]);

    const groupedAndSortedMenuOptions = useMemo(() => {
    const groups: Record<string, MenuOption[]> = {};

    filteredMenuOptions.forEach(option => {
        const categoryId = String(option.categoryId);
        if (!groups[categoryId]) {
            groups[categoryId] = [];
        }
        groups[categoryId].push(option);
    });

    return availableCategories
        .map(category => ({
            ...category,
            menuOptions: groups[String(category.id)] || []
        }))
        .filter(group => group.menuOptions.length > 0);
  }, [filteredMenuOptions, availableCategories]);

  
  const handleQuantityChange = (index: number, newQuantityInput: number) => {
    const currentItem = watchItems[index];
    if (!currentItem) return;

    const newQuantity = Math.max(1, newQuantityInput);
    
    const menuOptionDef = availableMenuOptions.find(mo => Number(mo.id) === currentItem.itemId);
    if (!menuOptionDef) return;
    
    checkStockAndNotify(menuOptionDef, newQuantity, form, index);
    
    // Create a new array with the updated item
    const updatedItems = [...watchItems];
    updatedItems[index] = { ...updatedItems[index], quantity: newQuantity };

    // Update the form state
    form.setValue(`items.${index}.quantity`, newQuantity, { shouldValidate: true });

    // Directly notify the parent component with the new state
    onItemsChange(updatedItems);
  };


  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(
          (data) => {
            onSubmit(data);
          },
          (errors) => {
            
          }
        )}
        className="space-y-6"
      >
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4 flex flex-col">
            <Card>
              <CardHeader>
                <CardTitle>Filtrar Elementos del Menú por Categoría</CardTitle>
              </CardHeader>
              <CardContent>
                 <div className="grid grid-cols-3 xs:grid-cols-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-5 xl:grid-cols-6 gap-2 sm:gap-3">
                  <div
                    onClick={() => setSelectedCategoryFilterId(null)}
                    className={cn(
                        "flex flex-col items-center p-2 rounded-lg cursor-pointer transition-all duration-200 ease-in-out transform hover:scale-105 w-full aspect-[3/4] sm:aspect-square justify-center",
                        selectedCategoryFilterId === null ? "bg-primary/10" : "hover:bg-muted/50"
                    )}
                  >
                    <div className={cn(
                        "w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-muted flex items-center justify-center mb-1.5 overflow-hidden ring-2 ring-offset-2 ring-offset-background",
                        selectedCategoryFilterId === null ? "ring-primary" : "ring-transparent hover:ring-muted-foreground/30"
                    )}>
                        <LayoutGrid className="w-7 h-7 sm:w-8 sm:h-8 text-muted-foreground" />
                    </div>
                    <span className="text-xs text-center font-medium text-foreground mt-1 leading-tight line-clamp-2">Todas</span>
                  </div>

                  {availableCategories.map(category => (
                    <div
                      key={category.id}
                      onClick={() => setSelectedCategoryFilterId(String(category.id))}
                      className={cn(
                        "flex flex-col items-center p-2 rounded-lg cursor-pointer transition-all duration-200 ease-in-out transform hover:scale-105 w-full aspect-[3/4] sm:aspect-square justify-center",
                        selectedCategoryFilterId === String(category.id) ? "bg-primary/10" : "hover:bg-muted/50"
                      )}
                    >
                      <div className={cn(
                        "w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-muted flex items-center justify-center mb-1.5 overflow-hidden ring-2 ring-offset-2 ring-offset-background",
                        selectedCategoryFilterId === String(category.id) ? "ring-primary" : "ring-transparent hover:ring-muted-foreground/30"
                      )}>
                        {category.imageUrl ? (
                          <Image
                            src={category.imageUrl}
                            alt={category.name}
                            width={64}
                            height={64}
                            className="object-cover w-full h-full"
                            data-ai-hint={category.name.split(' ').slice(0,2).join(' ').toLowerCase() || "category"}
                          />
                        ) : (
                          <LayoutGrid className="w-7 h-7 sm:w-8 sm:h-8 text-muted-foreground" />
                        )}
                      </div>
                      <span className="text-xs text-center font-medium text-foreground mt-1 leading-tight line-clamp-2">{category.name}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="flex-grow flex flex-col min-h-[400px] md:min-h-[500px]">
              <CardHeader>
                <CardTitle>Seleccionar Elementos del Menú</CardTitle>
                <p className="text-sm text-muted-foreground">Haz clic en 'Añadir' para configurar y agregar productos a tu pedido.</p>
              </CardHeader>
              <CardContent className="flex-grow overflow-hidden">
                <ScrollArea className="h-full pr-3">
                    {groupedAndSortedMenuOptions.length > 0 ? (
                        <div className="space-y-6">
                            {groupedAndSortedMenuOptions.map((group, groupIndex) => (
                                <div key={group.id}>
                                    <h3 className="text-lg font-semibold mb-3">{group.name}</h3>
                                    <div className="grid grid-cols-1 xs:grid-cols-2 md:grid-cols-3 gap-4">
                                        {group.menuOptions.map(menuOption => {
                                             const componentProducts = (menuOption.menuoption_products || [])
                                             .map(mp => availableProducts.find(p => Number(p.id) === mp.productId)?.name)
                                             .filter(name => !!name);
                                            return (
                                                <Card key={menuOption.id} className="flex flex-col transition-shadow">
                                                    <div className="relative w-full aspect-video cursor-pointer" onClick={() => isStoreOpen && onOpenCustomizeDialog(menuOption)}>
                                                        <Image
                                                            src={menuOption.imageUrl as string || 'https://placehold.co/300x200.png'}
                                                            alt={menuOption.name}
                                                            fill
                                                            className="rounded-t-md object-cover"
                                                            data-ai-hint={menuOption.dataAiHint || "menu item food"}
                                                        />
                                                    </div>
                                                    <CardHeader className="p-3 flex-grow">
                                                        <CardTitle className="text-sm font-medium leading-tight mb-1">{menuOption.name}</CardTitle>
                                                        {componentProducts.length > 0 && (
                                                            <div className="text-xs text-muted-foreground">
                                                                <p>{componentProducts.join(', ')}</p>
                                                            </div>
                                                        )}
                                                    </CardHeader>
                                                    <CardFooter className="p-3 pt-0 mt-auto flex flex-col items-stretch gap-2">
                                                        <p className="text-sm font-semibold text-primary mb-1">${menuOption.price.toFixed(2)}</p>
                                                        <Button type="button" size="sm" className="w-full mt-1" onClick={() => onOpenCustomizeDialog(menuOption)} disabled={!isStoreOpen}>
                                                            <ShoppingCart className="mr-2 h-4 w-4" />
                                                            Añadir
                                                        </Button>
                                                    </CardFooter>
                                                </Card>
                                            )
                                        })}
                                    </div>
                                    {groupIndex < groupedAndSortedMenuOptions.length - 1 && <Separator className="mt-6" />}
                                </div>
                            ))}
                        </div>
                    ) : (
                         <div className="text-center py-10 text-muted-foreground flex flex-col items-center justify-center h-full">
                            <ShoppingBag className="h-12 w-12 mb-2" />
                            <p>No hay elementos del menú disponibles en esta categoría.</p>
                            {selectedCategoryFilterId && availableMenuOptions.length > 0 &&
                                <Button variant="link" onClick={() => setSelectedCategoryFilterId(null)}>Ver todas las categorías</Button>
                            }
                            {availableMenuOptions.length === 0 &&
                                <p>No hay elementos creados en el menú del sistema.</p>
                            }
                        </div>
                    )}
                </ScrollArea>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-1 space-y-4 flex flex-col">
            <Card className="flex-grow flex flex-col min-h-[400px] md:min-h-[500px]">
              <CardHeader>
                <CardTitle>Resumen del Pedido</CardTitle>
              </CardHeader>
              <CardContent className="flex-grow overflow-hidden">
                <ScrollArea className="h-full pr-3">
                  {fields.length === 0 ? (
                    <p className="text-muted-foreground">Aún no has añadido elementos al pedido.</p>
                  ) : (
                    <div className="space-y-4">
                      {fields.map((formField, index) => {
                        const currentItem = watchItems[index];
                        if (!currentItem) return null;

                        return (
                          <div key={formField.id} className="p-3 border rounded-md bg-muted/20 relative shadow-sm">
                             <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => remove(index)}
                                className="absolute top-1 right-1 h-6 w-6 text-destructive hover:bg-destructive/10"
                                aria-label="Eliminar elemento del menú"
                                disabled={!isStoreOpen}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            <p className="font-semibold text-md text-foreground pr-7">{currentItem.itemName}</p>
                            <div className="flex items-center gap-2 mt-1 mb-2">
                              <Button type="button" variant="outline" size="icon" className="h-7 w-7" onClick={() => handleQuantityChange(index, currentItem.quantity - 1)} disabled={currentItem.quantity <= 1 || !isStoreOpen}>
                                <MinusCircle className="h-3 w-3" />
                              </Button>
                              <div
                                key={`${formField.id}-quantity-display`}
                                className="h-7 w-12 flex items-center justify-center text-center text-sm font-bold"
                              >
                                {currentItem.quantity}
                              </div>
                              <Button type="button" variant="outline" size="icon" className="h-7 w-7" onClick={() => handleQuantityChange(index, currentItem.quantity + 1)} disabled={!isStoreOpen}>
                                <PlusCircle className="h-3 w-3" />
                              </Button>
                              <span className="text-xs text-muted-foreground ml-auto">
                                @ ${currentItem.unitPrice.toFixed(2)}
                              </span>
                            </div>

                            <p className="text-xs text-muted-foreground pl-1">
                                {currentItem.customizationNotes}
                            </p>

                            <p className="text-right font-semibold text-foreground mt-1 text-sm">
                              Subtotal: ${(currentItem.unitPrice * (currentItem.quantity || 0)).toFixed(2)}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </ScrollArea>
              </CardContent>
              <CardFooter className="flex-col items-stretch gap-3 pt-4 mt-auto border-t">
                 {showCustomerNotesField && (
                  <FormField
                    control={form.control}
                    name="customerNotes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm">Notas Adicionales del Pedido (Opcional)</FormLabel>
                        <FormControl>
                          <Textarea placeholder="Instrucciones especiales para el pedido (ej: sin cebolla, bien cocido)..." {...field} rows={2} className="text-xs" disabled={!isStoreOpen}/>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                 )}

                <div className="text-right space-y-1">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">Subtotal Productos:</span>
                    <span className="font-medium">${subtotal.toFixed(2)}</span>
                  </div>
                  {deliveryCharge > 0 && (
                     <div className="flex justify-between items-center text-sm">
                        <span className="text-muted-foreground">Costo de Envío:</span>
                        <span className="font-medium">${deliveryCharge.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center text-xl font-bold text-primary pt-1 border-t mt-1">
                    <span>Total General:</span>
                    <span>${totalAmount.toFixed(2)}</span>
                  </div>
                </div>
                <FormMessage>{form.formState.errors.items?.message || form.formState.errors.items?.root?.message}</FormMessage>
                 <div className={cn("flex-col sm:flex-row gap-2 mt-2", isMobile ? "hidden" : "flex")}>
                    {router.pathname?.includes("/admin") && (
                      <Button type="button" variant="outline" onClick={() => router.back()} className="flex-1">
                          Cancelar
                      </Button>
                    )}
                    <Button type="submit" disabled={fields.length === 0 || !isStoreOpen} className="flex-1">
                        {isStoreOpen ? submitButtonText : "Local Cerrado"}
                    </Button>
                </div>
              </CardFooter>
            </Card>
          </div>
        </div>
      </form>
    </Form>
  );
});
OrderForm.displayName = 'OrderForm';
