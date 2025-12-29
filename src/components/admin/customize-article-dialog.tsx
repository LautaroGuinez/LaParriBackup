
"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import type { Article, Product } from "@/lib/types";
import { ScrollArea } from "@/components/ui/scroll-area";

interface CustomizeArticleDialogProps {
  article: Article | undefined;
  allProducts: Product[];
  initialConfiguredProductIds?: string[];
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onSave: (newConfiguredProductIds: string[]) => void;
}

export function CustomizeArticleDialog({
  article,
  allProducts,
  initialConfiguredProductIds,
  isOpen,
  onOpenChange,
  onSave,
}: CustomizeArticleDialogProps) {
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);

  useEffect(() => {
    if (article) {
      setSelectedProductIds(initialConfiguredProductIds || article.productIds);
    }
  }, [article, initialConfiguredProductIds, isOpen]);

  if (!article) return null;

  const originalArticleProducts = allProducts.filter(p => article.productIds.includes(p.id));

  const handleProductToggle = (productId: string) => {
    setSelectedProductIds(prev =>
      prev.includes(productId)
        ? prev.filter(id => id !== productId)
        : [...prev, productId]
    );
  };

  const handleSaveChanges = () => {
    onSave(selectedProductIds);
    onOpenChange(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Personalizar: {article.name}</DialogTitle>
          <DialogDescription>
            Selecciona los productos que deseas incluir en este artículo.
          </DialogDescription>
        </DialogHeader>
        
        <ScrollArea className="max-h-[300px] my-4 pr-6">
            <div className="space-y-3">
            {originalArticleProducts.length > 0 ? (
                originalArticleProducts.map(product => (
                <div key={product.id} className="flex items-center space-x-3 p-2 border rounded-md hover:bg-muted/50">
                    <Checkbox
                    id={`product-${product.id}`}
                    checked={selectedProductIds.includes(product.id)}
                    onCheckedChange={() => handleProductToggle(product.id)}
                    />
                    <Label htmlFor={`product-${product.id}`} className="flex-grow cursor-pointer">
                    {product.name}
                    </Label>
                </div>
                ))
            ) : (
                <p className="text-muted-foreground">Este artículo no tiene productos base configurados.</p>
            )}
            </div>
        </ScrollArea>

        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline">
              Cancelar
            </Button>
          </DialogClose>
          <Button type="button" onClick={handleSaveChanges}>
            Guardar Cambios
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
