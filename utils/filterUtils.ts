import { Plan } from '@/store/recommendationStore';

interface FilterOptions {
    priceRange: {
        min: string;
        max: string;
    };
    rating: number;
    availability: {
        inStock: boolean;
        specialOffers: boolean;
    };
}

export const filterPlans = (plans: Plan[], filters: FilterOptions): Plan[] => {
    return plans.filter(plan => {
        // Price Range Filter
        if (filters.priceRange.min && filters.priceRange.max) {
            const minPrice = parseFloat(filters.priceRange.min);
            const maxPrice = parseFloat(filters.priceRange.max);
            if (plan.price < minPrice || plan.price > maxPrice) {
                return false;
            }
        } else if (filters.priceRange.min) {
            const minPrice = parseFloat(filters.priceRange.min);
            if (plan.price < minPrice) {
                return false;
            }
        } else if (filters.priceRange.max) {
            const maxPrice = parseFloat(filters.priceRange.max);
            if (plan.price > maxPrice) {
                return false;
            }
        }

        // Special Offers Filter (using tag presence and price difference)
        if (filters.availability.specialOffers) {
            const hasDiscount = plan.originalPrice > plan.price;
            const hasTag = !!plan.tag;
            if (!hasDiscount && !hasTag) {
                return false;
            }
        }

        return true;
    });
}; 