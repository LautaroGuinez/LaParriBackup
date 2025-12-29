
"use client";

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LayoutDashboard, ShoppingCart, Package, Tags, ListOrdered, Users as UsersIcon, Box, History, Soup, Settings } from 'lucide-react';
import { useAuth } from '@/context/auth-context';

export default function AdminPage() {
  const { user } = useAuth();

  const adminSections = [
    { title: 'Gestionar Productos', icon: Package, description: 'Añade, edita o elimina productos.', href: '/admin/products', roles: ['Administrador'] },
    { title: 'Gestionar Categorías', icon: Tags, description: 'Añade, edita o elimina categorías.', href: '/admin/categories', roles: ['Administrador'] },
    { title: 'Gestionar Menú', icon: ListOrdered, description: 'Crea y gestiona los elementos del menú.', href: '/admin/menu', roles: ['Administrador'] },
    { title: 'Gestionar Salsas', icon: Soup, description: 'Define las salsas y aderezos disponibles.', href: '/admin/sauces', roles: ['Administrador'] },
    { title: 'Gestionar Pedidos', icon: ShoppingCart, description: 'Revisa los pedidos entrantes y su estado.', href: '/admin/orders', roles: ['Administrador', 'Cajero'] },
    { title: 'Gestionar Caja', icon: Box, description: 'Administra la caja diaria, ventas manuales y cierres.', href: '/admin/caja', roles: ['Administrador', 'Cajero'] },
    { title: 'Gestionar Usuarios', icon: UsersIcon, description: 'Administra los usuarios del sistema.', href: '/admin/users', roles: ['Administrador'] },
    { title: 'Registro de Actividad', icon: History, description: 'Revisa todas las acciones realizadas en el sistema.', href: '/admin/logs', roles: ['Administrador'] },
    { title: 'Configuración General', icon: Settings, description: 'Ajusta la configuración general del restaurante.', href: '/admin/settings', roles: ['Administrador'] },
  ];

  const visibleSections = adminSections.filter(section => user && section.roles.includes(user.role));

  return (
    <div className="space-y-8">
      <div className="bg-card p-4 sm:p-6 md:p-8 rounded-xl shadow-xl">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-headline font-bold text-card-foreground mb-2">
          Bienvenido, {user?.firstName || 'Usuario'}
        </h2>
        <p className="text-md sm:text-lg text-muted-foreground mb-6 sm:mb-8">
          Desde aquí podrás gestionar todos los aspectos de "La Parri de Leo".
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {visibleSections.map((section) => (
            <Link href={section.href} key={section.title}>
              <Card className="h-full flex flex-col hover:shadow-lg transition-shadow duration-300">
                <CardHeader className="flex flex-row items-center space-x-3 pb-2 sm:pb-3">
                  <section.icon className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
                  <CardTitle className="font-headline text-lg sm:text-xl">{section.title}</CardTitle>
                </CardHeader>
                <CardContent className="flex-grow">
                  <p className="text-xs sm:text-sm text-muted-foreground mb-2 sm:mb-3">{section.description}</p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
