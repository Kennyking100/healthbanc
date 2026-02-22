import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { useTheme } from '@/context/ThemeContext';
import { useLanguage } from '@/context/LanguageContext';
import { useNotifications } from '@/context/NotificationContext';
import { Bell, Calendar, Pill as Pills, FileText, CircleAlert as AlertCircle } from 'lucide-react-native';
import { Button } from '@/components/Button';
import Header from '@/components/ui/header';

export default function NotificationsScreen() {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const { notifications, markAllAsRead } = useNotifications();

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'appointment':
        return <Calendar size={24} color={theme.colors.primary} />;
      case 'medication':
        return <Pills size={24} color={theme.colors.warning} />;
      case 'report':
        return <FileText size={24} color={theme.colors.secondary} />;
      default:
        return <AlertCircle size={24} color={theme.colors.error} />;
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.white }]}>

      <View style={styles.header}>
        <Header title={t('common.notifications')} />
        <View style={{ flex: 1, backgroundColor: theme.colors.background, paddingTop: 10 }}>
          <View style={styles.headerTop}>
            <Text style={[styles.title, { color: theme.colors.text }]}>
              {/* {t('common.notifications')} */}
            </Text>
            <TouchableOpacity onPress={markAllAsRead}>
              <Text style={[styles.markRead, { color: theme.colors.primary }]}>Mark all as read</Text>
            </TouchableOpacity>
          </View>
          {notifications.length === 0 ? (
            <View style={styles.emptyState}>
              <Bell size={48} color={theme.colors.textSecondary} />
              <Text style={[styles.emptyTitle, { color: theme.colors.text }]}>No notifications</Text>
              <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
                You're all caught up! Check back later for updates.
              </Text>
            </View>
          ) : (
            <FlatList
              data={notifications}
              keyExtractor={(item: any) => String(item?.id ?? Math.random())}
              renderItem={({ item }: any) => (
                <TouchableOpacity
                  style={[
                    styles.notificationItem,
                    { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
                  ]}
                >
                  <View style={styles.notificationContent}>
                    {getNotificationIcon(item?.data?.type)}
                    <View style={styles.notificationText}>
                      <Text style={[styles.notificationTitle, { color: theme.colors.text }]}>
                        {item?.title || 'Notification'}
                      </Text>
                      <Text style={[styles.notificationBody, { color: theme.colors.textSecondary }]}>
                        {item?.body || ''}
                      </Text>
                      {!!item?.timestamp && (
                        <Text style={[styles.notificationTime, { color: theme.colors.textSecondary }]}>
                          {/* TODO: format relative time */}
                        </Text>
                      )}
                    </View>
                  </View>
                </TouchableOpacity>
              )}
              contentContainerStyle={styles.listContent}
            />
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 60,
    flex: 1,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontFamily: 'Poppins-SemiBold',
  },
  markRead: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
  },
  listContent: {
    padding: 20,
  },
  notificationItem: {
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
  },
  notificationContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  notificationText: {
    flex: 1,
    marginLeft: 12,
  },
  notificationTitle: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 4,
  },
  notificationBody: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    marginBottom: 8,
  },
  notificationTime: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyTitle: {
    fontSize: 20,
    fontFamily: 'Poppins-SemiBold',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
    maxWidth: 250,
  },
});