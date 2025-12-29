
"use client";

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Flame, ShoppingBag, Bike, PackageCheck, User, Home, Landmark, HandCoins, AlertTriangle, LogOut, KeyRound, Store } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import type { CompanySettings } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { DeliveryInfoDialog } from '@/components/delivery-info-dialog';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

import { OrderForm } from "@/components/admin/order-form";
import type { MenuOption, Product, Category as ProductCategory, Sauce } from "@/lib/types";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import type { OrderFormValues } from "@/components/admin/order-form";
import { useAuth } from '@/context/auth-context';
import { useAppData } from '@/context/app-data-context';
import { CustomizeMenuOptionDialog } from '@/components/admin/customize-menu-option-dialog';
import { useIsMobile } from '@/hooks/use-mobile';
import { getCurrentlyOpenCash } from '@/lib/daily-cash-record-service';
import { Separator } from '@/components/ui/separator';


const POLLING_DATA_INTERVAL = 10000; // 5 seconds, increased to be less aggressive
export const PEDIDO_EN_PROGRESO_STORAGE_KEY = 'laParrillaDeLeo_pedidoEnProgreso';

export interface PedidoEnProgreso {
  orderType: 'delivery' | 'pickup';
  customerAddress?: string;
  items: OrderFormValues['items'];
  customerNotesFromForm?: string;
  totalAmount: number;
}

const getBuenosAiresHour = (): number => {
    const now = new Date();
    const bueTime = new Date(now.toLocaleString('en-US', { timeZone: 'America/Argentina/Buenos_Aires' }));
    return bueTime.getHours();
};

