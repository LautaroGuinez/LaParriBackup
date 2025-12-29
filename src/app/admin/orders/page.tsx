
"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  PlusCircle,
  XCircle,
  CheckCircle,
  CookingPot,
  CalendarIcon,
  FilterX,
  Eye,
  ChevronDown,
  Search,
  Trash2,
  Bike,
  PackageCheck,
  ArrowDownUp,
  CreditCard,
} from "lucide-react";
import type { Order, OrderStatus, MenuOption, Product, Sauce } from "@/lib/types";
import { getOrders, updateOrderStatus, updateOrderPaymentMethod } from "@/lib/order-service";
import { useToast } from "@/hooks/use-toast";
import {
  format,
  parseISO,
  isValid,
  startOfDay,
  endOfDay,
  isWithinInterval,
} from "date-fns";
import { es } from "date-fns/locale";
import { OrderDetailsDialog, WhatsAppIcon } from "@/components/admin/order-details-dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { useAppData } from "@/context/app-data-context";

const statusColors: Record<OrderStatus, string> = {
  "en espera": "bg-yellow-500 hover:bg-yellow-600",
  "en_espera": "bg-yellow-500 hover:bg-yellow-600",
  confirmado: "bg-green-500 hover:bg-green-600",
  rechazado: "bg-red-500 hover:bg-red-600",
  finalizado: "bg-purple-500 hover:bg-purple-700",
};

const statusTranslations: Record<OrderStatus, string> = {
  "en espera": "En Espera",
  "en_espera": "En Espera",
  confirmado: "Confirmado",
  rechazado: "Rechazado",
  finalizado: "Finalizado",
};

const POLLING_INTERVAL = 5000; // 3 seconds
type OrderTypeFilter = 'Delivery' | 'Retiro en local';
type PaymentMethodFilter = 'Efectivo' | 'Transferencia';
type SortOrder = 'asc' | 'desc';


