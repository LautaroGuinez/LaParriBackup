
"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogClose,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Order, OrderItem, MenuOption, Product, OrderStatus, Sauce } from "@/lib/types"; 
import { format, parseISO, isValid } from 'date-fns';
import { es } from 'date-fns/locale';
import { ScrollArea } from "@/components/ui/scroll-area";
import { AlertTriangle, Soup, ChevronsUpDown, MinusCircle } from 'lucide-react'; 
import { useAppData } from "@/context/app-data-context";
import { updateOrderPaymentMethod } from "@/lib/order-service";
import { useToast } from "@/hooks/use-toast";

interface OrderDetailsDialogProps {
  order: Order | null;
  allMenuOptions: MenuOption[]; 
  allProducts: Product[];
  allSauces: Sauce[];
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

const statusColors: Record<OrderStatus, string> = {
  'en espera': 'bg-yellow-500 hover:bg-yellow-600',
  'en_espera': 'bg-yellow-500 hover:bg-yellow-600',
  'confirmado': 'bg-green-500 hover:bg-green-600',
  'rechazado': 'bg-red-500 hover:bg-red-600',
  'cocinado': 'bg-blue-500 hover:bg-blue-600',
  'finalizado': 'bg-purple-500 hover:bg-purple-600',
};

const statusTranslations: Record<OrderStatus, string> = {
  'en espera': 'En Espera',
  'en_espera': 'En Espera',
  'confirmado': 'Confirmado',
  'rechazado': 'Rechazado',
  'cocinado': 'Cocinado',
  'finalizado': 'Finalizado',
};

const formatAndStyleNotes = (notes: string | undefined | null) => {
    if (!notes) return null;
    const replacedNotes = notes.replace(/\\n/g, '\n');
    const lines = replacedNotes.split('\n');

    let generalInfo: string[] = [];
    let specialNotesSections: { title: string, content: string }[] = [];
    let currentSpecialSection: { title: string, content: string } | null = null;

    for (const line of lines) {
        if (line.startsWith('---')) {
            const title = line.replace(/---/g, '').trim();
            currentSpecialSection = { title, content: '' };
            specialNotesSections.push(currentSpecialSection);
        } else if (currentSpecialSection) {
            currentSpecialSection.content += (currentSpecialSection.content ? '\n' : '') + line;
        } else {
            generalInfo.push(line);
        }
    }

    return (
        <>
            {generalInfo.length > 0 && (
                <div className="p-3 mt-1 rounded-md bg-background whitespace-pre-wrap break-words text-sm">
                    {generalInfo.map((line, index) => (
                        <span key={`gen-${index}`}>{line}<br/></span>
                    ))}
                </div>
            )}
            {specialNotesSections.map((section, index) => (
                 <div key={`spec-${index}`} className="p-3 mt-2 rounded-md bg-primary/10 whitespace-pre-wrap break-words text-sm">
                    <p className="font-semibold mb-1">{section.title}</p>
                    <p>{section.content}</p>
                </div>
            ))}
        </>
    );
};


export const WhatsAppIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
    </svg>
);


