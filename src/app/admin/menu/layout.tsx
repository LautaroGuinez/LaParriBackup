
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft, FileText, ListOrdered } from 'lucide-react'; // Using ListOrdered for Menu

export default function MenuAdminLayout({ 
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <header className="w-full px-4 sm:px-6 lg:px-8 py-4 shadow-sm border-b border-border">
        <div className="container mx-auto flex flex-col gap-y-3 text-center sm:flex-row sm:text-left sm:justify-between sm:items-center">
          <div className="flex items-center space-x-3 self-center sm:self-auto">
            <ListOrdered className="h-7 w-7 text-primary" />
            <h1 className="text-xl sm:text-2xl font-headline font-semibold text-foreground">
              Gestionar Menú
            </h1>
          </div>
          <Button asChild variant="outline" className="w-full max-w-xs mx-auto sm:w-auto sm:max-w-none sm:mx-0">
            <Link href="/admin">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Volver al Panel
            </Link>
          </Button>
        </div>
      </header>
      <main className="flex-grow container mx-auto px-4 py-8">
        {children}
      </main>
      <footer className="w-full py-4 px-4 sm:px-6 lg:px-8 border-t border-border mt-auto">
        <div className="container mx-auto text-center text-sm text-muted-foreground">
          Gestión de Menú &copy; {new Date().getFullYear()} La Parri de Leo.
        </div>
      </footer>
    </div>
  );
}
