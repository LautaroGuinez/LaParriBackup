
"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import type { MenuOption, Product as ProductType, CompanySettings, CreateOrderItemData, OrderStatus, CreateOrderData, Sauce } from '@/lib/types';
import { addOrder } from '@/lib/order-service';
import { PEDIDO_EN_PROGRESO_STORAGE_KEY, PedidoEnProgreso } from '@/app/page'; 
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription as AlertDialogPrimitiveDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { AlertTriangle, Bike, HandCoins, Home, Landmark, PackageCheck, User, Info, ShoppingBag, Phone, CreditCard, Loader2 } from 'lucide-react';
import Image from 'next/image';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useAppData } from '@/context/app-data-context';
import { getProducts } from '@/lib/product-service';
import { getMenuOptions } from '@/lib/menu-option-service';

const STRIP_HTML_REGEX = /<\/?[^>]+(>|$)/g;

export default function ConfirmarPedidoPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { settings, sauces: allSauces, menuOptions: allMenuOptions, isLoading: isAppDataLoading } = useAppData();
  
  const [pedidoEnProgreso, setPedidoEnProgreso] = useState<PedidoEnProgreso | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'transfer' | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerPhoneNumber, setCustomerPhoneNumber] = useState<string>('');
  const [customerCashPaymentAmount, setCustomerCashPaymentAmount] = useState('');
  const [additionalCustomerNotes, setAdditionalCustomerNotes] = useState('');
  const [customerAddress, setCustomerAddress] = useState(''); 

  const [isStockWarningDialogOpen, setIsStockWarningDialogOpen] = useState(false);
  const [stockWarningMessages, setStockWarningMessages] = useState<string[]>([]);

  useEffect(() => {
    const initialize = async () => {
      if (typeof window !== 'undefined' && !isAppDataLoading) {
        const savedPedidoJson = localStorage.getItem(PEDIDO_EN_PROGRESO_STORAGE_KEY);
        if (savedPedidoJson) {
          try {
            const parsedPedido = JSON.parse(savedPedidoJson) as PedidoEnProgreso;
            setPedidoEnProgreso(parsedPedido);
            if (parsedPedido.orderType === 'delivery' && parsedPedido.customerAddress) {
              setCustomerAddress(parsedPedido.customerAddress);
            }
          } catch (e) {
            console.error("[ConfirmarPedidoPage] Error parsing pedido en progreso from localStorage:", e);
            toast({ title: "Error", description: "No se pudo cargar tu pedido. Por favor, inténtalo de nuevo.", variant: "destructive" });
            router.push('/');
          }
        } else {
          toast({ title: "Pedido Vacío", description: "No hay un pedido en progreso. Por favor, arma tu pedido primero.", variant: "default" });
          router.push('/');
        }
      }
    };
    initialize();
  }, [router, toast, isAppDataLoading]);

  const scrollToField = (fieldId: string) => {
    const element = document.getElementById(fieldId);
    if (element) {
      element.scrollIntoView({ behavior: 'auto', block: 'start' });
      if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement || element.hasAttribute('tabindex') || element instanceof HTMLButtonElement) {
        setTimeout(() => element.focus({ preventScroll: false }), 100); 
      }
    }
  };

  const processOrderSubmission = async (warningsAcknowledged: boolean = false) => {
    if (!pedidoEnProgreso || !settings || !paymentMethod) {
      console.error('[ConfirmarPedidoPage] Submission aborted. Missing data.');
      setIsSubmitting(false);
      return;
    }

    let finalNotes = pedidoEnProgreso.customerNotesFromForm || "";
    if (additionalCustomerNotes.trim()) {
      finalNotes += (finalNotes ? "\\n\\n--- Notas Adicionales (Confirmación) ---\\n" : "--- Notas Adicionales (Confirmación) ---\\n") + additionalCustomerNotes.trim();
    }
    
    let orderDetailsForNotes = `Tipo: ${pedidoEnProgreso.orderType === 'delivery' ? 'Envío a domicilio' : 'Retiro en local'}`;
    if (pedidoEnProgreso.orderType === 'delivery' && customerAddress.trim()) {
      orderDetailsForNotes += `\\nDirección: ${customerAddress.trim()}`;
    }
    orderDetailsForNotes += `\\nMétodo de Pago: ${paymentMethod === 'cash' ? 'Efectivo' : 'Transferencia'}`;
    if (paymentMethod === 'cash' && customerCashPaymentAmount.trim()) {
      const cashAmount = parseFloat(customerCashPaymentAmount);
      if (!isNaN(cashAmount) && cashAmount > 0) {
        orderDetailsForNotes += `\\nPaga con: $${cashAmount.toFixed(2)}`;
      }
    }
    orderDetailsForNotes += `\\nNombre: ${customerName}`;
    orderDetailsForNotes += `\\nTeléfono: +54911${customerPhoneNumber.trim()}`;


    finalNotes = orderDetailsForNotes + (finalNotes ? `\\n\\n--- Notas del Pedido (Armado) ---\\n${finalNotes}` : "");


    if (warningsAcknowledged && stockWarningMessages.length > 0) {
      let stockWarningNote = "\\n\\n--- ¡ATENCIÓN! PEDIDO REALIZADO CON CONOCIMIENTO DE SIGUIENTES FALTANTES DE STOCK: ---";
      stockWarningMessages.forEach(warning => {
          stockWarningNote += `\\n- ${warning.replace(STRIP_HTML_REGEX, "")}`;
      });
      finalNotes += stockWarningNote;
    }
    
    const orderItemsForApi: CreateOrderItemData[] = pedidoEnProgreso.items.map(item => ({
      menuOptionId: Number(item.itemId),
      quantity: item.quantity,
      price: item.unitPrice, 
      unitPrice: item.unitPrice,
      itemName: item.itemName,
      totalPrice: item.unitPrice * item.quantity,
      customizationNotes: item.customizationNotes || "",
      sauces: (item.sauces || []).map(s => Number(s)),
      configuredProductIds: item.configuredProductIds
    }));

    const orderData: CreateOrderData = {
        totalAmount: pedidoEnProgreso.totalAmount,
        customerNotes: finalNotes,
        status: 'en_espera',
        orderItems: orderItemsForApi,
        paymentMethod: paymentMethod === 'cash' ? 'Efectivo' : 'Transferencia',
        deliveryMethod: pedidoEnProgreso.orderType === 'delivery' ? 'Delivery' : 'Retiro en local',
    };

    const result = await addOrder(orderData, allMenuOptions);
    
    if (result.success) {
      localStorage.removeItem(PEDIDO_EN_PROGRESO_STORAGE_KEY);
      router.push(`/pedido/gracias?orderNumber=${result.data.orderNumber}`);
    } else {
      toast({ title: "Error al Procesar Pedido", description: result.message || "No pudimos registrar tu pedido. Por favor, intenta de nuevo o contáctanos.", variant: "destructive" });
      setIsSubmitting(false);
    }
  };

  const handleConfirmAndSubmit = async () => {
    setIsSubmitting(true);
    if (!pedidoEnProgreso || !settings) {
      console.error('[ConfirmarPedidoPage] Validation failed. Missing data.');
      setIsSubmitting(false);
      return;
    }
    if (pedidoEnProgreso.orderType === 'delivery' && !customerAddress.trim()) {
        toast({ title: "Información Requerida", description: "Por favor, ingresa tu dirección de entrega.", variant: "destructive" });
        scrollToField('customerAddress');
        setIsSubmitting(false);
        return;
    }
    if (!paymentMethod) {
      toast({ title: "Información Requerida", description: "Por favor, elige un medio de pago.", variant: "destructive" });
      scrollToField('paymentMethodGroup');
      setIsSubmitting(false);
      return;
    }
    if (paymentMethod === 'cash') {
      const cashAmount = parseFloat(customerCashPaymentAmount);
      if (!customerCashPaymentAmount.trim() || isNaN(cashAmount) || cashAmount <= 0) {
        toast({ title: "Información Requerida", description: "Si pagas en efectivo, por favor ingresa con cuánto abonarás (debe ser un número mayor a 0).", variant: "destructive" });
        scrollToField('customerCashPaymentAmount');
        setIsSubmitting(false);
        return;
      }
      if (cashAmount < pedidoEnProgreso.totalAmount) {
        toast({ title: "Monto Insuficiente", description: `El monto con el que pagas en efectivo ($${cashAmount.toFixed(2)}) debe ser mayor o igual al total del pedido ($${pedidoEnProgreso.totalAmount.toFixed(2)}).`, variant: "destructive" });
        scrollToField('customerCashPaymentAmount');
        setIsSubmitting(false);
        return;
      }
    }
    if (!customerName.trim()) {
      toast({ title: "Información Requerida", description: "Por favor, ingresa tu nombre y apellido.", variant: "destructive" });
      scrollToField('customerName');
      setIsSubmitting(false);
      return;
    }
    
    const cleanPhoneNumber = customerPhoneNumber.replace(/[\s\-()+]/g, '');
    if (!cleanPhoneNumber || cleanPhoneNumber.length !== 8 || !/^\d+$/.test(cleanPhoneNumber)) {
      toast({ title: "Teléfono Inválido", description: "El número de teléfono debe contener exactamente 8 dígitos (sin el prefijo).", variant: "destructive" });
      scrollToField('customerPhoneNumber');
      setIsSubmitting(false);
      return;
    }

    const finalStockWarnings: string[] = [];
    const { success: productsSuccess, data: currentGlobalProductsStock } = await getProducts();
    const { success: menuOptionsSuccess, data: currentMenuOptionsForCheck } = await getMenuOptions();

    if(!productsSuccess || !currentGlobalProductsStock || !menuOptionsSuccess || !currentMenuOptionsForCheck) {
        toast({ title: "Error de Sincronización", description: "No se pudo verificar el stock. Intenta de nuevo.", variant: "destructive" });
        setIsSubmitting(false);
        return;
    }

    const productDemandMap: Record<string, number> = {};

    for (const orderItem of pedidoEnProgreso.items) {
      const menuOptionDef = currentMenuOptionsForCheck.find(mo => Number(mo.id) === orderItem.itemId);
      if (!menuOptionDef) continue;
      
      const productIdsInMenuOption = (orderItem.configuredProductIds || menuOptionDef.menuoption_products.map(p => String(p.productId)) || []).map(String);
      
      for (const productId of productIdsInMenuOption) {
          const productDefinition = currentGlobalProductsStock.find(p => String(p.id) === productId);
          const menuProductRelation = menuOptionDef.menuoption_products.find(mp => String(mp.productId) === productId);
          const quantityPerMenuOption = menuProductRelation ? menuProductRelation.quantity : 1;

          if (productDefinition && productDefinition.isStockable && typeof productDefinition.quantity === 'number') {
              productDemandMap[productId] = (productDemandMap[productId] || 0) + (orderItem.quantity * quantityPerMenuOption);
          }
      }
    }
    
    for (const productId in productDemandMap) {
        const productDefinition = currentGlobalProductsStock.find(p => String(p.id) === productId);
        if (productDefinition && productDefinition.isStockable && typeof productDefinition.quantity === 'number') {
            if (productDemandMap[productId] > productDefinition.quantity) {
                finalStockWarnings.push(`Stock insuficiente para el componente "${productDefinition.name}". Necesita ${productDemandMap[productId]}, disponible ${productDefinition.quantity}.`);
            }
        }
    }

    if (finalStockWarnings.length > 0) {
      setStockWarningMessages(finalStockWarnings);
      setIsStockWarningDialogOpen(true);
      setIsSubmitting(false);
      return;
    }
    await processOrderSubmission(false);
  };
  
  const handleConfirmStockWarningAndSubmit = async () => {
    setIsStockWarningDialogOpen(false);
    setIsSubmitting(true);
    await processOrderSubmission(true);
    setStockWarningMessages([]);
  };

  const handleModifyOrder = () => {
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('laParrillaDeLeo_modificarPedido', 'true');
    }
    router.push('/');
  };


  if (isAppDataLoading || !pedidoEnProgreso || !settings) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-200px)]">
        <ShoppingBag className="h-16 w-16 text-primary animate-pulse mb-4" />
        <p className="text-xl text-muted-foreground">Cargando confirmación de pedido...</p>
      </div>
    );
  }

  return (
    <>
      {isSubmitting && (
        <div className="fixed inset-0 bg-black/60 z-50 flex flex-col items-center justify-center">
          <Loader2 className="h-16 w-16 text-primary animate-spin" />
          <p className="text-white text-xl mt-4">Procesando tu pedido...</p>
        </div>
      )}
      <div className="space-y-8">
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-3xl font-headline">Confirmar Pedido</CardTitle>
            <CardDescription>Revisa tu pedido y completa los datos para finalizar.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            
            <Card className="bg-muted/30">
              <CardHeader>
                <CardTitle className="text-xl">Resumen de tu Pedido</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="mb-2"><span className="font-semibold">Tipo:</span> {pedidoEnProgreso.orderType === 'delivery' ? 'Envío a domicilio' : 'Retiro en local'}</p>
                {pedidoEnProgreso.orderType === 'delivery' && customerAddress.trim() && (
                  <p className="mb-2"><span className="font-semibold">Dirección de Entrega:</span> {customerAddress}</p>
                )}
                <ScrollArea className="max-h-60 pr-3 mb-3">
                  <ul className="space-y-2 text-sm">
                    {pedidoEnProgreso.items.map(item => (
                      <li key={item.id} className="border-b pb-2 last:border-b-0">
                        <div className="flex justify-between">
                          <span className="font-medium">{item.itemName} (x{item.quantity})</span>
                          <span>${(item.unitPrice * item.quantity).toFixed(2)}</span>
                        </div>
                        {item.customizationNotes && <p className="text-xs text-muted-foreground italic pl-2">Notas ítem: {item.customizationNotes}</p>}
                      </li>
                    ))}
                  </ul>
                </ScrollArea>
                {pedidoEnProgreso.customerNotesFromForm && (
                  <div className="mt-2">
                    <p className="font-semibold text-sm">Notas del Pedido (Armado):</p>
                    <p className="text-xs text-muted-foreground whitespace-pre-wrap p-1 bg-background/50 rounded-sm">{pedidoEnProgreso.customerNotesFromForm}</p>
                  </div>
                )}
                <p className="text-right text-lg font-bold mt-3">Total: ${pedidoEnProgreso.totalAmount.toFixed(2)}</p>
              </CardContent>
            </Card>

            <div className="space-y-4 pt-4 border-t">
              {pedidoEnProgreso.orderType === 'delivery' && (
                <div>
                  <Label htmlFor="customerAddress" className="text-md font-semibold text-foreground mb-1 block">
                    <Home className="inline-block mr-2 h-4 w-4 text-muted-foreground" />
                    Dirección de Entrega <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="customerAddress"
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    placeholder="Ej: Calle Falsa 123, Ciudad"
                    className="text-base"
                  />
                </div>
              )}

              <div id="paymentMethodGroup">
                <Label className="text-md font-semibold text-foreground mb-2 block">
                  <CreditCard className="inline-block mr-2 h-4 w-4 text-muted-foreground" />
                  Medio de Pago <span className="text-destructive">*</span>
                </Label>
                <div className="flex flex-col sm:flex-row gap-3">
                  <Button
                    variant={paymentMethod === 'cash' ? 'default' : 'outline'}
                    onClick={() => setPaymentMethod('cash')}
                    className="flex-1 py-3 text-lg justify-center"
                  >
                    <HandCoins className="mr-2 h-5 w-5" /> Efectivo
                  </Button>
                  <Button
                    variant={paymentMethod === 'transfer' ? 'default' : 'outline'}
                    onClick={() => setPaymentMethod('transfer')}
                    className="flex-1 py-3 text-lg justify-center"
                  >
                    <Landmark className="mr-2 h-5 w-5" /> Transferencia
                  </Button>
                </div>
              </div>

              {paymentMethod === 'cash' && (
                <div>
                  <Label htmlFor="customerCashPaymentAmount" className="text-md font-semibold text-foreground mb-1 block">
                    <HandCoins className="inline-block mr-2 h-4 w-4 text-muted-foreground" />
                    ¿Con cuánto abonas? <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="customerCashPaymentAmount"
                    type="number"
                    value={customerCashPaymentAmount}
                    onChange={(e) => setCustomerCashPaymentAmount(e.target.value)}
                    placeholder="Ej: 2500 (monto exacto o mayor)"
                    className="text-base"
                    min={pedidoEnProgreso.totalAmount.toString()}
                  />
                </div>
              )}

              <div>
                <Label htmlFor="customerName" className="text-md font-semibold text-foreground mb-1 block">
                  <User className="inline-block mr-2 h-4 w-4 text-muted-foreground" />
                  Nombre y Apellido <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="customerName"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ej: Juan Pérez"
                  className="text-base"
                />
              </div>
              
              <div>
                <Label htmlFor="customerPhoneNumber" className="text-md font-semibold text-foreground mb-1 block">
                  <Phone className="inline-block mr-2 h-4 w-4 text-muted-foreground" />
                  Número de Teléfono <span className="text-destructive">*</span>
                </Label>
                <div className="flex items-center gap-2">
                    <Input
                        id="phonePrefix"
                        type="text"
                        value="+54911"
                        readOnly
                        disabled
                        className="w-24 text-center bg-muted"
                    />
                    <Input
                        id="customerPhoneNumber"
                        type="tel"
                        value={customerPhoneNumber}
                        onChange={(e) => {
                            const numericValue = e.target.value.replace(/\\D/g, '');
                            if (numericValue.length <= 8) {
                                setCustomerPhoneNumber(numericValue);
                            }
                        }}
                        placeholder="8 dígitos"
                        className="text-base"
                        maxLength={8}
                    />
                </div>
                <div className="p-3 mt-2 rounded-md bg-primary/10">
                    <p className="font-semibold flex items-center gap-2 text-foreground">
                        <Info className="h-4 w-4" />
                        ¡Atención! Ingresá tu número de 8 dígitos, sin el 11 ni el 15.
                    </p>
                </div>
              </div>

              <div>
                <Label htmlFor="additionalCustomerNotes" className="text-md font-semibold text-foreground mb-1 block">
                  Notas Adicionales para este Pedido (Opcional)
                </Label>
                <Textarea
                  id="additionalCustomerNotes"
                  value={additionalCustomerNotes}
                  onChange={(e) => setAdditionalCustomerNotes(e.target.value)}
                  placeholder="Cualquier otra aclaración o instrucción para el restaurante..."
                  rows={3}
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 mt-6">
              <Button variant="outline" onClick={handleModifyOrder} className="flex-1">
                  Modificar Pedido
              </Button>
              <Button onClick={handleConfirmAndSubmit} className="flex-1" disabled={!pedidoEnProgreso.items || pedidoEnProgreso.items.length === 0}>
                Confirmar y Enviar Pedido
              </Button>
            </div>

          </CardContent>
        </Card>

        {isStockWarningDialogOpen && (
          <AlertDialog open={isStockWarningDialogOpen} onOpenChange={setIsStockWarningDialogOpen}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle className="flex items-center">
                  <AlertTriangle className="h-6 w-6 mr-2 text-destructive" />
                  ¡Atención! Problemas de Stock
                </AlertDialogTitle>
                <AlertDialogPrimitiveDescription>
                </AlertDialogPrimitiveDescription>
              </AlertDialogHeader>
              <div className="text-sm text-muted-foreground text-left sm:text-left max-h-60 overflow-y-auto">
                <p className="mb-2">Algunos productos de tu pedido tienen stock limitado o están agotados:</p>
                <ul className="list-disc pl-5 space-y-1 text-sm">
                  {stockWarningMessages.map((message, index) => (
                    <li key={index} className="text-destructive">{message}</li>
                  ))}
                </ul>
                <p className="mt-3">Puedes continuar con el pedido y nos pondremos en contacto si es necesario algún ajuste, o puedes cancelar y modificar tu selección.</p>
              </div>
              <AlertDialogFooter>
                <AlertDialogCancel onClick={() => {
                  setIsStockWarningDialogOpen(false);
                  setStockWarningMessages([]);
                }}>
                  Modificar Pedido
                </AlertDialogCancel>
                <AlertDialogAction onClick={handleConfirmStockWarningAndSubmit} className="bg-destructive hover:bg-destructive/90">
                  Enviar Pedido Igualmente
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>
    </>
  );
}
