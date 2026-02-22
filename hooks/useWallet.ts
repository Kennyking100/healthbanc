import { useQuery } from '@tanstack/react-query';
import axios from '@/utils/api';
import { useLogger } from '@/context/LogtailProvider';
export type WalletBalance = {
    id: number;
    userId: number;
    phone: string;
    bankName: string;
    accountTier: string;
    pin: string;
    balance: number;
    accountNumber: string;
    currency: string;
    isLocked?: boolean;
};

export type WalletTransaction = {
    id: string;
    type: 'credit' | 'debit';
    amount: number;
    description: string;
    category: string;
    date: string;
    time: string;
    status: string;
};

export const useWalletBalance = () => {
    const { log } = useLogger();
    return useQuery({
        queryKey: ['wallet-balance'],
        queryFn: async (): Promise<WalletBalance> => {
            try {
                const response = await axios.get('/Wallet/Get');
                log('Wallet balance', 'info', {
                    response: response.data
                });
                return response.data.data;
            } catch (error: unknown) {
                const err: any = error;
                log('Wallet balance fetch failed', 'error', {
                    url: '/Wallet/Get',
                    status: err?.status || err?.response?.status,
                    data: err?.data || err?.response?.data,
                    message: err?.message || String(err),
                });
                throw error;
            }
        },
        staleTime: 2 * 60 * 100, // 2 minutes - wallet balance changes frequently
        gcTime: 5 * 60 * 1000, // 5 minutes garbage collection
    });
};

export const useWalletHistory = () => {
    const { log } = useLogger();
    return useQuery({
        queryKey: ['wallet-history'],
        queryFn: async (): Promise<WalletTransaction[]> => {
            try {
                const response = await axios.get('/Wallet/WalletHistory');
                console.log('wallet', response)
                log('Wallet history', 'info', {
                    response: response.data
                });
                return response.data.data;
            } catch (error: unknown) {
                const err: any = error;
                log('Wallet history fetch failed', 'error', {
                    url: '/Wallet/WalletHistory',
                    status: err?.status || err?.response?.status,
                    data: err?.data || err?.response?.data,
                    message: err?.message || String(err),
                });
                throw error;
            }
        },
        staleTime: 5 * 60 * 100, // 5 minutes - history doesn't change as frequently
        gcTime: 10 * 60 * 1000, // 10 minutes garbage collection
    });
}; 