
"use client";

import { useState, useEffect, useMemo, useCallback, Fragment } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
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
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { CookingPot, CalendarIcon, FilterX, Bike, PackageCheck, List, Utensils, MessageSquareText, ChefHat, ChevronDown, Search, ArrowDownUp, MinusCircle, Soup } from 'lucide-react';
import type { Order, OrderStatus, Product, Sauce, MenuOption } from '@/lib/types';
import { getOrders, updateOrderStatus } from '@/lib/order-service';
import { useToast } from "@/hooks/use-toast";
import { format, parseISO, isValid, startOfDay, endOfDay } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from "@/lib/utils";
import { useAppData } from '@/context/app-data-context';

const statusColors: Record<OrderStatus, string> = {
  'en espera': 'bg-yellow-500 hover:bg-yellow-600',
  'en_espera': 'bg-yellow-500 hover:bg-yellow-600',
  'confirmado': 'bg-green-500 hover:bg-green-600',
  'rechazado': 'bg-red-500 hover:bg-red-600',
  'finalizado': 'bg-purple-500 hover:bg-purple-600',
};

const statusTranslations: Record<OrderStatus, string> = {
  'en espera': 'En Espera',
  'en_espera': 'En Espera',
  'confirmado': 'Confirmado',
  'rechazado': 'Rechazado',
  'finalizado': 'Finalizado',
};

const POLLING_INTERVAL = 3000; 

type OrderTypeFilterKey = 'delivery' | 'pickup';
const orderTypeMap: Record<OrderTypeFilterKey, string> = {
    delivery: 'Delivery',
    pickup: 'Retiro en local'
};

type SortOrder = 'asc' | 'desc';

// Helper function to extract notes relevant for the kitchen
const getKitchenNotes = (notes: string | undefined | null): string | null => {
    if (!notes) return null;

    const allLines = notes.split('\n');
    let kitchenNotesSection = false;
    const kitchenLines: string[] = [];

    for (const line of allLines) {
        // Find the start of the specific kitchen notes section
        if (line.includes('--- Notas del Pedido (Armado) ---')) {
            kitchenNotesSection = true;
            continue; // Don't include the separator line itself
        }
        
        // Find the start of additional confirmation notes and process them
        if (line.includes('--- Notas Adicionales (Confirmación) ---')) {
            kitchenNotesSection = true;
            continue;
        }

        if (kitchenNotesSection) {
            kitchenLines.push(line);
        }
    }
    
    // If no specific sections were found, assume all notes might be relevant,
    // but still filter out logistical info.
    if (kitchenLines.length === 0) {
        const filteredDefaultNotes = allLines.filter(line => 
            !line.startsWith('Tipo:') &&
            !line.startsWith('Dirección:') &&
            !line.startsWith('Método de Pago:') &&
            !line.startsWith('Paga con:') &&
            !line.startsWith('Nombre:') &&
            !line.startsWith('Teléfono:') &&
            !line.includes('---') // Filter out any other separators
        );
        return filteredDefaultNotes.join('\n').trim() || null;
    }


    const cleanedNotes = kitchenLines.join('\n').trim();

    return cleanedNotes ? cleanedNotes : null;
};


