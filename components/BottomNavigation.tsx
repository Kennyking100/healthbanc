import React from 'react';
import {StyleSheet, Text, View, TouchableOpacity} from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import {colors} from '../theme/colors';

const tabs = [
  {icon: 'home', label: 'Home', active: true},
  {icon: 'credit-card', label: 'Wallet'},
  {icon: 'shopping-cart', label: 'Cart'},
  {icon: 'user', label: 'Account'},
];

export const BottomNavigation = () => {
  return (
    <View style={styles.container}>
      {tabs.map((tab, index) => (
        <TouchableOpacity
          key={index}
          style={[styles.tab, tab.active && styles.activeTab]}>
          <Icon
            name={tab.icon}
            size={24}
            color={tab.active ? colors.primary : colors.textPrimary}
          />
          <Text
            style={[
              styles.tabLabel,
              tab.active && styles.activeTabLabel,
            ]}>
            {tab.label}
          </Text>
          {tab.active && <View style={styles.activeIndicator} />}
        </TouchableOpacity>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  tab: {
    flex: 1,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  activeTab: {
    position: 'relative',
  },
  tabLabel: {
    fontSize: 10,
    fontFamily: 'Poppins-Regular',
    color: colors.textPrimary,
  },
  activeTabLabel: {
    color: colors.primary,
  },
  activeIndicator: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.primary,
    position: 'absolute',
    bottom: 16,
  },
});