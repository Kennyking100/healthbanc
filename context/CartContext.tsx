import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCartAPI } from '@/hooks/useCartApi';

// Helper function to check if an option is delivery-related
export const isDeliveryOption = (optionName?: string) => {
    if (!optionName) return false;
    const name = optionName.toLowerCase();
    return name.includes('delivery') || name.includes('shipping') || name.includes('transport');
};

export type CartItem = {
    id: string;
    planId: number;
    name: string;
    price: number; // Base price + non-delivery options only
    basePrice?: number; // Base item price without any options (optional for backward compatibility)
    quantity: number;
    image?: any;
    vendor: string;
    subscribe?: boolean;
    chargeIds?: number[];
    isRenewable?: boolean;
    autoRenew?: boolean;
    startDate?: string; // Optional start date for subscription plans
    selectedOptions?: Array<{
        id: number;
        name: string;
        amount: number;
    }>;
    // API-specific fields
    apiId?: number; // The ID from the API response
    planName?: string;
    planImage?: string;
    charges?: Array<{
        id: number;
        name: string;
        amount: number;
    }>;
};

type CartState = {
    items: CartItem[];
    total: number;
    id: number;
    cartId: number | null; // The ID from the API response
    currentUserId: string | null; // The currently authenticated user
    cartOwnerId: string | null;   // The user whose cart is currently displayed
    isLoading: boolean;
    isSyncing: boolean;
    lastSyncError: string | null;
    lastSync: number | null; // Timestamp of last API sync
};

type CartAction =
    | { type: 'ADD_ITEM'; payload: CartItem }
    | { type: 'REMOVE_ITEM'; payload: string }
    | { type: 'UPDATE_QUANTITY'; payload: { id: string; quantity: number } }
    | { type: 'CLEAR_CART' }
    | { type: 'LOAD_CART'; payload: CartItem[] }
    | { type: 'SET_USER'; payload: string | null }
    | { type: 'SET_CART_OWNER'; payload: string | null }
    | { type: 'SET_LOADING'; payload: boolean }
    | { type: 'SET_SYNCING'; payload: boolean }
    | { type: 'SET_SYNC_ERROR'; payload: string | null }
    | { type: 'SYNC_FROM_API'; payload: { items: CartItem[]; cartId: number | null } }
    | { type: 'SET_LAST_SYNC'; payload: number };

type CartContextType = {
    state: CartState;
    dispatch: React.Dispatch<CartAction>;
    addItemLocal: (item: CartItem) => void;
    removeItemLocal: (id: string) => void;
    updateQuantityLocal: (id: string, quantity: number) => void;
    clearCartLocal: () => void;
    setCurrentUser: (userId: string | null) => Promise<void>;
    switchUser: (userId: string | null) => Promise<void>;
    loadCartForUser: (userId: string | null) => Promise<void>;
    saveCartForUser: () => Promise<void>;
};

// ===== CONTEXT =====
const CartContext = createContext<CartContextType | undefined>(undefined);

// Storage key helper functions
const getCartStorageKey = (userId: string | null): string => {
    return userId ? `cart_${userId}` : 'cart_guest';
};

