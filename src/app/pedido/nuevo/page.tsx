
"use client";

import { OrderForm } from "@/components/admin/order-form";
import { addOrder } from "@/lib/order-service";
import { getMenuOptions } from "@/lib/menu-option-service";
import { getProducts } from "@/lib/product-service";
import { getCategories } from "@/lib/category-service";
import type { OrderItem, MenuOption, Product, Category } from "@/lib/types";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useState } from "react";
import type { OrderFormValues } from "@/components/admin/order-form";
import { Button } from "@/components/ui/button";
import { ShoppingBag } from "lucide-react";

export default function NuevaOrdenClientePage() {
  const router = useRouter();
  const { toast } = useToast();
  const [menuOptions, setMenuOptions] = useState<MenuOption[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
        setIsLoading(true);
        try {
            const [fetchedMenuOptions, fetchedProducts, fetchedCategories] = await Promise.all([
                getMenuOptions(),
                getProducts(),
                getCategories()
            ]);

            if (fetchedMenuOptions.length === 0) {
                setDataError("Nuestro menú no está disponible en este momento. Por favor, intenta más tarde.");
            }
            
            setMenuOptions(fetchedMenuOptions);
            setProducts(fetchedProducts);
            setCategories(fetchedCategories);
        } catch (error) {
            console.error("Error fetching data for new order page:", error);
            setDataError("No se pudo cargar el menú. Por favor, intenta de nuevo más tarde.");
        } finally {
            setIsLoading(false);
        }
    };
    fetchData();
  }, []);

  const handleSubmit = async (data: OrderFormValues) => {
    const newOrderItems: OrderItem[] = data.items.map(item => ({
      id: item.id, 
      itemId: item.itemId,
      itemName: item.itemName,
      itemType: "menuOption",
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      totalPrice: item.unitPrice * item.quantity,
      customizationNotes: item.customizationNotes,
      configuredProductIds: item.configuredProductIds,
    }));

    const totalAmount = newOrderItems.reduce((sum, item) => sum + item.totalPrice, 0);

    // This page likely shouldn't exist anymore as the logic is now on the main page.
    // However, keeping the logic here for now. It needs an orderType.
    const result = await addOrder({
      orderType: 'pickup', // Defaulting as this page has no selector
      orderItems: newOrderItems,
      totalAmount: totalAmount,
      customerNotes: data.customerNotes,
    });

    if (result) {
      toast({
        title: "¡Pedido Recibido!",
        description: `Tu pedido #${result.orderNumber} ha sido registrado. Gracias por tu preferencia.`,
        variant: "default", 
        duration: 5000,
      });
      router.push('/'); 
    } else {
      toast({
        title: "Error al Procesar Pedido",
        description: "No pudimos registrar tu pedido. Por favor, intenta de nuevo o contáctanos.",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="text-center py-20">
        <ShoppingBag className="mx-auto h-16 w-16 text-primary animate-pulse mb-4" />
        <p className="text-xl text-muted-foreground">Cargando nuestro delicioso menú...</p>
      </div>
    );
  }

  if (dataError) {
    return (
      <div className="text-center py-20 bg-card p-8 rounded-lg shadow-lg">
        <h2 className="text-2xl font-semibold text-destructive mb-4">Oops! Algo salió mal</h2>
        <p className="text-muted-foreground mb-6">{dataError}</p>
        <Button onClick={() => router.push("/")} variant="outline">Volver al Inicio</Button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="text-center border-b pb-6 mb-8">
        <h1 className="text-3xl sm:text-4xl font-headline font-bold text-foreground mb-2">Arma tu Pedido</h1>
        <p className="text-lg text-muted-foreground">Selecciona tus platos favoritos de nuestro menú.</p>
      </div>
      <div className="bg-card p-4 sm:p-6 md:p-8 rounded-xl shadow-xl">
        <OrderForm
          onSubmit={handleSubmit}
          availableMenuOptions={menuOptions}
          availableProducts={products}
          availableCategories={categories}
        />
      </div>
    </div>
  );
}
