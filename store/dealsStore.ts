import { create } from 'zustand';
import { Deal } from '@/hooks/useDeals';

interface DealsState {
    deals: Deal[];
    isLoading: boolean;
    error: string | null;
    setDeals: (deals: Deal[]) => void;
    setLoading: (isLoading: boolean) => void;
    setError: (error: string | null) => void;
    clearError: () => void;
}

export const useDealsStore = create<DealsState>((set) => ({
    deals: [],
    isLoading: false,
    error: null,
    setDeals: (deals) => set({ deals }),
    setLoading: (isLoading) => set({ isLoading }),
    setError: (error) => set({ error }),
    clearError: () => set({ error: null }),
})); 