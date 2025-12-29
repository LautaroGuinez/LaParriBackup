
"use client";

import { useState, useEffect, useMemo, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { ListPlus, PlusCircle, DollarSign, ExternalLink, Trash2, CalendarIcon, Search, RotateCcw, Eye, TrendingDown, TrendingUp, CalendarDays, ChevronLeft, ChevronRight, Power, Landmark, HandCoins } from 'lucide-react';
import Link from 'next/link';
import { getCurrentlyOpenCash, closeCurrentCashRecord, addManualEntryToOpenCash, removeManualEntry, getRecordsForDateRange, reopenDailyRecord, openCashRecord } from '@/lib/daily-cash-record-service';
import type { DailyCashRecord, Order, ManualCajaEntry, CajaItem, OrderStatus, CajaItemOperationType, DailyCashData } from '@/lib/types';
import { getCajaItems } from '@/lib/caja-item-service';
import { useToast } from '@/hooks/use-toast';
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
import { AddCajaItemToCajaDialog } from '@/components/admin/add-caja-item-to-caja-dialog';
import { ScrollArea } from "@/components/ui/scroll-area";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format, parseISO, isValid } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { cn } from "@/lib/utils";


const formatDate = (isoDateString: string) => {
  if (!isoDateString) return "N/A";
  try {
    let dateObj;
    // Check if it's a full ISO string with 'T' or a simple 'yyyy-MM-dd'
    if (isoDateString.includes('T')) {
        dateObj = parseISO(isoDateString);
    } else {
        // Handle 'yyyy-MM-dd' by creating a date object at UTC midnight
        const parts = isoDateString.split('-');
        if (parts.length === 3) {
            dateObj = new Date(Date.UTC(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2])));
        } else {
            return "Fecha inválida";
        }
    }
    if (!isValid(dateObj)) return "Fecha inválida";
    return format(dateObj, 'dd/MM/yyyy', { locale: es });
  } catch (e) {
    console.error("Error formatting date:", isoDateString, e);
    return "Fecha inválida";
  }
};

