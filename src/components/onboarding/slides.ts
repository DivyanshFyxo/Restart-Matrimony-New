export type OnboardingSlide = {
  key: string;
  title: string;
  description: string;
  /** Local asset id from require(). */
  image: number;
};

export const ONBOARDING_SLIDES: readonly OnboardingSlide[] = [
  {
    key: 'express',
    title: 'Express Your Requirement',
    description:
      'Chat with our advanced AI, Express your requirements in detail and let our AI pick the best match for you.',
    image: require('@assets/onboarding/wedding_1.png'),
  },
  {
    key: 'swipe',
    title: 'Swipe & Select',
    description: 'Swipe to select the best one for you and send a chat request.',
    image: require('@assets/onboarding/wedding_3.png'),
  },
  {
    key: 'love',
    title: 'Fall In Love Again',
    description:
      'Find your best match chat call and fall in love again. Restart your life again with Restart Matrimony',
    image: require('@assets/onboarding/wedding_2.png'),
  },
];
