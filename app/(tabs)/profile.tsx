// AccountSettingsScreen.js
import Header from '@/components/ui/header';
import { useUserDataStore } from '@/store/userDataStore';
import { logout } from '@/utils/common';
import React from 'react';
import { useTheme } from '@/context/ThemeContext';
import { View, Text, Image, Switch, TouchableOpacity, ScrollView, StyleSheet, SafeAreaView, Alert, Platform, Linking, AppState } from 'react-native';
// import { styles } from './styles/AccountSettingsStyles';
import Icon from 'react-native-vector-icons/Feather';
import { useLanguage } from '@/context/LanguageContext';
import { Picker } from '@react-native-picker/picker';
import { Modal } from 'react-native';
import messaging from '@react-native-firebase/messaging';
import { UserAvatar } from '@/components/UserAvatar';
import { useRouter, useFocusEffect } from 'expo-router';
import Ionicons from 'react-native-vector-icons/Ionicons';
import HelpCenter from '../components/HelpCenter';
import { cleanupUserSession } from '@/store/reminderStore';
import { useCart } from '@/context/CartContext';
import { useNotifications } from '@/context/NotificationContext';

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  profileSection: {
    marginHorizontal: 24,
    marginTop: 24,
    borderRadius: 4,
    padding: 16,
    borderWidth: 1,
  },
  profileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  profileName: {
    fontSize: 18,
    fontFamily: 'Poppins-SemiBold',
  },
  profileEmail: {
    fontSize: 14,
    fontFamily: 'Poppins-Regular',
    marginTop: 4,
  },
  editProfile: {
    fontSize: 14,
    fontFamily: 'Poppins-Medium',
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'Poppins-SemiBold',
    marginTop: 24,
    marginBottom: 12,
    paddingHorizontal: 24,
  },
  sectionCard: {
    marginHorizontal: 24,
    borderRadius: 4,
    marginBottom: 16,
    borderWidth: 1,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  listItemLast: {
    borderBottomWidth: 0,
  },
  listItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  listItemIcon: {
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listItemContent: {
    flex: 1,
  },
  listItemLabel: {
    fontSize: 15,
    fontFamily: 'Poppins-Regular',
  },
  listItemSublabel: {
    fontSize: 13,
    fontFamily: 'Poppins-Regular',
    marginTop: 2,
  },
  logoutButton: {
    marginHorizontal: 24,
    marginTop: 24,
    marginBottom: 16,
    height: 48,
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    borderWidth: 1,
  },
  logoutText: {
    fontSize: 15,
    fontFamily: 'Poppins-Medium',
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: 'Poppins-SemiBold',
  },
});

interface CustomListItemProps {
  icon: string;
  label: string;
  sublabel?: string;
  onPress?: () => void;
  hasSwitch?: boolean;
  value?: boolean;
  onValueChange?: (value: boolean) => void;
  isLast?: boolean;
}

const CustomListItem: React.FC<CustomListItemProps> = ({
  icon,
  label,
  sublabel,
  onPress,
  hasSwitch,
  value,
  onValueChange,
  isLast
}) => {
  const { theme } = useTheme();
  const colors = theme.colors;

  return (
    <TouchableOpacity
      style={[
        styles.listItem,
        isLast && styles.listItemLast,
        {
          borderBottomColor: colors.border,
          backgroundColor: colors.surface
        }
      ]}
      onPress={onPress}
      disabled={!onPress && !hasSwitch}
    >
      <View style={styles.listItemLeft}>
        <View style={styles.listItemIcon}>
          <Icon name={icon} size={24} color={colors.textSecondary} />
        </View>
        <View style={styles.listItemContent}>
          <Text style={[styles.listItemLabel, { color: colors.text }]}>{label}</Text>
          {sublabel && <Text style={[styles.listItemSublabel, { color: colors.textSecondary }]}>{sublabel}</Text>}
        </View>
      </View>
      {hasSwitch ? (
        <Switch
          value={value}
          onValueChange={onValueChange}
          trackColor={{ false: colors.border, true: `${colors.primary}80` }}
          thumbColor={value ? colors.primary : colors.surface}
          style={{ marginLeft: '-40%' }}
        />
      ) : (
        <Icon name="chevron-right" size={20} color={colors.textSecondary}
          style={{ marginLeft: '-40%' }}
        />
      )}
    </TouchableOpacity>
  );
};

