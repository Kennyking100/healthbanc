import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Header from '@/components/ui/header';
import { useTheme } from '@/context/ThemeContext';
import AsyncStorage from '@react-native-async-storage/async-storage';

// FAQ data for each topic
const FAQ_DATA = {
    General: [
        {
            header: 'What is Healthbanc?',
            text: 'HealthBanc is a comprehensive digital platform that integrates a range of services aimed at promoting preventive healthcare, wellness, and fitness. Our offerings currently include access to gym and fitness services, healthy meal options, and convenient diagnostic services.',
        },
        {
            header: "What Are Healthbanc's Areas of Focus?",
            text: 'Healthbanc focuses on the following key areas: Preventive healthcare, Wellness, and Fitness',
        },
        {
            header: 'What Are the Benefits of Using Healthbanc?',
            text: 'Using HealthBanc offers numerous advantages, such as: \n• Convenient access to regular medical checkups \n• Connecting users with healthy food vendors \n• Affordable gym and fitness facilities nationwide, all aimed at contributing to improved overall health outcomes.',
        },
        {
            header: 'How Do I Sign Up on Healthbanc?',
            text: "To create an account on Healthbanc, visit our website, click on 'Create an Account,' and provide the required details and submit.",
        },
        {
            header: "What Are the Steps to Access Healthbanc's Offerings?",
            text: "To access our offerings: \n• Log in to our website. \n• Click on 'Product and Services'. \n• Choose your desired service. \n• Add it to your cart. \n• Proceed to checkout. \n• Make a payment.",
        },
        {
            header: 'What Is the Next Step After Making a Purchase?',
            text: 'After a successful purchase, \n• You will receive an email advising on the status of your purchase \n• You will receive an email advising on the next steps to access your products and service \n• The vendor will reach out accordingly to advise you',
        },
        {
            header: 'How Will I Know When My Purchased Service Has Expired?',
            text: 'Upon the expiration of a purchased service, we will send you an email notification.',
        },
        {
            header: 'How Can I Provide Feedback About My Experience?',
            text: 'You can contact us via a phone call, WhatsApp message, our social media platforms or send an email.',
        },
        {
            header: 'Is My Information Kept Confidential and Secure?',
            text: 'Yes, your information is kept confidential and secure.',
        },
        {
            header: 'Do You Have a Physical Office?',
            text: 'We are completely digital and do not have a physical location.',
        },
    ],
    Fitness: [
        {
            header: 'What are your fitness packages?',
            text: "Our Fitness services includes access to variety of fitness activities. You can explore our available Fitness packages under 'Fitness' category on the Healthbanc website.",
        },
        {
            header: 'How Will I Know When My Subscription Has Expired?',
            text: 'Upon the expiration of a purchased service, you will receive an email notification.',
        },
        {
            header: 'Are the Discount on your Fitness Packages Real?',
            text: 'Yes, Healthbanc offers confirmed fitness discounted prices from our various vendors.',
        },
    ],
    'Health meals': [
        {
            header: 'What Types of Meals Can I Purchase on Healthbanc?',
            text: 'Healthbanc specializes in offering healthy meal services from vetted healthy meal vendors.',
        },
        {
            header: 'Does Healthbanc Offer Meal Plans?',
            text: "Yes, Healthbanc is partnered with vendors that offer meal plans. You can explore the options under the 'Healthy Meals' category on the Healthbanc website.",
        },
        {
            header: 'What is the Delivery Process for Healthy Meals?',
            text: 'Once your order is placed, your vendor will contact you to confirm your order, then your order will be delivered within 24 hours.',
        },
    ],
    Diagnostics: [
        {
            header: 'What are your Diagnostic packages?',
            text: "You can explore our available Diagnostics options under 'Diagnostics' category on the Healthbanc website.",
        },
        {
            header: 'What Types of Tests Can I Get Through Healthbanc?',
            text: 'We have a variety of test options available, including but not limited to STD test, Malaria test, Full body check-up, Liver function test, and Full blood count.',
        },
        {
            header: 'How Do I Determine Whether I Need a Full Body Checkup or an STI Test?',
            text: "If you're uncertain about which test is right for you, consult your healthcare provider. They can advise based on your health history and risk factors.",
        },
        {
            header: 'How Long Does It Take to Receive My Test Results?',
            text: 'Typically, you can expect to receive your test results within 48 hours, although the specific test and lab processing time may vary.',
        },
        {
            header: 'How Will I Receive My Test Results?',
            text: 'Your test results will be sent to your provided email address, so ensure it is accurate to receive important information.',
        },
        {
            header: 'How Do I Prepare for My Test?',
            text: 'Depending on the type of test you purchase, there may be preparation instructions such as fasting or specific sample collection instructions. These instructions will be communicated post-payment via email. Kindly follow these instructions carefully for accurate results.',
        },
        {
            header: 'How Do I Know If My Results Are Accurate?',
            text: 'HealthBanc partners with verified healthcare facilities which utilize CLIA-certified labs, ensuring the accuracy and reliability of laboratory testing, as mandated by the Clinical Laboratory Improvement Amendment (CLIA). With a CLIA-certified lab, you can trust the accuracy of your results.',
        },
    ],
};


