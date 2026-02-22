import { useQuery } from '@tanstack/react-query';
import axios from '@/utils/api';

export interface ServiceSubCategory {
    id: number;
    name: string;
    serviceId: number;
}

export interface ServiceCategory {
    id: number;
    name: string;
    tag: string | null;
    imageUrl: string | null;
    serviceDetailURL: string | null;
    backgroundColor: string | null;
    activeColor: string | null;
    subCategories: ServiceSubCategory[];
}

export interface ServiceListResponse {
    data: ServiceCategory[];
    pageNumber: number;
    pageSize: number;
    pageCount: number;
    recordCount: number;
    code: string;
    description: string;
}

export interface ServiceListParams {
    pageNumber?: number;
    pageSize?: number;
    search?: string;
}

const fetchServiceList = async (params?: ServiceListParams): Promise<ServiceListResponse> => {
    const response = await axios.get('/Service/List', {
        params: {
            pageNumber: params?.pageNumber ?? 1,
            pageSize: params?.pageSize ?? 20,
            search: params?.search ?? undefined,
        },
    });
    return response.data as ServiceListResponse;
};

export const useServiceList = (params?: ServiceListParams) => {
    return useQuery({
        queryKey: ['service-list', params?.pageNumber ?? 1, params?.pageSize ?? 20, params?.search ?? ''],
        queryFn: () => fetchServiceList(params),
        staleTime: 5 * 60 * 10, // 5 minutes
    });
};