export default function KitchenOrdersPage() {
  const [allOrders, setAllOrders] = useState<Order[]>([]);
  const { menuOptions: allMenuOptions, products: allProducts, sauces: allSauces, isLoading: isAppDataLoading } = useAppData();
  const [isLoadingOrders, setIsLoadingOrders] = useState(true);
  const { toast } = useToast();

  const kitchenSpecificStatuses: OrderStatus[] = ['confirmado'];

  const [statusFilter, setStatusFilter] = useState<OrderStatus[]>(['confirmado']); 
  const [dateFrom, setDateFrom] = useState<Date | undefined>(new Date());
  const [dateTo, setDateTo] = useState<Date | undefined>();
  const [orderNumberFilter, setOrderNumberFilter] = useState<string>('');
  const [orderTypeFilter, setOrderTypeFilter] = useState<OrderTypeFilterKey[]>([]);
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');

  const fetchOrders = useCallback(async () => {
    if (isAppDataLoading || allMenuOptions.length === 0) return; // Wait for context data
    try {
      const fetchedOrders = await getOrders(allMenuOptions);
      setAllOrders(fetchedOrders);
    } catch (error) {
      toast({ title: "Error de Carga", description: "No se pudieron cargar los pedidos.", variant: "destructive" });
    } finally {
        setIsLoadingOrders(false);
    }
  }, [toast, allMenuOptions, isAppDataLoading]);
  
  useEffect(() => {
    setIsLoadingOrders(true);
    fetchOrders();
    const intervalId = setInterval(fetchOrders, POLLING_INTERVAL);
    return () => clearInterval(intervalId);
  }, [fetchOrders]);

  const filteredOrders = useMemo(() => {
    return allOrders.filter(order => {
      let orderDate: Date;
      try {
        orderDate = parseISO(order.createdAt);
        if (!isValid(orderDate)) return false;
      } catch (e) {
        return false;
      }

      const statusMatch = statusFilter.length === 0 || statusFilter.includes(order.status);
      const dateMatch = (!dateFrom || orderDate >= startOfDay(dateFrom)) && (!dateTo || orderDate <= endOfDay(dateTo));
      const orderNumberMatch = orderNumberFilter === '' || order.orderNumber.includes(orderNumberFilter.trim());
      
      const allowedDeliveryMethods = orderTypeFilter.map(key => orderTypeMap[key]);
      const orderTypeMatch = orderTypeFilter.length === 0 || (order.deliveryMethod && allowedDeliveryMethods.includes(order.deliveryMethod));

      return statusMatch && dateMatch && orderNumberMatch && orderTypeMatch && kitchenSpecificStatuses.includes(order.status);
    }).sort((a, b) => {
        const dateA = new Date(a.createdAt).getTime();
        const dateB = new Date(b.createdAt).getTime();
        return sortOrder === 'asc' ? dateA - dateB : dateB - a;
    });
    
  }, [allOrders, statusFilter, dateFrom, dateTo, orderNumberFilter, orderTypeFilter, sortOrder]);


  const handleStatusFilterChange = (status: OrderStatus) => {
    setStatusFilter(prev => 
      prev.includes(status) 
        ? prev.filter(s => s !== status) 
        : [...prev, status]
    );
  };
  
  const handleOrderTypeToggle = (type: OrderTypeFilterKey) => {
    setOrderTypeFilter(prev => {
        const isCurrentlySelected = prev.includes(type);
        if (isCurrentlySelected) {
            return prev.filter(t => t !== type); 
        } else {
            return [...prev, type]; 
        }
    });
  };

  const getStatusFilterLabel = () => {
    if (statusFilter.length === 0 || statusFilter.length === kitchenSpecificStatuses.length) {
        return "Todos"; 
    }
    if (statusFilter.length === 1) {
      return statusTranslations[statusFilter[0]];
    }
    return `${statusFilter.length} estados seleccionados`;
  };

  const clearFilters = () => {
    setStatusFilter(['confirmado']); 
    setDateFrom(new Date());
    setDateTo(undefined);
    setOrderNumberFilter('');
    setOrderTypeFilter([]);
  };

  const toggleSortOrder = () => {
    setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
  };

  if (isAppDataLoading || isLoadingOrders) {
    return <div className="text-center py-10">Cargando pedidos para cocina...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
        <h2 className="text-2xl font-semibold text-foreground">
          Pedidos para Cocina
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 p-4 border rounded-lg shadow-sm bg-card">
        <div>
          <label className="block text-sm font-medium text-muted-foreground mb-1">Filtrar por Tipo</label>
          <div className="flex gap-1 bg-muted p-1 rounded-md">
            <Button
                variant={orderTypeFilter.includes('delivery') ? 'default' : 'ghost'}
                size="sm"
                className="flex-1 justify-center"
                onClick={() => handleOrderTypeToggle('delivery')}
                title="Envío a domicilio"
            >
                <Bike className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">Envío</span>
            </Button>
            <Button
                variant={orderTypeFilter.includes('pickup') ? 'default' : 'ghost'}
                size="sm"
                className="flex-1 justify-center"
                onClick={() => handleOrderTypeToggle('pickup')}
                title="Retiro en local"
            >
                <PackageCheck className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">Retiro</span>
            </Button>
          </div>
        </div>
        <div>
          <label htmlFor="status-filter-trigger" className="block text-sm font-medium text-muted-foreground mb-1">Filtrar por Estado</label>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button id="status-filter-trigger" variant="outline" className="w-full justify-between">
                {getStatusFilterLabel()}
                <ChevronDown className="ml-2 h-4 w-4 opacity-50" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-[--radix-dropdown-menu-trigger-width]">
              <DropdownMenuLabel>Seleccionar Estados</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {kitchenSpecificStatuses.map(status => (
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
          <label htmlFor="date-from" className="block text-sm font-medium text-muted-foreground mb-1">Desde</label>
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
           <label htmlFor="date-to" className="block text-sm font-medium text-muted-foreground mb-1">Hasta</label>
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
                disabled={{ before: dateFrom }}
              />
            </PopoverContent>
          </Popover>
        </div>
        <div>
          <label htmlFor="order-number-filter" className="block text-sm font-medium text-muted-foreground mb-1">Filtrar por # Pedido</label>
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
                <FilterX className="mr-2 h-4 w-4" /> Limpiar Filtros
            </Button>
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="text-center py-10 bg-card p-6 rounded-lg shadow">
          <ChefHat className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground">No hay pedidos que coincidan con los filtros para cocina.</p>
          {allOrders.filter(o => kitchenSpecificStatuses.includes(o.status)).length > 0 && <p className="text-muted-foreground mt-2">Intenta ajustar los filtros o <Button variant="link" onClick={clearFilters}>limpiarlos</Button>.</p>}
          {allOrders.filter(o => kitchenSpecificStatuses.includes(o.status)).length === 0 && <p className="text-muted-foreground mt-2">No hay pedidos 'Confirmados' por el momento.</p>}
        </div>
      ) : (
        <>
          <div className="space-y-4 md:hidden">
            {filteredOrders.map((order) => {
              const kitchenNotes = getKitchenNotes(order.customerNotes);
              return (
              <Card key={order.id} className="w-full shadow-md">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-lg font-bold">Pedido #{order.orderNumber}</CardTitle>
                  <span className="text-sm text-muted-foreground">
                    {order.createdAt && isValid(parseISO(order.createdAt)) ? format(parseISO(order.createdAt), "HH:mm", { locale: es }) : 'N/A'}
                  </span>
                </CardHeader>
                <CardContent className="space-y-4 pt-2">
                    <div className="flex justify-between items-center gap-2">
                        <Badge className={`${statusColors[order.status]} text-primary-foreground`}>
                            {statusTranslations[order.status]}
                        </Badge>
                        {order.deliveryMethod === 'Delivery' ? (
                            <Badge variant="outline" className="text-xs">
                                <Bike className="mr-1.5 h-3.5 w-3.5" />Envío a domicilio
                            </Badge>
                        ) : (
                            <Badge variant="secondary" className="text-xs">
                                <PackageCheck className="mr-1.5 h-3.5 w-3.5" />Retiro en local
                            </Badge>
                        )}
                    </div>

                    <div className="border-t pt-3">
                        <h4 className="text-sm font-semibold mb-1 text-foreground flex items-center"><Utensils className="w-4 h-4 mr-1.5 text-muted-foreground"/>Ítems a Preparar:</h4>
                        <ul className="list-none space-y-2 pl-1">
                          {order.orderItems.map((item) => {
                              const menuOption = allMenuOptions.find(mo => mo.id === String(item.itemId));
                              
                              const defaultProductIds = menuOption?.menuoption_products.map(mp => String(mp.productId)) || [];
                              const configuredProductIds = (item.configuredProductIds || []).map(String);
                              const removedProducts = allProducts.filter(p => defaultProductIds.includes(String(p.id)) && !configuredProductIds.includes(String(p.id)));
                              const addedSauces = allSauces.filter(s => (item.sauces || []).map(String).includes(String(s.id)));

                              return (
                                <li key={item.id} className="text-sm text-muted-foreground border-l-2 pl-2 ml-1">
                                    <span className="font-semibold text-foreground">{item.quantity}x</span> {item.itemName}
                                    {removedProducts.length > 0 && (
                                      <div className="text-xs text-destructive pl-2 flex items-center gap-1">
                                        <MinusCircle className="h-3 w-3"/>
                                        <span>Sin: {removedProducts.map(p => p.name).join(', ')}</span>
                                      </div>
                                    )}
                                    {addedSauces.length > 0 && (
                                      <div className="text-xs text-green-600 pl-2 flex items-center gap-1">
                                        <Soup className="h-3 w-3"/>
                                        <span>Salsas: {addedSauces.map(s => s.name).join(', ')}</span>
                                      </div>
                                    )}
                                </li>
                              )
                          })}
                        </ul>
                    </div>

                    {kitchenNotes && (
                        <div className="border-t pt-3">
                            <h4 className="text-sm font-semibold mb-1 text-foreground flex items-center"><MessageSquareText className="w-4 h-4 mr-1.5 text-muted-foreground"/>Notas:</h4>
                            <p className="text-sm text-muted-foreground whitespace-pre-wrap pl-1">{kitchenNotes}</p>
                        </div>
                    )}

                </CardContent>
                <CardFooter className="flex flex-col gap-2">
                </CardFooter>
              </Card>
            )})}
          </div>

          <div className="hidden md:block border rounded-lg shadow-sm overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="p-2 md:p-4 w-[100px]"># Pedido</TableHead>
                  <TableHead className="p-2 md:p-4 w-[100px]">
                    <div className="flex items-center gap-2">
                        <span>Hora</span>
                        <Button variant="ghost" size="icon" onClick={toggleSortOrder} className="h-6 w-6">
                            <ArrowDownUp className="h-4 w-4" />
                        </Button>
                    </div>
                  </TableHead>
                  <TableHead className="p-2 md:p-4 w-[120px]">Tipo</TableHead>
                  <TableHead className="p-2 md:p-4 w-[120px]">Estado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredOrders.map((order) => {
                  const kitchenNotes = getKitchenNotes(order.customerNotes);
                  return (
                  <Fragment key={order.id}>
                    <TableRow>
                      <TableCell className="font-medium p-2 md:p-4">{order.orderNumber}</TableCell>
                      <TableCell className="p-2 md:p-4">{order.createdAt && isValid(parseISO(order.createdAt)) ? format(parseISO(order.createdAt), "HH:mm", { locale: es }) : 'N/A'}</TableCell>
                      <TableCell className="p-2 md:p-4">
                        {order.deliveryMethod === 'Delivery' ? (
                          <Badge variant="outline" className="text-xs">
                            <Bike className="mr-1.5 h-3.5 w-3.5" />Envío
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="text-xs">
                            <PackageCheck className="mr-1.5 h-3.5 w-3.5" />Retiro
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="p-2 md:p-4">
                        <Badge className={`${statusColors[order.status]} text-primary-foreground`}>
                          {statusTranslations[order.status]}
                        </Badge>
                      </TableCell>
                    </TableRow>
                    <TableRow className="bg-muted/30">
                        <TableCell colSpan={5} className="p-3">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <h4 className="font-semibold mb-2 text-foreground text-sm flex items-center"><Utensils className="w-4 h-4 mr-1.5 text-muted-foreground"/>Ítems a Preparar:</h4>
                                    <ul className="list-none space-y-2 pl-2 text-sm">
                                      {order.orderItems.map(item => {
                                          const menuOption = allMenuOptions.find(mo => mo.id === String(item.itemId));
                                          
                                          const defaultProductIds = menuOption?.menuoption_products.map(mp => String(mp.productId)) || [];
                                          const configuredProductIds = (item.configuredProductIds || []).map(String);

                                          // Heuristic: If customization notes exist, they are the source of truth for removals.
                                          // Otherwise, rely on configuredProductIds vs defaultProductIds.
                                          let removedProducts: Product[] = [];
                                          if (item.customizationNotes?.includes("Sin:")) {
                                              removedProducts = allProducts.filter(p => defaultProductIds.includes(String(p.id)) && item.customizationNotes?.includes(p.name));
                                          } else if (configuredProductIds.length < defaultProductIds.length) {
                                              removedProducts = allProducts.filter(p => defaultProductIds.includes(String(p.id)) && !configuredProductIds.includes(String(p.id)));
                                          }

                                          const addedSauces = allSauces.filter(s => (item.sauces || []).map(String).includes(String(s.id)));

                                          return (
                                            <li key={item.id} className="border-l-2 pl-2">
                                              <span className="font-bold">{item.quantity}x</span> {item.itemName}
                                              {removedProducts.length > 0 && (
                                                  <div className="text-xs text-destructive pl-2 flex items-center gap-1">
                                                      <MinusCircle className="h-3 w-3"/>
                                                      <span>Sin: {removedProducts.map(p => p.name).join(', ')}</span>
                                                  </div>
                                              )}
                                              {addedSauces.length > 0 && (
                                                  <div className="text-xs text-green-600 pl-2 flex items-center gap-1">
                                                      <Soup className="h-3 w-3"/>
                                                      <span>Salsas: {addedSauces.map(s => s.name).join(', ')}</span>
                                                  </div>
                                              )}
                                            </li>
                                          );
                                      })}
                                    </ul>
                                </div>
                                {kitchenNotes && (
                                     <div>
                                        <h4 className="font-semibold mb-1 text-foreground text-sm flex items-center"><MessageSquareText className="w-4 h-4 mr-1.5 text-muted-foreground"/>Notas:</h4>
                                        <p className="whitespace-pre-wrap break-words text-sm pl-2">{kitchenNotes}</p>
                                    </div>
                                )}
                            </div>
                        </TableCell>
                    </TableRow>
                  </Fragment>
                )})}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </div>
  );
}
