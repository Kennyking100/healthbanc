import { useQuery } from "@tanstack/react-query";
import axios from '@/utils/api';

import { useSelector } from "react-redux";
import { useMutation } from "@tanstack/react-query";
import { useLogger } from '@/context/LogtailProvider';
// import { CardListItemType } from "./types";

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;
const initializePaymentUrl = "/Payment/Initialize";
const verifyCodeUrl = "/Payment/InitializePayment";
const paymentCallbackUrl = "/Payment/CallBack";
const expertPaymentCallbackUrl = "/Expert/PaystackCallback";
const expertPayWithWalletUrl = "/Expert/PayWithWallet";


const addCardUrl = "/Card/Add";
const deleteCardUrl = "/Card/Delete";
const updateCardUrl = "/Card/UpdateDefault";
const resendOtpUrl = "/Payment/ResendOTP";
const getChargesUrl = "/Payment/GetCharges";
const upgradeBvnUrl = "/Wallet/UpgradeBvn";

//Mutation function
const initializePaymentfn = async (payload: any, token: any) => {


    try {
        const response = await axios({
            method: "POST",
            url: initializePaymentUrl,
            data: payload,
        });

        return response;
    } catch (error) {
        throw error;
    }
};

const verifyCodefn = async (payload: any) => {
    try {
        const response = await axios({
            method: "POST",
            url: verifyCodeUrl,
            data: payload,
        });
        // console.log('response verify code', response.data);
        return response.data;
    } catch (error) {
        throw error;
    }
};

export const useVerifyCodeHook = () => {
    const { log } = useLogger();
    return useMutation({
        mutationFn: async (payload: any) => {
            log('Verifying code', 'info', { payload });
            const response = await verifyCodefn(payload);
            // console.log('response verify code', response);
            return response;
        },
        onError: (error: any) => {
            // console.log('error', error);
            const errorMessage = error.response?.data?.message || 'Verify Code failed.';
            log('Verify Code Error:', 'error', { errorMessage });
        }
    });
};

export const useInitializePaymentHook = () => {
    const { log } = useLogger();

    return useMutation({
        mutationFn: async (payload: any) => {
            log('Initializing payment', 'info', { payload });

            const requestPayload = {
                ...payload,
                isMobile: true
            };

            const response = await axios.post(initializePaymentUrl, requestPayload);
            log('Payment initialized successfully', 'info', { response: response.data });
            return response;
        },
        onError: (error: any) => {
            const errorMessage = error.response?.data?.message || 'Payment Initialization failed.';
            log('Payment initialization error', 'error', {
                error: errorMessage,
                details: error
            });
        }
    });
};

// In your hook file
const payWithWalletFn = async (
    payload: { reference: string },
    token: string
) => {
    const headers = {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
    };

    try {
        const response = await axios({
            method: "POST",
            url: `${baseUrl}/Wallet/PayWithWallet`,
            data: payload,
            headers,
        });

        return response;
    } catch (error) {
        throw error;
    }
};
export const usePayWithWalletHook = () => {
    const { log } = useLogger();

    return useMutation({
        mutationFn: async (payload: { reference: string }) => {
            log('Processing wallet payment', 'info', { reference: payload.reference });
            const response = await axios.post(`/Wallet/PayWithWallet`, payload);
            log('Wallet payment processed successfully', 'info', { response: response.data });
            return response;
        },
        onError: (error: any) => {
            const errorMessage = error.response?.data?.message || 'Wallet Payment failed.';
            log('Wallet payment error', 'error', {
                error: errorMessage,
                details: error
            });
        }
    });
};
export const useExpertPayWithWalletHook = () => {
    const { log } = useLogger();

    return useMutation({
        mutationFn: async (payload: { reference: string }) => {
            log('Processing expert wallet payment', 'info', { reference: payload.reference });
            const response = await axios.post(expertPayWithWalletUrl, payload);
            log('Expert wallet payment processed successfully', 'info', { response: response.data });
            return response;
        },
        onError: (error: any) => {
            const errorMessage = error.response?.data?.message || 'Expert Wallet Payment failed.';
            log('Expert wallet payment error', 'error', {
                error: errorMessage,
                details: error
            });
        }
    });
};
const paymentCallbackfn = async (payload: any, token: any) => {
    const headers = {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
    };

    try {
        const response = await axios({
            method: "PATCH",
            url: paymentCallbackUrl,
            data: payload,
            headers,
        });

        return response;
    } catch (error) {
        throw error;
    }
};


export const usePaymentCallbackHook = () => {
    const { log } = useLogger();

    return useMutation({
        mutationFn: async (payload: any) => {
            log('Processing payment callback', 'info', { payload });
            const response = await axios.patch(paymentCallbackUrl, payload);
            log('Payment callback processed successfully', 'info', { response: response.data });
            return response;
        },
        onError: (error: any) => {
            const errorMessage = error.response?.data?.message || 'Payment Callback failed.';
            log('Payment callback error', 'error', {
                error: errorMessage,
                details: error
            });
        }
    });
};
export const useExpertPaymentCallbackHook = () => {
    const { log } = useLogger();

    return useMutation({
        mutationFn: async (payload: any) => {
            log('Processing payment callback', 'info', { payload });
            const response = await axios.post(expertPaymentCallbackUrl, payload);
            log('Payment callback processed successfully', 'info', { response: response.data });
            return response;
        },
        onError: (error: any) => {
            const errorMessage = error.response?.data?.message || 'Payment Callback failed.';
            log('Payment callback error', 'error', {
                error: errorMessage,
                details: error
            });
        }
    });
};
const addCardfn = async (payload: any, token: any) => {
    const headers = {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
    };

    try {
        const response = await axios({
            method: "PATCH",
            url: addCardUrl,
            data: payload,
            headers,
        });

        return response;
    } catch (error) {
        throw error;
    }
};

