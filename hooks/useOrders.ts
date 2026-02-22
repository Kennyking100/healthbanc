import { useQuery } from '@tanstack/react-query';
import api from '@/utils/api';

export type Transaction = {
    userId: number;
    email: string;
    firstName: string;
    lastName: string;
    phoneNumber: string;
    amount: number;
    createdAt: string;
    purchaseId: string;
    status: string;
    isSuccessful: boolean;
    vendor: string;
    plan: string;
    planId: number;
    paymentReference: string;
    paymentType: string;
};

export interface TransactionsResponse {
    totalNumberOfOfflineTransactions: number;
    totalNumberOfOnlineTransactions: number;
    totalNumberOfSuccesfulTransactions: number;
    totalNumberOfTransactions: number;
    transactions: Transaction[];
}

export const useAllTransactions = () => {
    return useQuery({
        queryKey: ['all-transactions'],
        queryFn: async (): Promise<TransactionsResponse> => {
            const response = await api.get('/Order/List');
            return response.data.data;
        },
    });
}; 