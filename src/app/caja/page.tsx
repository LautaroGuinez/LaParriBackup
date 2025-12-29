
"use client";

import { useState, useEffect, useMemo, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { ListPlus, PlusCircle, Download, Trash2, CalendarIcon, Search, RotateCcw, Eye, TrendingDown, TrendingUp, CalendarDays } from 'lucide-react';
import Link from 'next/link';
import { getTodaysDailyCashRecord, closeDailyRecord, addManualEntryToRecord, removeManualEntryFromRecord, getRecordsForDateRange, reopenDailyRecord } from '@/lib/daily-cash-record-service';
import type { DailyCashRecord, Order, ManualCajaEntry, CajaItem, OrderStatus, CajaItemOperationType, DailyCashData, MenuOption } from '@/lib/types';
import { getOrders } from '@/lib/order-service';
import { getCajaItems } from '@/lib/caja-item-service';
import { getMenuOptions } from '@/lib/menu-option-service';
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
import * as XLSX from 'xlsx';


const formatDate = (isoDateString: string) => {
  if (!isoDateString) return "N/A";
  try {
    let dateObj;
    if (isoDateString.includes('T')) {
        dateObj = parseISO(isoDateString);
    } else {
        const parts = isoDateString.split('-');
        if (parts.length === 3) {
            dateObj = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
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
  if (typeof amount !== 'number') return '$--.--';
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


export default function CajaPage() {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [dailyCashData, setDailyCashData] = useState<DailyCashData | null>(null);
  const [allCajaItems, setAllCajaItems] = useState<CajaItem[]>([]);
  const [allSystemOrders, setAllSystemOrders] = useState<Order[]>([]);
  const [allMenuOptions, setAllMenuOptions] = useState<MenuOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddItemDialogOpen, setIsAddItemDialogOpen] = useState(false);
  const { toast } = useToast();

  const [queryDateFrom, setQueryDateFrom] = useState<Date | undefined>();
  const [queryDateTo, setQueryDateTo] = useState<Date | undefined>();
  const [queriedRecords, setQueriedRecords] = useState<DailyCashRecord[]>([]);
  const [isQueryLoading, setIsQueryLoading] = useState(false);
  const [queryError, setQueryError] = useState<string | null>(null);

  const dailyRecord = useMemo(() => dailyCashData?.record, [dailyCashData]);

  const recordIdForSelectedDate = useMemo(() => {
    return format(selectedDate, 'yyyy-MM-dd');
  }, [selectedDate]);

  const refreshDataForDate = useCallback(async (dateId: string) => {
    setIsLoading(true);
    try {
        const menuOptionsRes = await getMenuOptions();
        if (!menuOptionsRes.success || !menuOptionsRes.data) throw new Error("Could not load menu options");
        const currentMenuOptions = menuOptionsRes.data;
        setAllMenuOptions(currentMenuOptions);

        const [cashData, fetchedOrders, fetchedCajaItems] = await Promise.all([
            getTodaysDailyCashRecord(dateId),
            getOrders(currentMenuOptions),
            getCajaItems()
        ]);
        
        setAllSystemOrders(fetchedOrders);
        if(fetchedCajaItems.success && fetchedCajaItems.data) {
          setAllCajaItems(fetchedCajaItems.data);
        }
        setDailyCashData(cashData);

    } catch (error) {
        console.error("[CajaPage] Error refreshing data:", error);
        toast({ title: "Error", description: "No se pudo actualizar el registro de caja.", variant: "destructive" });
        setDailyCashData(null);
    } finally {
        setIsLoading(false);
    }
  }, [toast]);
  
  useEffect(() => {
    refreshDataForDate(recordIdForSelectedDate);
  }, [recordIdForSelectedDate, refreshDataForDate]);
  
  const relevantOrdersForCurrentRecord = useMemo(() => {
    if (!dailyRecord || !allSystemOrders) return [];
    
    const sessionStart = parseISO(dailyRecord.openedAt);
    const sessionEnd = dailyRecord.closedAt ? parseISO(dailyRecord.closedAt) : new Date();

    return allSystemOrders.filter(o => {
       const orderDate = parseISO(o.createdAt);
       return isValid(orderDate) &&
              (o.status === 'confirmado' || o.status === 'finalizado') &&
              orderDate >= sessionStart && orderDate <= sessionEnd;
    }).sort((a, b) => parseInt(a.orderNumber) - parseInt(b.orderNumber));
  }, [dailyRecord, allSystemOrders]);

  const getRelevantOrdersForDay = (dateId: string, record: DailyCashRecord) => {
    if (!record) return [];
    const sessionStart = parseISO(record.openedAt);
    const sessionEnd = record.closedAt ? parseISO(record.closedAt) : new Date();

    return allSystemOrders.filter(o => {
        const orderDate = parseISO(o.createdAt);
        return isValid(orderDate) &&
               (o.status === 'confirmado' || o.status === 'finalizado') &&
               orderDate >= sessionStart && orderDate <= sessionEnd;
    }).sort((a, b) => parseInt(a.orderNumber) - parseInt(b.orderNumber));
  }


  const handleSaveItemToCaja = async (data: { cajaItemId: string; quantity: number; unitPrice: number }) => {
    if (!dailyRecord) {
        toast({ title: "Error", description: "Registro de caja no disponible.", variant: "destructive" });
        return;
    }
    
    const cajaItem = allCajaItems.find(i => String(i.id) === data.cajaItemId);
    if (!cajaItem) {
        toast({ title: "Error", description: "Ítem de caja no encontrado.", variant: "destructive" });
        return;
    }

    const entryData = {
        cajaItemId: cajaItem.id,
        entityName: cajaItem.name,
        quantity: data.quantity,
        unitPrice: data.unitPrice, 
        operationType: cajaItem.operationType, 
    };

    const updatedRecord = await addManualEntryToRecord(dailyRecord.id, entryData);
    if (updatedRecord) {
        setDailyCashData(prev => prev ? { ...prev, record: updatedRecord } : null);
        toast({ title: "Ítem Añadido", description: `${cajaItem.name} (x${data.quantity}) añadido a la caja.` });
    } else {
        toast({ title: "Error", description: "No se pudo añadir el ítem a la caja.", variant: "destructive" });
        await refreshDataForDate(dailyRecord.id);
    }
  };

  const handleRemoveManualEntry = async (entryId: string) => {
    if (!dailyRecord) {
        toast({ title: "Error", description: "Registro de caja no disponible.", variant: "destructive" });
        return;
    }
    const entryToRemove = (dailyRecord.manualEntries || []).find(e => String(e.id) === entryId);
    if (!entryToRemove) {
        toast({ title: "Error", description: "Entrada manual no encontrada.", variant: "destructive" });
        return;
    }
    
    const updatedRecord = await removeManualEntryFromRecord(dailyRecord.id, entryId);
    if (updatedRecord) {
        setDailyCashData(prev => prev ? { ...prev, record: updatedRecord } : null);
        toast({ title: "Entrada Eliminada", description: `La entrada "${entryToRemove.entityName}" ha sido eliminada de la caja.` });
    } else {
        toast({ title: "Error", description: "No se pudo eliminar la entrada de la caja.", variant: "destructive" });
        await refreshDataForDate(dailyRecord.id);
    }
  };


  const handleCloseDay = async () => {
    if (!dailyRecord || dailyRecord.status === 'closed') {
      toast({ title: "Información", description: "La caja ya está cerrada o no disponible.", variant: "default" });
      return;
    }
    try {
      const closedRecord = await closeDailyRecord(dailyRecord.id, "");
      if (closedRecord) {
        setDailyCashData(prev => prev ? { ...prev, record: closedRecord } : null);
        toast({ title: "Caja Cerrada", description: `La caja del día ${formatDate(closedRecord.date)} ha sido cerrada. Total: ${formatCurrency(closedRecord.grandTotal)}` });
      } else {
        toast({ title: "Error", description: "No se pudo cerrar la caja.", variant: "destructive" });
      }
    } catch(e: any) {
        console.error("[CajaPage] Error closing day:", e);
        toast({ title: "Error Crítico", description: `Error al cerrar caja: ${e.message}`, variant: "destructive" });
    }
  };

  const handleReopenDay = async () => {
    if (!dailyRecord || dailyRecord.status === 'open') {
      toast({ title: "Información", description: "La caja ya está abierta o no disponible.", variant: "default" });
      return;
    }
    try {
      const reopenedRecord = await reopenDailyRecord(dailyRecord.id);
      if (reopenedRecord) {
        setDailyCashData(prev => prev ? { ...prev, record: reopenedRecord } : null);
        toast({ title: "Caja Reabierta", description: `La caja del día ${formatDate(reopenedRecord.date)} ha sido reabierta.` });
      } else {
        toast({ title: "Error", description: "No se pudo reabrir la caja.", variant: "destructive" });
      }
    } catch(e: any) {
        console.error("[CajaPage] Error reopening day:", e);
        toast({ title: "Error Crítico", description: `Error al reabrir caja: ${e.message}`, variant: "destructive" });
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
    try {
      const startDateId = format(queryDateFrom, 'yyyy-MM-dd');
      const endDateId = format(queryDateTo, 'yyyy-MM-dd');
      const records = await getRecordsForDateRange(startDateId, endDateId);
      setQueriedRecords(records);
      if (records.length === 0) {
        toast({ title: "Consulta Vacía", description: "No se encontraron registros de caja para el rango seleccionado.", variant: "default" });
      }
    } catch (error) {
      console.error("[CajaPage] Error querying date range:", error);
      setQueryError("Ocurrió un error al consultar los registros.");
      setQueriedRecords([]);
    } finally {
      setIsQueryLoading(false);
    }
  };

  const totalForQueriedRange = useMemo(() => {
    return queriedRecords.reduce((sum, record) => sum + record.grandTotal, 0);
  }, [queriedRecords]);

 const handleExportToExcel = () => {
    if (queriedRecords.length === 0) {
      toast({ title: "Nada para exportar", description: "No hay registros en el rango consultado.", variant: "default" });
      return;
    }
  
    const recordsToExport: any[] = [];
  
    queriedRecords.forEach(record => {
      const dailyOrders = getRelevantOrdersForDay(record.id, record);
      const manualEntries = record.manualEntries || [];
      const dailyManualEffect = manualEntries.reduce((sum, entry) => sum + (entry.operationType === 'subtract' ? -entry.totalPrice : entry.totalPrice), 0);
      
      recordsToExport.push({
        "Fecha": formatDate(record.id),
        "Tipo Registro": "Resumen Día",
        "Total Pedidos ($)": record.confirmedOrdersTotal,
        "Pedidos (Cant.)": dailyOrders.length,
        "Mov. Manuales Neto ($)": dailyManualEffect,
        "Mov. Manuales (Cant.)": manualEntries.length,
        "Gran Total Día ($)": record.grandTotal,
        "Estado Caja": record.status === 'closed' ? 'Cerrada' : 'Abierta',
        "Notas Cierre": record.notes || "",
      });

      if (dailyOrders.length > 0) {
        dailyOrders.forEach(order => {
          recordsToExport.push({
            "Fecha": formatDate(record.id), 
            "Tipo Registro": "  └─ Pedido",
            "N° Pedido": order.orderNumber,
            "Hora Pedido": formatTime(order.createdAt),
            "Estado Pedido": orderStatusTranslations[order.status],
            "Monto Pedido ($)": order.totalAmount,
            "Items Pedido": order.orderItems.map(oi => `${oi.itemName} (x${oi.quantity})`).join('; '),
          });
        });
      }

      if (manualEntries.length > 0) {
        manualEntries.forEach(entry => {
          recordsToExport.push({
            "Fecha": formatDate(record.id), 
            "Tipo Registro": "  └─ Mov. Manual",
            "Nombre Ítem Manual": entry.entityName,
            "Cantidad Ítem Manual": entry.quantity,
            "Precio Unit. Ítem Manual ($)": entry.unitPrice,
            "Total Ítem Manual ($)": entry.totalPrice,
            "Operación Ítem Manual": entry.operationType === 'add' ? 'Suma' : 'Resta',
            "Tipo Entidad Manual": entry.entityType,
          });
        });
      }
       recordsToExport.push({}); 
    });
  
    const totalPedidosRange = queriedRecords.reduce((sum, r) => sum + r.confirmedOrdersTotal, 0);
    const totalManualEffectRange = queriedRecords.reduce((sum, r) => {
        const dailyManual = (r.manualEntries || []).reduce((s, entry) => s + (entry.operationType === 'subtract' ? -entry.totalPrice : entry.totalPrice), 0);
        return sum + dailyManual;
    }, 0);
    const grandTotalRange = queriedRecords.reduce((sum, r) => sum + r.grandTotal, 0);
    const totalPedidosCount = queriedRecords.reduce((sum, r) => sum + getRelevantOrdersForDay(r.id, r).length, 0);
    const totalManualEntriesCount = queriedRecords.reduce((sum, r) => sum + (r.manualEntries || []).length, 0);
  
    recordsToExport.push({}); 
    recordsToExport.push({
      "Fecha": "TOTAL RANGO", 
      "Tipo Registro": "Resumen Global",
      "Total Pedidos ($)": totalPedidosRange,
      "Pedidos (Cant.)": totalPedidosCount,
      "Mov. Manuales Neto ($)": totalManualEffectRange,
      "Mov. Manuales (Cant.)": totalManualEntriesCount,
      "Gran Total Día ($)": grandTotalRange,
    });
  
    const worksheet = XLSX.utils.json_to_sheet(recordsToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Balance Caja Detallado");
  
    const colWidths = [
        { wch: 12 }, 
        { wch: 25 }, 
        { wch: 20 }, 
        { wch: 15 }, 
        { wch: 18 }, 
        { wch: 18 }, 
        { wch: 30 }, 
        { wch: 15 }, 
        { wch: 30 }, 
    ];
    worksheet['!cols'] = colWidths;

    const currencyFormat = '$#,##0.00';
    const numberFormat = '#,##0';

    recordsToExport.forEach((row, rIndex) => {
        const excelRowIndex = rIndex + 1; 
        if (row["Total Pedidos ($)"] !== undefined) worksheet[`C${excelRowIndex}`] = { t: 'n', v: row["Total Pedidos ($)"], z: currencyFormat };
        if (row["Pedidos (Cant.)"] !== undefined) worksheet[`D${excelRowIndex}`] = { t: 'n', v: row["Pedidos (Cant.)"], z: numberFormat };
        if (row["Mov. Manuales Neto ($)"] !== undefined) worksheet[`E${excelRowIndex}`] = { t: 'n', v: row["Mov. Manuales Neto ($)"], z: currencyFormat };
        if (row["Mov. Manuales (Cant.)"] !== undefined) worksheet[`F${excelRowIndex}`] = { t: 'n', v: row["Mov. Manuales (Cant.)"], z: numberFormat };
        if (row["Gran Total Día ($)"] !== undefined) worksheet[`G${excelRowIndex}`] = { t: 'n', v: row["Gran Total Día ($)"], z: currencyFormat };
        
        if (row["Monto Pedido ($)"] !== undefined) worksheet[`F${excelRowIndex}`] = { t: 'n', v: row["Monto Pedido ($)"], z: currencyFormat };
        
        if (row["Cantidad Ítem Manual"] !== undefined) worksheet[`D${excelRowIndex}`] = { t: 'n', v: row["Cantidad Ítem Manual"], z: numberFormat };
        if (row["Precio Unit. Ítem Manual ($)"] !== undefined) worksheet[`E${excelRowIndex}`] = { t: 'n', v: row["Precio Unit. Ítem Manual ($)"], z: currencyFormat };
        if (row["Total Ítem Manual ($)"] !== undefined) worksheet[`F${excelRowIndex}`] = { t: 'n', v: row["Total Ítem Manual ($)"], z: currencyFormat };
    });


    const dateFromStr = queryDateFrom ? format(queryDateFrom, 'yyyyMMdd') : 'inicio';
    const dateToStr = queryDateTo ? format(queryDateTo, 'yyyyMMdd') : 'fin';
    XLSX.writeFile(workbook, `BalanceCaja_Detallado_${dateFromStr}_a_${dateToStr}.xlsx`);
  
    toast({ title: "Exportación Exitosa", description: "El balance de caja detallado ha sido exportado a Excel.", variant: "default" });
  };


  if (isLoading) { 
    return <div className="text-center py-10">Cargando datos de la caja...</div>;
  }

  if (!dailyRecord) {
    return <div className="text-center py-10 text-destructive">No se pudo cargar el registro de caja para la fecha seleccionada ({formatDate(recordIdForSelectedDate)}).</div>;
  }

  const isCajaClosed = dailyRecord.status === 'closed';
  const manualEntries = dailyRecord.manualEntries || [];
  const totalManualEntriesEffect = manualEntries.reduce((sum, entry) => {
    const amount = entry.totalPrice;
    return sum + (entry.operationType === 'subtract' ? -amount : amount);
  }, 0);

  return (
    <div className="space-y-6">
       <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-xl">Seleccionar Fecha de Caja</CardTitle>
          <CardDescription>Elige una fecha para ver o gestionar su registro de caja. La caja del día seleccionado se mostrará abajo.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col sm:flex-row items-center gap-4">
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant={"outline"}
                className="w-full sm:w-auto justify-start text-left font-normal text-base"
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {selectedDate ? format(selectedDate, "PPP", { locale: es }) : <span>Seleccionar fecha</span>}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={(date) => date && setSelectedDate(date)} 
                initialFocus
                locale={es}
              />
            </PopoverContent>
          </Popover>
          <Button onClick={() => setSelectedDate(new Date())} variant="secondary" className="w-full sm:w-auto">
            <CalendarDays className="mr-2 h-4 w-4" /> Ir a Caja de Hoy
          </Button>
        </CardContent>
      </Card>

      <Card>
          <CardHeader>
          <CardTitle className="flex justify-between items-center">
              <span>Caja del Día: {formatDate(dailyRecord.id)}</span>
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
              <CardHeader><CardTitle className="text-lg">Total Pedidos Finalizados</CardTitle></CardHeader>
              <CardContent>
                  <p className="text-3xl font-bold text-primary">{formatCurrency(dailyCashData?.finalizedOrdersTotal ?? 0)}</p>
                  <p className="text-xs text-muted-foreground">Suma de todos los pedidos con estado 'finalizado' para esta sesión de caja.</p>
                  {relevantOrdersForCurrentRecord.length > 0 && (
                      <div className="mt-3 border-t pt-3">
                          <h4 className="text-sm font-semibold mb-1.5 text-muted-foreground">Pedidos Relevantes de la Sesión:</h4>
                          <ScrollArea className="h-[180px]">
                          <Table className="text-xs">
                              <TableHeader>
                                  <TableRow>
                                  <TableHead className="h-8 px-2">#</TableHead>
                                  <TableHead className="h-8 px-2">Hora</TableHead>
                                  <TableHead className="h-8 px-2">Estado</TableHead>
                                  <TableHead className="h-8 px-2 text-right">Monto</TableHead>
                                  </TableRow>
                              </TableHeader>
                              <TableBody>
                                  {relevantOrdersForCurrentRecord.map((order) => (
                                  <TableRow key={order.id} className="h-8">
                                      <TableCell className="px-2 py-1 font-medium">{order.orderNumber}</TableCell>
                                      <TableCell className="px-2 py-1">{formatTime(order.createdAt)}</TableCell>
                                      <TableCell className="px-2 py-1">
                                      <Badge variant="outline" className={`text-xs ${orderStatusColors[order.status]} text-primary-foreground border-none`}>
                                          {orderStatusTranslations[order.status]}
                                      </Badge>
                                      </TableCell>
                                      <TableCell className="px-2 py-1 text-right">{formatCurrency(order.totalAmount)}</TableCell>
                                  </TableRow>
                                  ))}
                              </TableBody>
                              </Table>
                          </ScrollArea>
                      </div>
                  )}
              </CardContent>
              </Card>
              <Card>
              <CardHeader><CardTitle className="text-lg">Mov. Manuales ({manualEntries.length})</CardTitle></CardHeader>
              <CardContent>
                  <p className={`text-3xl font-bold ${totalManualEntriesEffect >= 0 ? 'text-primary' : 'text-destructive'}`}>{formatCurrency(totalManualEntriesEffect)}</p>
                  <p className="text-xs text-muted-foreground">Suma/resta de ítems añadidos manualmente.</p>
                  {manualEntries.length > 0 && (
                      <ScrollArea className="mt-2 text-xs h-[160px]">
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

          <Card className="bg-primary/10">
              <CardHeader><CardTitle className="text-xl text-primary-foreground">GRAN TOTAL DEL DÍA ({formatDate(dailyRecord.id)})</CardTitle></CardHeader>
              <CardContent>
                  <p className="text-4xl font-extrabold text-primary">{formatCurrency(dailyRecord.grandTotal)}</p>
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
                      <Download className="mr-2 h-4 w-4" /> Cerrar Caja
                  </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                  <AlertDialogHeader>
                      <AlertDialogTitle>¿Confirmar Cierre de Caja?</AlertDialogTitle>
                      <AlertDialogDescription>
                      Esta acción cerrará la caja para el día {formatDate(dailyRecord.id)}. No podrás realizar más modificaciones.
                      El total calculado es {formatCurrency(dailyRecord.grandTotal)}.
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
              <AlertDialog>
                  <AlertDialogTrigger asChild>
                  <Button variant="outline" className="flex-1 sm:flex-auto">
                      <RotateCcw className="mr-2 h-4 w-4" /> Reabrir Caja
                  </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                  <AlertDialogHeader>
                      <AlertDialogTitle>¿Reabrir Caja?</AlertDialogTitle>
                      <AlertDialogDescription>
                      Esto reabrirá la caja para el día {formatDate(dailyRecord.id)}, permitiendo nuevas modificaciones.
                      </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction onClick={handleReopenDay} className="bg-blue-600 hover:bg-blue-700">
                      Sí, Reabrir
                      </AlertDialogAction>
                  </AlertDialogFooter>
                  </AlertDialogContent>
              </AlertDialog>
              )}
          </div>
          </CardFooter>
      </Card>

      {isAddItemDialogOpen && (
        <AddCajaItemToCajaDialog
            isOpen={isAddItemDialogOpen}
            onOpenChange={setIsAddItemDialogOpen}
            onAddItem={handleSaveItemToCaja}
            availableCajaItems={allCajaItems}
        />
      )}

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
                    {queriedRecords.map((record) => {
                        const dailyOrders = getRelevantOrdersForDay(record.id, record);
                        const recordManualEntries = record.manualEntries || [];
                        const dailyManualEffect = recordManualEntries.reduce((sum, entry) => sum + (entry.operationType === 'subtract' ? -entry.totalPrice : entry.totalPrice), 0);
                        return (
                            <Card key={record.id} className="shadow-md">
                                <CardHeader>
                                    <CardTitle className="flex justify-between items-center text-xl">
                                        <span>Caja del Día: {formatDate(record.id)}</span>
                                        <Badge className={record.status === 'closed' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}>
                                            {record.status === 'closed' ? 'Cerrada' : 'Abierta'}
                                        </Badge>
                                    </CardTitle>
                                    <CardDescription>
                                        {record.status === 'closed' && record.closedAt ? `Cerrada el: ${formatFullDateTime(record.closedAt)}` : `Abierta el: ${formatFullDateTime(record.openedAt)}`}
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    <div>
                                        <h4 className="font-semibold text-md">Pedidos ({dailyOrders.length}): <span className="font-bold text-primary">{formatCurrency(record.confirmedOrdersTotal)}</span></h4>
                                        {dailyOrders.length > 0 && (
                                            <ScrollArea className="h-[150px] mt-1 border rounded-md p-2 text-xs bg-muted/20">
                                                <Table className="text-xs">
                                                    <TableHeader><TableRow><TableHead className="h-7 px-1.5">#</TableHead><TableHead className="h-7 px-1.5">Hora</TableHead><TableHead className="h-7 px-1.5">Estado</TableHead><TableHead className="h-7 px-1.5 text-right">Monto</TableHead></TableRow></TableHeader>
                                                    <TableBody>
                                                        {dailyOrders.map(order => (
                                                            <TableRow key={order.id} className="h-7"><TableCell className="px-1.5 py-0.5">{order.orderNumber}</TableCell><TableCell className="px-1.5 py-0.5">{formatTime(order.createdAt)}</TableCell><TableCell className="px-1.5 py-0.5"><Badge variant="outline" className={`text-[10px] ${orderStatusColors[order.status]} text-primary-foreground border-none px-1.5 py-0.5`}>{orderStatusTranslations[order.status]}</Badge></TableCell><TableCell className="px-1.5 py-0.5 text-right">{formatCurrency(order.totalAmount)}</TableCell></TableRow>
                                                        ))}
                                                    </TableBody>
                                                </Table>
                                            </ScrollArea>
                                        )}
                                    </div>
                                    <div>
                                        <h4 className="font-semibold text-md">Mov. Manuales ({recordManualEntries.length}): <span className={`font-bold ${dailyManualEffect >= 0 ? 'text-primary' : 'text-destructive'}`}>{formatCurrency(dailyManualEffect)}</span></h4>
                                        {recordManualEntries.length > 0 && (
                                            <ScrollArea className="h-[120px] mt-1 border rounded-md p-2 text-xs bg-muted/20">
                                                <ul className="space-y-1">
                                                {recordManualEntries.map(entry => (
                                                    <li key={entry.id} className="flex items-center justify-between text-[11px] py-0.5 border-b last:border-b-0">
                                                        <span className="flex items-center">{entry.operationType === 'add' ? <TrendingUp className="h-3 w-3 mr-1 text-green-500" /> : <TrendingDown className="h-3 w-3 mr-1 text-red-500" />} {entry.entityName} (x{entry.quantity})</span>
                                                        <span>{entry.operationType === 'subtract' ? '-' : ''}{formatCurrency(entry.totalPrice)}</span>
                                                    </li>
                                                ))}
                                                </ul>
                                            </ScrollArea>
                                        )}
                                    </div>
                                    {record.notes && <p className="text-xs text-muted-foreground italic border-t pt-2 mt-2">Notas: {record.notes}</p>}
                                </CardContent>
                                <CardFooter className="bg-muted/30 p-3 mt-2">
                                    <p className="text-lg font-bold w-full text-right">Total del Día: {formatCurrency(record.grandTotal)}</p>
                                </CardFooter>
                            </Card>
                        )
                    })}
                    <div className="text-right font-bold text-xl mt-6 border-t pt-4">
                        Gran Total del Rango Consultado: {formatCurrency(totalForQueriedRange)}
                    </div>
                </div>
            )}
            {queriedRecords.length === 0 && !isQueryLoading && !queryError && queryDateFrom && queryDateTo && (
                 <p className="text-center text-muted-foreground mt-4">No se encontraron registros para el rango seleccionado.</p>
            )}
        </CardContent>
      </Card>
    </div>
  );
}

    
