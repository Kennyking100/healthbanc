import { CartItem, isDeliveryOption } from '@/context/CartContext';
import api from '@/utils/api';

export const useCartAPI = () => {
    // Convert API cart item to local cart item format
    const convertAPIItemToLocal = (apiItem: any): CartItem => {
        console.log('Item from api', apiItem);

        // Process charges to determine which are mandatory and optional
        const charges = apiItem.charges || [];
        const mandatoryCharges = charges.filter((charge: any) =>
            charge.name.toLowerCase().includes('compulsory') ||
            charge.name.toLowerCase().includes('mandatory')
        );
        const optionalCharges = charges.filter((charge: any) =>
            !charge.name.toLowerCase().includes('compulsory') &&
            !charge.name.toLowerCase().includes('mandatory')
        );

        // Separate delivery options from non-delivery options
        const deliveryOptions = charges.filter((charge: any) => isDeliveryOption(charge.name));
        const nonDeliveryOptions = charges.filter((charge: any) => !isDeliveryOption(charge.name));

        // Base price is the plan price without any charges
        const basePrice = apiItem.price || 0;

        // Calculate price with only non-delivery charges
        const mandatoryChargesTotal = mandatoryCharges.reduce((sum: number, charge: any) => sum + charge.amount, 0);
        const nonDeliveryOptionalCharges = nonDeliveryOptions.filter((charge: any) =>
            !mandatoryCharges.some((mc: any) => mc.id === charge.id)
        );
        const nonDeliveryOptionalTotal = nonDeliveryOptionalCharges.reduce((sum: number, charge: any) => sum + charge.amount, 0);
        const itemPrice = basePrice + mandatoryChargesTotal + nonDeliveryOptionalTotal;

        return {
            id: `${apiItem.planId}_${apiItem.subscribe ? 'sub' : 'one'}`, // Generate consistent local ID
            planId: apiItem.planId,
            name: apiItem.planName || '',
            price: itemPrice, // Base price + mandatory + non-delivery optional charges only
            basePrice: basePrice, // Base item price without any charges
            quantity: apiItem.quantity,
            image: apiItem.planImage,
            vendor: apiItem.vendorName, // You might need to adjust this based on your API
            subscribe: apiItem.subscribe,
            chargeIds: charges.map((c: any) => c.id) || [],
            // Store API-specific data
            apiId: apiItem.id,
            planName: apiItem.planName,
            planImage: apiItem.planImage,
            charges: charges,
            // Add selected options based on charges (including delivery)
            selectedOptions: charges, // All charges are selected by default
            isRenewable: apiItem.isRenewable,
            startDate: apiItem.startDate,
        };
    };

    // Convert local cart item to API format for requests
    const convertLocalItemToAPI = (item: CartItem) => {
        return {
            planId: item.planId,
            subscribe: item.autoRenew || false,
            quantity: item.quantity,
            chargeIds: item.chargeIds || [],
            startDate: item.startDate, // Add startDate to API request
            // localPrice: item.price, // Pass the local price to preserve it in API response
        };
    };

    const addItemToAPI = async (item: CartItem) => {
        const response = await api.post('/Cart/Add', convertLocalItemToAPI(item));
        console.log('add cart item.data', response.data);
        return response.data;
    };

    const removeItemFromAPI = async (apiId: number) => {
        const response = await api.delete('/Cart/Delete', {
            data: { cartItemId: apiId }
        });
        console.log('remove cart item.data', response.data);
        return response.data;
    };

    const updateItemInAPI = async (item: CartItem, quantity: number) => {
        const updateData = {
            ...convertLocalItemToAPI(item),
            quantity,
        };
        const response = await api.patch('/Cart/Update', updateData);
        console.log('update cart item.data', response.data);
        return response.data;
    };

    const clearCartInAPI = async () => {
        const response = await api.delete('/Cart/Clear');
        console.log('clear cart item.data', response.data);
        return response.data;
    };

    const getCartFromAPI = async () => {
        const response = await api.get('/Cart/Get');
        console.log('get cart item.data', response.data);
        if (response.data && response.data.data) {
            return {
                items: response.data.data.items.map(convertAPIItemToLocal),
                cartId: response.data.data.id
            };
        }
        return { items: [], cartId: null };
    };

    return {
        addItemToAPI,
        removeItemFromAPI,
        updateItemInAPI,
        clearCartInAPI,
        getCartFromAPI,
        convertAPIItemToLocal,
        convertLocalItemToAPI,
    };
};