
"use client";

import React, { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/context/auth-context';
import type { UserRole } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles: UserRole[];
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [isAuthorized, setIsAuthorized] = useState(false);

  useEffect(() => {
    if (isLoading) return;

    if (!user) {
      router.push('/login');
      return;
    }

    if (allowedRoles.includes(user.role)) {
      setIsAuthorized(true);
    } else {
      // Redirect to a specific panel or home based on role, or a generic "unauthorized" page
      switch(user.role) {
        case 'Administrador': router.push('/admin'); break;
        case 'Cajero': router.push('/cashier'); break;
        case 'Cocinero': router.push('/kitchen'); break;
        default: router.push('/'); break;
      }
    }
  }, [user, isLoading, router, allowedRoles, pathname]);

  if (isLoading || !isAuthorized) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="space-y-4">
          <Skeleton className="h-12 w-1/3" />
          <Skeleton className="h-8 w-1/2" />
          <div className="space-y-2 pt-4">
             <Skeleton className="h-10 w-full" />
             <Skeleton className="h-10 w-full" />
             <Skeleton className="h-10 w-full" />
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