export default function OrdersPage() {
  const [allOrders, setAllOrders] = useState<Order[]>([]);
  const { menuOptions: allMenuOptions, products: allProducts, sauces: allSauces, isLoading: isAppDataLoading, refetchData } = useAppData();
  const [isLoadingOrders, setIsLoadingOrders] = useState(true);
  const router = useRouter();
  const { toast } = useToast();

  const adminAndCashierStatuses = ['en_espera', 'confirmado', 'rechazado', 'finalizado'] as OrderStatus[];
  const selectableStatusesForFilter = adminAndCashierStatuses;
  const paymentMethodsForFilter: PaymentMethodFilter[] = ['Efectivo', 'Transferencia'];

  const [statusFilter, setStatusFilter] = useState<OrderStatus[]>([]);
  const [dateFrom, setDateFrom] = useState<Date | undefined>(new Date());
  const [dateTo, setDateTo] = useState<Date | undefined>();
  const [orderNumberFilter, setOrderNumberFilter] = useState<string>("");
  const [orderTypeFilter, setOrderTypeFilter] = useState<OrderTypeFilter[]>([]);
  const [paymentMethodFilter, setPaymentMethodFilter] = useState<PaymentMethodFilter[]>([]);
  const [filteredOrders, setFilteredOrders] = useState<Order[]>([]);
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');


  const [selectedOrderForDetails, setSelectedOrderForDetails] = useState<Order | null>(
    null
  );
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);

  const [isCancelOrderDialogOpen, setIsCancelOrderDialogOpen] = useState(false);
  const [orderToCancel, setOrderToCancel] = useState<Order | null>(null);
  const [repleteStockOnCancel, setRepleteStockOnCancel] = useState(true);

  const [orderToNotify, setOrderToNotify] = useState<Order | null>(null);
  const [isNotifyDialogOpen, setIsNotifyDialogOpen] = useState(false);

  const [orderToConfirm, setOrderToConfirm] = useState<Order | null>(null);
  const [isConfirmNotifyDialogOpen, setIsConfirmNotifyDialogOpen] = useState(false);

  const fetchData = useCallback(async () => {
    if (isAppDataLoading) return; // Don't fetch if context data is not ready
    try {
      const fetchedOrders = await getOrders(allMenuOptions);
      setAllOrders(fetchedOrders);
    } catch (error) {
      toast({
        title: "Error de Carga",
        description: "Hubo un problema al cargar los pedidos. Revisa la consola.",
        variant: "destructive",
      });
    } finally {
      setIsLoadingOrders(false);
    }
  }, [toast, allMenuOptions, isAppDataLoading]);

  useEffect(() => {
    if(!isAppDataLoading) {
      setIsLoadingOrders(true);
      fetchData();
      const intervalId = setInterval(fetchData, POLLING_INTERVAL);
      return () => clearInterval(intervalId);
    }
  }, [fetchData, isAppDataLoading]);

  useEffect(() => {
    const result = allOrders
      .filter(order => {
        const orderDate = new Date(order.createdAt);
        if (isNaN(orderDate.getTime())) return false;

        const dateMatch =
          (!dateFrom || orderDate >= startOfDay(dateFrom)) &&
          (!dateTo || orderDate <= endOfDay(dateTo));

        const orderNumberMatch =
          orderNumberFilter === "" ||
          order.orderNumber.includes(orderNumberFilter.trim());
        
        const statusMatch = statusFilter.length === 0 || statusFilter.includes(order.status);
        
        const typeMatch = orderTypeFilter.length === 0 || (order.deliveryMethod && orderTypeFilter.includes(order.deliveryMethod as OrderTypeFilter));

        const paymentMethodMatch = paymentMethodFilter.length === 0 || (order.paymentMethod && paymentMethodFilter.includes(order.paymentMethod as PaymentMethodFilter));

        return dateMatch && orderNumberMatch && statusMatch && typeMatch && paymentMethodMatch;
      })
      .sort((a, b) => {
        const dateA = new Date(a.createdAt).getTime();
        const dateB = new Date(b.createdAt).getTime();
        return sortOrder === 'asc' ? dateA - dateB : dateB - a;
      });

    setFilteredOrders(result);
  }, [allOrders, statusFilter, dateFrom, dateTo, orderNumberFilter, orderTypeFilter, paymentMethodFilter, sortOrder]);


  const handleUpdateStatus = async (
    orderId: string,
    newStatus: OrderStatus
  ) => {
    const orderToUpdate = allOrders.find(o => o.id === orderId);
    if (!orderToUpdate) return;

    const success = await updateOrderStatus(orderId, newStatus, allMenuOptions);
    if (success) {
      toast({
        title: "Estado Actualizado",
        description: `El pedido #${orderToUpdate.orderNumber} ha sido marcado como ${statusTranslations[newStatus]}.`,
      });
      await fetchData(); // Refetch data to update UI

      if (newStatus === 'finalizado') {
          setOrderToNotify(orderToUpdate);
          setIsNotifyDialogOpen(true);
      }
      if (newStatus === 'confirmado') {
        setOrderToConfirm(orderToUpdate);
        setIsConfirmNotifyDialogOpen(true);
      }
    } else {
      toast({
        title: "Error",
        description: "No se pudo actualizar el estado del pedido.",
        variant: "destructive",
      });
    }
  };

  const openCancelOrderDialog = (order: Order) => {
    setOrderToCancel(order);
    setRepleteStockOnCancel(true); // Reset to default when opening
    setIsCancelOrderDialogOpen(true);
  };

  const handleConfirmCancelOrder = async () => {
    if (orderToCancel) {
      await handleUpdateStatus(orderToCancel.id, "rechazado");
    }
    setIsCancelOrderDialogOpen(false);
    setOrderToCancel(null);
  };

  const handleViewOrder = (order: Order) => {
    setSelectedOrderForDetails(order);
    setIsDetailsDialogOpen(true);
  };

  const handleStatusFilterChange = (status: OrderStatus) => {
    setStatusFilter((prev) =>
      prev.includes(status) ? prev.filter((s) => s !== status) : [...prev, status]
    );
  };

   const handleOrderTypeToggle = (type: OrderTypeFilter) => {
    setOrderTypeFilter(prev => {
        const isCurrentlySelected = prev.includes(type);
        if (isCurrentlySelected) {
            return prev.filter(t => t !== type); 
        } else {
            return [...prev, type]; 
        }
    });
  };

  const handlePaymentMethodFilterChange = (method: PaymentMethodFilter) => {
    setPaymentMethodFilter((prev) =>
      prev.includes(method)
        ? prev.filter((m) => m !== method)
        : [...prev, method]
    );
  };

  const getStatusFilterLabel = () => {
    if (
      statusFilter.length === 0 ||
      statusFilter.length === selectableStatusesForFilter.length
    ) {
      return "Todos los estados";
    }
    if (statusFilter.length === 1) {
      return statusTranslations[statusFilter[0]];
    }
    return `${statusFilter.length} estados`;
  };

  const getPaymentMethodFilterLabel = () => {
    if (
      paymentMethodFilter.length === 0 ||
      paymentMethodFilter.length === paymentMethodsForFilter.length
    ) {
      return "Ambos medios";
    }
    if (paymentMethodFilter.length === 1) {
      return paymentMethodFilter[0];
    }
    return `${paymentMethodFilter.length} medios`;
  };

  const clearFilters = () => {
    setStatusFilter([]);
    setDateFrom(new Date());
    setDateTo(undefined);
    setOrderNumberFilter("");
    setOrderTypeFilter([]);
    setPaymentMethodFilter([]);
  };

  const toggleSortOrder = () => {
    setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
  };

  const handleSendWhatsAppNotification = () => {
    if (!orderToNotify) return;

    let phoneNumber = "";
    const notes = orderToNotify.customerNotes || "";
    const phoneMatch = notes.match(/Teléfono: (.+?)(?:\n|\\n|$)/);

    if (phoneMatch && phoneMatch[1]) {
        phoneNumber = phoneMatch[1].trim().replace(/\s|\+/g, '');
    }

    if (!phoneNumber) {
        toast({
            title: "Error",
            description: "No se encontró un número de teléfono en el pedido para enviar la notificación.",
            variant: "destructive"
        });
        setIsNotifyDialogOpen(false);
        setOrderToNotify(null);
        return;
    }

    const message = `Su pedido ya salió para allá. Agradeceríamos que puedan esperarlo en la puerta o que estén atentos a su llegada por razones de seguridad. ¡Muchísimas gracias por elegirnos! Que lo disfruten.`;
    const whatsappUrl = `https://api.whatsapp.com/send?phone=${phoneNumber}&text=${encodeURIComponent(message)}`;

    window.open(whatsappUrl, '_blank');
    setIsNotifyDialogOpen(false);
    setOrderToNotify(null);
  };

  const handleSendConfirmationWhatsApp = () => {
    if (!orderToConfirm) return;

    const notes = orderToConfirm.customerNotes || "";
    const phoneMatch = notes.match(/Teléfono: (.+?)(?:\n|\\n|$)/);
    const addressMatch = notes.match(/Dirección: (.+?)(?=\||\n|\\n|$)/);
    
    let phoneNumber = "";
    if (phoneMatch && phoneMatch[1]) {
      phoneNumber = phoneMatch[1].trim().replace(/\s|\+/g, '');
    }

    if (!phoneNumber) {
      toast({
        title: "Error",
        description: "No se encontró un número de teléfono en el pedido para enviar la notificación.",
        variant: "destructive",
      });
      setIsConfirmNotifyDialogOpen(false);
      setOrderToConfirm(null);
      return;
    }

    let address = "la dirección proporcionada";
    if (addressMatch && addressMatch[1]) {
        address = addressMatch[1].trim();
    } else if (orderToConfirm.deliveryMethod === 'Retiro en local') {
        address = "el local para ser retirado";
    }

    const message = `Su pedido Nº ${orderToConfirm.orderNumber} ya ha sido confirmado. En los próximos 40/50 minutos será enviado a ${address}. Recuerde que una vez hecho el pedido NO SE PODRÁ MODIFICAR. ¡Muchas gracias!`;
    const whatsappUrl = `https://api.whatsapp.com/send?phone=${phoneNumber}&text=${encodeURIComponent(message)}`;

    window.open(whatsappUrl, '_blank');
    setIsConfirmNotifyDialogOpen(false);
    setOrderToConfirm(null);
  };

  if (isAppDataLoading || isLoadingOrders) {
    return <div className="text-center py-10">Cargando pedidos...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
        <h2 className="text-2xl font-semibold text-foreground">Lista de Pedidos</h2>
        <Button asChild>
          <Link href="/">
            <PlusCircle className="mr-2 h-5 w-5" />
            Añadir Pedido
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 p-4 border rounded-lg shadow-sm bg-card">
         <div>
          <label className="block text-sm font-medium text-muted-foreground mb-1">Tipo de Pedido</label>
          <div className="flex gap-1 bg-muted p-1 rounded-md">
            <Button
                variant={orderTypeFilter.includes('Delivery') ? 'default' : 'ghost'}
                size="sm"
                className="flex-1 justify-center"
                onClick={() => handleOrderTypeToggle('Delivery')}
                title="Envío a domicilio"
            >
                <Bike className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">Envío</span>
            </Button>
            <Button
                variant={orderTypeFilter.includes('Retiro en local') ? 'default' : 'ghost'}
                size="sm"
                className="flex-1 justify-center"
                onClick={() => handleOrderTypeToggle('Retiro en local')}
                title="Retiro en local"
            >
                <PackageCheck className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">Retiro</span>
            </Button>
          </div>
        </div>
        <div>
          <label
            htmlFor="status-filter-trigger"
            className="block text-sm font-medium text-muted-foreground mb-1"
          >
            Estado del Pedido
          </label>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                id="status-filter-trigger"
                variant="outline"
                className="w-full justify-between"
              >
                {getStatusFilterLabel()}
                <ChevronDown className="ml-2 h-4 w-4 opacity-50" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-[--radix-dropdown-menu-trigger-width]">
              <DropdownMenuLabel>Seleccionar Estados</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {selectableStatusesForFilter.map((status) => (
                <DropdownMenuCheckboxItem
                  key={status}
                  checked={statusFilter.includes(status)}
                  onCheckedChange={() => handleStatusFilterChange(status)}
                  onSelect={(e) => e.preventDefault()}
                >
                  {statusTranslations[status]}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div>
          <label
            htmlFor="payment-filter-trigger"
            className="block text-sm font-medium text-muted-foreground mb-1"
          >
            Medio de Pago
          </label>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                id="payment-filter-trigger"
                variant="outline"
                className="w-full justify-between"
              >
                {getPaymentMethodFilterLabel()}
                <ChevronDown className="ml-2 h-4 w-4 opacity-50" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-[--radix-dropdown-menu-trigger-width]">
              <DropdownMenuLabel>Seleccionar Medio de Pago</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {paymentMethodsForFilter.map((method) => (
                <DropdownMenuCheckboxItem
                  key={method}
                  checked={paymentMethodFilter.includes(method)}
                  onCheckedChange={() => handlePaymentMethodFilterChange(method)}
                  onSelect={(e) => e.preventDefault()}
                >
                  {method}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div>
          <label
            htmlFor="date-from"
            className="block text-sm font-medium text-muted-foreground mb-1"
          >
            Desde
          </label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                id="date-from"
                variant={"outline"}
                className="w-full justify-start text-left font-normal"
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {dateFrom ? format(dateFrom, "PPP", { locale: es }) : <span>Seleccionar fecha</span>}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={dateFrom}
                onSelect={setDateFrom}
                initialFocus
                locale={es}
              />
            </PopoverContent>
          </Popover>
        </div>
        <div>
          <label
            htmlFor="date-to"
            className="block text-sm font-medium text-muted-foreground mb-1"
          >
            Hasta
          </label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                id="date-to"
                variant={"outline"}
                className="w-full justify-start text-left font-normal"
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {dateTo ? format(dateTo, "PPP", { locale: es }) : <span>Seleccionar fecha</span>}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={dateTo}
                onSelect={setDateTo}
                initialFocus
                locale={es}
                disabled={dateFrom ? { before: dateFrom } : undefined}
              />
            </PopoverContent>
          </Popover>
        </div>
        <div>
          <label
            htmlFor="order-number-filter"
            className="block text-sm font-medium text-muted-foreground mb-1"
          >
            # Pedido
          </label>
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="order-number-filter"
              type="text"
              placeholder="Ej: 101"
              value={orderNumberFilter}
              onChange={(e) => setOrderNumberFilter(e.target.value)}
              className="w-full pl-8"
            />
          </div>
        </div>
        <div className="flex items-end">
          <Button onClick={clearFilters} variant="outline" className="w-full">
            <FilterX className="mr-2 h-4 w-4" /> Limpiar
          </Button>
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="text-center py-10 bg-card p-6 rounded-lg shadow">
          <p className="text-muted-foreground">No hay pedidos que coincidan con los filtros.</p>
          {allOrders.length > 0 && (
            <p className="text-muted-foreground mt-2">
              Intenta ajustar los filtros o{" "}
              <Button variant="link" onClick={clearFilters}>
                limpiarlos
              </Button>
              .
            </p>
          )}
          {allOrders.length === 0 && (
            <p className="text-muted-foreground mt-2">No hay pedidos registrados todavía.</p>
          )}
        </div>
      ) : (
        <div className="border rounded-lg shadow-sm overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[80px] sm:w-[100px] p-2 sm:p-4"># Pedido</TableHead>
                <TableHead className="min-w-[120px] hidden sm:table-cell p-2 sm:p-4">
                    <div className="flex items-center gap-2">
                        <span>Fecha</span>
                        <Button variant="ghost" size="icon" onClick={toggleSortOrder} className="h-6 w-6">
                            <ArrowDownUp className="h-4 w-4" />
                        </Button>
                    </div>
                </TableHead>
                <TableHead className="min-w-[100px] p-2 sm:p-4">Estado</TableHead>
                <TableHead className="text-right min-w-[90px] p-2 sm:p-4 hidden sm:table-cell">Total</TableHead>
                <TableHead className="text-center w-auto p-2 sm:p-4">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredOrders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="font-medium p-2 sm:p-4">{order.orderNumber}</TableCell>
                  <TableCell className="hidden sm:table-cell p-2 sm:p-4">
                  {order.createdAt ? format(new Date(order.createdAt), "dd/MM/yyyy HH:mm", { locale: es }) : "N/A"}

                  </TableCell>
                  <TableCell className="p-2 sm:p-4">
                    <Badge className={`${statusColors[order.status]} text-primary-foreground`}>
                      {statusTranslations[order.status] || order.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right p-2 sm:p-4 hidden sm:table-cell">
                    ${Number(order.totalAmount || 0).toFixed(2)}
                  </TableCell>
                  <TableCell className="text-center space-y-1 sm:space-y-0 sm:space-x-1 p-2 sm:p-4">
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full sm:w-auto"
                      onClick={() => handleViewOrder(order)}
                    >
                      <Eye className="h-4 w-4 mr-1" /> Ver
                    </Button>

                    {(order.status === "en espera" || order.status === "en_espera") && (
                      <>
                        <Button
                          variant="default"
                          size="sm"
                          className="bg-green-600 hover:bg-green-700 text-white w-full sm:w-auto"
                          onClick={() => handleUpdateStatus(order.id, "confirmado")}
                        >
                          <CheckCircle className="h-4 w-4 mr-1" /> Confirmar
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          className="w-full sm:w-auto"
                          onClick={() => openCancelOrderDialog(order)}
                        >
                          <XCircle className="h-4 w-4 mr-1" /> Cancelar
                        </Button>
                      </>
                    )}

                    {order.status === "confirmado" && (
                      <>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="default"
                              size="sm"
                              className="bg-purple-600 hover:bg-purple-700 text-white w-full sm:w-auto"
                            >
                              <CheckCircle className="h-4 w-4 mr-1" /> Finalizar
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Marcar como Finalizado</AlertDialogTitle>
                              <AlertDialogDescription>
                                ¿Estás seguro que quieres marcar el pedido #
                                {order.orderNumber} como finalizado? Esto indica que el pedido fue entregado/retirado y pagado.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>No</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleUpdateStatus(order.id, "finalizado")}
                                className="bg-purple-600 hover:bg-purple-700"
                              >
                                Sí, finalizar
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                        <Button
                          variant="destructive"
                          size="sm"
                          className="w-full sm:w-auto"
                          onClick={() => openCancelOrderDialog(order)}
                        >
                          <XCircle className="h-4 w-4 mr-1" /> Cancelar
                        </Button>
                      </>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <OrderDetailsDialog
        order={selectedOrderForDetails}
        allMenuOptions={allMenuOptions}
        allProducts={allProducts}
        allSauces={allSauces}
        isOpen={isDetailsDialogOpen}
        onOpenChange={setIsDetailsDialogOpen}
      />

      {isCancelOrderDialogOpen && orderToCancel && (
        <AlertDialog
          open={isCancelOrderDialogOpen}
          onOpenChange={setIsCancelOrderDialogOpen}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Cancelar Pedido #{orderToCancel.orderNumber}</AlertDialogTitle>
              <AlertDialogDescription>
                Estás a punto de cancelar este pedido. ¿Deseas también reponer el stock de los productos asociados?
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="flex items-center space-x-2 my-4">
                <Checkbox 
                    id="replete-stock" 
                    checked={repleteStockOnCancel}
                    onCheckedChange={(checked) => setRepleteStockOnCancel(Boolean(checked))}
                />
                <Label htmlFor="replete-stock" className="cursor-pointer">
                    Reponer stock de productos
                </Label>
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel>Cerrar</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleConfirmCancelOrder}
                className="bg-destructive hover:bg-destructive/90"
              >
                Confirmar Cancelación
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}

      {isNotifyDialogOpen && orderToNotify && (
        <AlertDialog
            open={isNotifyDialogOpen}
            onOpenChange={(isOpen) => {
                if (!isOpen) {
                    setIsNotifyDialogOpen(false);
                    setOrderToNotify(null);
                }
            }}
        >
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Pedido Finalizado</AlertDialogTitle>
                    <AlertDialogDescription>
                        El pedido #{orderToNotify.orderNumber} ha sido marcado como finalizado. ¿Deseas notificar al cliente por WhatsApp?
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel onClick={() => setIsNotifyDialogOpen(false)}>No, solo finalizar</AlertDialogCancel>
                    <AlertDialogAction
                        onClick={handleSendWhatsAppNotification}
                        className="bg-green-600 hover:bg-green-700"
                    >
                         <WhatsAppIcon /> <span className="ml-2">Sí, enviar WhatsApp</span>
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
      )}

      {isConfirmNotifyDialogOpen && orderToConfirm && (
        <AlertDialog
            open={isConfirmNotifyDialogOpen}
            onOpenChange={(isOpen) => {
                if (!isOpen) {
                    setIsConfirmNotifyDialogOpen(false);
                    setOrderToConfirm(null);
                }
            }}
        >
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Pedido Confirmado</AlertDialogTitle>
                    <AlertDialogDescription>
                        El pedido #{orderToConfirm.orderNumber} ha sido confirmado. ¿Deseas notificar al cliente por WhatsApp?
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel onClick={() => setIsConfirmNotifyDialogOpen(false)}>No, solo confirmar</AlertDialogCancel>
                    <AlertDialogAction
                        onClick={handleSendConfirmationWhatsApp}
                        className="bg-green-600 hover:bg-green-700"
                    >
                         <WhatsAppIcon /> <span className="ml-2">Sí, enviar WhatsApp</span>
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}