export const useAddCardHook = () => {
    const { log } = useLogger();

    return useMutation({
        mutationFn: async (data: { reference: number }) => {
            log('Adding card', 'info', { reference: data.reference });
            // console.log('addCardUrl', data);
            const response = await axios.post(addCardUrl, data);
            log('Card added successfully', 'info', { response: response.data });
            return response;
        },
        onError: (error: any) => {
            const errorMessage = error.response?.data?.message || 'Add Card failed.';
            log('Add card error', 'error', {
                error: errorMessage,
                details: error
            });
        }
    });
};
export const useGetCard = (key: any) => {
    const getCard = (): Promise<{ data: any }> => {
        return axios.get(`/Card/List`);
    };

    const { data, isLoading, error, refetch, isFetching } = useQuery({
        queryKey: [key],
        queryFn: getCard,
        staleTime: 10 * 60 * 1000, // 10 minutes - cards don't change frequently
        gcTime: 30 * 60 * 1000, // 30 minutes garbage collection
    });

    return {
        data,
        isLoading,
        error,
        refetch,
        isFetching,
    };
};


const deleteCardfn = async (payload: any, token: any) => {
    const headers = {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
    };

    try {
        const response = await axios({
            method: "DELETE",
            url: deleteCardUrl,
            data: payload,
            headers,
        });

        return response;
    } catch (error) {
        throw error;
    }
};


export const useDeleteCardHook = () => {
    return useMutation({
        mutationFn: async (payload: any) =>
            axios.delete(deleteCardUrl, { data: payload }),
        onError: (error: any) => {
            const errorMessage = error.response?.data?.message || 'Delete Card  failed.';
            console.error('Delete Card Error:', errorMessage);
        }
    });
};
const updateCardfn = async (payload: any, token: any) => {
    const headers = {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
    };

    try {
        const response = await axios({
            method: "PATCH",
            url: updateCardUrl,
            data: payload,
            headers,
        });

        return response;
    } catch (error) {
        throw error;
    }
};
export const useUpdateCardHook = () => {
    const { log } = useLogger();

    return useMutation({
        mutationFn: async (payload: any) => {
            log('Updating card', 'info', { payload });
            const response = await axios.patch(updateCardUrl, payload);
            log('Card updated successfully', 'info', { response: response.data });
            return response;
        },
        onError: (error: any) => {
            const errorMessage = error.response?.data?.message || 'Update Card failed.';
            log('Update card error', 'error', {
                error: errorMessage,
                details: error
            });
        }
    });
};

interface GetChargesRequest {
    type: number;
    transactionId: number;
    expertTransactionId: number;
}

interface GetChargesResponse {
    data: {
        charge: number;
    };
    code: string;
    description: string;
}

export const useGetChargesHook = () => {
    const { log } = useLogger();

    return useMutation<GetChargesResponse, any, GetChargesRequest>({
        mutationFn: async (payload: GetChargesRequest) => {
            log('Fetching charges', 'info', { payload });
            console.log('payload get charges', payload);
            const response = await axios.post(getChargesUrl, payload);
            console.log('response get charges', response.data);
            return response.data as GetChargesResponse;
        },
        onError: (error: any) => {
            const errorMessage = error.response?.data?.message || 'Get Charges failed.';
            console.log('error get charges', error);
            log('Get Charges Error:', 'error', { errorMessage });
        }
    });
};

const resendOtpFn = async (payload: { transactionId: number }) => {
    try {
        const response = await axios.post(resendOtpUrl, payload);
        return response.data;
    } catch (error) {
        throw error;
    }
};

export const useResendOtpHook = () => {
    const { log } = useLogger();
    return useMutation({
        mutationFn: async (payload: { transactionId: number }) => {
            log('Resending OTP', 'info', { payload });
            const response = await resendOtpFn(payload);
            log('OTP resent successfully', 'info', { response });
            return response;
        },
        onError: (error: any) => {
            const errorMessage = error.response?.data?.message || 'Resend OTP failed.';
            log('Resend OTP Error:', 'error', { errorMessage });
            throw error;
        }
    });
};

// Upgrade BVN
interface UpgradeBvnRequest {
    bvn: string;
}

interface UpgradeBvnResponse {
    code: string;
    description: string;
}

export const useUpgradeBvnHook = () => {
    const { log } = useLogger();
    return useMutation<UpgradeBvnResponse, any, UpgradeBvnRequest>({
        mutationFn: async (payload: UpgradeBvnRequest) => {
            log('Upgrading BVN', 'info', { payload: { bvn: '***' } });
            const response = await axios.post(upgradeBvnUrl, payload);
            return response.data as UpgradeBvnResponse;
        },
        onError: (error: any) => {
            const errorMessage = error.response?.data?.description || error?.message || 'BVN upgrade failed.';
            log('BVN upgrade error', 'error', { errorMessage, details: error });
        }
    });
};