const cartReducer = (state: CartState, action: CartAction): CartState => {
    switch (action.type) {
        case 'ADD_ITEM': {
            const existingItem = state.items.find(item => item.id === action.payload.id);
            if (existingItem) {
                return {
                    ...state,
                    items: state.items.map(item =>
                        item.id === action.payload.id
                            ? { ...item, quantity: item.quantity + action.payload.quantity }
                            : item
                    ),
                    total: state.total + (action.payload.price * action.payload.quantity)
                };
            }
            return {
                ...state,
                items: [...state.items, action.payload],
                total: state.total + (action.payload.price * action.payload.quantity)
            };
        }
        case 'REMOVE_ITEM': {
            const itemToRemove = state.items.find(item => item.id === action.payload);
            return {
                ...state,
                items: state.items.filter(item => item.id !== action.payload),
                total: state.total - (itemToRemove ? itemToRemove.price * itemToRemove.quantity : 0)
            };
        }
        case 'UPDATE_QUANTITY': {
            const item = state.items.find(item => item.id === action.payload.id);
            if (!item) return state;

            const quantityDiff = action.payload.quantity - item.quantity;
            return {
                ...state,
                items: state.items.map(item =>
                    item.id === action.payload.id
                        ? { ...item, quantity: action.payload.quantity }
                        : item
                ),
                total: state.total + (item.price * quantityDiff)
            };
        }
        case 'CLEAR_CART':
            return {
                ...state,
                items: [],
                total: 0
            };
        case 'LOAD_CART': {
            const items = action.payload;
            return {
                ...state,
                items,
                total: items.reduce((sum, item) => sum + (item.price * item.quantity), 0)
            };
        }
        case 'SYNC_FROM_API': {
            const apiItems = action.payload.items || [];
            const apiCartId = action.payload.cartId;

            // Merge API items with local items, preserving local values for fields not in API
            const mergedItems = state.items.map(localItem => {
                // Find matching item in API response by planId or apiId
                const apiItem = apiItems.find(apiItem =>
                    apiItem.planId === localItem.planId ||
                    (apiItem.apiId && apiItem.apiId === localItem.apiId)
                );

                if (apiItem) {
                    // Merge API data with local data, preserving local values for fields not in API
                    return {
                        ...localItem, // Keep all local values
                        // Only update fields that come from API
                        apiId: apiItem.apiId || localItem.apiId,
                        quantity: apiItem.quantity || localItem.quantity,
                        price: apiItem.price || localItem.price,
                        basePrice: apiItem.basePrice !== undefined ? apiItem.basePrice : localItem.basePrice,
                        // Preserve local values for fields not typically returned by API
                        selectedOptions: localItem.selectedOptions,
                        startDate: localItem.startDate,
                        subscribe: localItem.subscribe,
                        autoRenew: localItem.autoRenew,
                        chargeIds: localItem.chargeIds,
                        isRenewable: localItem.isRenewable,
                    };
                }

                // If no matching API item found, keep local item as is
                return localItem;
            });

            // Add any new items from API that don't exist locally
            const newApiItems = apiItems.filter(apiItem =>
                !state.items.some(localItem =>
                    localItem.planId === apiItem.planId ||
                    (apiItem.apiId && apiItem.apiId === localItem.apiId)
                )
            );

            const allItems = [...mergedItems, ...newApiItems];

            return {
                ...state,
                items: allItems,
                cartId: apiCartId,
                total: allItems.reduce((sum, item) => sum + (item.price * item.quantity), 0)
            };
        }
        case 'SET_USER':
            return {
                ...state,
                currentUserId: action.payload
            };
        case 'SET_CART_OWNER':
            return {
                ...state,
                cartOwnerId: action.payload
            };
        case 'SET_LOADING':
            return {
                ...state,
                isLoading: action.payload
            };
        case 'SET_SYNCING':
            return {
                ...state,
                isSyncing: action.payload
            };
        case 'SET_SYNC_ERROR':
            return {
                ...state,
                lastSyncError: action.payload
            };
        case 'SET_LAST_SYNC':
            return {
                ...state,
                lastSync: action.payload
            };
        default:
            return state;
    }
};

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [state, dispatch] = useReducer(cartReducer, {
        items: [],
        total: 0,
        id: 0,
        cartId: null,
        currentUserId: null,
        cartOwnerId: null,
        isLoading: false,
        isSyncing: false,
        lastSyncError: null,
        lastSync: null,
    });

    // Load the last active user and their cart on app start
    useEffect(() => {
        const initializeCart = async () => {
            try {
                // Get the last active user from storage
                const lastUserId = await AsyncStorage.getItem('lastActiveUser');

                if (lastUserId) {
                    const parsedUserId = lastUserId === 'null' ? null : lastUserId;

                    // Set both current user and load their cart
                    dispatch({ type: 'SET_USER', payload: parsedUserId });
                    await loadCartForUser(parsedUserId);
                } else {
                    // No previous user, start with guest cart
                    await loadCartForUser(null);
                }
            } catch (error) {
                console.error('Error initializing cart:', error);
                // Fallback to guest cart
                await loadCartForUser(null);
            }
        };

        initializeCart();
    }, []);

    // Load cart for specific user
    const loadCartForUser = async (userId: string | null) => {
        try {
            dispatch({ type: 'SET_LOADING', payload: true });

            // Load from local storage
            const storageKey = getCartStorageKey(userId);
            const savedCart = await AsyncStorage.getItem(storageKey);
            if (savedCart) {
                const parsedCart = JSON.parse(savedCart);
                dispatch({
                    type: 'LOAD_CART',
                    payload: Array.isArray(parsedCart) ? parsedCart : parsedCart.items || []
                });
                if (parsedCart.cartId) {
                    dispatch({
                        type: 'SYNC_FROM_API',
                        payload: {
                            items: Array.isArray(parsedCart) ? parsedCart : parsedCart.items || [],
                            cartId: parsedCart.cartId
                        }
                    });
                }
            } else {
                dispatch({ type: 'LOAD_CART', payload: [] });
            }

            // Update cart owner
            dispatch({ type: 'SET_CART_OWNER', payload: userId });
        } catch (error) {
            console.error('Error loading cart for user:', error);
            dispatch({ type: 'LOAD_CART', payload: [] });
            dispatch({ type: 'SET_CART_OWNER', payload: userId });
        } finally {
            dispatch({ type: 'SET_LOADING', payload: false });
        }
    };

    // Save cart for the cart owner (not necessarily the current user)
    const saveCartForUser = async () => {
        try {
            const storageKey = getCartStorageKey(state.cartOwnerId);
            await AsyncStorage.setItem(storageKey, JSON.stringify({
                items: state.items,
                cartId: state.cartId
            }));
        } catch (error) {
            console.error('Error saving cart:', error);
        }
    };

    // Save cart whenever items or cartId changes
    useEffect(() => {
        if (state.cartOwnerId !== null) {
            saveCartForUser();
        }
    }, [state.items, state.cartId, state.cartOwnerId]);

    // Local state management functions
    const addItemLocal = (item: CartItem) => {
        dispatch({ type: 'ADD_ITEM', payload: item });
    };

    const removeItemLocal = (id: string) => {
        dispatch({ type: 'REMOVE_ITEM', payload: id });
    };

    const updateQuantityLocal = (id: string, quantity: number) => {
        dispatch({ type: 'UPDATE_QUANTITY', payload: { id, quantity } });
    };

    const clearCartLocal = () => {
        dispatch({ type: 'CLEAR_CART' });
    };

    // Set the currently authenticated user and persist it
    const setCurrentUser = async (userId: string | null) => {
        dispatch({ type: 'SET_USER', payload: userId });

        // Persist the current user to storage
        try {
            await AsyncStorage.setItem('lastActiveUser', userId || 'null');
        } catch (error) {
            console.error('Error persisting current user:', error);
        }

        // If we don't have a cart loaded yet, load this user's cart
        if (state.cartOwnerId === null) {
            await loadCartForUser(userId);
        }
    };

    // Switch to a different user's cart (used for login/logout)
    const switchUser = async (userId: string | null) => {
        // Save current cart if there's a cart owner
        if (state.cartOwnerId !== null) {
            await saveCartForUser();
        }

        // Set new authenticated user AND persist it
        dispatch({ type: 'SET_USER', payload: userId });
        try {
            await AsyncStorage.setItem('lastActiveUser', userId || 'null');
        } catch (error) {
            console.error('Error persisting current user:', error);
        }

        // Load cart for new user
        await loadCartForUser(userId);
    };

    return (
        <CartContext.Provider value={{
            state,
            dispatch,
            addItemLocal,
            removeItemLocal,
            updateQuantityLocal,
            clearCartLocal,
            setCurrentUser,
            switchUser,
            loadCartForUser,
            saveCartForUser
        }}>
            {children}
        </CartContext.Provider>
    );
};

