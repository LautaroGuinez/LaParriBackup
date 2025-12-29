
"use client";

import { useState, useEffect, useCallback } from "react";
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
import type { MenuOption, Product, Sauce } from "@/lib/types";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { MinusCircle, PlusCircle } from "lucide-react";

interface CustomizeMenuOptionDialogProps {
  menuOption: MenuOption | undefined;
  allProducts: Product[];
  allSauces: Sauce[];
  initialConfiguredProductIds?: string[];
  initialSelectedSauceIds?: string[];
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onSave: (newConfiguredProductIds: string[], selectedSauceIds: string[], quantity: number) => void;
  notifyOnStockIssue: (menuOption: MenuOption, quantity: number, itemIndexBeingUpdated?: number) => void;
}

export function CustomizeMenuOptionDialog({
  menuOption,
  allProducts,
  allSauces,
  initialConfiguredProductIds,
  initialSelectedSauceIds,
  isOpen,
  onOpenChange,
  onSave,
  notifyOnStockIssue
}: CustomizeMenuOptionDialogProps) {
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [selectedSauceIds, setSelectedSauceIds] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (isOpen && menuOption) {
      // Use configured IDs if provided (editing), otherwise use defaults from menu option
      const initialIds = initialConfiguredProductIds || menuOption.menuoption_products.map(mp => String(mp.productId));
      setSelectedProductIds(initialIds);
      setSelectedSauceIds(initialSelectedSauceIds || []);
      setQuantity(1); // Always reset quantity to 1 when dialog opens
    }
  }, [menuOption, initialConfiguredProductIds, initialSelectedSauceIds, isOpen]);


  const handleQuantityIncrease = useCallback(() => {
    if (!menuOption) return;
    const newQuantity = quantity + 1;
    notifyOnStockIssue(menuOption, newQuantity);
    setQuantity(newQuantity);
  }, [quantity, menuOption, notifyOnStockIssue]);

  const handleQuantityDecrease = () => {
    setQuantity(q => Math.max(1, q - 1));
  };

  if (!menuOption) return null;

  const originalMenuOptionProducts = allProducts.filter(p => 
      menuOption.menuoption_products.some(mp => String(mp.productId) === String(p.id))
  );

  const handleProductToggle = (productId: string) => {
    setSelectedProductIds(prev =>
      prev.includes(productId)
        ? prev.filter(id => id !== productId)
        : [...prev, productId]
    );
  };

  const handleSauceToggle = (sauceId: string) => {
    setSelectedSauceIds(prev =>
      prev.includes(sauceId)
        ? prev.filter(id => id !== sauceId)
        : [...prev, sauceId]
    );
  };

  const handleSaveChanges = () => {

    notifyOnStockIssue(menuOption, quantity);
    onSave(selectedProductIds, selectedSauceIds, quantity);
    onOpenChange(false);
  };

  const canCustomizeProducts = menuOption.isCustomizable && originalMenuOptionProducts.length > 0;
  const canSelectSauces = menuOption.hasSauces && allSauces.length > 0;

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md grid-rows-[auto,1fr,auto] max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>Añadir: {menuOption.name}</DialogTitle>
          <DialogDescription>
            Ajusta los componentes y añade las salsas que prefieras.
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="pr-4 -mx-6 px-6">
            <div className="space-y-4 py-2">
                <div className="flex items-center justify-center gap-2">
                    <Button type="button" variant="outline" size="icon" className="h-8 w-8" onClick={handleQuantityDecrease} disabled={quantity <= 1}>
                        <MinusCircle className="h-4 w-4" />
                    </Button>
                    <div key="quantity-dialog-display" className="h-8 w-16 flex items-center justify-center text-lg font-bold">
                      {quantity}
                    </div>
                    <Button type="button" variant="outline" size="icon" className="h-8 w-8" onClick={handleQuantityIncrease}>
                        <PlusCircle className="h-4 w-4" />
                    </Button>
                </div>

                <Separator />
                
                <div className="space-y-4">
                    {canCustomizeProducts && (
                        <div>
                            <h4 className="font-semibold text-foreground mb-2">Componentes</h4>
                            <div className="space-y-2">
                                {originalMenuOptionProducts.map(product => (
                                    <div key={product.id} className="flex items-center space-x-3 p-2 border rounded-md hover:bg-muted/50">
                                        <Checkbox
                                        id={`product-${product.id}`}
                                        checked={selectedProductIds.includes(String(product.id))}
                                        onCheckedChange={() => handleProductToggle(String(product.id))}
                                        />
                                        <Label htmlFor={`product-${product.id}`} className="flex-grow cursor-pointer">
                                        {product.name}
                                        </Label>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {canCustomizeProducts && canSelectSauces && <Separator />}

                    {canSelectSauces && (
                        <div>
                            <h4 className="font-semibold text-foreground mb-2">Salsas (Opcional)</h4>
                            <div className="space-y-2">
                                {allSauces.map(sauce => (
                                    <div key={sauce.id} className="flex items-center space-x-3 p-2 border rounded-md hover:bg-muted/50">
                                        <Checkbox
                                        id={`sauce-${sauce.id}`}
                                        checked={selectedSauceIds.includes(String(sauce.id))}
                                        onCheckedChange={() => handleSauceToggle(String(sauce.id))}
                                        />
                                        <Label htmlFor={`sauce-${sauce.id}`} className="flex-grow cursor-pointer">
                                            {sauce.name}
                                            <p className="text-xs text-muted-foreground font-normal">{sauce.description}</p>
                                        </Label>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                        {!canCustomizeProducts && !canSelectSauces && (
                        <p className="text-sm text-muted-foreground text-center py-4">Este producto no tiene personalizaciones disponibles.</p>
                        )}
                </div>
            </div>
        </ScrollArea>

        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline">
              Cancelar
            </Button>
          </DialogClose>
          <Button type="button" onClick={handleSaveChanges}>
            Añadir al Pedido
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