const formatFullDateTime = (isoDate: string) => {
  if (!isoDate) return "N/A";
  try {
    return new Date(isoDate).toLocaleString('es-AR', {
      year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  } catch (e) {
    return "Fecha inválida";
  }
}

const formatTime = (isoDate: string) => {
  if (!isoDate || !isValid(parseISO(isoDate))) return "N/A";
  try {
    return format(parseISO(isoDate), "HH:mm", { locale: es });
  } catch (e) {
    return "Hora inválida";
  }
}

const formatCurrency = (amount: number) => {
  if (typeof amount !== 'number' || isNaN(amount)) return '$--.--';
  return `$${amount.toFixed(2)}`;
};

const orderStatusColors: Record<OrderStatus, string> = {
  'en espera': 'bg-yellow-500 hover:bg-yellow-600',
  'en_espera': 'bg-yellow-500 hover:bg-yellow-600',
  'confirmado': 'bg-green-500 hover:bg-green-600',
  'rechazado': 'bg-red-500 hover:bg-red-600',
  'finalizado': 'bg-purple-500 hover:bg-purple-600'
};

const orderStatusTranslations: Record<OrderStatus, string> = {
  'en espera': 'En Espera',
  'en_espera': 'En Espera',
  'confirmado': 'Confirmado',
  'rechazado': 'Rechazado',
  'finalizado': 'Finalizado'
};

const RELEVANT_ORDERS_PER_PAGE = 4;
const QUERIED_RECORDS_PER_PAGE = 4;

type PaymentMethodFilterType = 'all' | 'Efectivo' | 'Transferencia';

export default function CajaPage() {
  const [dailyCashData, setDailyCashData] = useState<DailyCashData | null>(null);
  const [allCajaItems, setAllCajaItems] = useState<CajaItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddItemDialogOpen, setIsAddItemDialogOpen] = useState(false);
  const { toast } = useToast();

  const [queryDateFrom, setQueryDateFrom] = useState<Date | undefined>();
  const [queryDateTo, setQueryDateTo] = useState<Date | undefined>();
  const [queriedRecords, setQueriedRecords] = useState<DailyCashData[]>([]);
  const [isQueryLoading, setIsQueryLoading] = useState(false);
  const [queryError, setQueryError] = useState<string | null>(null);
  
  const [relevantOrdersPage, setRelevantOrdersPage] = useState(1);
  const [paymentMethodFilter, setPaymentMethodFilter] = useState<PaymentMethodFilterType>('all');
  const [balancePaymentFilter, setBalancePaymentFilter] = useState<PaymentMethodFilterType>('all');

  const [queriedRecordsPage, setQueriedRecordsPage] = useState(1);
  const [balanceCardPagingState, setBalanceCardPagingState] = useState<Record<string, number>>({});

  const dailyRecord = useMemo(() => dailyCashData?.record, [dailyCashData]);
  const currentCalculatedGrandTotal = useMemo(() => {
    if (!dailyCashData) return 0;
    const ordersTotal = dailyCashData.totalsByPaymentMethod?.grandTotal ?? 0;
    const manualEffect = dailyCashData.totalManualEntriesEffect ?? 0;
    return ordersTotal + manualEffect;
  }, [dailyCashData]);


  const refreshData = useCallback(async () => {
    setIsLoading(true);
    try {
        const [cashDataResult, cajaItemsResult] = await Promise.all([
            getCurrentlyOpenCash(),
            getCajaItems()
        ]);
        
        if (cajaItemsResult.success && cajaItemsResult.data) {
            setAllCajaItems(cajaItemsResult.data);
        } else {
            console.warn("Could not load caja items:", cajaItemsResult.message);
            setAllCajaItems([]);
        }
        setDailyCashData(cashDataResult); // Can be null if no cash register is open

    } catch (error) {
        console.error("[CajaPage] Error refreshing data:", error);
        toast({ title: "Error", description: "No se pudo obtener el estado de la caja.", variant: "destructive" });
        setDailyCashData(null);
    } finally {
        setIsLoading(false);
    }
  }, [toast]);
  
  useEffect(() => {
    refreshData();
  }, [refreshData]);
  
  const relevantOrdersForCurrentRecord = useMemo(() => {
    if (!dailyCashData) return [];
    return dailyCashData?.relevantOrders || [];
  }, [dailyCashData]);

  const filteredRelevantOrders = useMemo(() => {
    if (!dailyCashData) return [];
    if (paymentMethodFilter === 'all') {
      return relevantOrdersForCurrentRecord;
    }
    return relevantOrdersForCurrentRecord.filter(order => order.paymentMethod === paymentMethodFilter);
  }, [relevantOrdersForCurrentRecord, paymentMethodFilter, dailyCashData]);

  const paginatedRelevantOrders = useMemo(() => {
      const startIndex = (relevantOrdersPage - 1) * RELEVANT_ORDERS_PER_PAGE;
      const endIndex = startIndex + RELEVANT_ORDERS_PER_PAGE;
      return filteredRelevantOrders.slice(startIndex, endIndex);
  }, [filteredRelevantOrders, relevantOrdersPage]);

  const totalRelevantOrdersPages = Math.ceil(filteredRelevantOrders.length / RELEVANT_ORDERS_PER_PAGE);
  
  useEffect(() => {
    setRelevantOrdersPage(1);
  }, [paymentMethodFilter]);
  
  const balanceTotalsFiltered = useMemo(() => {
    if (queriedRecords.length === 0) return { grandTotal: 0 };

    return queriedRecords.reduce((acc, recordData) => {
      const manualEffect = recordData.totalManualEntriesEffect || 0;
      let dailyTotal = 0;
      
      const cashTotal = (recordData.relevantOrders || [])
        .filter(o => o.paymentMethod === 'Efectivo')
        .reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);
      
      const transferTotal = (recordData.relevantOrders || [])
        .filter(o => o.paymentMethod === 'Transferencia')
        .reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);

      switch (balancePaymentFilter) {
        case 'Efectivo':
          dailyTotal = cashTotal + manualEffect;
          break;
        case 'Transferencia':
          dailyTotal = transferTotal; 
          break;
        case 'all':
        default:
          dailyTotal = cashTotal + transferTotal + manualEffect;
          break;
      }
      acc.grandTotal += dailyTotal;
      return acc;
    }, { grandTotal: 0 });
  
  }, [queriedRecords, balancePaymentFilter]);

  const paginatedQueriedRecords = useMemo(() => {
    const startIndex = (queriedRecordsPage - 1) * QUERIED_RECORDS_PER_PAGE;
    const endIndex = startIndex + QUERIED_RECORDS_PER_PAGE;
    return queriedRecords.slice(startIndex, endIndex);
  }, [queriedRecords, queriedRecordsPage]);

  const totalQueriedRecordsPages = Math.ceil(queriedRecords.length / QUERIED_RECORDS_PER_PAGE);
  
  useEffect(() => {
    setQueriedRecordsPage(1);
    setBalanceCardPagingState({});
  }, [queryDateFrom, queryDateTo, queriedRecords.length]);


  const handleOpenCashRegister = async () => {
      const result = await openCashRecord();
      if (result.success) {
          toast({ title: "Caja Abierta", description: "La nueva sesión de caja ha comenzado." });
          await refreshData();
      } else {
          toast({ 
              title: result.isConflict ? "Acción no permitida" : "Error",
              description: result.message || "No se pudo abrir la caja.",
              variant: result.isConflict ? "default" : "destructive"
          });
      }
  };

  const handleSaveItemToCaja = async (data: { cajaItemId: string; quantity: number; unitPrice: number }) => {
    if (!dailyRecord) {
        toast({ title: "Error", description: "No hay una caja abierta para añadir ítems.", variant: "destructive" });
        return;
    }
    
    const result = await addManualEntryToOpenCash({
        entityId: parseInt(data.cajaItemId),
        quantity: data.quantity,
        unitPrice: data.unitPrice,
    });
    
    if (result.success) {
        toast({ title: "Ítem Añadido", description: `El ítem se ha añadido a la caja.` });
        await refreshData();
    } else {
        toast({ title: "Error", description: result.message || "No se pudo añadir el ítem a la caja.", variant: "destructive" });
    }
  };

  const handleRemoveManualEntry = async (entryId: string) => {
    if (!dailyRecord) {
        toast({ title: "Error", description: "No hay una caja abierta para eliminar ítems.", variant: "destructive" });
        return;
    }
    
    const result = await removeManualEntry(parseInt(entryId));
    if (result.success) {
        toast({ title: "Entrada Eliminada", description: `La entrada manual ha sido eliminada.` });
        await refreshData();
    } else {
        toast({ title: "Error", description: result.message || "No se pudo eliminar la entrada.", variant: "destructive" });
    }
  };

  const handleCloseDay = async () => {
    if (!dailyRecord) {
      toast({ title: "Información", description: "No hay una caja abierta para cerrar.", variant: "default" });
      return;
    }
    const result = await closeCurrentCashRecord("", currentCalculatedGrandTotal);
    if (result.success && result.data) {
        toast({ title: "Caja Cerrada", description: `La caja ha sido cerrada. Total: ${formatCurrency(result.data.grandTotal)}` });
        await refreshData();
    } else {
        toast({ title: "Error", description: result.message || "No se pudo cerrar la caja.", variant: "destructive" });
    }
  };

  const handleReopenDay = async (dateId: string) => {
    const result = await reopenDailyRecord(dateId);
    if (result) {
        toast({ title: "Caja Reabierta", description: `La caja del día ${formatDate(result.date)} ha sido reabierta.` });
        await refreshData(); // Refresh current state
    } else {
        toast({ title: "Error", description: "No se pudo reabrir la caja.", variant: "destructive" });
    }
  };

  const handleQueryDateRange = async () => {
    if (!queryDateFrom || !queryDateTo) {
      setQueryError("Por favor, seleccione ambas fechas, 'Desde' y 'Hasta'.");
      setQueriedRecords([]);
      return;
    }
    if (queryDateFrom > queryDateTo) {
      setQueryError("La fecha 'Desde' no puede ser posterior a la fecha 'Hasta'.");
      setQueriedRecords([]);
      return;
    }

    setQueryError(null);
    setIsQueryLoading(true);
    setQueriedRecords([]);
    try {
      const startDateId = format(queryDateFrom, 'yyyy-MM-dd');
      const endDateId = format(queryDateTo, 'yyyy-MM-dd');
      const result = await getRecordsForDateRange(startDateId, endDateId);
      
      if (result && result.records) {
          setQueriedRecords(result.records);
          if (result.records.length === 0) {
            toast({ title: "Consulta Vacía", description: "No se encontraron registros de caja para el rango seleccionado.", variant: "default" });
          }
      } else {
          setQueriedRecords([]);
          throw new Error("La consulta de rango no devolvió un resultado válido.");
      }
    } catch (error) {
      console.error("[CajaPage] Error querying date range:", error);
      setQueryError("Ocurrió un error al consultar los registros.");
      setQueriedRecords([]);
    } finally {
      setIsQueryLoading(false);
    }
  };

  const renderCurrentCashRecord = () => {
    if (!dailyCashData || !dailyRecord) {
        return (
            <div className="text-center py-10 bg-card p-6 rounded-lg shadow space-y-4">
                <h2 className="text-2xl font-bold text-foreground">No hay ninguna caja abierta</h2>
                <p className="text-muted-foreground">Para realizar operaciones, primero debes abrir una nueva sesión de caja.</p>
                <Button onClick={handleOpenCashRegister} size="lg">
                    <Power className="mr-2 h-5 w-5" /> Abrir Nueva Caja
                </Button>
            </div>
        );
    }
    const isCajaClosed = dailyRecord.status === 'closed';
    const manualEntries = (dailyCashData?.record.manualcajaentries || []).map(entry => ({
      ...entry,
      totalPrice: Number(entry.totalPrice)
    }));
    const totalManualEntriesEffect = dailyCashData.totalManualEntriesEffect || 0;

    return (
        <Card>
          <CardHeader>
          <CardTitle className="flex justify-between items-center">
              <span>Caja del Día: {formatDate(dailyRecord.date)}</span>
              <span className={`px-3 py-1 rounded-full text-sm font-semibold ${isCajaClosed ? 'bg-red-500 text-white' : 'bg-green-500 text-white'}`}>
              {isCajaClosed ? 'CERRADA' : 'ABIERTA'}
              </span>
          </CardTitle>
          <CardDescription>
              {isCajaClosed && dailyRecord.closedAt ? `Cerrada el: ${formatFullDateTime(dailyRecord.closedAt)}` : `Abierta el: ${formatFullDateTime(dailyRecord.openedAt)}`}
          </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
              <CardHeader><CardTitle className="text-lg">Total Pedidos ({relevantOrdersForCurrentRecord.length})</CardTitle></CardHeader>
              <CardContent>
                    <p className="text-3xl font-bold text-primary">{formatCurrency(dailyCashData?.totalsByPaymentMethod.grandTotal ?? 0)}</p>
                    <p className="text-xs text-muted-foreground">Suma de todos los pedidos con estado relevante para esta sesión de caja.</p>
                    
                    <div className="mt-3 space-y-2 border-t pt-3">
                        <div className="flex justify-between items-center">
                            <span className="text-sm font-medium text-muted-foreground flex items-center"><HandCoins className="mr-2 h-4 w-4"/>Total Efectivo:</span>
                            <span className="font-semibold">{formatCurrency(dailyCashData?.totalsByPaymentMethod.cash ?? 0)}</span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-sm font-medium text-muted-foreground flex items-center"><Landmark className="mr-2 h-4 w-4"/>Total Transferencia:</span>
                            <span className="font-semibold">{formatCurrency(dailyCashData?.totalsByPaymentMethod.transfer ?? 0)}</span>
                        </div>
                    </div>
                  
                  {relevantOrdersForCurrentRecord.length > 0 && (
                      <div className="mt-3 border-t pt-3">
                          <div className="flex justify-between items-center mb-1.5">
                            <h4 className="text-sm font-semibold text-muted-foreground">Pedidos Relevantes ({filteredRelevantOrders.length}):</h4>
                            <div className="flex gap-1 bg-muted p-1 rounded-md">
                                <Button variant={paymentMethodFilter === 'all' ? 'default' : 'ghost'} size="sm" className="h-6 px-2 text-xs" onClick={() => setPaymentMethodFilter('all')}>Todos</Button>
                                <Button variant={paymentMethodFilter === 'Efectivo' ? 'default' : 'ghost'} size="sm" className="h-6 px-2 text-xs" onClick={() => setPaymentMethodFilter('Efectivo')}>Efectivo</Button>
                                <Button variant={paymentMethodFilter === 'Transferencia' ? 'default' : 'ghost'} size="sm" className="h-6 px-2 text-xs" onClick={() => setPaymentMethodFilter('Transferencia')}>Transf.</Button>
                            </div>
                          </div>
                          <ScrollArea className="h-[180px]">
                            <Table className="text-xs">
                                <TableHeader>
                                    <TableRow>
                                    <TableHead className="h-8 px-2">#</TableHead>
                                    <TableHead className="h-8 px-2">Estado</TableHead>
                                    <TableHead className="h-8 px-2 text-right">Monto</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {paginatedRelevantOrders.map((order) => (
                                    <TableRow key={order.id} className="h-8">
                                        <TableCell className="px-2 py-1 font-medium">{order.orderNumber}</TableCell>
                                        <TableCell className="px-2 py-1">
                                          <Badge
                                            variant="outline"
                                            className={cn("text-[10px] px-1.5 py-0.5 border-none", orderStatusColors[order.status], "text-primary-foreground")}
                                          >
                                            {orderStatusTranslations[order.status]}
                                          </Badge>
                                        </TableCell>
                                        <TableCell className="px-2 py-1 text-right">{formatCurrency(Number(order.totalAmount))}</TableCell>
                                    </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                          </ScrollArea>
                          {totalRelevantOrdersPages > 1 && (
                            <div className="flex items-center justify-end gap-2 mt-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setRelevantOrdersPage(p => p - 1)}
                                    disabled={relevantOrdersPage === 1}
                                >
                                    <ChevronLeft className="h-4 w-4" />
                                </Button>
                                <span className="text-xs text-muted-foreground">
                                    Pág {relevantOrdersPage} de {totalRelevantOrdersPages}
                                </span>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setRelevantOrdersPage(p => p + 1)}
                                    disabled={relevantOrdersPage === totalRelevantOrdersPages}
                                >
                                    <ChevronRight className="h-4 w-4" />
                                </Button>
                            </div>
                           )}
                      </div>
                  )}
              </CardContent>
              </Card>
              <Card>
              <CardHeader><CardTitle className="text-lg">Mov. Manuales ({manualEntries.length})</CardTitle></CardHeader>
              <CardContent>
                  <p className={`text-3xl font-bold ${(totalManualEntriesEffect) >= 0 ? 'text-primary' : 'text-destructive'}`}>{formatCurrency(totalManualEntriesEffect)}</p>
                  <p className="text-xs text-muted-foreground">Suma/resta de ítems añadidos manualmente.</p>
                  {manualEntries.length > 0 && (
                      <ScrollArea className="mt-2 text-xs h-[230px]">
                          <ul className="space-y-1">
                              {manualEntries.map(entry => (
                                  <li key={entry.id} className="flex justify-between items-center p-1.5 border-b last:border-b-0">
                                      <div className="flex items-center">
                                          {entry.operationType === 'add' ? <TrendingUp className="h-3.5 w-3.5 mr-1.5 text-green-500" /> : <TrendingDown className="h-3.5 w-3.5 mr-1.5 text-red-500" />}
                                          <span>{entry.entityName} (x{entry.quantity}) - {formatCurrency(entry.totalPrice)} <em className="text-muted-foreground/70 text-[10px]">({entry.entityType === 'product' ? 'Prod.' : 'Ítem'})</em></span>
                                      </div>
                                      {!isCajaClosed && (
                                      <AlertDialog>
                                          <AlertDialogTrigger asChild>
                                          <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive hover:bg-destructive/10">
                                              <Trash2 className="h-3.5 w-3.5" />
                                          </Button>
                                          </AlertDialogTrigger>
                                          <AlertDialogContent>
                                          <AlertDialogHeader>
                                              <AlertDialogTitle>¿Eliminar Entrada Manual?</AlertDialogTitle>
                                              <AlertDialogDescription>
                                              Esta acción eliminará permanentemente la entrada &quot;{entry.entityName} (x{entry.quantity})&quot; de la caja. No se puede deshacer.
                                              </AlertDialogDescription>
                                          </AlertDialogHeader>
                                          <AlertDialogFooter>
                                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                              <AlertDialogAction onClick={() => handleRemoveManualEntry(String(entry.id))} className="bg-destructive hover:bg-destructive/90">
                                              Sí, eliminar
                                              </AlertDialogAction>
                                          </AlertDialogFooter>
                                          </AlertDialogContent>
                                      </AlertDialog>
                                      )}
                                  </li>
                              ))}
                          </ul>
                      </ScrollArea>
                  )}
              </CardContent>
              <CardFooter className="gap-2">
                  <Button variant="outline" size="sm" disabled={isCajaClosed} onClick={() => setIsAddItemDialogOpen(true)}>
                      <PlusCircle className="mr-2 h-4 w-4" /> Añadir Ítem de Caja
                  </Button>
              </CardFooter>
              </Card>
          </div>

          <Card className="bg-card">
              <CardHeader>
                  <CardTitle className="text-xl font-bold text-primary drop-shadow-sm">
                      GRAN TOTAL DEL DÍA ({formatDate(dailyRecord.date)})
                  </CardTitle>
              </CardHeader>
              <CardContent>
                  <p className="text-5xl font-extrabold tracking-tighter text-primary drop-shadow-md">
                      {formatCurrency(currentCalculatedGrandTotal)}
                  </p>
              </CardContent>
          </Card>

          {dailyRecord.notes && (
              <Card>
                  <CardHeader><CardTitle className="text-md">Notas de Cierre</CardTitle></CardHeader>
                  <CardContent><p className="text-sm text-muted-foreground whitespace-pre-wrap">{dailyRecord.notes}</p></CardContent>
              </Card>
          )}

          </CardContent>
          <CardFooter className="flex flex-col sm:flex-row justify-between items-center gap-3 border-t pt-4">
          <Button asChild variant="secondary">
              <Link href="/admin/caja-items">
              <ListPlus className="mr-2 h-4 w-4" /> Gestionar Ítems de Caja
              </Link>
          </Button>

          <div className="flex gap-2 w-full sm:w-auto">
              {!isCajaClosed ? (
              <AlertDialog>
                  <AlertDialogTrigger asChild>
                  <Button variant="destructive" className="flex-1 sm:flex-auto">
                     Cerrar Caja
                  </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                  <AlertDialogHeader>
                      <AlertDialogTitle>¿Confirmar Cierre de Caja?</AlertDialogTitle>
                      <AlertDialogDescription>
                      Esta acción cerrará la caja para el día {formatDate(dailyRecord.date)}. No podrás realizar más modificaciones.
                      El total calculado es {formatCurrency(currentCalculatedGrandTotal)}.
                      </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction onClick={handleCloseDay} className="bg-destructive hover:bg-destructive/90">
                      Sí, Cerrar Caja
                      </AlertDialogAction>
                  </AlertDialogFooter>
                  </AlertDialogContent>
              </AlertDialog>
              ) : (
                <p className="text-sm text-muted-foreground">La caja está cerrada. Para reabrir, consulte un rango que incluya esta fecha.</p>
              )}
          </div>
          </CardFooter>
        </Card>
    );
  }

  const renderBalanceQuerySection = () => {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Consulta de Balance por Rango</CardTitle>
                <CardDescription>Seleccione un rango de fechas para ver los totales de caja y su detalle.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 items-end">
                    <div>
                        <label htmlFor="date-from-query" className="block text-sm font-medium text-muted-foreground mb-1">Desde</label>
                        <Popover>
                            <PopoverTrigger asChild>
                            <Button
                                id="date-from-query"
                                variant={"outline"}
                                className="w-full justify-start text-left font-normal"
                            >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {queryDateFrom ? format(queryDateFrom, "dd/MM/yyyy", { locale: es }) : <span>Seleccionar fecha</span>}
                            </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                                mode="single"
                                selected={queryDateFrom}
                                onSelect={setQueryDateFrom}
                                initialFocus
                                locale={es}
                            />
                            </PopoverContent>
                        </Popover>
                    </div>
                    <div>
                        <label htmlFor="date-to-query" className="block text-sm font-medium text-muted-foreground mb-1">Hasta</label>
                        <Popover>
                            <PopoverTrigger asChild>
                            <Button
                                id="date-to-query"
                                variant={"outline"}
                                className="w-full justify-start text-left font-normal"
                            >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {queryDateTo ? format(queryDateTo, "dd/MM/yyyy", { locale: es }) : <span>Seleccionar fecha</span>}
                            </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                                mode="single"
                                selected={queryDateTo}
                                onSelect={setQueryDateTo}
                                initialFocus
                                locale={es}
                                disabled={{ before: queryDateFrom }}
                            />
                            </PopoverContent>
                        </Popover>
                    </div>
                    <Button onClick={handleQueryDateRange} disabled={isQueryLoading || !queryDateFrom || !queryDateTo}>
                        <Search className="mr-2 h-4 w-4" /> {isQueryLoading ? 'Consultando...' : 'Consultar Rango'}
                    </Button>
                </div>
                {queryError && <p className="text-sm text-destructive">{queryError}</p>}

                {queriedRecords.length > 0 && !isQueryLoading && (
                    <div className="mt-4 space-y-6">
                        <div className="p-3 border rounded-lg bg-muted/20">
                          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                            <h3 className="font-semibold text-lg text-foreground">Resumen del Rango</h3>
                            <div className="flex gap-2 bg-background p-1 rounded-md">
                              <Button variant={balancePaymentFilter === 'all' ? 'default' : 'ghost'} size="sm" onClick={() => setBalancePaymentFilter('all')}>Todos</Button>
                              <Button variant={balancePaymentFilter === 'Efectivo' ? 'default' : 'ghost'} size="sm" onClick={() => setBalancePaymentFilter('Efectivo')}>Efectivo</Button>
                              <Button variant={balancePaymentFilter === 'Transferencia' ? 'default' : 'ghost'} size="sm" onClick={() => setBalancePaymentFilter('Transferencia')}>Transferencia</Button>
                            </div>
                          </div>
                          <div className="text-right font-bold text-2xl mt-3 text-primary">
                            Total Filtrado: {formatCurrency(balanceTotalsFiltered.grandTotal)}
                          </div>
                        </div>
                        {paginatedQueriedRecords.map((recordData) => {
                            const { record, relevantOrders } = recordData;
                            if (!record) return null;

                            const recordManualEntries = record.manualcajaentries || [];
                            const dailyManualEffect = recordManualEntries.reduce((sum, entry) => sum + (entry.operationType === 'subtract' ? -(Number(entry.totalPrice) || 0) : (Number(entry.totalPrice) || 0)), 0);
                            
                            const cashTotal = (relevantOrders || []).filter(o => o.paymentMethod === 'Efectivo').reduce((sum, o) => sum + Number(o.totalAmount), 0);
                            const transferTotal = (relevantOrders || []).filter(o => o.paymentMethod === 'Transferencia').reduce((sum, o) => sum + Number(o.totalAmount), 0);
                            
                            let filteredDailyTotal;
                            let filteredOrders = relevantOrders || [];
                            switch (balancePaymentFilter) {
                                case 'Efectivo':
                                    filteredDailyTotal = cashTotal + dailyManualEffect;
                                    filteredOrders = (relevantOrders || []).filter(o => o.paymentMethod === 'Efectivo');
                                    break;
                                case 'Transferencia':
                                    filteredDailyTotal = transferTotal;
                                    filteredOrders = (relevantOrders || []).filter(o => o.paymentMethod === 'Transferencia');
                                    break;
                                default:
                                    filteredDailyTotal = cashTotal + transferTotal + dailyManualEffect;
                                    break;
                            }

                            const currentPage = balanceCardPagingState[record.id] || 1;
                            const totalPages = Math.ceil(filteredOrders.length / RELEVANT_ORDERS_PER_PAGE);
                            const paginatedOrders = filteredOrders.slice((currentPage - 1) * RELEVANT_ORDERS_PER_PAGE, currentPage * RELEVANT_ORDERS_PER_PAGE);

                            return (
                                <Card key={record.id} className="shadow-md">
                                    <CardHeader className="flex-row justify-between items-start">
                                        <div>
                                            <CardTitle className="flex justify-between items-center text-xl">
                                                <span>Caja del Día: {formatDate(record.date)}</span>
                                            </CardTitle>
                                            <CardDescription>
                                                {record.status === 'closed' && record.closedAt ? `Cerrada el: ${formatFullDateTime(record.closedAt)}` : `Abierta el: ${formatFullDateTime(record.openedAt)}`}
                                            </CardDescription>
                                        </div>
                                        <div className="flex flex-col items-end gap-2">
                                            <Badge className={record.status === 'closed' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}>
                                                {record.status === 'closed' ? 'Cerrada' : 'Abierta'}
                                            </Badge>
                                            {record.status === 'closed' && (
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                    <Button variant="outline" size="sm">
                                                        <RotateCcw className="mr-2 h-4 w-4" /> Reabrir
                                                    </Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent>
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>¿Reabrir Caja?</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                        Esto reabrirá la caja para el día {formatDate(record.date)}, permitiendo nuevas modificaciones.
                                                        </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => handleReopenDay(record.id)} className="bg-blue-600 hover:bg-blue-700">
                                                        Sí, Reabrir
                                                        </AlertDialogAction>
                                                    </AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            )}
                                        </div>
                                    </CardHeader>
                                    <CardContent className="space-y-3">
                                        <div>
                                          <h4 className="font-semibold text-md mb-1.5">Pedidos Relevantes ({filteredOrders.length}):</h4>
                                          <ScrollArea className="h-[150px] mt-1 border rounded-md p-2 text-xs bg-muted/20">
                                              <Table>
                                                  <TableHeader><TableRow><TableHead className="h-7 px-1.5">#</TableHead><TableHead className="h-7 px-1.5">Hora</TableHead><TableHead className="h-7 px-1.5">Estado</TableHead><TableHead className="h-7 px-1.5 text-right">Monto</TableHead></TableRow></TableHeader>
                                                  <TableBody>
                                                      {paginatedOrders.length > 0 ? paginatedOrders.map(order => (
                                                          <TableRow key={order.id} className="h-7"><TableCell className="px-1.5 py-0.5">{order.orderNumber}</TableCell><TableCell className="px-1.5 py-0.5">{formatTime(order.createdAt)}</TableCell><TableCell className="px-1.5 py-0.5"><Badge variant="outline" className={cn("text-[10px] px-1.5 py-0.5 border-none", orderStatusColors[order.status], "text-primary-foreground")}>{orderStatusTranslations[order.status]}</Badge></TableCell><TableCell className="px-1.5 py-0.5 text-right">{formatCurrency(Number(order.totalAmount))}</TableCell></TableRow>
                                                      )) : (
                                                        <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground h-24">No hay pedidos con el filtro seleccionado para este día.</TableCell></TableRow>
                                                      )}
                                                  </TableBody>
                                              </Table>
                                          </ScrollArea>
                                          {totalPages > 1 && (
                                            <div className="flex items-center justify-end gap-2 mt-2">
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => setBalanceCardPagingState(prev => ({ ...prev, [record.id]: Math.max(1, (prev[record.id] || 1) - 1) }))}
                                                    disabled={currentPage === 1}
                                                    className="h-6 w-6 p-0"
                                                >
                                                    <ChevronLeft className="h-4 w-4" />
                                                </Button>
                                                <span className="text-xs text-muted-foreground">Pág {currentPage} de {totalPages}</span>
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => setBalanceCardPagingState(prev => ({ ...prev, [record.id]: Math.min(totalPages, (prev[record.id] || 1) + 1) }))}
                                                    disabled={currentPage === totalPages}
                                                    className="h-6 w-6 p-0"
                                                >
                                                    <ChevronRight className="h-4 w-4" />
                                                </Button>
                                            </div>
                                          )}
                                        </div>

                                        {record.notes && <p className="text-xs text-muted-foreground italic border-t pt-2 mt-2">Notas: {record.notes}</p>}
                                    </CardContent>
                                    <CardFooter className="bg-muted/30 p-3 mt-2">
                                        <p className="text-lg font-bold w-full text-right">Total del Día (Filtrado): {formatCurrency(filteredDailyTotal || 0)}</p>
                                    </CardFooter>
                                </Card>
                            )
                        })}
                         {totalQueriedRecordsPages > 1 && (
                          <div className="flex items-center justify-end gap-2 mt-4">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setQueriedRecordsPage(p => p - 1)}
                              disabled={queriedRecordsPage === 1}
                            >
                              <ChevronLeft className="mr-1 h-4 w-4" />
                              Anterior
                            </Button>
                            <span className="text-sm text-muted-foreground">
                              Página {queriedRecordsPage} de {totalQueriedRecordsPages}
                            </span>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setQueriedRecordsPage(p => p + 1)}
                              disabled={queriedRecordsPage === totalQueriedRecordsPages}
                            >
                              Siguiente <ChevronRight className="ml-1 h-4 w-4" />
                            </Button>
                          </div>
                        )}
                    </div>
                )}
                {queriedRecords.length === 0 && !isQueryLoading && queryDateFrom && queryDateTo && (
                     <p className="text-center text-muted-foreground mt-4">No se encontraron registros para el rango seleccionado.</p>
                )}
            </CardContent>
        </Card>
    );
  }

  if (isLoading) { 
    return <div className="text-center py-10">Cargando datos de la caja...</div>;
  }
  
  return (
    <div className="space-y-6">
        {renderCurrentCashRecord()}
        <Separator />
        {renderBalanceQuerySection()}
        {isAddItemDialogOpen && (
            <AddCajaItemToCajaDialog
                isOpen={isAddItemDialogOpen}
                onOpenChange={setIsAddItemDialogOpen}
                onAddItem={handleSaveItemToCaja}
                availableCajaItems={allCajaItems}
            />
        )}
    </div>
  );
}
