import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useMemo, useRef } from 'react';
import { Linking, Share } from 'react-native';

import { useSideNavStore } from '@/store/sideNavStore';
import { successNotificationHaptic } from '@/utils/haptic';

import type { Banner, ProfileSummary, ProTip } from '@/schemas/home';
import { interestsApi } from '@/api/interests';
import { hasHttpStatus } from '@/api/client/errorHandler';
import { queryKeys } from '@/hooks/queries/queryKeys';
import { interestCardState } from '@/utils/interest';
import { openDiscover } from '@/utils/navigation';
import { notify } from '@/utils/notify';

const APP_SHARE_MESSAGE =
  'I’m using Restart Matrimony to find meaningful second chances. Join me: https://restartmatrimony.app';

async function share(message: string): Promise<void> {
  try {
    await Share.share({ message });
  } catch {
    notify('Couldn’t open share sheet');
  }
}

/**
 * Every navigation / side effect Home can trigger, in one place.
 * Screens stay declarative; wiring a real destination later is a one-line change here.
 */
export function useHomeActions() {
  const queryClient = useQueryClient();
  // Ids with a send in flight, and ids known to be sent during this session.
  // The feed data can lag behind (and cards remount), so these stop a second
  // tap from re-posting and tripping the server's 409 "already pending".
  const pendingRef = useRef<Set<string>>(new Set());
  const sentRef = useRef<Set<string>>(new Set());

  return useMemo(
    () => ({
      openDiscover,
      openMenu: () => useSideNavStore.getState().openSideNav(),
      openNotifications: () => router.push('/notifications'),
      openLikedProfiles: () => router.push('/screen/liked-profiles'),
      openSavedProfiles: () => router.push('/screen/saved-profiles'),
      openInterests: () => router.push('/screen/interests-profile'),
      openMyProfile: () => router.push('/profile'),
      openRestartMeter: () => router.push('/screen/restart-meter'),
      openRecentActivity: () => router.push('/screen/home/recent-activity'),
      upgradePlan: () => router.push('/settings/premium'),
      uploadMedia: () => router.push('/edit-profile/photos'),
      openProfile: (profile: ProfileSummary) => router.push({ pathname: '/screen/profile/[id]', params: { id: profile.id } }),
      openTip: (tip: ProTip) => router.push({ pathname: '/screen/article/[id]', params: { id: tip.id } }),
      /** Resolves true when the profile is now in "interest sent" state. */
      sendInterest: async (profile: ProfileSummary): Promise<boolean> => {
        const state = interestCardState(profile.interestStatus);
        if (state === 'received') {
          notify('Interest received', `Open ${profile.name}’s profile to respond.`);
          return false;
        }
        if (state === 'sent' || state === 'accepted' || sentRef.current.has(profile.id)) {
          notify('Interest already sent', `You already sent an interest to ${profile.name}.`);
          return true;
        }
        if (pendingRef.current.has(profile.id)) return false;

        pendingRef.current.add(profile.id);
        try {
          await interestsApi.sendInterest({ toUserId: profile.id });
          sentRef.current.add(profile.id);
          successNotificationHaptic();
          notify('Interest sent', `We’ll let you know when ${profile.name} responds.`);
          void queryClient.invalidateQueries({ queryKey: queryKeys.home.feed() });
          void queryClient.invalidateQueries({ queryKey: queryKeys.interests.all });
          return true;
        } catch (error) {
          if (hasHttpStatus(error, 409)) {
            // Already pending on the server (sent earlier / from another
            // screen) — that's a success state for the UI, not a failure.
            sentRef.current.add(profile.id);
            notify('Interest already sent', `You already sent an interest to ${profile.name}.`);
            void queryClient.invalidateQueries({ queryKey: queryKeys.home.feed() });
            void queryClient.invalidateQueries({ queryKey: queryKeys.interests.all });
            return true;
          }
          notify('Couldn’t send interest. Please try again.');
          return false;
        } finally {
          pendingRef.current.delete(profile.id);
        }
      },
      bannerAction: (banner: Banner) => {
        switch (banner.action) {
          case 'chat':
            router.push('/messages');
            return;
          case 'match':
            openDiscover();
            return;
          case 'upgrade':
            router.push('/settings/premium');
            return;
          case 'verify':
            router.push('/settings/kyc');
            return;
          case 'none':
            return;
        }
      },
      shareApp: () => void share(APP_SHARE_MESSAGE),
      /** Opens WhatsApp (or its web page) with the invite ready to send. */
      shareOnWhatsApp: () => {
        Linking.openURL(`https://wa.me/?text=${encodeURIComponent(APP_SHARE_MESSAGE)}`).catch(
          () => void share(APP_SHARE_MESSAGE),
        );
      },
      shareProfile: (name: string) => void share(`Check out ${name}’s profile on Restart Matrimony: https://restartmatrimony.app`),
    }),
    [queryClient],
  );
}
