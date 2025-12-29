
"use client";

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { PartyPopper } from 'lucide-react';
import { useAppData } from '@/context/app-data-context';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

function GraciasContent() {
  const { settings, isLoading } = useAppData();
  const searchParams = useSearchParams();
  const orderNumber = searchParams.get('orderNumber');
  
  const companyName = isLoading || !settings ? "el restaurante" : settings.companyName;

  return (
    <div className="flex flex-col items-center justify-center text-center py-10 md:py-20">
      <PartyPopper className="h-20 w-20 text-primary mb-6 animate-bounce" />
      <h1 className="text-3xl md:text-4xl font-headline font-bold text-foreground mb-4">
        ¡Gracias por tu Pedido!
      </h1>
      <div className="bg-card p-6 sm:p-8 rounded-xl shadow-lg max-w-md w-full">
        <p className="text-lg text-muted-foreground mb-3">
          Recibimos tu pedido Nº <strong className="text-xl text-foreground">{orderNumber || '...'}</strong> y lo estamos procesando.
        </p>
        <p className="text-md text-muted-foreground mb-6">
          Si no nos comunicamos con vos en 30 minutos, mandanos un Whatsapp al número 11 6541-8031 con tu número de pedido.
        </p>
        <p className="text-sm text-muted-foreground mb-8">
          Gracias por elegir {companyName}.
        </p>
        <Button asChild size="lg">
          <Link href="/">Volver al Inicio</Link>
        </Button>
      </div>
    </div>
  );
}

export default function GraciasPage() {
    return (
        <Suspense fallback={<div>Cargando...</div>}>
            <GraciasContent />
        </Suspense>
    )
}
