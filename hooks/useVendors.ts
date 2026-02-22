import { useQuery } from '@tanstack/react-query';
import axios from '@/utils/api';

export interface VendorLocationDTO {
    id: number;
    name: string;
}

export interface VendorChargeDTO {
    additionalChargeName: string;
    additionalChargeAmount: number;
    isMandatory: boolean;
}

export interface VendorDTO {
    id: number;
    vendorName: string;
    category: string | null;
    dateOnboarded: string | null;
    noOfProducts: number;
    noOfSales: number;
    status: string;
    state: string | null;
    categoryId: number | null;
    description: string | null;
    subCategoryId: number | null;
    subCategoryName: string | null;
    vendorImageURL: string | null;
    vendorLocations: VendorLocationDTO[];
    chargeDTOs: VendorChargeDTO[];
    contactName: string | null;
    contactEmail: string | null;
    contactPhone: string | null;
    businessAddress: string | null;
    logoBackgroundColor: string | null;
    templateId: string | null;
    superUserId: number | null;
    superUserName: string | null;
}

export interface AllVendorsData {
    totalVendors: number;
    totalActiveVendors: number;
    totalInactiveVendors: number;
    vendors: VendorDTO[];
}

export interface AllVendorsResponse {
    data: AllVendorsData;
    pageNumber: number;
    pageSize: number;
    pageCount: number;
    recordCount: number;
    code: string;
    description: string;
}

export interface AllVendorsParams {
    Category?: string; // query param
    SubCategory?: string; // query param
    pageNumber?: number;
    pageSize?: number;
    search?: string;
}

const fetchAllVendors = async (params?: AllVendorsParams): Promise<AllVendorsResponse> => {
    const response = await axios.get('/Vendor/AllVendors', {
        params: {
            Category: params?.Category ?? undefined,
            search: params?.search ?? undefined,
        },
    });
    return response.data as AllVendorsResponse;
};

export const useAllVendors = (params?: AllVendorsParams) => {
    return useQuery({
        queryKey: [
            'vendors-all',
            params?.Category ?? '',
            params?.SubCategory ?? '',
            params?.pageNumber ?? 1,
            params?.pageSize ?? 20,
            params?.search ?? ''
        ],
        queryFn: () => fetchAllVendors(params),
        // staleTime: 5 * 60 * 10,
    });
};