export default function HomePage() {
  const { user, logout } = useAuth();
  const { categories, products, menuOptions, sauces, settings, isLoading: isAppDataLoading } = useAppData();
  const [isStoreOpen, setIsStoreOpen] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);

  const router = useRouter();
  const { toast } = useToast();
  
  const [orderType, setOrderType] = useState<'delivery' | 'pickup' | null>(null);
  const [initialOrderDataForForm, setInitialOrderDataForForm] = useState<Partial<OrderFormValues> | undefined>(undefined);
  const [orderFormKey, setOrderFormKey] = useState(() => `order-form-initial-${Date.now()}`);
  
  const orderFormRef = useRef<any>(null);
  const [itemToCustomize, setItemToCustomize] = useState<MenuOption | null>(null);
  const isMobile = useIsMobile();
  const [watchedItems, setWatchedItems] = useState<OrderFormValues['items']>([]);
  
  const [subtotal, setSubtotal] = useState(0);
  const [deliveryCharge, setDeliveryCharge] = useState(0);
  const [totalAmount, setTotalAmount] = useState(0);
  const [isDeliveryInfoDialogOpen, setIsDeliveryInfoDialogOpen] = useState(false);


  useEffect(() => {
    const newSubtotal = watchedItems.reduce((sum, item) => sum + (item.unitPrice * item.quantity), 0);
    setSubtotal(newSubtotal);

    let charge = 0;
    if (orderType === 'delivery' && settings) {
        const currentHour = getBuenosAiresHour();
        if (currentHour >= 7 && currentHour < 18) {
            charge = settings.DeliveryChargeMorning ?? 0;
        } else {
            charge = settings.DeliveryChargeNight ?? 0;
        }
    }
    setDeliveryCharge(charge);
    setTotalAmount(newSubtotal + charge);

  }, [watchedItems, orderType, settings]);


  const checkStockAndNotify = useCallback((
    menuOptionBeingEvaluated: MenuOption,
    quantityOfMenuOptionBeingEvaluated: number,
    form: any, // Pass form instance
    itemIndexBeingUpdated?: number
  ) => {
    const productDemandMap: Record<string, number> = {};
    const getProductDetails = (productId: string): Product | undefined => products.find(p => String(p.id) === productId);
    const currentCartItems = form.getValues("items");
    
    currentCartItems.forEach((cartItem: any, index: number) => {
      if (index === itemIndexBeingUpdated) return; 
      
      const cartMenuOptionDef = menuOptions.find(mo => Number(mo.id) === cartItem.itemId);
      if (!cartMenuOptionDef) return;
  
      // Use configuredProductIds if available (customized), otherwise default products from menu
      const productIdsInCartItem = (cartItem.configuredProductIds && cartItem.configuredProductIds.length > 0)
        ? cartItem.configuredProductIds
        : cartMenuOptionDef.menuoption_products.map(mp => String(mp.productId));

      productIdsInCartItem.forEach((productId: string) => {
        const productDef = getProductDetails(productId);
        if (productDef && productDef.isStockable) {
          const menuProductRelation = cartMenuOptionDef.menuoption_products.find(mp => String(mp.productId) === productId);
          const quantityPerMenuOption = menuProductRelation ? menuProductRelation.quantity : 1;
          productDemandMap[productId] = (productDemandMap[productId] || 0) + (cartItem.quantity * quantityPerMenuOption);
        }
      });
    });
  
    // Now add the demand from the item currently being evaluated
    menuOptionBeingEvaluated.menuoption_products.forEach(mp => {
        const productDef = getProductDetails(String(mp.productId));
        if (productDef && productDef.isStockable) {
            const quantityPerMenuOption = mp.quantity || 1;
            productDemandMap[String(mp.productId)] = (productDemandMap[String(mp.productId)] || 0) + (quantityOfMenuOptionBeingEvaluated * quantityPerMenuOption);
        }
    });
  
    for (const productId in productDemandMap) {
      const productDef = getProductDetails(productId);
      if (productDef && productDef.isStockable && typeof productDef.quantity === 'number') {
        if (productDemandMap[productId] > productDef.quantity) {
          toast({
            variant: "destructive",
            title: "Alerta de Stock",
            description: `Stock insuficiente para "${productDef.name}". Demanda total: ${productDemandMap[productId]}, disponible: ${productDef.quantity}.`,
            duration: 7000,
          });
        }
      }
    }
  }, [menuOptions, products, toast]);

  const fetchStoreStatus = useCallback(async () => {
    try {
        const cashData = await getCurrentlyOpenCash();
        setIsStoreOpen(cashData !== null && cashData.record.status === 'open');
    } catch (error) {
        console.error("Failed to fetch store status, assuming closed.", error);
        setIsStoreOpen(false);
    }
  }, []);

  useEffect(() => {
    const loadInitialData = async () => {
      try {
        await fetchStoreStatus();
      } catch (error) {
         setPageError("Error al conectar con el servidor. Intenta de nuevo.");
      }

      const modificarPedidoFlag = sessionStorage.getItem('laParrillaDeLeo_modificarPedido');
      if (modificarPedidoFlag === 'true') {
        const savedPedidoJson = localStorage.getItem(PEDIDO_EN_PROGRESO_STORAGE_KEY);
        if (savedPedidoJson) {
          try {
            const parsedPedido = JSON.parse(savedPedidoJson) as PedidoEnProgreso;
            if (parsedPedido?.items?.length > 0 && parsedPedido.orderType) {
              setInitialOrderDataForForm({ items: parsedPedido.items, customerNotes: parsedPedido.customerNotesFromForm });
              setOrderType(parsedPedido.orderType);
              setOrderFormKey(`order-form-restored-${Date.now()}`);
            }
          } catch (e) {
            // Silently fail
          }
        }
        sessionStorage.removeItem('laParrillaDeLeo_modificarPedido');
      }
    };

    if (!isAppDataLoading) {
        loadInitialData();
    }
  }, [fetchStoreStatus, isAppDataLoading]);
  
  useEffect(() => {
    if (itemToCustomize) return;

    const intervalId = setInterval(async () => {
      await fetchStoreStatus();
    }, POLLING_DATA_INTERVAL);

    return () => clearInterval(intervalId);
  }, [itemToCustomize, fetchStoreStatus]);
  
   useEffect(() => {
    if (settings?.companyName) {
        document.title = settings.companyName;
    }
  }, [settings]);

  const companyName = settings?.companyName || "La Parri de Leo";
  const logoUrl = settings?.logoUrl;
  const bannerUrl = settings?.bannerUrl;


  const handleProceedToConfirm = async (data: OrderFormValues) => {
    let customerAddressValue = '';
    if (orderType === 'delivery') {
      const addressInput = document.getElementById('customerAddressDelivery') as HTMLInputElement | null;
      if (addressInput) {
        customerAddressValue = addressInput.value;
      }
    }
    
    if (!orderType) {
        toast({
            title: "Información Requerida",
            description: "Por favor, elige si tu pedido es para Envío a domicilio o Retiro en local antes de continuar.",
            variant: "destructive",
        });
        const element = document.getElementById('orderTypeSelectionGroup');
        if(element) element.scrollIntoView({ behavior: 'auto', block: 'center' });
        return;
    }
    if (orderType === 'delivery' && !customerAddressValue.trim()) {
        toast({
            title: "Información Requerida",
            description: "Por favor, ingresa tu dirección para el Delivery.",
            variant: "destructive",
        });
        const element = document.getElementById('customerAddressDelivery');
        if(element) element.scrollIntoView({ behavior: 'auto', block: 'center' });
        return;
    }

    const pedidoEnProgreso: PedidoEnProgreso = {
      orderType: orderType,
      customerAddress: orderType === 'delivery' ? customerAddressValue : undefined,
      items: data.items,
      customerNotesFromForm: data.customerNotes,
      totalAmount: totalAmount, // Pass the final calculated total
    };

    try {
      localStorage.setItem(PEDIDO_EN_PROGRESO_STORAGE_KEY, JSON.stringify(pedidoEnProgreso));
      router.push('/pedido/confirmar');
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo guardar el progreso del pedido. Intenta de nuevo.",
        variant: "destructive",
      });
    }
  };


  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <header className="relative py-6 shadow-md overflow-hidden text-primary-foreground">
        {!isAppDataLoading && bannerUrl && (
          <>
            <Image
              src={bannerUrl}
              alt="Banner del restaurante"
              fill
              className="object-cover z-0"
              data-ai-hint="restaurant food banner"
              priority
            />
            <div className="absolute inset-0 bg-black/40 z-10"></div>
          </>
        )}
        <div className="relative z-20 container mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-4 sm:flex-row sm:justify-between items-center">
          <div className="flex items-center space-x-3 sm:space-x-4">
            {isAppDataLoading ? (
              <Flame className="h-10 w-10 sm:h-12 sm:w-12 text-primary animate-pulse" />
            ) : logoUrl ? (
              <Image
                src={logoUrl}
                alt={`${companyName} Logo`}
                width={160}
                height={80}
                className="object-contain h-12 sm:h-16 w-auto"
                data-ai-hint="company logo"
                priority
              />
            ) : (
              <Flame className="h-10 w-10 sm:h-12 sm:w-12 text-white" data-ai-hint="default flame grill" />
            )}
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-headline font-bold text-white [text-shadow:1px_1px_2px_rgba(0,0,0,0.8)]">
              {isAppDataLoading ? "Cargando..." : companyName}
            </h1>
          </div>
          
          <div className="flex flex-wrap justify-center sm:justify-end items-center gap-2">
            {user ? (
                <>
                    <Button asChild variant="default" className="h-8 px-3 py-1 text-xs">
                        <Link href={
                            user.role === 'Administrador' ? '/admin' :
                            user.role === 'Cajero' ? '/cashier' : '/kitchen'
                        }>
                            Ir al Panel
                        </Link>
                    </Button>
                    <Button onClick={logout} variant="secondary" className="h-8 px-3 py-1 text-xs">
                        <LogOut className="mr-1.5 h-3 w-3" />
                        Cerrar Sesión
                    </Button>
                </>
            ) : (
                null
            )}
          </div>
        </div>
      </header>
      
      <main className="flex-grow container mx-auto px-4 py-8">
        <div className="space-y-8">
          <div className="text-center">
            <div className="flex justify-center items-center mb-2">
                <h2 className="text-3xl sm:text-4xl font-headline font-bold text-foreground">Arma tu Pedido</h2>
            </div>
            <div className="mt-4 mb-6" id="orderTypeSelectionGroup">
                <Label className="text-md font-semibold text-foreground mb-2 block text-center">
                ¿Cómo quieres tu pedido? <span className="text-destructive">*</span>
                </Label>
                <div className="flex flex-wrap justify-center gap-2 sm:gap-3">
                <Button
                    variant={orderType === 'delivery' ? 'default' : 'outline'}
                    onClick={() => setIsDeliveryInfoDialogOpen(true)}
                    className="py-2 px-4 text-sm"
                    disabled={!isStoreOpen}
                >
                    <Bike className="mr-2 h-4 w-4" /> Envío a domicilio
                </Button>
                <Button
                    variant={orderType === 'pickup' ? 'default' : 'outline'}
                    onClick={() => setOrderType('pickup')}
                    className="py-2 px-4 text-sm"
                    disabled={!isStoreOpen}
                >
                    <PackageCheck className="mr-2 h-4 w-4" /> Retiro en local
                </Button>
                </div>
                {orderType && (
                <p className="mt-2 text-xs text-muted-foreground text-center">
                    Seleccionado: <span className="font-semibold text-primary">{orderType === 'delivery' ? 'Envío a domicilio' : 'Retiro en local'}</span>
                </p>
                )}
            </div>
            
             {!isStoreOpen && !isAppDataLoading && (
              <Alert variant="destructive" className="max-w-md mx-auto">
                  <Store className="h-4 w-4" />
                  <AlertTitle>Local Cerrado</AlertTitle>
                  <AlertDescription>
                      El local se encuentra cerrado en este momento. No se pueden realizar pedidos.
                  </AlertDescription>
              </Alert>
             )}

             {orderType === 'delivery' && (
                <div className="max-w-md mx-auto mb-6">
                    <Label htmlFor="customerAddressDelivery" className="text-md font-semibold text-foreground mb-1 block">
                        <Home className="inline-block mr-2 h-4 w-4 text-muted-foreground" />
                        Tu Dirección para Delivery <span className="text-destructive">*</span>
                    </Label>
                    <Input
                        id="customerAddressDelivery"
                        placeholder="Ej: Calle Falsa 123, Ciudad"
                        className="text-base text-center"
                        defaultValue={initialOrderDataForForm?.items ? (localStorage.getItem(PEDIDO_EN_PROGRESO_STORAGE_KEY) ? JSON.parse(localStorage.getItem(PEDIDO_EN_PROGRESO_STORAGE_KEY)!).customerAddress : '') : ''}
                        disabled={!isStoreOpen}
                    />
                </div>
            )}
          </div>

          {isAppDataLoading ? (
            <div className="text-center py-20">
              <ShoppingBag className="mx-auto h-16 w-16 text-primary animate-pulse mb-4" />
              <p className="text-xl text-muted-foreground">Cargando nuestro delicioso menú...</p>
            </div>
          ) : pageError || menuOptions.length === 0 ? (
            <div className="text-center py-20 bg-card p-8 rounded-lg shadow-lg">
              <h2 className="text-2xl font-semibold text-destructive mb-4">Oops! Algo salió mal</h2>
              <p className="text-muted-foreground mb-6">{pageError || "Nuestro menú no está disponible en este momento. Por favor, intenta más tarde."}</p>
              <Button onClick={() => window.location.reload()} variant="outline">Intentar de Nuevo</Button>
            </div>
          ) : (
            <div className="bg-card p-4 sm:p-6 md:p-8 rounded-xl shadow-xl">
              <OrderForm
                key={orderFormKey}
                ref={orderFormRef}
                onSubmit={handleProceedToConfirm}
                availableMenuOptions={menuOptions}
                availableProducts={products}
                availableCategories={categories}
                allSauces={sauces}
                submitButtonText="Revisar y Continuar"
                showCustomerNotesField={true}
                initialData={initialOrderDataForForm}
                onOpenCustomizeDialog={setItemToCustomize}
                checkStockAndNotify={checkStockAndNotify}
                onItemsChange={setWatchedItems}
                subtotal={subtotal}
                deliveryCharge={deliveryCharge}
                totalAmount={totalAmount}
                isStoreOpen={isStoreOpen}
              />
            </div>
          )}
        </div>
      </main>

       {isDeliveryInfoDialogOpen && settings && (
            <DeliveryInfoDialog
                isOpen={isDeliveryInfoDialogOpen}
                onOpenChange={setIsDeliveryInfoDialogOpen}
                onConfirm={() => {
                    setOrderType('delivery');
                    setIsDeliveryInfoDialogOpen(false);
                }}
                chargeMorning={settings.DeliveryChargeMorning}
                chargeNight={settings.DeliveryChargeNight}
            />
       )}

      {itemToCustomize && (
        <CustomizeMenuOptionDialog
          menuOption={itemToCustomize}
          allProducts={products}
          allSauces={sauces}
          isOpen={!!itemToCustomize}
          onOpenChange={(open) => {
            if (!open) {
              setItemToCustomize(null);
            }
          }}
          onSave={(...args) => {
            if (orderFormRef.current) {
              orderFormRef.current.handleSaveCustomizedItem(itemToCustomize, ...args);
            }
            setItemToCustomize(null);
          }}
          notifyOnStockIssue={(menuOption, quantity) => {
              if (orderFormRef.current) {
                checkStockAndNotify(menuOption, quantity, orderFormRef.current.getForm());
              }
          }}
        />
      )}

      {isMobile && watchedItems.length > 0 && (
          <div className="sticky bottom-0 z-50 p-3 bg-background/80 backdrop-blur-sm border-t">
              <Button 
                className="w-full h-12 text-lg" 
                onClick={() => {
                  if (orderFormRef.current) {
                      orderFormRef.current.getForm().handleSubmit(handleProceedToConfirm)();
                  }
                }}
                disabled={!isStoreOpen}
              >
                  <span>{isStoreOpen ? "Revisar y Continuar" : "Local Cerrado"}</span>
                  <span className="font-bold ml-2">{isStoreOpen ? `$${totalAmount.toFixed(2)}` : ""}</span>
              </Button>
          </div>
      )}

      <footer className="py-6 text-center text-muted-foreground text-sm font-body">
        <p>&copy; {new Date().getFullYear()} {isAppDataLoading ? "La Parri de Leo" : companyName}. Todos los derechos reservados.</p>
        <p className="mt-1">Desarrollado por Navi Corp</p>
      </footer>
      <div className="fixed bottom-4 right-4 text-xs text-muted-foreground">
        v 1.0.1
      </div>
    </div>
  );
}
