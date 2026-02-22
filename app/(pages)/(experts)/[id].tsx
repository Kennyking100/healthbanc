import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Image,
    SafeAreaView,
    Dimensions,
    Platform,
} from 'react-native';
import { useTheme } from '@/context/ThemeContext';
import { useLocalSearchParams, router } from 'expo-router';
import { Heart, Check, ArrowLeft } from 'lucide-react-native';
import { scale, verticalScale, moderateScale } from 'react-native-size-matters';
import Header from '@/components/ui/header';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const whatToExpect = [
    "1-on-1 Virtual Session (30 or 60 minutes)",
    "A deep dive into your fitness level, goals, and daily routine",
    "A personalized workout and nutrition action plan",
    "Answers to your health & wellness questions",
];

const idealFor = [
    "Beginners looking to get started safely",
    "Busy professionals needing efficient, tailored workouts",
    "Anyone hitting a plateau and needing expert insight",
    "People recovering or managing health conditions",
];

export default function ExpertDetailsScreen() {
    const { theme } = useTheme();
    const params = useLocalSearchParams();
    let expert = null;
    if (params.expert && typeof params.expert === 'string') {
        try {
            expert = JSON.parse(params.expert);
        } catch (e) {
            expert = null;
        }
    }
    if (!expert) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <Text>Expert data not found.</Text>
            </View>
        );
    }

    const styles = StyleSheet.create({
        container: {
            // flex: 1,
            // backgroundColor: theme.colors.background,
        },
        heroImage: {
            width: SCREEN_WIDTH,
            height: verticalScale(300),
        },
        content: {
            flex: 1,
            marginTop: -verticalScale(30),
            borderTopLeftRadius: scale(30),
            borderTopRightRadius: scale(30),
            backgroundColor: theme.colors.background,
            paddingHorizontal: scale(24),
            paddingTop: verticalScale(24),
        },
        header: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: verticalScale(16),
        },
        title: {
            fontSize: moderateScale(24),
            fontFamily: 'Poppins-SemiBold',
            color: theme.colors.text,
            flex: 1,
        },
        likeButton: {
            padding: scale(8),
        },
        description: {
            fontSize: moderateScale(14),
            fontFamily: 'Poppins-Regular',
            color: theme.colors.textSecondary,
            marginBottom: verticalScale(24),
        },
        sectionTitle: {
            fontSize: moderateScale(18),
            fontFamily: 'Poppins-SemiBold',
            color: theme.colors.text,
            marginBottom: verticalScale(16),
        },
        listItem: {
            flexDirection: 'row',
            alignItems: 'center',
            marginBottom: verticalScale(12),
            gap: scale(12),
        },
        listItemText: {
            fontSize: moderateScale(14),
            fontFamily: 'Poppins-Regular',
            color: theme.colors.text,
            flex: 1,
        },
        testimonialCard: {
            backgroundColor: theme.colors.surface,
            borderRadius: scale(12),
            padding: scale(16),
            marginVertical: verticalScale(24),
        },
        testimonialText: {
            fontSize: moderateScale(14),
            fontFamily: 'Poppins-Regular',
            color: theme.colors.text,
            fontStyle: 'italic',
            marginBottom: verticalScale(16),
        },
        testimonialUser: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: scale(12),
        },
        userAvatar: {
            width: scale(40),
            height: scale(40),
            borderRadius: scale(20),
        },
        userName: {
            fontSize: moderateScale(14),
            fontFamily: 'Poppins-SemiBold',
            color: theme.colors.text,
        },
        userLocation: {
            fontSize: moderateScale(12),
            fontFamily: 'Poppins-Regular',
            color: theme.colors.textSecondary,
        },
        bookButton: {
            backgroundColor: theme.colors.primary,
            borderRadius: scale(100),
            padding: scale(16),
            alignItems: 'center',
            marginVertical: verticalScale(24),
        },
        bookButtonText: {
            fontSize: moderateScale(16),
            fontFamily: 'Poppins-SemiBold',
            color: theme.colors.white,
        },
        backButton: {
            position: 'absolute',
            top: Platform.OS === 'ios' ? 60 : 20,
            left: 20,
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: 'rgba(0, 0, 0, 0.3)',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 1,
        },
    });

    return (
        // <SafeAreaView style={styles.container}>
        <ScrollView showsVerticalScrollIndicator={false}>
            <TouchableOpacity
                style={styles.backButton}
                onPress={() => router.back()}
            >
                <ArrowLeft size={24} color="white" />
            </TouchableOpacity>

            <Image
                // source={require('@/assets/images/fitness-trainer.png')}
                source={expert.imgUrl ? { uri: expert?.imgUrl } : require('@/assets/images/fitness-trainer.png')}
                style={styles.heroImage}
                resizeMode="cover"
            />

            <View style={styles.content}>
                <View style={styles.header}>
                    <Text style={styles.title}>{expert?.healthFieldName}</Text>
                    <TouchableOpacity style={styles.likeButton}>
                        {/* <Heart size={24} color={theme.colors.text} /> */}
                    </TouchableOpacity>
                </View>

                <Text style={styles.description}>
                    There are many variations of passages of Lorem Ipsum available, but the majority have suffered
                    alteration in some form, by injected humour.
                </Text>

                <Text style={styles.sectionTitle}>What to expect:</Text>
                {expert?.whatToExpect?.map((item, index) => (
                    <View key={index} style={styles.listItem}>
                        <Check size={20} color={theme.colors.primary} />
                        <Text style={styles.listItemText}>{item}</Text>
                    </View>
                ))}

                <Text style={styles.sectionTitle}>Ideal For:</Text>
                {expert?.idealFor.map((item, index) => (
                    <View key={index} style={styles.listItem}>
                        <Check size={20} color={theme.colors.primary} />
                        <Text style={styles.listItemText}>{item}</Text>
                    </View>
                ))}

                {/* <View style={styles.testimonialCard}>
                    <Text style={styles.testimonialText}>
                        "In just one session, I had a clear plan and felt more motivated than ever!"
                    </Text>
                    <View style={styles.testimonialUser}>
                        <Image
                            source={require('@/assets/icons/male.png')}
                            style={styles.userAvatar}
                        />
                        <View>
                            <Text style={styles.userName}>{expert?.name}</Text>
                            <Text style={styles.userLocation}>Lagos</Text>
                        </View>
                    </View>
                </View> */}

                <TouchableOpacity style={styles.bookButton} onPress={() => router.push({ pathname: '/(pages)/(experts)/book-session', params: { expert: JSON.stringify(expert) } })}>
                    <Text style={styles.bookButtonText}>Book Session</Text>
                </TouchableOpacity>
            </View>
        </ScrollView>
        // </SafeAreaView>
    );
} 