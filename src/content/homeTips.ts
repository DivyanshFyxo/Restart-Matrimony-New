import type { Href } from 'expo-router';

import chatTip from '@assets/images/tips/tip-chat.jpg';
import familyTip from '@assets/images/tips/tip-family.jpg';
import meetTip from '@assets/images/tips/tip-meet.jpg';
import photoTip from '@assets/images/tips/tip-photo.jpg';
import storyTip from '@assets/images/tips/tip-story.jpg';
import type { ProTip } from '@/schemas/home';

export type ArticleSection = { heading: string; paragraphs: string[] };

/** A picture tip on Home that opens as an article. */
export type Article = ProTip & {
  intro: string;
  sections: ArticleSection[];
  /** Where to put the advice to use. */
  action: { label: string; href: Href };
};

/** The articles on Home, in display order. */
export const ARTICLES: Article[] = [
  {
    id: 'home-tip-photo',
    title: 'Let your smile speak first',
    description: 'Add a few recent, well-lit photos that look like you today.',
    image: photoTip,
    intro:
      'People see your photo before they read a single word. It does not have to be perfect. It only has to be you, as you look now.',
    sections: [
      {
        heading: 'Start with one clear face photo',
        paragraphs: [
          'Your main photo should show your face without sunglasses, a mask or a heavy filter. Stand near a window or go outside in the morning, and let the light fall on your face instead of behind you.',
          'Ask a friend or your sister to take it. You will smile more easily at someone you know than at your own phone.',
        ],
      },
      {
        heading: 'Show a little of your life',
        paragraphs: [
          'Add two or three more photos after that. One full-length photo, one at a family function, and one doing something you enjoy, such as cooking, walking or playing with your dog.',
          'These give the other person something to ask about, which makes the first message much easier.',
        ],
      },
      {
        heading: 'Leave these out',
        paragraphs: [
          'Skip group photos where nobody can tell which one is you, and photos from ten years ago. Do not post pictures of your children, and crop out anyone who has not agreed to be there.',
          'If an old wedding photo is the best one you have, take a new one this weekend. A new chapter deserves a new picture.',
        ],
      },
    ],
    action: { label: 'Add your photos', href: '/screen/update-profile/gellery' },
  },
  {
    id: 'home-tip-story',
    title: 'Tell your story honestly',
    description: 'A few true lines about you say more than a perfect bio.',
    image: storyTip,
    intro:
      'Many people get stuck on the “About me” box, most of all when there is a past marriage to mention. You do not need to explain everything. A few honest lines are enough.',
    sections: [
      {
        heading: 'Write the way you talk',
        paragraphs: [
          '“I am a simple, caring person” could be about anyone. “I make tea for the whole house at six and I never miss a cricket match” could only be about you.',
          'Think of three small, true things: how you spend a Sunday, what makes you laugh, and what your friends come to you for. That is already a good profile.',
        ],
      },
      {
        heading: 'Mention the past in one line',
        paragraphs: [
          'Say it plainly and move on. For example: “I was married for six years and have been on my own since 2022.” If you have children, say that too, and whether they live with you.',
          'Keep the reasons for a later conversation, and do not blame anyone. The right person will ask when the time is right.',
        ],
      },
      {
        heading: 'Say what you hope for',
        paragraphs: [
          'A long list of demands pushes people away. One or two things that truly matter bring the right ones closer, such as living near your parents or being kind to your child.',
          'Read it aloud once before you save it. If it sounds like you, it is ready.',
        ],
      },
    ],
    action: { label: 'Write about yourself', href: '/screen/update-profile/aboutMeinfo' },
  },
  {
    id: 'home-tip-chat',
    title: 'Start with a real question',
    description: 'Ask about something in their profile instead of just “Hi”.',
    image: chatTip,
    intro:
      '“Hi” is easy to send and just as easy to ignore. One question about something they wrote shows that you read their profile, and gives them something to answer.',
    sections: [
      {
        heading: 'Find one detail and ask about it',
        paragraphs: [
          'Look at their photos, their work and their interests. Then ask something that needs more than a yes or no.',
          'Try “You wrote that you love old Hindi songs. Which one do you play again and again?” or “How did you end up moving from Jaipur to Pune?”',
        ],
      },
      {
        heading: 'Give a little back',
        paragraphs: [
          'A chat should not feel like an interview. After they answer, share something of your own before you ask the next question.',
          'Salary, property and the reasons for a divorce can wait. Those talks matter, but they go better once you are both comfortable.',
        ],
      },
      {
        heading: 'Be patient with silence',
        paragraphs: [
          'People have jobs, children and bad days. If there is no reply, one friendly message after a few days is fine. After that, let it go.',
          'If you are the one who is not interested, say so kindly. “I do not think we are a match, but I wish you well” takes ten seconds and saves someone days of wondering.',
        ],
      },
    ],
    action: { label: 'Open your messages', href: '/messages' },
  },
  {
    id: 'home-tip-meet',
    title: 'Meet somewhere public',
    description: 'Pick a busy café first, and tell someone you trust.',
    image: meetTip,
    intro:
      'The first meeting is only to find out if talking feels as easy in person. Keep it short, keep it public, and you can both relax.',
    sections: [
      {
        heading: 'Before you go',
        paragraphs: [
          'Have a video call first. You will know quickly whether the person matches the profile.',
          'Choose a café or restaurant that is busy in the daytime. Tell a friend or family member who you are meeting, where, and when you expect to be home. Sharing your live location with them is a good idea too.',
        ],
      },
      {
        heading: 'While you are there',
        paragraphs: [
          'Travel there and back on your own, so you can leave whenever you like. Plan for about an hour. If it goes well, you can always meet again.',
          'Talk about everyday life: work, family, food, how you both spend a free evening. Notice how they listen, and how they treat the person serving you.',
        ],
      },
      {
        heading: 'Know when to say no',
        paragraphs: [
          'Never send money, bank details or an OTP to someone you met online, however sad the story is. A person who is serious about marriage will not ask.',
          'If anything feels wrong, leave. You do not owe anyone an explanation. Stop replying, keep the messages, and write to our support team so we can look into it.',
        ],
      },
    ],
    action: { label: 'Get safety help', href: '/settings/help' },
  },
  {
    id: 'home-tip-family',
    title: 'Bring your family along gently',
    description: 'Talk to your parents and children early, one small step at a time.',
    image: familyTip,
    intro:
      'A second marriage changes life for the people around you as well. They may need more time than you do, and that is normal.',
    sections: [
      {
        heading: 'Talk to your parents first',
        paragraphs: [
          'Choose a quiet evening, not a family function. Tell them that you are ready to look for someone, and why it matters to you.',
          'They may worry about what people will say, or about seeing you hurt again. Listen first. You can hear their worry and still make your own decision.',
        ],
      },
      {
        heading: 'Let children set the pace',
        paragraphs: [
          'Children often fear losing their place with you, or think that someone is coming to replace their mother or father. Tell them clearly that neither will happen.',
          'Wait until you are both serious before you introduce anyone. Make the first meeting short and easy, like an ice cream or a walk in the park, and do not ask them to say “Mummy” or “Papa”.',
        ],
      },
      {
        heading: 'Bring the two families together slowly',
        paragraphs: [
          'Start with tea at home rather than a big gathering. A few people, an hour or two, and no talk of dates yet.',
          'Before that, agree between the two of you on the big things: where you will live, how you will handle money, and how you will raise the children. It is much easier to answer questions when you both give the same answer.',
        ],
      },
    ],
    action: { label: 'Add your family details', href: '/screen/update-profile/FamilyInfo' },
  },
];

const WORDS_PER_MINUTE = 200;

export function readingMinutes({ intro, sections }: Article): number {
  const text = [intro, ...sections.flatMap((s) => [s.heading, ...s.paragraphs])].join(' ');
  return Math.max(1, Math.round(text.split(/\s+/).length / WORDS_PER_MINUTE));
}
