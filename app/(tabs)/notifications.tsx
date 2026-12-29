import {useCallback, useMemo, useState} from 'react';
import {RefreshControl, SectionList, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {
  MarkAllReadSheet,
  NotificationHeader,
  NotificationItem,
  NotificationSectionHeader,
  NotificationTabs,
  type MarkAllReadStage,
  type NotificationTabKey,
} from '@/components/notifications';
import {EmptyScene} from '@/components/ui/EmptyScene';
import {Skeleton} from '@/components/ui/Skeleton';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotificationUnreadCount,
  useNotifications,
} from '@/api/notifications/hooks/useNotifications';
import {getNotificationDay, type NotificationItem as NotificationItemType} from '@/components/notifications/notification.types';
import {matchesQuery} from '@/utils/search';
import {useAppTheme} from '@/theme/useAppTheme';
import {useNotificationsStore} from '@/api/notifications/store/notifications.store';
import {useReceivedInterests} from '@/api/profile/hooks/useProfile';
import {useRouter} from 'expo-router';

type NotificationSection = {title: string; data: NotificationItemType[]};

export default function NotificationsScreen() {
  const {colors, spacing, isTablet, ms} = useAppTheme();
  const insets = useSafeAreaInsets();
  const calendarDays = useMemo(() => {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    return {today: today.toDateString(), yesterday: yesterday.toDateString()};
  }, []);
  const [activeTab, setActiveTab] = useState<NotificationTabKey>('all');
  const [query, setQuery] = useState('');
  const notificationsQuery = useNotifications({page: 1, limit: 20, unreadOnly: false});
  const hasInterestNotifications = notificationsQuery.data?.items.some((item) => item.type === 'interest_received') ?? false;
  const receivedInterestsQuery = useReceivedInterests(1, hasInterestNotifications, hasInterestNotifications);
  const router = useRouter();
  const unreadQuery = useNotificationUnreadCount();
  const markReadMutation = useMarkNotificationRead();
  const markAllMutation = useMarkAllNotificationsRead();
  const storedNotifications = useNotificationsStore((state) => state.items);
  const normalizedQuery = query.trim().toLowerCase();

  const notificationItems = notificationsQuery.data?.items ?? storedNotifications;
  const receivedInterests = receivedInterestsQuery.data?.items;
  const notifications = useMemo(() => notificationItems.map((item) => {
    const detail = item.data ?? {};
    const type = item.type.startsWith('interest') ? 'interest'
      : item.type.startsWith('like') || item.type === 'profile_liked' ? 'like'
        : item.type.startsWith('match') ? 'match' : 'system';
    const interestId = typeof detail.interestId === 'string' ? detail.interestId : undefined;
    const receivedInterest = interestId ? receivedInterests?.find((interest) => interest.id === interestId) : undefined;
    const profileId = (typeof detail.fromUserId === 'string' ? detail.fromUserId
      : typeof detail.userId === 'string' ? detail.userId
        : typeof detail.profileId === 'string' ? detail.profileId
          : receivedInterest?.sender?.id);
    const createdAt = new Date(item.createdAt);
    const day = Number.isNaN(createdAt.getTime()) ? 'Earlier'
      : createdAt.toDateString() === calendarDays.today ? 'Today'
        : createdAt.toDateString() === calendarDays.yesterday ? 'Yesterday'
          : createdAt.toLocaleDateString(undefined, {month: 'short', day: 'numeric'});
    const time = Number.isNaN(createdAt.getTime()) ? '' : createdAt.toLocaleTimeString(undefined, {hour: 'numeric', minute: '2-digit'});
    return {
      id: item.id,
      type,
      name: typeof detail.name === 'string' ? detail.name : receivedInterest?.sender?.name ?? item.title,
      description: item.body,
      timestamp: time ? `${day} at ${time}` : day,
      isRead: item.isRead,
      ...(typeof detail.profilePhoto === 'string' ? {avatarUri: detail.profilePhoto} : receivedInterest?.sender?.profilePhoto ? {avatarUri: receivedInterest.sender.profilePhoto} : {}),
      ...(profileId ? {profileId} : {}),
      ...(interestId ? {interestId} : {}),
    } satisfies NotificationItemType;
  }), [calendarDays, notificationItems, receivedInterests]);

  const filtered = useMemo(
    () => notifications.filter((item) => matchesQuery(item, normalizedQuery, { textKey: "description" })),
    [notifications, normalizedQuery],
  );

  const unreadCount = useMemo(
    () => unreadQuery.data ?? notificationsQuery.data?.unreadCount ?? notifications.reduce((sum, item) => sum + (item.isRead ? 0 : 1), 0),
    [notifications, notificationsQuery.data?.unreadCount, unreadQuery.data],
  );

  const sections = useMemo<NotificationSection[]>(() => {
    const source =
      activeTab === 'unread'
        ? filtered.filter((item) => !item.isRead)
        : activeTab === 'read'
          ? filtered.filter((item) => item.isRead)
          : filtered;

    const grouped = new Map<string, NotificationItemType[]>();
    for (const item of source) {
      const title = getNotificationDay(item.timestamp);
      const group = grouped.get(title);
      if (group) group.push(item);
      else grouped.set(title, [item]);
    }
    return Array.from(grouped, ([title, data]) => ({title, data}));
  }, [activeTab, filtered]);

  const markAsRead = (item: NotificationItemType) => {
    if (item.isRead) return;
    markReadMutation.mutate(item.id);
  };

  const openNotification = (item: NotificationItemType) => {
    markAsRead(item);
    if (item.profileId) router.push({
      pathname: '/screen/profile/[id]',
      params: { id: item.profileId, ...(item.interestId ? { interestId: item.interestId } : {}) },
    });
  };

  const [markAllStage, setMarkAllStage] = useState<MarkAllReadStage | null>(null);
  // Kept from when the sheet opened: the live count drops to 0 while saving.
  const [markAllCount, setMarkAllCount] = useState(0);
  const askMarkAll = () => {
    setMarkAllCount(unreadCount);
    setMarkAllStage('confirm');
  };
  const closeMarkAll = useCallback(() => setMarkAllStage(null), []);
  const markAllRead = () => {
    setMarkAllStage('saving');
    markAllMutation.mutate(undefined, {
      onSuccess: () => setMarkAllStage('done'),
      onError: () => setMarkAllStage('error'),
    });
  };

  // Spinner only for an explicit pull-to-refresh — tab switches and focus
  // refetches update silently from cache, like WhatsApp/Instagram.
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([notificationsQuery.refetch(), unreadQuery.refetch()]);
    } finally {
      setRefreshing(false);
    }
  };

  const refreshControl = (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={() => void onRefresh()}
      tintColor={colors.primary}
      colors={[colors.primary]}
    />
  );

  const isSearching = normalizedQuery.length > 0;

  const emptyState = isSearching ? (
    <EmptyScene
      bottomInset={ms(64)}
      art="search"
      title="Nothing found"
      message={`No notification mentions “${query.trim()}”. Try another name or word.`}
      action={{label: 'Clear search', onPress: () => setQuery('')}}
    />
  ) : activeTab === 'unread' ? (
    <EmptyScene
      bottomInset={ms(64)}
      art="mailbox"
      title="Nothing new right now"
      message="You have read every notification."
    />
  ) : activeTab === 'read' ? (
    <EmptyScene
      bottomInset={ms(64)}
      art="mailbox"
      title="Nothing read yet"
      message="Notifications move here after you open them."
    />
  ) : (
    <EmptyScene
      bottomInset={ms(64)}
      art="bell"
      title="All quiet for now"
      message="We will let you know when someone likes you, sends an interest or accepts yours."
    />
  );

  return (
    <View style={{flex: 1, backgroundColor: colors.background}}>
      {/* Constrain the list on tablets / large web viewports. */}
      <View
        style={{
          flex: 1,
          minHeight: 0,
          width: '100%',
          maxWidth: isTablet ? 720 : undefined,
          alignSelf: 'center',
        }}
      >
        <NotificationHeader
          query={query}
          onQueryChange={setQuery}
          unreadCount={unreadCount}
          onMarkAllRead={askMarkAll}
        />
        <NotificationTabs
          activeTab={activeTab}
          onTabChange={setActiveTab}
          unreadCount={unreadCount}
        />
        <SectionList
          style={{flex: 1, minHeight: 0}}
          sections={sections}
          keyExtractor={(item) => item.id}
          renderItem={({item, index}) => (
            <NotificationItem item={item} index={index} onPress={openNotification} />
          )}
          renderSectionHeader={({section}) => (
            <NotificationSectionHeader title={section.title} count={section.data.length} />
          )}
          stickySectionHeadersEnabled
          refreshControl={refreshControl}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={{
            flexGrow: sections.length > 0 ? 0 : 1,
            paddingTop: spacing.xs,
            paddingBottom: insets.bottom + spacing.xxl,
          }}
          ListEmptyComponent={
            notificationsQuery.isError ? (
              <EmptyScene
                bottomInset={ms(64)}
                art="offline"
                title="We lost the connection"
                message="Your notifications could not be loaded. Check your internet and try again."
                action={{
                  label: 'Try again',
                  onPress: () => void notificationsQuery.refetch(),
                  loading: notificationsQuery.isFetching,
                }}
              />
            ) : notificationsQuery.isPending ? (
              <View style={{width: '100%', paddingHorizontal: spacing.lg, paddingTop: spacing.sm}}>
                {Array.from({length: 8}, (_, index) => (
                  <View
                    key={index}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'flex-start',
                      gap: spacing.md,
                      paddingVertical: spacing.md,
                    }}
                  >
                    <Skeleton width={52} height={52} radius={26} />
                    <View style={{flex: 1, gap: spacing.sm, paddingTop: 2}}>
                      <Skeleton width={`${38 + (index % 3) * 12}%`} height={14} />
                      <Skeleton width={`${72 + (index % 2) * 14}%`} height={12} />
                      <Skeleton width="34%" height={10} radius={6} />
                    </View>
                  </View>
                ))}
              </View>
            ) : (
              emptyState
            )
          }
        />
      </View>
      <MarkAllReadSheet
        stage={markAllStage}
        unreadCount={markAllCount}
        onConfirm={markAllRead}
        onClose={closeMarkAll}
      />
    </View>
  );
}
