
"use client";

import { useState, useEffect, useMemo, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { CalendarIcon, FilterX, Search, Info, Eye, ChevronLeft, ChevronRight } from 'lucide-react';
import type { ActivityLogEntry, ActorRole } from '@/lib/types';
import { getActivityLogs } from '@/lib/activity-log-service';
import { useToast } from "@/hooks/use-toast";
import { format, parseISO, isValid, startOfDay, endOfDay, isWithinInterval } from 'date-fns';
import { es } from 'date-fns/locale';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription as DialogDesc,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";

const POLLING_INTERVAL = 3000; // 3 seconds
const ALL_ROLES_VALUE = "__ALL_ROLES__";
const ITEMS_PER_PAGE_OPTIONS = [10, 25, 50, 100];

const actorRoleTranslations: Record<ActorRole, string> = {
  'Administrador': 'Administrador',
  'Cajero': 'Cajero',
  'Cocinero': 'Cocinero',
  'Sistema': 'Sistema',
  'Cliente': 'Cliente',
};

const translateDetailKey = (key: string): string => {
  const translations: Record<string, string> = {
    name: 'Nombre',
    quantity: 'Cantidad',
    price: 'Precio',
    description: 'Descripción',
    imageUrl: 'URL de Imagen',
    logoUrl: 'URL del Logo',
    categoryId: 'ID de Categoría',
    productIds: 'IDs de Productos Base',
    isCustomizable: 'Personalizable',
    status: 'Estado',
    oldStatus: 'Estado Anterior',
    newStatus: 'Estado Nuevo',
    totalAmount: 'Monto Total',
    customerNotes: 'Notas del Cliente (Pedido)',
    items: 'Ítems del Pedido',
    changes: 'Cambios Registrados',
    companyName: 'Nombre de Empresa',
    orderPhoneNumber: 'Teléfono para Pedidos',
    firstName: 'Nombre (Usuario)',
    lastName: 'Apellido (Usuario)',
    dni: 'DNI (Usuario)',
    role: 'Rol (Usuario)',
    username: 'Nombre de Usuario (Login)',
    password: 'Contraseña',
    confirmedOrdersTotal: 'Total Pedidos Confirmados (Caja)',
    manualEntries: 'Movimientos Manuales (Caja)',
    grandTotal: 'Gran Total (Caja)',
    cajaStatus: 'Estado de Caja',
    openedAt: 'Abierta a las',
    closedAt: 'Cerrada a las',
    cajaNotes: 'Notas de Cierre de Caja',
    entityId: 'ID Entidad (Mov. Caja)',
    entityType: 'Tipo Entidad (Mov. Caja)',
    entityName: 'Nombre Entidad (Mov. Caja)',
    unitPrice: 'Precio Unitario',
    totalPrice: 'Precio Total (Mov. Caja)',
    operationType: 'Tipo de Operación (Mov. Caja)',
    addedAt: 'Añadido a las (Mov. Caja)',
    itemName: 'Nombre del Ítem (Pedido)',
    itemType: 'Tipo de Ítem (Pedido)',
    customizationNotes: 'Notas de Personalización (Ítem Pedido)',
    configuredProductIds: 'IDs de Productos Configurados (Ítem Pedido)',
    old: 'Valor Anterior',
    new: 'Valor Nuevo',
  };
  return translations[key] || key.charAt(0).toUpperCase() + key.slice(1).replace(/([A-Z])/g, ' $1');
};

const formatDetailValue = (value: any): string => {
  if (value === null || value === undefined) return 'N/A';
  if (typeof value === 'boolean') return value ? 'Sí' : 'No';
  if (Array.isArray(value)) {
    if (value.length === 0) return '(Vacío)';
    if (value.every(item => typeof item === 'string' || typeof item === 'number')) {
      return value.join(', ');
    }
    return `[Lista de ${value.length} elementos]`;
  }
  if (typeof value === 'object') {
    const keys = Object.keys(value);
    if (keys.length <= 3 && keys.every(k => typeof value[k] !== 'object')) {
      return keys.map(k => `${translateDetailKey(k)}: ${value[k]}`).join(', ');
    }
    return JSON.stringify(value, null, 2);
  }
  return String(value);
};

const renderLogDetailsContent = (details: Record<string, any> | undefined): React.ReactNode => {
  if (!details || Object.keys(details).length === 0) {
    return <p className="text-sm text-muted-foreground">No hay detalles adicionales para este registro.</p>;
  }

  const { changes, ...otherDetails } = details;
  const output: React.ReactNode[] = [];

  if (changes && typeof changes === 'object' && Object.keys(changes).length > 0) {
    output.push(
      <div key="changes-section" className="mb-3">
        <h4 className="font-semibold text-md mb-1.5 text-primary border-b pb-1">Cambios Específicos:</h4>
        <ul className="space-y-2 text-sm mt-2">
          {Object.entries(changes as Record<string, { old: any; new: any }>).map(([field, change]) => (
            <li key={field} className="pl-2 border-l-2 border-border ml-1 py-1">
              <p className="font-medium text-foreground/90">{translateDetailKey(field)}:</p>
              <div className="pl-3 text-muted-foreground text-xs space-y-0.5 mt-0.5">
                <p>Valor Anterior: <span className="font-mono bg-muted/50 px-1.5 py-0.5 rounded-sm text-foreground/80">{formatDetailValue(change.old)}</span></p>
                <p>Valor Nuevo: <span className="font-mono bg-muted/50 px-1.5 py-0.5 rounded-sm text-foreground/80">{formatDetailValue(change.new)}</span></p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  if (Object.keys(otherDetails).length > 0) {
    output.push(
      <div key="other-details-section" className={changes && Object.keys(changes).length > 0 ? "mt-4 pt-3 border-t border-border" : ""}>
        <h4 className="font-semibold text-md mb-1.5 text-primary border-b pb-1">Otros Detalles:</h4>
        <ul className="space-y-1.5 text-sm mt-2">
          {Object.entries(otherDetails).map(([key, value]) => (
            <li key={key} className="pl-2 ml-1 py-0.5">
              <span className="font-medium text-foreground/90">{translateDetailKey(key)}: </span>
              {typeof value === 'object' && value !== null && !Array.isArray(value) && Object.keys(value).length > 0 ? (
                 <pre className="text-xs bg-muted p-2 rounded-md mt-1 whitespace-pre-wrap break-words ml-2 max-w-full overflow-x-auto">{JSON.stringify(value, null, 2)}</pre>
              ) : (
                <span className="text-muted-foreground font-mono bg-muted/50 px-1.5 py-0.5 rounded-sm text-foreground/80">{formatDetailValue(value)}</span>
              )}
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return output.length > 0 ? <div className="space-y-3">{output}</div> : <p className="text-sm text-muted-foreground">No hay detalles procesables para este registro.</p>;
};


export default function ActivityLogsPage() {
  const [logs, setLogs] = useState<ActivityLogEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  const [dateFrom, setDateFrom] = useState<Date | undefined>();
  const [dateTo, setDateTo] = useState<Date | undefined>();
  const [roleFilter, setRoleFilter] = useState<string>(ALL_ROLES_VALUE);
  const [actionTypeFilter, setActionTypeFilter] = useState<string>('');
  const [entityTypeFilter, setEntityTypeFilter] = useState<string>('');
  const [descriptionFilter, setDescriptionFilter] = useState<string>('');

  const [selectedLogForDetails, setSelectedLogForDetails] = useState<ActivityLogEntry | null>(null);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(ITEMS_PER_PAGE_OPTIONS[0]);

  const fetchLogs = useCallback(async () => {
    try {
        const fetchedLogs = await getActivityLogs();
        setLogs(fetchedLogs);
    } catch (error) {
        toast({
            title: "Error de Carga",
            description: "No se pudieron cargar los registros de actividad.",
            variant: "destructive",
        });
    }
  }, [toast]);

  useEffect(() => {
    setIsLoading(true);
    fetchLogs().finally(() => setIsLoading(false));

    const intervalId = setInterval(() => {
      fetchLogs();
    }, POLLING_INTERVAL);

    return () => clearInterval(intervalId);
  }, [fetchLogs]);

  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      const logDate = parseISO(log.timestamp);
      if (!isValid(logDate)) return false;

      let dateMatch = true;
      if (dateFrom && dateTo) {
        dateMatch = isWithinInterval(logDate, { start: startOfDay(dateFrom), end: endOfDay(dateTo) });
      } else if (dateFrom) {
        dateMatch = logDate >= startOfDay(dateFrom);
      } else if (dateTo) {
        dateMatch = logDate <= endOfDay(dateTo);
      }

      const roleMatch = roleFilter === ALL_ROLES_VALUE || log.actorRole === roleFilter;
      const actionTypeMatch = actionTypeFilter === '' || log.actionType.toLowerCase().includes(actionTypeFilter.toLowerCase());
      const entityTypeMatch = entityTypeFilter === '' || (log.entityType && log.entityType.toLowerCase().includes(entityTypeFilter.toLowerCase()));
      const descriptionMatch = descriptionFilter === '' || log.description.toLowerCase().includes(descriptionFilter.toLowerCase());
      
      return dateMatch && roleMatch && actionTypeMatch && entityTypeMatch && descriptionMatch;
    });
  }, [logs, dateFrom, dateTo, roleFilter, actionTypeFilter, entityTypeFilter, descriptionFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [filteredLogs.length, itemsPerPage, dateFrom, dateTo, roleFilter, actionTypeFilter, entityTypeFilter, descriptionFilter]);

  const totalPages = Math.ceil(filteredLogs.length / itemsPerPage);
  const paginatedLogs = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filteredLogs.slice(startIndex, endIndex);
  }, [filteredLogs, currentPage, itemsPerPage]);


  const clearFilters = () => {
    setDateFrom(undefined);
    setDateTo(undefined);
    setRoleFilter(ALL_ROLES_VALUE);
    setActionTypeFilter('');
    setEntityTypeFilter('');
    setDescriptionFilter('');
    setCurrentPage(1);
  };
  
  const handleViewDetails = (log: ActivityLogEntry) => {
    setSelectedLogForDetails(log);
    setIsDetailsDialogOpen(true);
  };

  const handleNextPage = () => {
    setCurrentPage((prev) => Math.min(prev + 1, totalPages));
  };

  const handlePreviousPage = () => {
    setCurrentPage((prev) => Math.max(prev - 1, 1));
  };

  if (isLoading) {
    return <div className="text-center py-10">Cargando registros de actividad...</div>;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Filtros del Registro de Actividad</CardTitle>
          <CardDescription>Refina la búsqueda de logs por fecha, rol, tipo de acción, entidad o descripción.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 items-end">
            <div>
              <label htmlFor="date-from" className="block text-sm font-medium text-muted-foreground mb-1">Desde</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button id="date-from" variant={"outline"} className="w-full justify-start text-left font-normal">
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {dateFrom ? format(dateFrom, "dd/MM/yy", { locale: es }) : <span>Seleccionar fecha</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar mode="single" selected={dateFrom} onSelect={setDateFrom} initialFocus locale={es} />
                </PopoverContent>
              </Popover>
            </div>
            <div>
              <label htmlFor="date-to" className="block text-sm font-medium text-muted-foreground mb-1">Hasta</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button id="date-to" variant={"outline"} className="w-full justify-start text-left font-normal">
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {dateTo ? format(dateTo, "dd/MM/yy", { locale: es }) : <span>Seleccionar fecha</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar mode="single" selected={dateTo} onSelect={setDateTo} initialFocus locale={es} disabled={{ before: dateFrom }} />
                </PopoverContent>
              </Popover>
            </div>
             <div>
              <label htmlFor="role-filter" className="block text-sm font-medium text-muted-foreground mb-1">Rol del Actor</label>
              <Select value={roleFilter} onValueChange={setRoleFilter}>
                <SelectTrigger id="role-filter">
                  <SelectValue placeholder="Todos los Roles" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_ROLES_VALUE}>Todos los Roles</SelectItem>
                  {Object.keys(actorRoleTranslations).map(roleKey => (
                    <SelectItem key={roleKey} value={roleKey}>{actorRoleTranslations[roleKey as ActorRole]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
                <label htmlFor="action-type-filter" className="block text-sm font-medium text-muted-foreground mb-1">Tipo de Acción</label>
                <Input id="action-type-filter" placeholder="Ej: CREATE_PRODUCT" value={actionTypeFilter} onChange={(e) => setActionTypeFilter(e.target.value)} />
            </div>
             <div>
                <label htmlFor="entity-type-filter" className="block text-sm font-medium text-muted-foreground mb-1">Tipo de Entidad</label>
                <Input id="entity-type-filter" placeholder="Ej: Pedido" value={entityTypeFilter} onChange={(e) => setEntityTypeFilter(e.target.value)} />
            </div>
            <div className="md:col-span-2 lg:col-span-1">
                <label htmlFor="description-filter" className="block text-sm font-medium text-muted-foreground mb-1">Descripción</label>
                <Input id="description-filter" placeholder="Buscar en descripción..." value={descriptionFilter} onChange={(e) => setDescriptionFilter(e.target.value)} />
            </div>
            <Button onClick={clearFilters} variant="outline" className="w-full">
              <FilterX className="mr-2 h-4 w-4" /> Limpiar Filtros
            </Button>
          </div>
        </CardContent>
      </Card>

      {filteredLogs.length === 0 ? (
        <div className="text-center py-10 bg-card p-6 rounded-lg shadow">
          <Info className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground">No hay registros de actividad que coincidan con los filtros aplicados.</p>
          {logs.length > 0 && <p className="text-muted-foreground mt-2">Intenta ajustar los filtros o <Button variant="link" onClick={clearFilters}>limpiarlos</Button>.</p>}
          {logs.length === 0 && <p className="text-muted-foreground mt-2">No hay registros de actividad en el sistema todavía.</p>}
        </div>
      ) : (
        <>
          <div className="border rounded-lg shadow-sm overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[170px] p-2 sm:p-4">Timestamp</TableHead>
                  <TableHead className="w-[130px] p-2 sm:p-4">Actor (Rol)</TableHead>
                  <TableHead className="w-[180px] p-2 sm:p-4">Acción</TableHead>
                  <TableHead className="w-[120px] p-2 sm:p-4">Entidad</TableHead>
                  <TableHead className="min-w-[250px] p-2 sm:p-4">Descripción</TableHead>
                  <TableHead className="w-[80px] text-center p-2 sm:p-4">Detalles</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedLogs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="p-2 sm:p-4 text-xs">{format(parseISO(log.timestamp), "dd/MM/yy HH:mm:ss", { locale: es })}</TableCell>
                    <TableCell className="p-2 sm:p-4 text-xs">{log.actorName ? `${log.actorName} (${actorRoleTranslations[log.actorRole] || log.actorRole})` : (actorRoleTranslations[log.actorRole] || log.actorRole)}</TableCell>
                    <TableCell className="p-2 sm:p-4 text-xs font-mono">{log.actionType}</TableCell>
                    <TableCell className="p-2 sm:p-4 text-xs">{log.entityType || 'N/A'}{log.entityId ? ` (${log.entityId.substring(0,8)}...)` : ''}</TableCell>
                    <TableCell className="p-2 sm:p-4 text-xs">{log.description}</TableCell>
                    <TableCell className="text-center p-2 sm:p-4">
                      {log.details && Object.keys(log.details).length > 0 && (
                          <Button variant="ghost" size="sm" onClick={() => handleViewDetails(log)}>
                              <Eye className="h-4 w-4" />
                          </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-4 py-2 px-1">
            <div className="text-sm text-muted-foreground">
              Página {currentPage} de {totalPages}. Total de registros: {filteredLogs.length}.
            </div>
            <div className="flex items-center gap-2">
               <span className="text-sm text-muted-foreground">Mostrar:</span>
                <Select
                    value={itemsPerPage.toString()}
                    onValueChange={(value) => {
                    setItemsPerPage(Number(value));
                    setCurrentPage(1);
                    }}
                >
                    <SelectTrigger className="h-8 w-[70px]">
                    <SelectValue placeholder={itemsPerPage.toString()} />
                    </SelectTrigger>
                    <SelectContent side="top">
                    {ITEMS_PER_PAGE_OPTIONS.map((pageSize) => (
                        <SelectItem key={pageSize} value={pageSize.toString()}>
                        {pageSize}
                        </SelectItem>
                    ))}
                    </SelectContent>
                </Select>
                <span className="text-sm text-muted-foreground mr-2">por página.</span>
              <Button
                variant="outline"
                size="sm"
                onClick={handlePreviousPage}
                disabled={currentPage === 1}
              >
                <ChevronLeft className="mr-1 h-4 w-4" />
                Anterior
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleNextPage}
                disabled={currentPage === totalPages || totalPages === 0}
              >
                Siguiente
                <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </div>
          </div>
        </>
      )}

       {selectedLogForDetails && (
        <Dialog open={isDetailsDialogOpen} onOpenChange={setIsDetailsDialogOpen}>
          <DialogContent className="sm:max-w-md md:max-w-lg">
            <DialogHeader>
              <DialogTitle>Detalles del Registro de Actividad</DialogTitle>
              <DialogDesc>
                Información adicional para el log ID: <span className="font-mono text-xs bg-muted px-1 py-0.5 rounded">{selectedLogForDetails.id.substring(0,8)}...</span>
                <br />
                Realizado por: {selectedLogForDetails.actorName ? `${selectedLogForDetails.actorName} (${actorRoleTranslations[selectedLogForDetails.actorRole] || selectedLogForDetails.actorRole})` : (actorRoleTranslations[selectedLogForDetails.actorRole] || selectedLogForDetails.actorRole)}
                <br/>
                Acción: <span className="font-semibold">{selectedLogForDetails.actionType}</span> sobre <span className="font-semibold">{selectedLogForDetails.entityType || 'Sistema'}</span>
                <br/>
                Descripción Principal: {selectedLogForDetails.description}
              </DialogDesc>
            </DialogHeader>
            <ScrollArea className="max-h-[60vh] mt-4 p-1 pr-3">
             {renderLogDetailsContent(selectedLogForDetails.details)}
            </ScrollArea>
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline">Cerrar</Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
