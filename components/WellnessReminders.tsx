import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Platform,
  Dimensions,
} from 'react-native';
import * as Animatable from 'react-native-animatable';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/context/ThemeContext';
import { useReminderStore, Reminder } from '@/store/reminderStore';
import { SetReminderModal } from './SetReminderModal';
import { ViewRemindersModal } from './ViewRemindersModal';
import ReminderBackground from '@/assets/images/reminder1.svg';
import { scale, verticalScale, moderateScale } from 'react-native-size-matters';
import { EditReminderModal } from './EditReminderModal';
import { Plus } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export const WellnessReminders = () => {
  const { theme, isDark } = useTheme();
  const { t } = useLanguage();
  const { colors } = theme;
  const { updateReminder, checkAndUpdateReminders, getActiveReminders, getNextReminder } = useReminderStore();
  const [showSetModal, setShowSetModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingReminder, setEditingReminder] = useState<Reminder | null>(null);

  useEffect(() => {
    checkAndUpdateReminders();

    const intervalId = setInterval(() => {
      checkAndUpdateReminders();
    }, 30000);

    return () => clearInterval(intervalId);
  }, []);

  const handleEdit = (reminder: Reminder) => {
    setShowViewModal(false);
    setEditingReminder(reminder);
    setShowEditModal(true);
  };
  const handleViewReminders = () => {
    router.push('/reminders');
  };
  const handleAddReminders = () => {
    router.push('/reminders/new');
  };
  const handleSaveEdit = async (updatedReminder: Reminder) => {
    await updateReminder(updatedReminder.id, updatedReminder);
    setShowEditModal(false);
    setEditingReminder(null);
  };

  const styles = StyleSheet.create({
    container: {
      gap: verticalScale(16),
      marginTop: Platform.OS === 'ios' ? verticalScale(44) : verticalScale(24),
      paddingHorizontal: scale(2),
    },
    svgWrapper: {
      // ...StyleSheet.absoluteFillObject,
      borderRadius: scale(28),
      overflow: 'hidden',
      height: scale(145),
      width: scale(315),
      position: 'absolute',
      top: 0,
      left: -10,
      right: 0,
      bottom: 0,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: verticalScale(2),
    },
    title: {
      fontSize: moderateScale(14),
      fontFamily: Platform.OS === 'ios' ? 'Poppins-SemiBold' : 'Poppins-SemiBold',
      color: colors.textPrimary,
      includeFontPadding: false,
      textAlignVertical: 'center',
    },
    card: {
      borderRadius: 16,
      padding: 24,
      paddingVertical: 50,
      alignItems: 'flex-start',
      backgroundColor: colors.surface,
      // Enhanced shadow for better section differentiation
      ...Platform.select({
        ios: {
          shadowColor: isDark ? colors.black : '#000',
          shadowOffset: {
            width: 0,
            height: 6,
          },
          shadowOpacity: isDark ? 0.3 : 0.12,
          shadowRadius: 12,
        },
        android: {
          elevation: 8,
        },
      }),
    },
    card_title: {
      fontSize: 20,
      fontWeight: '600',
      color: '#1F2937',
      marginBottom: 12,
    },
    card_description: {
      fontSize: 16,
      color: '#6B7280',
      lineHeight: 24,
      marginBottom: 24,
      maxWidth: '90%',
    },
    card_button: {
      backgroundColor: '#3B82F6',
      paddingHorizontal: 24,
      paddingVertical: 12,
      borderRadius: 24,
      shadowColor: '#3B82F6',
      shadowOffset: {
        width: 0,
        height: 2,
      },
      shadowOpacity: 0.2,
      shadowRadius: 4,
      elevation: 2,
    },
    card_button_text: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '600',
    },
    emoji: {
      fontSize: moderateScale(16),
      includeFontPadding: false,
      textAlignVertical: 'center',
    },
    scrollContent: {
      // paddingRight: scale(10),
      // paddingLeft: scale(4),
    },
    reminderCard: {
      width: SCREEN_WIDTH,
      height: verticalScale(165),
      borderRadius: scale(12),
      overflow: 'hidden',
      justifyContent: 'center',
      // backgroundColor: isDark ? colors.lightBlue : colors.lightBlue,
      // elevation: Platform.OS === 'android' ? 4 : 0,
      // shadowColor: '#000',
      // shadowOffset: {
      //   width: 0,
      //   height: 2,
      // },
      // shadowOpacity: 0.25,
      // shadowRadius: 3.84,
    },
    activeCard: {
      flexDirection: 'row',
      gap: verticalScale(10),
      backgroundColor: 'transparent',
    },
    leftSection: {
      flex: 0.4,
      padding: scale(10),
      justifyContent: 'center',
      position: 'static',
      backgroundColor: isDark ? colors.grayLight : '#DDEEF1',
      borderRadius: scale(12),
    },
    separator: {
      // width: 1,
    },
    rightSection: {
      flex: 0.6,
      position: 'static',
      borderRadius: scale(12),
      overflow: 'hidden',
      // padding: scale(10),

    },
    gradientBackground: {
      position: 'absolute',
      width: '100%',
      height: '100%',
      backgroundColor: '#E8F2FE',
    },
    gradientOverlay: {
      position: 'absolute',
      width: '100%',
      height: '100%',
      backgroundColor: '#F5F9FF',
      opacity: 0.7,
      transform: [{ rotate: '45deg' }],
      right: '-50%',
    },
    nextReminderText: {
      fontSize: moderateScale(12),
      fontFamily: Platform.OS === 'ios' ? 'Poppins' : 'Poppins',
      color: colors.textSecondary,
      marginBottom: verticalScale(4),
    },
    timeRemainingText: {
      fontSize: moderateScale(14),
      fontFamily: Platform.OS === 'ios' ? 'Poppins-Regular ' : 'Poppins-Regular',
      color: colors.textPrimary,
      marginBottom: verticalScale(4),
    },
    reminderLabelText: {
      fontSize: moderateScale(14),
      fontFamily: Platform.OS === 'ios' ? 'Poppins-Medium' : 'Poppins-Medium',
      color: colors.textPrimary,
    },
    cardContent: {
      padding: scale(16),
      justifyContent: 'center',
      alignItems: 'center',
      bottom: '10%',
      height: '100%',
      width: '70%',
      position: 'relative',
      zIndex: 1,
    },
    cardTitle: {
      fontSize: moderateScale(12),
      fontFamily: Platform.OS === 'ios' ? 'Poppins-SemiBold' : 'Poppins-SemiBold',
      fontWeight: '600',
      color: "#333333",
      alignSelf: 'flex-start',
      includeFontPadding: false,
      lineHeight: verticalScale(24),
    },
    cardDescription: {
      fontSize: moderateScale(10),
      fontFamily: Platform.OS === 'ios' ? 'Poppins-Regular' : 'Poppins-Regular',
      // fontWeight: '400',
      lineHeight: verticalScale(12),
      color: "#333333",
      // includeFontPadding: false,
      width: '100%',
      textAlign: 'left',
      marginBottom: verticalScale(10),
    },
    button: {
      backgroundColor: colors.staticWhite,
      borderRadius: scale(24),
      paddingHorizontal: scale(16),
      paddingVertical: verticalScale(4),
      alignSelf: 'flex-start',
      elevation: Platform.OS === 'android' ? 2 : 0,
      shadowColor: '#000',
      shadowOffset: {
        width: 0,
        height: 1,
      },
      shadowOpacity: 0.1,
      shadowRadius: 4,
    },
    buttonText: {
      fontSize: moderateScale(10),
      lineHeight: verticalScale(16),
      fontFamily: Platform.OS === 'ios' ? 'Poppins-SemiBold' : 'Poppins-SemiBold',
      color: colors.primary,
      includeFontPadding: false,
    },
    addButton: {
      padding: scale(8),
    },
    viewButton: {
      backgroundColor: '#E8F2FE',
      borderRadius: scale(12),
      padding: scale(12),
      alignItems: 'center',
    },
    viewButtonText: {
      color: '#4285FA',
      fontSize: moderateScale(14),
      fontFamily: Platform.OS === 'ios' ? 'Poppins-SemiBold' : 'Poppins-SemiBold',
    },
  });

  const activeRemindersCount = getActiveReminders().length;
  const nextReminder = getNextReminder();

  const formatTimeRemaining = (timestamp: number) => {
    const now = new Date().getTime();
    const diff = timestamp - now;
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    if (hours > 24) {
      const days = Math.floor(hours / 24);
      return `${days} day${days > 1 ? 's' : ''}`;
    }
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Your Wellness Reminders</Text>
        <Text style={styles.emoji}>⏰</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => handleAddReminders()}
        >
          <Plus size={24} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        decelerationRate="fast"
        snapToInterval={SCREEN_WIDTH * 0.85 + scale(16)}
        snapToAlignment="center"
      >
        {!activeRemindersCount ? (
          <View style={styles.reminderCard}>
            <View style={styles.svgWrapper}>
              <ReminderBackground
                width="102%"
                height="100%"
                style={StyleSheet.absoluteFillObject}
                preserveAspectRatio="xMidYMid slice"
              />
            </View>
            <View style={styles.cardContent}>
              <Text style={styles.cardTitle}>Never Miss a Healthy Habit</Text>
              <Text style={styles.cardDescription}>
                Get personalised tips and set your preferences in 30 seconds!
              </Text>
              <TouchableOpacity
                style={styles.button}
                onPress={() => handleAddReminders()}
                activeOpacity={0.7}
              >
                <Text style={styles.buttonText}>Set My Reminders</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <Animatable.View
            animation="slideInRight"
            duration={500}
            useNativeDriver={true}
          >
            <View style={[styles.reminderCard, styles.activeCard]}>
              <View style={styles.leftSection}>
                {nextReminder ? (
                  <>
                    <Text style={styles.reminderLabelText} numberOfLines={2}>
                      {nextReminder.title}
                    </Text>
                    <Text style={styles.timeRemainingText}>
                      in {formatTimeRemaining(new Date(nextReminder.date).getTime())}
                    </Text>

                  </>
                ) : (
                  <Text style={styles.nextReminderText}>No upcoming reminders</Text>
                )}
              </View>
              {/* <View style={styles.separator} /> */}
              <View style={styles.rightSection}>
                <LinearGradient
                  colors={['#E6F3FF', '#F0F9FF', '#FFFFFF']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.card}
                >
                  <Text style={styles.cardTitle}>Active Reminders</Text>

                  <Text style={styles.cardDescription}>
                    Get personalised tips and set your preferences in 30 seconds!
                  </Text>

                  <TouchableOpacity
                    style={styles.button}
                    onPress={() => handleViewReminders()}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.buttonText}>View Reminders</Text>
                  </TouchableOpacity>
                </LinearGradient>
              </View>
            </View>
          </Animatable.View>
        )}
      </ScrollView>

      <SetReminderModal
        visible={showSetModal}
        onClose={() => setShowSetModal(false)}
      />

      <ViewRemindersModal
        isVisible={showViewModal}
        onClose={() => setShowViewModal(false)}
        onEdit={handleEdit}
      />

      {editingReminder && (
        <EditReminderModal
          visible={showEditModal}
          onClose={() => {
            setShowEditModal(false);
            setEditingReminder(null);
          }}
          reminder={editingReminder}
          onSave={handleSaveEdit}
        />
      )}
    </View>
  );
};
