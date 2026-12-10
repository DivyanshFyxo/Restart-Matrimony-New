import { router } from 'expo-router';
import { useMemo } from 'react';
import { Share } from 'react-native';

import { useSideNavStore } from '@/store/sideNavStore';
import { successNotificationHaptic } from '@/utils/haptic';

import type { Banner, ProfileSummary, ProTip } from '@/schemas/home';
import { interestsApi } from '@/api/interests';
import { comingSoon, notify } from '@/utils/notify';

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
  return useMemo(
    () => ({
      openMenu: () => useSideNavStore.getState().openSideNav(),
      openNotifications: () => router.push('/notifications'),
      openFavorites: () => router.push('/favorites'),
      openRecentActivity: () => router.push('/screen/home/recent-activity'),
      editProfile: () => router.push('/edit-profile'),
      completeKyc: () => router.push('/settings/kyc'),
      upgradePlan: () => router.push('/settings/payments'),
      uploadMedia: () => router.push('/edit-profile/photos'),
      openProfile: (profile: ProfileSummary) => router.push({ pathname: '/screen/profile/[id]', params: { id: profile.id } }),
      openTip: (tip: ProTip) => comingSoon(tip.title),
      sendInterest: (profile: ProfileSummary) => {
        void interestsApi.sendInterest({ toUserId: profile.id })
          .then(() => {
            successNotificationHaptic();
            notify('Interest sent', `We’ll let you know when ${profile.name} responds.`);
          })
          .catch(() => notify('Couldn’t send interest. Please try again.'));
      },
      bannerAction: (banner: Banner) => {
        switch (banner.action) {
          case 'chat':
            router.push('/messages');
            return;
          case 'upgrade':
            comingSoon('Premium plans');
            return;
          case 'verify':
            comingSoon('KYC verification');
            return;
          case 'none':
            return;
        }
      },
      shareApp: () => void share(APP_SHARE_MESSAGE),
      shareProfile: (name: string) => void share(`Check out ${name}’s profile on Restart Matrimony: https://restartmatrimony.app`),
    }),
    [],
  );
}
