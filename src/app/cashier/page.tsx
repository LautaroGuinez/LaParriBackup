"use client";

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { PlusCircle, ListOrdered, DollarSign } from 'lucide-react';

export default function CashierPage() {
  const cashierActions = [
    { title: 'Nuevo Pedido', icon: PlusCircle, description: 'Crear un nuevo pedido para un cliente.', href: '/', color: 'text-green-500' },
    { title: 'Ver Pedidos Activos', icon: ListOrdered, description: 'Revisar y gestionar pedidos en curso.', href: '/cashier/orders', color: 'text-blue-500' },
    { title: 'Gestionar Caja', icon: DollarSign, description: 'Abrir, cerrar o realizar movimientos en la caja.', href: '/cashier/caja', color: 'text-orange-500' },
  ];

  return (
    <div className="space-y-8">
      <div className="bg-card p-6 sm:p-8 rounded-xl shadow-lg">
        <h2 className="text-3xl sm:text-4xl font-headline font-bold text-card-foreground mb-2">
          Bienvenido al Panel de Cajero
        </h2>
        <p className="text-muted-foreground text-lg mb-8">
          Selecciona una acción para comenzar.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {cashierActions.map((action) => (
          <Link href={action.href} key={action.title}>
            <Card className="h-full flex flex-col hover:shadow-lg transition-shadow duration-300 cursor-pointer">
              <CardHeader className="flex flex-row items-center space-x-4 pb-3">
                <action.icon className={`h-8 w-8 ${action.color}`} />
                <CardTitle className="font-headline text-xl">{action.title}</CardTitle>
              </CardHeader>
              <CardContent className="flex-grow">
                <CardDescription>{action.description}</CardDescription>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
