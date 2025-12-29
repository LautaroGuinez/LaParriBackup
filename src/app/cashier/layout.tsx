
"use client";

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft, LayoutGrid, LogOut } from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { ProtectedRoute } from '@/components/auth/protected-route';

function CashierLayoutContent({ children }: { children: React.ReactNode }) {
    const { user, logout } = useAuth();
    
    return (
        <div className="min-h-screen flex flex-col bg-background text-foreground">
            <header className="w-full px-4 sm:px-6 lg:px-8 py-4 shadow-sm border-b border-border">
                <div className="container mx-auto flex flex-col gap-y-3 text-center sm:flex-row sm:text-left sm:justify-between sm:items-center">
                <div className="flex items-center space-x-3 self-center sm:self-auto">
                    <LayoutGrid className="h-7 w-7 text-primary" />
                    <h1 className="text-xl sm:text-2xl font-headline font-semibold text-foreground">
                    Panel de Cajero
                    </h1>
                </div>
                <div className="flex items-center gap-2 justify-center">
                    {user && <span className="text-sm text-muted-foreground hidden sm:inline">Hola, {user.firstName}</span>}
                    <Button onClick={logout} variant="outline" size="sm">
                        <LogOut className="mr-2 h-4 w-4" />
                        Cerrar Sesión
                    </Button>
                </div>
                </div>
            </header>
            <main className="flex-grow container mx-auto px-4 py-8">
                {children}
            </main>
            <footer className="w-full py-4 px-4 sm:px-6 lg:px-8 border-t border-border mt-auto">
                <div className="container mx-auto text-center text-sm text-muted-foreground">
                Panel de Cajero &copy; {new Date().getFullYear()} La Parri de Leo.
                </div>
            </footer>
        </div>
    );
}

export default function CashierLayout({ children }: { children: React.ReactNode }) {
    return (
        <ProtectedRoute allowedRoles={['Cajero', 'Administrador']}>
            <CashierLayoutContent>{children}</CashierLayoutContent>
        </ProtectedRoute>
    )
}
