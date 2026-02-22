import React, { useRef, useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, SafeAreaView, ActivityIndicator, Dimensions, Modal } from 'react-native';
import { useTheme } from '@/context/ThemeContext';
import { Feather } from '@expo/vector-icons';
import { useAddCardHook, useDeleteCardHook, useGetCard, useUpdateCardHook } from '@/hooks/usePayment';
import { useUserDataStore } from '@/store/userDataStore';
import { Button } from '@/components/Button';
import Header from '@/components/ui/header';
// import { router } from 'expo-router';
import Paystack, { usePaystack } from 'react-native-paystack-webview';
import { PaystackModal } from '@/components/PaystackModal';
import { showToast } from '@/utils/toast';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import Loader from '@/components/Loader';

interface Card {
    id: string;
    cardType: string;
    lastFourDigit: string;
    expMonth: string;
    expYear: string;
    isDefaultCard: boolean;
}
const { width } = Dimensions.get('window');

export default function ManageCardsScreen() {
    const { theme } = useTheme();
    const colors = theme.colors;
    const profile = useUserDataStore(state => state.profile);
    const AddCardMutate = useAddCardHook();
    const DeleteCardMutate = useDeleteCardHook();
    const UpdateCardMutate = useUpdateCardHook();

    const [showPaystack, setShowPaystack] = useState(false);
    const [showVerificationInfo, setShowVerificationInfo] = useState(false);
    const [reference, setReference] = useState(0);
    const [openPayment, setOpenPayment] = useState(false);
    const [cardData, setCardData] = useState<Card[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [deletingCardId, setDeletingCardId] = useState<string | null>(null);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
    const [activeIndex, setActiveIndex] = useState(0);
    const scrollViewRef = useRef<ScrollView>(null);

    const handleSuccess = (res: any) => {
        console.log('Payment success:', res);
        addCard(res.reference);
        setShowPaystack(false);
    };

    const handleCancel = () => {
        console.log('Payment cancelled');
        setShowPaystack(false);
    };

    const { data, refetch: refetchGetCards } = useGetCard("getcards");

    useEffect(() => {
        if (data?.data?.data) {
            setCardData(data?.data?.data);
        }
    }, [data?.data?.data]);

    // console.log('Card Data', data.data);

    const addCard = async (reference: number) => {
        setIsLoading(true);
        try {
            const response = await AddCardMutate.mutateAsync({ reference: reference });
            console.log('Add card response', response);
            if (response?.data?.code === "00") {
                refetchGetCards();
                showToast.success('Card added successfully');
            } else {
                showToast.error(response?.data?.message);
            }
        } catch (error) {
            console.error('Add card error:', error);
            showToast.error('Failed to add card');
        } finally {
            setIsLoading(false);
        }
    };
    const deleteCard = async (id: string) => {
        setDeletingCardId(id);
        try {
            const response = await DeleteCardMutate.mutateAsync({ id });
            if (response?.data?.code === "00") {
                refetchGetCards();
                showToast.success('Card deleted successfully');
            }
            else {
                showToast.error(response?.data?.message);
            }
        } catch (error) {
            console.error('Delete card error:', error);
            showToast.error('Failed to delete card');
        } finally {
            setDeletingCardId(null);
        }
    };
    useEffect(() => {
        if (showPaystack) {
            const txnRef = Date.now() + Math.floor(Math.random() * 1000000);
            setReference(txnRef);
        }
    }, [showPaystack]);
    const { popup } = usePaystack();

    // Render a single card
    const renderCard = (card: Card, index: number) => (
        <LinearGradient
            key={card.id}
            colors={index % 2 === 0 ? ['#00A3FF', '#0066CC'] : ['#FFB800', '#FF8A00']}
            style={styles.carouselCard}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
        >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}> <Text style={styles.cardLabel}>Debit card</Text>
                <View> {card?.isDefaultCard && (
                    <View style={[styles.defaultBadge, { backgroundColor: colors.primary }]}>
                        <Text style={[styles.defaultText, { color: colors.staticWhite }]}>Default</Text>
                    </View>
                )}
                </View>
            </View>
            <View style={styles.cardContent}>
                <View style={styles.cardInfo}>
                    <Text style={styles.cardHolder}>{card.cardHolder || 'John Doe'}</Text>
                    <Text style={styles.cardNumber}>****** {card.lastFourDigit}</Text>
                </View>
                <View style={styles.cardBrand}>
                    <Text style={styles.expiryDate}>{card.expMonth}/{card.expYear}</Text>
                    <View style={styles.visaLogo}>
                        <Text style={styles.visaText}>{card.cardType}</Text>
                    </View>
                </View>
            </View>
        </LinearGradient>
    );

    // Handle horizontal scroll to update active index
    const handleScroll = (event: any) => {
        const x = event.nativeEvent.contentOffset.x;
        const newIndex = Math.round(x / (width * 0.88));
        setActiveIndex(newIndex);
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.white }]}>
            <Header title="My payment Methods" />
            <View style={styles.sectionHeaderRow}>
                <Text style={[styles.sectionTitleBig, { color: colors.text }]}>My Cards</Text>
                <Text style={[styles.cardCountBig, { color: colors.text }]}>{cardData.length} cards added</Text>
            </View>
            <View style={{ flex: 1, backgroundColor: colors.background }}>
                <ScrollView
                    ref={scrollViewRef}
                    horizontal
                    pagingEnabled
                    showsHorizontalScrollIndicator={false}
                    onScroll={handleScroll}
                    scrollEventThrottle={16}
                    contentContainerStyle={styles.carouselContent}
                    style={styles.carouselContainer}
                >
                    {cardData.map((card, idx) => renderCard(card, idx))}
                </ScrollView>
                <View style={styles.paginationContainer}>
                    {cardData.map((_, i) => (
                        <View
                            key={i}
                            style={[styles.paginationDot, activeIndex === i && styles.paginationDotActive]}
                        />
                    ))}
                </View>
                {cardData.length > 0 && <View style={styles.cardSettingsSection}>
                    <Text style={[styles.cardSettingsTitleBig, { color: colors.text }]}>Card Settings</Text>
                    <TouchableOpacity
                        style={styles.deleteCardButtonBig}
                        onPress={() => setShowDeleteConfirm(cardData[activeIndex]?.id)}
                        disabled={!!deletingCardId}
                    >
                        <Feather name="credit-card" size={32} color="#FF5A5F" style={{ marginRight: 16 }} />
                        <Text style={styles.deleteCardTextBig}>Delete Card</Text>
                    </TouchableOpacity>
                </View>}
                {showDeleteConfirm && (
                    <View style={styles.confirmModalOverlay}>
                        <View style={styles.confirmModalBox}>
                            <Text style={styles.confirmModalText}>Are you sure you want to delete this card?</Text>
                            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 16, marginTop: 24 }}>
                                <TouchableOpacity onPress={() => setShowDeleteConfirm(null)}>
                                    <Text style={{ color: '#181818' }}>Cancel</Text>
                                </TouchableOpacity>
                                <TouchableOpacity onPress={() => { setShowDeleteConfirm(null); deleteCard(showDeleteConfirm); }}>
                                    <Text style={{ color: '#FF5A5F', fontWeight: 'bold' }}>Delete</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>
                )}
                <TouchableOpacity
                    style={[styles.addCardButtonBig, { marginHorizontal: 20, backgroundColor: colors.primary }]}
                    onPress={() => setShowVerificationInfo(true)}
                    disabled={isLoading}
                >
                    <Feather name="plus" size={24} color="#fff" style={{ marginRight: 12 }} />
                    <Text style={styles.addCardTextBig}>Add new card</Text>
                </TouchableOpacity>

                {/* Verification Info Modal */}
                <Modal
                    transparent
                    visible={showVerificationInfo}
                    animationType="fade"
                    onRequestClose={() => setShowVerificationInfo(false)}
                >
                    <View style={styles.overlay}>
                        <View style={[styles.infoModal, { backgroundColor: colors.surface }]}>
                            <Text style={[styles.infoTitle, { color: colors.text }]}>Attention</Text>
                            <Text style={[styles.infoText, { color: colors.textSecondary }]}>
                                To securely add your card, you'll be redirected to Paystack to make a ₦20
                                verification payment. This confirms your card is valid and safe to use.
                            </Text>
                            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 16, gap: 12 }}>
                                <TouchableOpacity onPress={() => setShowVerificationInfo(false)} style={[styles.infoBtn, { backgroundColor: '#E5E7EB' }]}>
                                    <Text style={[styles.infoBtnText, { color: '#111827' }]}>Cancel</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    onPress={() => { setShowVerificationInfo(false); setShowPaystack(true); }}
                                    style={[styles.infoBtn, { backgroundColor: colors.primary }]}
                                >
                                    <Text style={[styles.infoBtnText, { color: colors.staticWhite }]}>Proceed</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>
                </Modal>
                {showPaystack && (
                    <PaystackModal
                        visible={showPaystack}
                        publicKey={process.env.EXPO_PUBLIC_PAYSTACKKEY || ''}
                        email={profile?.email || ''}
                        amount={20 * 100}
                        reference={reference}
                        onSuccess={handleSuccess}
                        onCancel={handleCancel}
                    />
                )}
                <Loader isVisible={isLoading || !!deletingCardId} message="Processing..." />
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
    backButton: {
        padding: 8,
        marginRight: 8,
    },
    headerTitle: {
        fontSize: 20,
        fontFamily: 'Poppins-SemiBold',
    },
    content: {
        flex: 1,
        padding: 20,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginVertical: 16,
    },
    sectionTitle: {
        fontSize: 24,
        fontFamily: 'Poppins-SemiBold',
    },
    cardCount: {
        fontSize: 16,
        fontFamily: 'Poppins-Regular',
    },
    cardsList: {
        gap: 16,
    },
    cardItem: {
        padding: 20,
        borderRadius: 16,
        marginBottom: 16,
    },
    cardLabel: {
        color: '#FFFFFF',
        fontSize: 14,
        fontFamily: 'Poppins-Regular',
        marginBottom: 8,
        opacity: 0.8,
    },
    cardContent: {
        justifyContent: 'space-between',
    },
    defaultBadge: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 4,
    },
    defaultText: {
        fontSize: 12,
        fontFamily: 'Poppins-Regular',
    },
    cardInfo: {
        marginBottom: 24,
    },

    cardHolder: {
        color: '#FFFFFF',
        fontSize: 20,
        fontFamily: 'Poppins-SemiBold',
        marginBottom: 8,
    },
    cardNumber: {
        color: '#FFFFFF',
        fontSize: 16,
        fontFamily: 'Poppins-Medium',
    },
    cardBrand: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    expiryDate: {
        color: '#FFFFFF',
        fontSize: 16,
        fontFamily: 'Poppins-Medium',
    },
    visaLogo: {
        backgroundColor: '#FFFFFF',
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 4,
    },
    visaText: {
        color: '#000000',
        fontSize: 16,
        fontFamily: 'Poppins-Bold',
    },
    addCardButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        marginTop: 24,
        marginBottom: 32,
        paddingVertical: 16,
        borderRadius: 24,
    },
    addCardText: {
        fontSize: 16,
        fontFamily: 'Poppins-SemiBold',
        color: '#FFFFFF',
    },
    carouselCard: {
        padding: 20,
        borderRadius: 16,
        marginBottom: 16,
        width: width * 0.88, // or width - 40 for 20px padding on each side
        height: 200,

    },
    cardNameLabel: {
        color: '#FFFFFF',
        fontSize: 14,
        fontFamily: 'Poppins-Regular',
        marginBottom: 8,
        opacity: 0.8,
    },
    cardName: {
        color: '#FFFFFF',
        fontSize: 20,
        fontFamily: 'Poppins-SemiBold',
        marginBottom: 8,
    },
    cardNumberLabel: {
        color: '#FFFFFF',
        fontSize: 14,
        fontFamily: 'Poppins-Regular',
        marginBottom: 8,
        opacity: 0.8,
    },
    cardNumberBig: {
        color: '#FFFFFF',
        fontSize: 16,
        fontFamily: 'Poppins-Medium',
    },
    validThruLabel: {
        color: '#FFFFFF',
        fontSize: 14,
        fontFamily: 'Poppins-Regular',
        marginBottom: 8,
        opacity: 0.8,
    },
    validThru: {
        color: '#FFFFFF',
        fontSize: 16,
        fontFamily: 'Poppins-Medium',
    },
    cardBrandLogoBox: {
        backgroundColor: '#FFFFFF',
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 4,
    },
    cardBrandLogoText: {
        color: '#000000',
        fontSize: 16,
        fontFamily: 'Poppins-Bold',
    },
    carouselContent: {
        padding: 20,
    },
    carouselContainer: {
        height: 200,
    },
    paginationContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginTop: 16,
    },
    paginationDot: {
        width: 35,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#FFFFFF',
        marginHorizontal: 4,
    },
    paginationDotActive: {
        backgroundColor: '#0066CC',
    },

    cardSettingsSection: {
        paddingHorizontal: 20,
        paddingVertical: 10,
        marginBottom: 100,
    },
    cardSettingsTitleBig: {
        fontSize: 24,
        fontFamily: 'Poppins-SemiBold',
        marginBottom: 16,
    },
    deleteCardButtonBig: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderRadius: 16,
        backgroundColor: '#FFFFFF',
    },
    deleteCardTextBig: {
        fontSize: 16,
        fontFamily: 'Poppins-SemiBold',
        marginLeft: 16,
        color: '#FF5A5F',
    },
    confirmModalOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    confirmModalBox: {
        backgroundColor: '#FFFFFF',
        padding: 20,
        borderRadius: 16,
        width: '80%',
        maxWidth: 400,
    },
    confirmModalText: {
        fontSize: 16,
        fontFamily: 'Poppins-Regular',
        marginBottom: 24,
    },
    addCardButtonBig: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        marginTop: 24,
        marginBottom: 32,
        paddingVertical: 16,
        borderRadius: 24,
        backgroundColor: '#FF5A5F',
        marginHorizontal: 20,
    },
    addCardTextBig: {
        fontSize: 16,
        fontFamily: 'Poppins-SemiBold',
        color: '#FFFFFF',
    },
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.45)',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
    },
    infoModal: {
        width: '100%',
        maxWidth: 420,
        borderRadius: 16,
        padding: 20,
    },
    infoTitle: {
        fontSize: 18,
        fontFamily: 'Poppins-SemiBold',
        marginBottom: 8,
    },
    infoText: {
        fontSize: 14,
        fontFamily: 'Poppins-Regular',
        lineHeight: 20,
    },
    infoBtn: {
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 10,
    },
    infoBtnText: {
        fontSize: 14,
        fontFamily: 'Poppins-Medium',
    },
    sectionHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginVertical: 16,
        marginHorizontal: 20,
    },
    sectionTitleBig: {
        fontSize: 24,
        fontFamily: 'Poppins-SemiBold',
    },
    cardCountBig: {
        fontSize: 16,
        fontFamily: 'Poppins-Regular',
    },
}); 