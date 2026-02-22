import React, { useState } from 'react';
import {
    Modal,
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    TextInput,
    Pressable,
    Keyboard,
    KeyboardAvoidingView,
    Platform,
    ScrollView
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface FilterModalProps {
    visible: boolean;
    onClose: () => void;
    onApplyFilters: (filters: FilterOptions) => void;
}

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

const FilterModal: React.FC<FilterModalProps> = ({ visible, onClose, onApplyFilters }) => {
    const [filters, setFilters] = useState<FilterOptions>({
        priceRange: { min: '', max: '' },
        rating: 0,
        availability: {
            inStock: false,
            specialOffers: false
        }
    });

    const handleApplyFilters = () => {
        onApplyFilters(filters);
        onClose();
    };

    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent={true}
            onRequestClose={onClose}
        >
            <View style={styles.modalContainer}>
                {/* Backdrop */}
                <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
                <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={Platform.OS === 'ios' ? 20 : 0}>
                    <View style={styles.modalContent}>
                        <ScrollView
                            keyboardShouldPersistTaps="handled"
                            contentContainerStyle={styles.modalScrollContent}
                            showsVerticalScrollIndicator={false}
                        >
                            <View style={styles.header}>
                                <Text style={styles.title}>Filter</Text>
                                <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                                    <Ionicons name="close" size={24} color="#000" />
                                </TouchableOpacity>
                            </View>

                            {/* Price Range */}
                            <Text style={styles.sectionTitle}>Price Range</Text>
                            <View style={styles.priceInputContainer}>
                                <TextInput
                                    style={styles.priceInput}
                                    placeholder="Min"
                                    keyboardType="numeric"
                                    value={filters.priceRange.min}
                                    onChangeText={(value) => setFilters(prev => ({
                                        ...prev,
                                        priceRange: { ...prev.priceRange, min: value }
                                    }))}
                                    returnKeyType="done"
                                    onSubmitEditing={() => Keyboard.dismiss()}
                                    blurOnSubmit={true}
                                />
                                <Text style={styles.priceSeparator}>-</Text>
                                <TextInput
                                    style={styles.priceInput}
                                    placeholder="Max"
                                    keyboardType="numeric"
                                    value={filters.priceRange.max}
                                    onChangeText={(value) => setFilters(prev => ({
                                        ...prev,
                                        priceRange: { ...prev.priceRange, max: value }
                                    }))}
                                    returnKeyType="done"
                                    onSubmitEditing={() => Keyboard.dismiss()}
                                    blurOnSubmit={true}
                                />
                            </View>

                            {/* Rating */}
                            {/* <Text style={styles.sectionTitle}>Rating</Text>
                    {[5, 4, 3, 2, 1].map((star) => (
                        <TouchableOpacity
                            key={star}
                            style={styles.ratingOption}
                            onPress={() => setFilters(prev => ({ ...prev, rating: star }))}
                        >
                            <View style={[
                                styles.checkbox,
                                filters.rating === star && styles.checkboxChecked
                            ]} />
                            <Text style={styles.ratingText}>{star} Stars & Above</Text>
                        </TouchableOpacity>
                    ))} */}

                            {/* Availability */}
                            {/* <Text style={styles.sectionTitle}>Availability</Text>
                    <TouchableOpacity
                        style={styles.availabilityOption}
                        onPress={() => setFilters(prev => ({
                            ...prev,
                            availability: { ...prev.availability, inStock: !prev.availability.inStock }
                        }))}
                    >
                        <View style={[
                            styles.checkbox,
                            filters.availability.inStock && styles.checkboxChecked
                        ]} />
                        <Text style={styles.availabilityText}>In Stock</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={styles.availabilityOption}
                        onPress={() => setFilters(prev => ({
                            ...prev,
                            availability: { ...prev.availability, specialOffers: !prev.availability.specialOffers }
                        }))}
                    >
                        <View style={[
                            styles.checkbox,
                            filters.availability.specialOffers && styles.checkboxChecked
                        ]} />
                        <Text style={styles.availabilityText}>Special Offers</Text>
                    </TouchableOpacity> */}

                            {/* Apply Button */}
                            <TouchableOpacity
                                style={styles.applyButton}
                                onPress={handleApplyFilters}
                            >
                                <Text style={styles.applyButtonText}>Apply Filters</Text>
                            </TouchableOpacity>
                        </ScrollView>
                    </View>
                </KeyboardAvoidingView>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    modalContainer: {
        flex: 1,
        justifyContent: 'flex-end',
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    modalContent: {
        backgroundColor: 'white',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        padding: 20,
        maxHeight: '100%',
    },
    modalScrollContent: {
        flexGrow: 1,
        paddingBottom: 20,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    title: {
        fontSize: 24,
        fontWeight: '600',
    },
    closeButton: {
        padding: 5,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '600',
        marginTop: 20,
        marginBottom: 10,
    },
    priceInputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
    },
    priceInput: {
        flex: 1,
        borderWidth: 1,
        borderColor: '#E0E0E0',
        borderRadius: 8,
        padding: 10,
        fontSize: 16,
    },
    priceSeparator: {
        marginHorizontal: 10,
        fontSize: 20,
    },
    ratingOption: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 8,
    },
    checkbox: {
        width: 20,
        height: 20,
        borderWidth: 1,
        borderColor: '#888',
        borderRadius: 4,
        marginRight: 10,
    },
    checkboxChecked: {
        backgroundColor: '#000',
        borderColor: '#000',
    },
    ratingText: {
        fontSize: 16,
    },
    availabilityOption: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 8,
    },
    availabilityText: {
        fontSize: 16,
    },
    applyButton: {
        backgroundColor: '#000',
        borderRadius: 25,
        padding: 15,
        alignItems: 'center',
        marginTop: 30,
    },
    applyButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: '600',
    },
});

export default FilterModal; 