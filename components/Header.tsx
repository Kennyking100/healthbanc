import { useTheme } from '@/context/ThemeContext';
import React, { useState } from 'react';
import { StyleSheet, Text, View, Dimensions, TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import { UserAvatar } from '@/components/UserAvatar';
import { router } from 'expo-router';

const { width } = Dimensions.get('window');
const scale = (size: number) => (width / 375) * size;
const verticalScale = (size: number) => (width / 375) * size;

export const Header = (User: any) => {
  const { theme } = useTheme();
  const user = User?.User;

  const styles = StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: scale(24),
      paddingVertical: verticalScale(16),
      backgroundColor: theme.colors.background,
    },
    profileContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: scale(8),
    },
    welcomeText: {
      fontSize: scale(12),
      color: theme.colors.textSecondary,
      fontFamily: 'Poppins-Regular',
    },
    nameText: {
      fontSize: scale(14),
      color: theme.colors.textPrimary,
      fontFamily: 'Poppins-SemiBold',
    },
  });

  return (
    <View style={styles.container}>
      <View style={styles.profileContainer}>
        <UserAvatar
          imageUrl={user?.avatar}
          gender={user?.gender}
          fullName={user?.fullName || user?.displayName}
          size={35}
        />
        <View>
          <Text style={styles.welcomeText}>Welcome back,</Text>
          <Text style={styles.nameText}>{user?.displayName || user?.fullName}</Text>
        </View>
      </View>
      <TouchableOpacity onPress={() => router.push('/(pages)/notifications')}>
        <Icon name="bell" size={scale(20)} color={theme.colors.textPrimary} />
      </TouchableOpacity>
    </View>
  );
};
