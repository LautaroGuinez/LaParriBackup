
"use client";

import AdminCajaPage from '@/app/admin/caja/page';

export default function CashierCajaPage() {
    // Reutilizamos la misma página de gestión de caja del administrador
    // ProtectedRoute en el layout ya se encarga de la seguridad.
    return <AdminCajaPage />;
}