export const useCart = () => {
    const context = useContext(CartContext);
    if (context === undefined) {
        throw new Error('useCart must be used within a CartProvider');
    }
    return context;
};

// ===== COMBINED CART OPERATIONS HOOK =====
export const useCartOperations = () => {
    const cart = useCart();
    const api = useCartAPI();


    // Retry utility function
    const retryOperation = async (
        operation: () => Promise<any>,
        maxRetries: number = 3,
        delay: number = 1000
    ): Promise<any> => {
        let lastError: any;

        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                return await operation();
            } catch (error) {
                lastError = error;
                console.log(`Attempt ${attempt} failed:`, error);

                if (attempt < maxRetries) {
                    console.log(`Retrying in ${delay}ms...`);
                    await new Promise(resolve => setTimeout(resolve, delay));
                    // Exponential backoff
                    delay *= 2;
                }
            }
        }

        throw lastError;
    };

    const addItem = async (item: CartItem) => {
        // Optimistically update local state first
        cart.addItemLocal(item);
        console.log('add item to API', item);

        // If user is authenticated, sync with API
        if (cart.state.currentUserId) {
            try {
                const res = await retryOperation(async () => {
                    return await api.addItemToAPI(item);
                });
                console.log('added item to API', res.data);
                await syncWithAPI();
            } catch (error) {
                console.error('Error adding item to API after retries:', error);
                // Remove item from local cart since API sync failed
                cart.removeItemLocal(item.id);

                // Show error alert to user
                Alert.alert(
                    'Network Error',
                    'Failed to add item to cart due to network issues. Please try again.',
                    [
                        { text: 'OK', style: 'default' },
                        {
                            text: 'Retry Now',
                            style: 'default',
                            onPress: () => addItem(item) // Retry the entire operation
                        }
                    ]
                );
            }
        }
    };

    const removeItem = async (id: string) => {
        const itemToRemove = cart.state.items.find(item => item.id === id);

        console.log('remove item from API', id);
        // Optimistically update local state first
        cart.removeItemLocal(id);

        // If user is authenticated and item has API ID, sync with API
        if (cart.state.currentUserId && itemToRemove?.apiId) {
            try {
                const res = await api.removeItemFromAPI(itemToRemove.apiId);
                await syncWithAPI();
                console.log('remove item from API', res);
            } catch (error) {
                console.error('Error removing item from API:', error);
                // Could implement rollback logic here if needed
            }
        }
    };

    const updateQuantity = async (id: string, quantity: number) => {
        const item = cart.state.items.find(item => item.id === id);

        // Optimistically update local state first
        cart.updateQuantityLocal(id, quantity);

        // If user is authenticated, sync with API
        if (cart.state.currentUserId && item) {
            try {
                await api.updateItemInAPI(item, quantity);
                await syncWithAPI();
            } catch (error) {
                console.error('Error updating quantity in API:', error);
                // Could implement rollback logic here if needed
            }
        }
    };

    const clearCart = async () => {
        // Optimistically update local state first
        cart.clearCartLocal();

        // If user is authenticated, sync with API
        if (cart.state.currentUserId) {
            try {
                await api.clearCartInAPI();
                await syncWithAPI();
            } catch (error) {
                console.error('Error clearing cart in API:', error);
                // Could implement rollback logic here if needed
            }
        }
    };

    const syncWithAPI = async () => {
        if (!cart.state.currentUserId) return; // Don't sync for guest users

        try {
            cart.dispatch({ type: 'SET_SYNCING', payload: true });
            cart.dispatch({ type: 'SET_SYNC_ERROR', payload: null });

            const response = await api.getCartFromAPI();
            console.log('apiItems', response);
            cart.dispatch({ type: 'SYNC_FROM_API', payload: response });
            cart.dispatch({ type: 'SET_LAST_SYNC', payload: Date.now() });
            console.log('updated synced', response);

            // Save synced data to local storage
            await cart.saveCartForUser();
        } catch (error) {
            console.error('Error syncing with API:', error);
            cart.dispatch({ type: 'SET_SYNC_ERROR', payload: error instanceof Error ? error.message : 'Sync failed' });
        } finally {
            cart.dispatch({ type: 'SET_SYNCING', payload: false });
        }
    };

    const forceRefreshFromAPI = async () => {
        if (cart.state.currentUserId) {
            await syncWithAPI();
        }
    };

    const updateCartItems = async (updatedItems: CartItem[]) => {
        // Optimistically update local state first
        cart.dispatch({ type: 'LOAD_CART', payload: updatedItems });
        console.log('updatedItems', updatedItems);
        // If user is authenticated, sync with API
        if (cart.state.currentUserId) {
            try {
                // Clear existing cart and add new items
                await api.clearCartInAPI();
                for (const item of updatedItems) {
                    await api.addItemToAPI(item);
                }
                await syncWithAPI();
            } catch (error) {
                console.error('Error updating cart items in API:', error);
                // Could implement rollback logic here if needed
            }
        }
    };

    return {
        // State
        ...cart.state,
        cartId: cart.state.cartId, // Explicitly expose cartId for better documentation
        lastSync: cart.state.lastSync, // Expose lastSync

        // Operations with API sync
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        updateCartItems,

        // User management
        setCurrentUser: cart.setCurrentUser,
        switchUser: cart.switchUser,

        // Sync operations
        syncWithAPI,
        forceRefreshFromAPI,

        // Local operations (without API sync)
        addItemLocal: cart.addItemLocal,
        removeItemLocal: cart.removeItemLocal,
        updateQuantityLocal: cart.updateQuantityLocal,
        clearCartLocal: cart.clearCartLocal,
    };
};