const HelpCenterTopic = () => {
    const router = useRouter();
    const { topic } = useLocalSearchParams();
    const [openIndex, setOpenIndex] = useState<number | null>(null);
    const { theme } = useTheme();
    const colors = theme.colors;
    const faqs = FAQ_DATA[topic as keyof typeof FAQ_DATA] || [];
    const styles = StyleSheet.create({
        container: {
            flex: 1,
            backgroundColor: colors.background,
        },
        header: {
            flexDirection: 'row',
            alignItems: 'center',
            paddingTop: 48,
            paddingBottom: 16,
            paddingHorizontal: 20,
            backgroundColor: colors.surface,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
        },
        backButton: {
            marginRight: 8,
            padding: 4,
        },
        headerTitle: {
            fontSize: 20,
            fontWeight: '600',
            color: colors.text,
        },
        scrollContent: {
            padding: 20,
        },
        accordionItem: {
            backgroundColor: colors.surface,
            borderRadius: 12,
            marginBottom: 16,
            overflow: 'hidden',
            borderWidth: 1,
            borderColor: colors.border,
        },
        accordionHeader: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: 18,
        },
        accordionHeaderText: {
            fontSize: 12,
            lineHeight: 22,
            fontWeight: '600',
            fontFamily: 'Poppins-SemiBold',
            color: colors.text,
            flex: 1,
        },
        accordionBody: {
            paddingHorizontal: 18,
            paddingBottom: 16,
        },
        accordionBodyText: {
            fontSize: 12,
            lineHeight: 22,
            fontFamily: 'Poppins-Light',
            color: colors.text,
        },
    });
    return (
        <View style={styles.container}>
            {/* Header with back button */}
            <Header title={`${topic as string} Questions`} />
            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {faqs.map((item, idx) => (
                    <View key={idx} style={styles.accordionItem}>
                        <TouchableOpacity
                            style={styles.accordionHeader}
                            onPress={() => setOpenIndex(openIndex === idx ? null : idx)}
                        >
                            <Text style={styles.accordionHeaderText}>{item.header}</Text>
                            <Ionicons
                                name={openIndex === idx ? 'chevron-up' : 'chevron-down'}
                                size={22}
                                color={colors.text}
                            />
                        </TouchableOpacity>
                        {openIndex === idx && (
                            <View style={styles.accordionBody}>
                                <Text style={styles.accordionBodyText}>{item.text}</Text>
                            </View>
                        )}
                    </View>
                ))}
            </ScrollView>
        </View>
    );
};



export default HelpCenterTopic; 