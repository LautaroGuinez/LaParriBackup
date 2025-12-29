

'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import type { Category, Product, MenuOption, Sauce, CompanySettings } from '@/lib/types';
import { getCategories } from '@/lib/category-service';
import { getProducts } from '@/lib/product-service';
import { getMenuOptions } from '@/lib/menu-option-service';
import { getSauces } from '@/lib/sauce-service';
import { getCompanySettings } from '@/lib/settings-service';

export type DataType = 'categories' | 'products' | 'menuOptions' | 'sauces' | 'settings';

interface AppDataContextType {
  categories: Category[];
  products: Product[];
  menuOptions: MenuOption[];
  sauces: Sauce[];
  settings: CompanySettings | null;
  isLoading: boolean;
  refetchData: (typeOrTypes: DataType | DataType[]) => Promise<void>;
}

const AppDataContext = createContext<AppDataContextType | undefined>(undefined);

export function useAppData() {
  const context = useContext(AppDataContext);
  if (context === undefined) {
    throw new Error('useAppData must be used within an AppDataProvider');
  }
  return context;
}

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [menuOptions, setMenuOptions] = useState<MenuOption[]>([]);
  const [sauces, setSauces] = useState<Sauce[]>([]);
  const [settings, setSettings] = useState<CompanySettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchCategories = useCallback(async () => {
    const data = await getCategories();
    setCategories(data);
  }, []);

  const fetchProducts = useCallback(async () => {
    const result = await getProducts();
    setProducts(result.data || []);
  }, []);

  const fetchMenuOptions = useCallback(async () => {
    const result = await getMenuOptions();
    if (result.success && result.data) {
        setMenuOptions(result.data);
    } else {
        console.error("Failed to fetch menu options from context:", result.message);
        setMenuOptions([]);
    }
  }, []);
  
  const fetchSauces = useCallback(async () => {
    const result = await getSauces();
    setSauces(result.data || []);
  }, []);

  const fetchSettings = useCallback(async () => {
    const data = await getCompanySettings();
    setSettings(data);
  }, []);

  const fetchInitialData = useCallback(async () => {
    setIsLoading(true);
    await Promise.all([
      fetchCategories(),
      fetchProducts(),
      fetchMenuOptions(),
      fetchSauces(),
      fetchSettings(),
    ]);
    setIsLoading(false);
  }, [fetchCategories, fetchProducts, fetchMenuOptions, fetchSauces, fetchSettings]);

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  const refetchData = useCallback(async (typeOrTypes: DataType | DataType[]) => {
    const types = Array.isArray(typeOrTypes) ? typeOrTypes : [typeOrTypes];
    const promises = [];

    if (types.includes('categories')) promises.push(fetchCategories());
    if (types.includes('products')) promises.push(fetchProducts());
    if (types.includes('menuOptions')) promises.push(fetchMenuOptions());
    if (types.includes('sauces')) promises.push(fetchSauces());
    if (types.includes('settings')) promises.push(fetchSettings());
    
    await Promise.all(promises);
  }, [fetchCategories, fetchProducts, fetchMenuOptions, fetchSauces, fetchSettings]);

  const value = {
    categories,
    products,
    menuOptions,
    sauces,
    settings,
    isLoading,
    refetchData,
  };

  return (
    <AppDataContext.Provider value={value}>
      {children}
    </AppDataContext.Provider>
  );
}
