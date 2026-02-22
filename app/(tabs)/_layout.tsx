import { Tabs } from 'expo-router';
import {
  Home,
  User,
  Bell,
  Settings,
  Wallet,
  WalletMinimal,
  ShoppingCart,
} from 'lucide-react-native';
import { useTheme } from '@/context/ThemeContext';
import { useLanguage } from '@/context/LanguageContext';
// import { useNotifications } from '@/context/NotificationContext';
import { View, Dimensions, Text } from 'react-native';
import { useCart, useCartOperations } from '@/context/CartContext';
import { useNotifications } from '@/context/NotificationContext';

const { width, height } = Dimensions.get('window');
const scale = (size: number) => (width / 325) * size;
const verticalScale = (size: number) => (height / 812) * size;

const tabs = [
  { icon: Home, label: 'Home', name: 'index' },
  { icon: WalletMinimal, label: 'Wallet', name: 'wallet' },
  { icon: ShoppingCart, label: 'Cart', name: 'cart' },
  { icon: User, label: 'Account', name: 'profile' },
];

export default function TabLayout() {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const { hasUnread } = useNotifications();
  const { items } = useCartOperations();
  const cartItemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.border,
          height: verticalScale(80),
          width: '100%',
          paddingBottom: verticalScale(8),
          paddingTop: verticalScale(4),
        },
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.black,
        tabBarLabelStyle: {
          fontFamily: 'Inter-Regular',
          fontSize: verticalScale(12),
        },
      }}>
      {tabs.map((tab, index) => (
        <Tabs.Screen
          key={index}
          name={tab.name}
          options={{
            title: t(`common.${tab.label.toLowerCase()}`),
            tabBarIcon: ({ color, focused }) => (
              <View style={{ alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ marginBottom: verticalScale(6), paddingHorizontal: scale(4) }}>
                  <tab.icon
                    size={verticalScale(20)}
                    color={focused ? theme.colors.primary : theme.colors.black}
                    stroke={focused ? theme.colors.primary : theme.colors.black}
                    fill={focused ? theme.colors.primary : 'transparent'}
                  />
                  {tab.name === 'cart' && cartItemCount > 0 && (
                    <View style={{
                      position: 'absolute',
                      top: -verticalScale(8),
                      right: -scale(8),
                      backgroundColor: theme.colors.primary,
                      borderRadius: scale(10),
                      minWidth: scale(16),
                      height: scale(16),
                      justifyContent: 'center',
                      alignItems: 'center',
                      paddingHorizontal: scale(4),
                    }}>
                      <Text style={{
                        color: theme.colors.white,
                        fontSize: scale(10),
                        fontFamily: 'Inter-SemiBold',
                      }}>
                        {cartItemCount}
                      </Text>
                    </View>
                  )}
                </View>
                {focused && (
                  <View
                    style={{
                      width: scale(4),
                      height: scale(4),
                      borderRadius: scale(2),
                      backgroundColor: theme.colors.primary,
                      position: 'absolute',
                      bottom: -verticalScale(25),

                    }}
                  />
                )}
              </View>
            ),
          }}
        />
      ))}

      {/* Optional Notifications or Settings Tab */}
      {/* <Tabs.Screen
        name="notifications"
        options={{
          title: t('common.notifications'),
          tabBarIcon: ({ color }) => (
            <View>
              <Bell size={scale(24)} color={color} />
              {hasUnread && (
                <View
                  style={{
                    position: 'absolute',
                    top: -4,
                    right: -4,
                    width: scale(6),
                    height: scale(8),
                    backgroundColor: theme.colors.error,
                  }}
                />
              )}
            </View>
          ),
        }}
      />

      <Tabs.Screen
        name="settings"
        options={{
          title: t('common.settings'),
          tabBarIcon: ({ color }) => (
            <Settings size={scale(24)} color={color} />
          ),
        }}
      /> */}
    </Tabs>
  );
}
