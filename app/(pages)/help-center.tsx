import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView } from 'react-native';
import Header from '@/components/ui/header';
import { useTheme } from '@/context/ThemeContext';
import { Ionicons, Feather } from '@expo/vector-icons';
import HelpCenter from '../components/HelpCenter';
import { useRouter } from 'expo-router';


// const generalAccordionData = [
//     {
//         header: "What is Healthbanc?",
//         text: "HealthBanc is a comprehensive digital platform that integrates a range of services aimed at promoting preventive healthcare, wellness, and fitness. Our offerings currently include access to gym and fitness services, healthy meal options, and convenient diagnostic services.",
//     },
//     {
//         header: "What Are Healthbanc's Areas of Focus?",
//         text: "Healthbanc focuses on the following key areas: Preventive healthcare, Wellness, and Fitness",
//     },
//     {
//         header: "What Are the Benefits of Using Healthbanc?",
//         text: "Using HealthBanc offers numerous advantages, such as: <br/>• Convenient access to regular medical checkups <br/>• Connecting users with healthy food vendors <br/>• Affordable gym and fitness facilities nationwide, all aimed at contributing to improved overall health outcomes.",
//     },
//     {
//         header: "How Do I Sign Up on Healthbanc?",
//         text: "To create an account on Healthbanc, visit our website, click on 'Create an Account,' and provide the required details and submit.",
//     },
//     {
//         header: "What Are the Steps to Access Healthbanc's Offerings?",
//         text: "To access our offerings: <br/>• Log in to our website. <br/>• Click on 'Product and Services'. <br/>• Choose your desired service. <br/>• Add it to your cart. <br/>• Proceed to checkout. <br/>• Make a payment.",
//     },
//     {
//         header: "What Is the Next Step After Making a Purchase?",
//         text: "After a successful purchase, <br/>• You will receive an email advising on the status of your purchase <br/>• You will receive an email advising on the next steps to access your products and service <br/>• The vendor will reach out accordingly to advise you",
//     },
//     {
//         header: "How Will I Know When My Purchased Service Has Expired?",
//         text: "Upon the expiration of a purchased service, we will send you an email notification.",
//     },
//     {
//         header: "How Can I Provide Feedback About My Experience?",
//         text: "You can contact us via a phone call, WhatsApp message, our social media platforms or send an email.",
//     },
//     {
//         header: "Is My Information Kept Confidential and Secure?",
//         text: "Yes, your information is kept confidential and secure.",
//     },
//     {
//         header: "Do You Have a Physical Office?",
//         text: "We are completely digital and do not have a physical location.",
//     },
// ];

// const fitnessAccordionData = [
//     {
//         header: "What are your fitness packages?",
//         text: "Our Fitness services includes access to variety of fitness activities. You can explore our available Fitness packages under 'Fitness' category on the Healthbanc website.",
//     },
//     {
//         header: "How Will I Know When My Subscription Has Expired?",
//         text: "Upon the expiration of a purchased service, you will receive an email notification.",
//     },
//     {
//         header: "Are the Discount on your Fitness Packages Real?",
//         text: "Yes, Healthbanc offers confirmed fitness discounted prices from our various vendors.",
//     },
// ];

// const mealAccordionData = [
//     {
//         header: "What Types of Meals Can I Purchase on Healthbanc?",
//         text: "Healthbanc specializes in offering healthy meal services from vetted healthy meal vendors.",
//     },
//     {
//         header: "Does Healthbanc Offer Meal Plans?",
//         text: "Yes, Healthbanc is partnered with vendors that offer meal plans. You can explore the options under the 'Healthy Meals' category on the Healthbanc website.",
//     },
//     {
//         header: "What is the Delivery Process for Healthy Meals?",
//         text: "Once your order is placed, your vendor will contact you to confirm your order, then your order will be delivered within 24 hours.",
//     },
// ];

// const diagnosticAccordionData = [
//     {
//         header: "What are your Diagnostic packages?",
//         text: "You can explore our available Diagnostics options under 'Diagnostics' category on the Healthbanc website.",
//     },
//     {
//         header: "What Types of Tests Can I Get Through Healthbanc?",
//         text: "We have a variety of test options available, including but not limited to STD test, Malaria test, Full body check-up, Liver function test, and Full blood count.",
//     },
//     {
//         header:
//             "How Do I Determine Whether I Need a Full Body Checkup or an STI Test?",
//         text: "If you're uncertain about which test is right for you, consult your healthcare provider. They can advise based on your health history and risk factors.",
//     },
//     {
//         header: "How Long Does It Take to Receive My Test Results?",
//         text: "Typically, you can expect to receive your test results within 48 hours, although the specific test and lab processing time may vary.",
//     },
//     {
//         header: "How Will I Receive My Test Results?",
//         text: "Your test results will be sent to your provided email address, so ensure it is accurate to receive important information.",
//     },
//     {
//         header: "How Do I Prepare for My Test?",
//         text: "Depending on the type of test you purchase, there may be preparation instructions such as fasting or specific sample collection instructions. These instructions will be communicated post-payment via email. Kindly follow these instructions carefully for accurate results.",
//     },
//     {
//         header: "How Do I Know If My Results Are Accurate?",
//         text: "HealthBanc partners with verified healthcare facilities which utilize CLIA-certified labs, ensuring the accuracy and reliability of laboratory testing, as mandated by the Clinical Laboratory Improvement Amendment (CLIA). With a CLIA-certified lab, you can trust the accuracy of your results.",
//     },
// ];

