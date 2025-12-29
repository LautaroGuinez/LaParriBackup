"use client";

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ClipboardList, ChefHat } from 'lucide-react';

export default function KitchenPage() {
  const kitchenActions = [
    { title: 'Ver Pedidos para Cocinar', icon: ClipboardList, description: 'Revisa los pedidos confirmados y en preparación.', href: '/kitchen/orders', color: 'text-blue-500' },
    // Potentially more kitchen-specific actions in the future
  ];

  return (
    <div className="space-y-8">
      <div className="bg-card p-6 sm:p-8 rounded-xl shadow-lg">
        <ChefHat className="h-16 w-16 text-primary mb-4" />
        <h2 className="text-3xl sm:text-4xl font-headline font-bold text-card-foreground mb-2">
          Bienvenido al Panel de Cocina
        </h2>
        <p className="text-muted-foreground text-lg mb-8">
          Aquí podrás ver los pedidos pendientes y gestionar el flujo de la cocina.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {kitchenActions.map((action) => (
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