export function OrderDetailsDialog({ 
    order, 
    allMenuOptions, 
    allProducts,
    allSauces, 
    isOpen, 
    onOpenChange,
}: OrderDetailsDialogProps) {
  const { refetchData } = useAppData();
  const { toast } = useToast();

  if (!order) return null;

  const handleSendWhatsApp = () => {
    if (!order) return;

    let phoneNumber = "";
    const notes = order.customerNotes || "";
    const phoneMatch = notes.match(/Teléfono: (.+?)(?:\n|\\n|$)/);

    if (phoneMatch && phoneMatch[1]) {
        phoneNumber = phoneMatch[1].trim().replace(/\s|\+/g, '');
    }

    if (!phoneNumber) {
        toast({
            title: "Error",
            description: "No se encontró un número de teléfono en las notas del pedido para enviar el mensaje.",
            variant: "destructive"
        });
        return;
    }
    
    const message = `¡Hola! Recibimos tu pedido Nº ${order.orderNumber}\nEl costo de tu orden es: $${order.totalAmount.toFixed(2)}\n\nSi seleccionaste la opción de Transferencia, transferir a:\nALIAS: LAPARRI.DELEO\nA nombre de: Lorenzo Leonardo Germán\nEn cuanto me envies el comprobante confirmaremos tu pedido.\n\nSi seleccionaste EFECTIVO, te pedimos que nos avises si procedemos con la confirmación de tu pedido.\n\n¡Muchas gracias por elegir La Parri de Leo!`;
    const whatsappUrl = `https://api.whatsapp.com/send?phone=${phoneNumber}&text=${encodeURIComponent(message)}`;

    window.open(whatsappUrl, '_blank');
  };

  const handleChangePaymentMethod = async (newMethod: 'Efectivo' | 'Transferencia') => {
    if (!order) return;

    const success = await updateOrderPaymentMethod(order.id, newMethod);
    if (success) {
      toast({
        title: "Éxito",
        description: `El método de pago del pedido #${order.orderNumber} se ha cambiado a ${newMethod}.`,
      });
      await refetchData('orders'); // Refetch to update UI everywhere
      onOpenChange(false); // Close dialog on success
    } else {
      toast({
        title: "Error",
        description: "No se pudo actualizar el método de pago.",
        variant: "destructive",
      });
    }
  };


  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg md:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Detalles del Pedido #{order.orderNumber}</DialogTitle>
          <DialogDescription>
            Fecha: {order.createdAt && isValid(parseISO(order.createdAt)) ? format(parseISO(order.createdAt), "dd/MM/yyyy HH:mm", { locale: es }) : 'Fecha no disponible'}
          </DialogDescription>
        </DialogHeader>
        
        <ScrollArea className="max-h-[calc(100vh-220px)] md:max-h-[65vh] pr-4">
          <div className="grid gap-4 py-4">
            <div className="flex justify-between items-center">
              <span className="font-semibold">Estado:</span>
              <Badge className={`${statusColors[order.status]} text-primary-foreground`}>
                  {statusTranslations[order.status] || order.status}
              </Badge>
            </div>

            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <span className="font-semibold">Método de Pago:</span>
                <span>{order.paymentMethod || 'No especificado'}</span>
              </div>
              {order.status !== 'rechazado' && (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="sm" className="h-7 text-xs">
                          <ChevronsUpDown className="mr-2 h-3 w-3" /> Cambiar
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                        <DropdownMenuItem onClick={() => handleChangePaymentMethod('Efectivo')}>
                            Efectivo
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleChangePaymentMethod('Transferencia')}>
                            Transferencia
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>

            <h4 className="font-semibold text-lg mt-2 mb-1">Ítems del Pedido:</h4>
            <div className="space-y-3">
            {order.orderItems && order.orderItems.map((item, index) => {
                const notes = item.customizationNotes || '';
                let removedProductsText = '';
                if (notes.includes('Sin:')) {
                    const sinMatch = notes.match(/Sin: (.*?)(?=(Salsas:|$))/);
                    if (sinMatch && sinMatch[1]) {
                        removedProductsText = sinMatch[1].trim();
                    }
                }
                const selectedSauces = allSauces.filter(sauce => (item.sauces || []).map(String).includes(String(sauce.id)));
                const hasCustomizations = removedProductsText || selectedSauces.length > 0;

                return (
                    <div key={item.id || index} className="p-3 border rounded-md bg-muted/20 space-y-2">
                      <div className="flex justify-between font-medium">
                          <span className="break-words pr-2">{item.itemName} (x{item.quantity})</span>
                          <span>${(item.unitPrice * item.quantity).toFixed(2)}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                          {item.itemType === 'menuOption' ? 'Elemento del Menú' : 'Producto'} - Precio Unitario: ${item.unitPrice.toFixed(2)}
                      </p>
                      
                      {hasCustomizations && (
                          <div className="p-2 mt-1 rounded-md bg-primary/10 text-xs space-y-1">
                             {removedProductsText && (
                                <div className="flex items-center gap-1.5">
                                    <MinusCircle className="h-3 w-3 text-destructive" />
                                    <span className="font-medium"><span className="font-bold" style={{color: 'hsl(var(--destructive))'}}>Sin:</span> {removedProductsText}</span>
                                </div>
                             )}
                             {selectedSauces.length > 0 && (
                                <div className="flex items-center gap-1.5">
                                    <Soup className="h-3 w-3 text-primary" />
                                    <span className="font-medium"><span className="font-bold" style={{color: 'hsl(var(--primary))'}}>Salsas:</span> {selectedSauces.map(s => s.name).join(', ')}</span>
                                </div>
                             )}
                          </div>
                      )}
                    </div>
                );
            })}
            </div>

            {order.customerNotes && (
              <div className="mt-2">
                <h4 className="font-semibold">Notas Generales del Pedido:</h4>
                {formatAndStyleNotes(order.customerNotes)}
              </div>
            )}

            <div className="text-right font-bold text-xl mt-4">
              Total: ${Number(order.totalAmount || 0).toFixed(2)}
            </div>
          </div>
        </ScrollArea>

        <DialogFooter className="sm:justify-between pt-4 border-t">
            <Button type="button" variant="default" onClick={handleSendWhatsApp} className="bg-green-600 hover:bg-green-700">
              <WhatsAppIcon />
              <span className="ml-2">Enviar por Whatsapp</span>
            </Button>
          <DialogClose asChild>
            <Button type="button" variant="outline">
              Cerrar
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