const navButtons = [
    {
        id: 1,
        name: "General",
    },
    {
        id: 2,
        name: "Fitness",
    },
    {
        id: 3,
        name: "Health meals",
    },
    {
        id: 4,
        name: "Diagnostics",
    },
];
const HelpCenterPage = () => {
    const { theme } = useTheme();
    const colors = theme.colors;
    const [helpCenterVisible, setHelpCenterVisible] = useState(false);
    const router = useRouter();

    return (
        <View style={{ flex: 1, backgroundColor: colors.background }}>
            <Header title="Help Center" />
            <ScrollView contentContainerStyle={{ padding: 20 }} showsVerticalScrollIndicator={false}>
                {/* Heart Icon and Title */}
                <View style={styles.centeredSection}>
                    <Feather name="heart" size={64} color={colors.primary} style={{ marginBottom: 8 }} />
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>How can we help?</Text>
                </View>

                {/* Search Bar */}
                {/* <View style={[styles.searchBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Feather name="search" size={20} color={colors.textSecondary} style={{ marginRight: 8 }} />
                    <TextInput
                        placeholder="Search help.."
                        placeholderTextColor={colors.textSecondary}
                        style={[styles.searchInput, { color: colors.text }]}
                    />
                </View> */}

                {/* Virtual Assistant Card */}
                <View style={[styles.assistantCard, { backgroundColor: colors.surface }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                        <Ionicons name="happy-outline" size={48} color={colors.primary} style={{ marginRight: 16 }} />
                        <View style={{ flex: 1 }}>
                            <Text style={[styles.assistantText, { color: colors.text }]}>Need help fast? Ask our virtual assistant.</Text>
                        </View>
                    </View>
                    <TouchableOpacity style={[styles.chatNowBtn, { backgroundColor: colors.primary }]}
                        onPress={() => {
                            setHelpCenterVisible(true)
                        }

                        }
                    >
                        <Text style={[styles.chatNowText, { color: colors.white }]}>Chat Now</Text>
                    </TouchableOpacity>
                </View>

                {/* Help Topics */}
                <Text style={[styles.helpTopicsTitle, { color: colors.text, marginTop: 24 }]}>Help topics</Text>
                <View style={styles.topicsList}>
                    {navButtons.map((topic) => (
                        <TouchableOpacity
                            key={topic.id}
                            style={[styles.topicItem, { backgroundColor: colors.surface, borderColor: colors.border }]}
                            onPress={() => router.push({ pathname: '/help-center-topic', params: { topic: topic.name } })}
                        >
                            <Feather name="clock" size={20} color={colors.textSecondary} style={{ marginRight: 16 }} />
                            <Text style={[styles.topicText, { color: colors.text, flex: 1 }]}>{topic.name}</Text>
                            <Feather name="chevron-right" size={20} color={colors.textSecondary} />
                        </TouchableOpacity>
                    ))}
                </View>

                {/* Contact Section */}
                <Text style={[styles.contactTitle, { color: colors.text, marginTop: 32 }]}>Contact Us</Text>
                <View style={[styles.contactCard, { backgroundColor: colors.surface }]}>
                    <Text style={[styles.contactRow, { color: colors.text }]}>
                        <Text style={styles.contactLabel}>Phone: </Text>+234 905 386 5787
                    </Text>
                    <Text style={[styles.contactRow, { color: colors.text }]}>
                        <Text style={styles.contactLabel}>Email: </Text>hello@healthbanc.ng
                    </Text>
                    <Text style={[styles.contactRow, { color: colors.text }]}>
                        <Text style={styles.contactLabel}>Hours: </Text>Mon–Fri, 9AM–5PM
                    </Text>
                </View>
            </ScrollView>
            <HelpCenter
                isVisible={helpCenterVisible}
                onClose={() => setHelpCenterVisible(false)}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    centeredSection: {
        alignItems: 'center',
        marginBottom: 24,
        marginTop: 8,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: '600',
        marginTop: 4,
    },
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 16,
        borderWidth: 1,
        paddingHorizontal: 16,
        paddingVertical: 10,
        marginBottom: 20,
    },
    searchInput: {
        flex: 1,
        fontSize: 16,
        fontFamily: 'Poppins-Regular',
    },
    assistantCard: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 16,
        padding: 16,
        marginBottom: 20,
        marginTop: 4,
        gap: 12,
    },
    assistantText: {
        fontSize: 15,
        fontFamily: 'Poppins-Regular',
    },
    chatNowBtn: {
        borderRadius: 20,
        paddingVertical: 10,
        paddingHorizontal: 20,
        alignItems: 'center',
        alignSelf: 'center',
    },
    chatNowText: {
        fontSize: 15,
        fontFamily: 'Poppins-SemiBold',
    },
    helpTopicsTitle: {
        fontSize: 17,
        fontWeight: '600',
        marginBottom: 10,
    },
    topicsList: {
        marginBottom: 10,
    },
    topicItem: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 14,
        borderWidth: 1,
        paddingVertical: 16,
        paddingHorizontal: 16,
        marginBottom: 10,
    },
    topicText: {
        fontSize: 15,
        fontFamily: 'Poppins-Regular',
    },
    contactTitle: {
        fontSize: 17,
        fontWeight: '600',
        marginBottom: 10,
    },
    contactCard: {
        borderRadius: 14,
        padding: 16,
        marginBottom: 30,
    },
    contactRow: {
        fontSize: 15,
        fontFamily: 'Poppins-Regular',
        marginBottom: 6,
    },
    contactLabel: {
        fontWeight: '600',
    },
});

export default HelpCenterPage; 