const AccountSettingsScreen = () => {
  const [darkModeEnabled, setDarkModeEnabled] = React.useState(false);
  const { theme, isDark, toggleTheme } = useTheme();
  const colors = theme.colors;
  const { locale, setLocale, t } = useLanguage();
  const { isEnabled: notificationsEnabled, isLoading: isCheckingPermission, toggleNotifications } = useNotifications();
  const profile = useUserDataStore(state => state.profile);
  const clearProfile = useUserDataStore(state => state.clearProfile);
  const [languageModalVisible, setLanguageModalVisible] = React.useState(false);
  const router = useRouter();
  const [helpCenterVisible, setHelpCenterVisible] = React.useState(false);
  const { switchUser } = useCart();

  const handleLogout = async () => {
    await cleanupUserSession();
    await switchUser(null);

    clearProfile(); // Clear only the profile data
    await logout(); // This will now only remove userProfile from AsyncStorage and navigate to login
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.white }]}>
      <Header title="Account & Settings" />

      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={[styles.profileSection, {
          backgroundColor: colors.surface,
          borderWidth: 0.5,
          borderColor: colors.border
        }]}>
          <View style={styles.profileInfo}>
            <UserAvatar
              imageUrl={profile?.avatar}
              gender={profile?.gender}
              fullName={profile?.fullName}
              size={76}
            />
            <View>
              <Text style={[styles.profileName, { color: colors.text }]}>{profile?.fullName}</Text>
              <Text style={[styles.profileEmail, { color: colors.textSecondary }]}>{profile?.email}</Text>
              <TouchableOpacity onPress={() => router.push('/edit-profile')}>
                <Text style={[styles.editProfile, { color: colors.primary }]}>Edit Profile</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>Shop</Text>
        <View style={[styles.sectionCard, {
          backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 0.5, borderRadius: 12,
        }]}>
          <CustomListItem
            icon="shopping-bag"
            label="My Orders"
            onPress={() => router.push('/orders')}

          />

          <CustomListItem
            icon="credit-card"
            label="My Subscriptions"
            onPress={() => router.push('/subscriptions')}
            isLast
          />
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>Preferences</Text>
        <View style={[styles.sectionCard, { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 0.5, borderRadius: 12, }]}>
          <CustomListItem
            icon="bell"
            label="Notifications"
            hasSwitch
            value={notificationsEnabled}
            onValueChange={toggleNotifications}
          />
          <CustomListItem
            icon="moon"
            label="Dark Mode"
            hasSwitch
            value={isDark}
            onValueChange={toggleTheme}
          />
          <CustomListItem
            icon="globe"
            label="Language"
            sublabel="English"
            onPress={() => setLanguageModalVisible(true)}
          />
          <CustomListItem
            icon="clock"
            label="Reminders"
            sublabel="Manage your reminders"
            onPress={() => router.push('/reminders')}
            isLast
          />
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>Payment</Text>
        <View style={[styles.sectionCard, { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 0.5, borderRadius: 12, }]}>
          <CustomListItem
            icon="credit-card"
            label="Payment Methods"
            sublabel="Manage your cards"
            onPress={() => router.push('/manage-cards')}
            isLast
          />
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>Security</Text>
        <View style={[styles.sectionCard, { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 0.5, borderRadius: 12, }]}>
          <CustomListItem
            icon="shield"
            label="Privacy & Security"
            sublabel="Manage your account security"
            onPress={() => router.push('/privacy-security')}
            isLast
          />
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>Support</Text>
        <View style={[styles.sectionCard, { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 0.5, borderRadius: 12, }]}>
          <CustomListItem
            icon="help-circle"
            label="Help Center"
            sublabel="Get help with your account"
            onPress={() => router.push('/help-center')}
          // onPress={() => setHelpCenterVisible(true)}
          />
          <CustomListItem
            icon="trash-2"
            label="Delete Account"
            sublabel="Permanently delete your account"
            onPress={() => router.push('/delete-account')}
            isLast
          />
        </View>

        <TouchableOpacity
          style={[styles.logoutButton, {
            backgroundColor: colors.surface,
            borderColor: colors.error
          }]}
          onPress={handleLogout}
        >
          <Icon name="log-out" size={20} color={colors.error} />
          <Text style={[styles.logoutText, { color: colors.error }]}>Log Out</Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal
        visible={languageModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setLanguageModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Select Language</Text>
              <TouchableOpacity onPress={() => setLanguageModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <Picker
              selectedValue={locale}
              onValueChange={(value) => {
                if (value && typeof value === 'string') {
                  setLocale(value);
                  setLanguageModalVisible(false);
                }
              }}
              style={{ color: colors.text }}
            >
              <Picker.Item label="English" value="en" />
              {/* <Picker.Item label="Español" value="es" /> */}
            </Picker>
          </View>
        </View>
      </Modal>

      <HelpCenter
        isVisible={helpCenterVisible}
        onClose={() => setHelpCenterVisible(false)}
      />
    </SafeAreaView>
  );
};

export default AccountSettingsScreen;