// Utility functions for cart management
export const CartUtils = {
    // Delete a specific user's cart
    deleteUserCart: async (userId: string | null): Promise<void> => {
        try {
            const storageKey = getCartStorageKey(userId);
            await AsyncStorage.removeItem(storageKey);
        } catch (error) {
            console.error('Error deleting user cart:', error);
        }
    },

    // Clear all carts (useful for app reset)
    clearAllCarts: async (): Promise<void> => {
        try {
            const allKeys = await AsyncStorage.getAllKeys();
            const cartKeys = allKeys.filter(key => key.startsWith('cart_'));
            await AsyncStorage.multiRemove(cartKeys);
        } catch (error) {
            console.error('Error clearing all carts:', error);
        }
    },

    // Get cart summary for a specific user without loading it
    getCartSummary: async (userId: string | null): Promise<{ itemCount: number; total: number } | null> => {
        try {
            const storageKey = getCartStorageKey(userId);
            const savedCart = await AsyncStorage.getItem(storageKey);
            if (savedCart) {
                const items: CartItem[] = JSON.parse(savedCart);
                return {
                    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
                    total: items.reduce((sum, item) => sum + (item.price * item.quantity), 0)
                };
            }
            return null;
        } catch (error) {
            console.error('Error getting cart summary:', error);
            return null;
        }
    }
};