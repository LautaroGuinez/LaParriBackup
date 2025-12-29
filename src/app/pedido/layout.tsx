
"use client";

import Link from 'next/link';
import Image from 'next/image';
import { Flame } from 'lucide-react';
import { Toaster } from "@/components/ui/toaster";
import { useState, useEffect } from 'react';
import type { CompanySettings } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { useRouter, usePathname } from 'next/navigation';
import { useAppData } from '@/context/app-data-context';

export default function PedidoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { settings, isLoading } = useAppData();

  useEffect(() => {
    if (settings?.companyName && typeof document !== 'undefined') {
        const pageTitleSegment = pathname.includes('/confirmar') ? 'Confirmar Pedido'
                            : pathname.includes('/gracias') ? 'Pedido Realizado'
                            : 'Armar Pedido';
        document.title = `${pageTitleSegment} - ${settings.companyName}`;
    }
  }, [pathname, settings]);

  const handleGoBackAndModify = () => {
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('laParrillaDeLeo_modificarPedido', 'true');
    }
    router.push('/');
  };

  const companyName = isLoading || !settings ? "Cargando..." : settings.companyName;
  const logoUrl = isLoading || !settings ? undefined : settings.logoUrl;

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <header className="container mx-auto px-4 sm:px-6 lg:px-8 py-4 shadow-sm border-b border-border">
        <div className="flex flex-col gap-3 sm:flex-row sm:justify-between sm:items-center">
          <Link href="/" className="flex items-center space-x-3 sm:space-x-4 self-center sm:self-auto">
            {isLoading ? (
              <Flame className="h-8 w-8 sm:h-10 sm:w-10 text-primary animate-pulse" />
            ) : logoUrl ? (
              <Image
                src={logoUrl}
                alt={`${companyName} Logo`}
                width={120}
                height={60}
                className="object-contain h-10 sm:h-12 w-auto"
                data-ai-hint="company logo"
                priority
              />
            ) : (
              <Flame className="h-8 w-8 sm:h-10 sm:w-10 text-primary" data-ai-hint="default flame grill" />
            )}
            <span className="text-xl sm:text-2xl font-headline font-bold text-foreground">
              {companyName}
            </span>
          </Link>
           <Button variant="outline" className="w-full sm:w-auto" onClick={handleGoBackAndModify}>
             Volver a la Página Principal
           </Button>
        </div>
      </header>
      <main className="flex-grow container mx-auto px-4 py-8">
        {children}
      </main>
      <footer className="w-full py-4 px-4 sm:px-6 lg:px-8 border-t border-border mt-auto">
        <div className="container mx-auto text-center text-sm text-muted-foreground">
          &copy; {new Date().getFullYear()} {companyName}. Todos los derechos reservados.
        </div>
      </footer>
      <Toaster />
    </div>
  );
}
