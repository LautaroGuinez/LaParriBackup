
"use client";

import { useEffect, useState } from "react";
import { SettingsForm, settingsSchema } from "@/components/admin/settings-form";
import { updateCompanySettings } from "@/lib/settings-service";
import type { CompanySettings } from "@/lib/types";
import type { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { useRouter } from "next/navigation";
import { useAppData } from "@/context/app-data-context";

export default function SettingsPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { settings, isLoading, refetchData } = useAppData();

  const handleSubmit = async (data: z.infer<typeof settingsSchema>) => {
    const { logo, banner, ...textData } = data;
    const logoFile = logo instanceof FileList && logo.length > 0 ? logo[0] : null;
    const bannerFile = banner instanceof FileList && banner.length > 0 ? banner[0] : null;

    const result = await updateCompanySettings(textData, logoFile, bannerFile);
    
    if (result) {
      await refetchData('settings');
      toast({
        title: "Configuración Actualizada",
        description: "La configuración de la empresa ha sido guardada correctamente.",
      });
      router.push("/admin");
    } else {
      toast({
        title: "Error al Guardar",
        description: "No se pudo guardar la configuración. Revisa la consola.",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <Skeleton className="h-8 w-1/3" />
          <Skeleton className="h-4 w-2/3 mt-2" />
        </div>
        <div className="bg-card p-6 rounded-lg shadow-md space-y-8">
          <div className="space-y-2">
            <Skeleton className="h-4 w-1/4" />
            <Skeleton className="h-10 w-full" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-4 w-1/4" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-20 w-40 mt-2" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-4 w-1/4" />
            <Skeleton className="h-10 w-full" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-10 w-24" />
            <Skeleton className="h-10 w-24" />
          </div>
        </div>
      </div>
    );
  }

  if (!settings) {
    return <div className="text-center py-10 text-destructive">Error: No se pudieron cargar las configuraciones.</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-foreground">Ajustes de la Empresa</h2>
        <p className="text-muted-foreground">Modifica la información general de "La Parri de Leo".</p>
      </div>
      <div className="bg-card p-6 rounded-lg shadow-md">
        <SettingsForm onSubmit={handleSubmit} initialData={settings} />
      </div>
    </div>
  );
}
