import { View, Text, StyleSheet, Switch, TouchableOpacity, ScrollView } from 'react-native';
import { useTheme } from '@/context/ThemeContext';
import { useLanguage } from '@/context/LanguageContext';
import { Moon, Globe, Bell, Shield, CircleHelp as HelpCircle, LogOut } from 'lucide-react-native';

export default function SettingsScreen() {
  const { theme, isDark, toggleTheme } = useTheme();
  const { locale, setLocale, t } = useLanguage();

  type SettingItem = {
    icon: React.ReactElement;
    title: string;
    type: 'switch' | 'select' | 'navigate' | 'button';
    value?: boolean | string;
    onChange?: () => void;
    danger?: boolean;
  };

  const settingsGroups: { title: string; settings: SettingItem[] }[] = [
    {
      title: 'Preferences',
      settings: [
        {
          icon: <Moon size={24} color={theme.colors.primary} />,
          title: 'Dark Mode',
          type: 'switch',
          value: isDark,
          onChange: toggleTheme,
        },
        {
          icon: <Globe size={24} color={theme.colors.secondary} />,
          title: 'Language',
          type: 'select',
          value: locale === 'en' ? 'English' : 'Español',
          onChange: () => {
            const newLocale = locale === 'en' ? 'es' : 'en';
            if (newLocale && typeof newLocale === 'string') {
              setLocale(newLocale);
            }
          },
        },
        {
          icon: <Bell size={24} color={theme.colors.warning} />,
          title: 'Notifications',
          type: 'navigate',
        },
      ],
    },
    {
      title: 'Security',
      settings: [
        {
          icon: <Shield size={24} color={theme.colors.error} />,
          title: 'Privacy Settings',
          type: 'navigate',
        },
      ],
    },
    {
      title: 'Support',
      settings: [
        {
          icon: <HelpCircle size={24} color={theme.colors.primary} />,
          title: 'Help Center',
          type: 'navigate',
        },
        {
          icon: <LogOut size={24} color={theme.colors.error} />,
          title: 'Sign Out',
          type: 'button',
          danger: true,
        },
      ],
    },
  ];

  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.text }]}>Settings</Text>
      </View>

      {settingsGroups.map((group, groupIndex) => (
        <View key={groupIndex} style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>{group.title}</Text>
          <View
            style={[
              styles.settingsGroup,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
            ]}>
            {group.settings.map((setting, settingIndex) => (
              <TouchableOpacity
                key={settingIndex}
                style={[
                  styles.settingItem,
                  settingIndex < group.settings.length - 1 && {
                    borderBottomWidth: 1,
                    borderBottomColor: theme.colors.border,
                  },
                ]}
                onPress={
                  setting.type === 'select' || setting.type === 'navigate' ? setting.onChange : undefined
                }>
                <View style={styles.settingContent}>
                  {setting.icon}
                  <Text
                    style={[
                      styles.settingText,
                      { color: setting.danger ? theme.colors.error : theme.colors.text },
                    ]}>
                    {setting.title}
                  </Text>
                </View>
                {setting.type === 'switch' && (
                  <Switch
                    value={typeof setting.value === 'boolean' ? setting.value : false}
                    onValueChange={setting.onChange}
                    trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
                  />
                )}
                {setting.type === 'select' && (
                  <Text style={[styles.settingValue, { color: theme.colors.textSecondary }]}>
                    {typeof setting.value === 'string' ? setting.value : ''}
                  </Text>
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 20,
    paddingTop: 60,
  },
  title: {
    fontSize: 24,
    fontFamily: 'Poppins-SemiBold',
  },
  section: {
    padding: 20,
    paddingTop: 0,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: 'Poppins-Medium',
    marginBottom: 12,
  },
  settingsGroup: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  settingContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  settingText: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    marginLeft: 12,
  },
  settingValue: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
  },
});