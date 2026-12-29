import type { FC } from "react";
import type { SvgProps } from "react-native-svg";

import AboutSvg from "@assets/icons/app/about.svg";
import BellSvg from "@assets/icons/app/bell.svg";
import BookmarkSvg from "@assets/icons/app/bookmark.svg";
import ChatSvg from "@assets/icons/app/chat.svg";
import ClosenessSvg from "@assets/icons/app/closeness.svg";
import CrownSvg from "@assets/icons/app/crown.svg";
import EducationSvg from "@assets/icons/app/education.svg";
import FaithSvg from "@assets/icons/app/faith.svg";
import FamilySvg from "@assets/icons/app/family.svg";
import HeartSvg from "@assets/icons/app/heart.svg";
import HeightSvg from "@assets/icons/app/height.svg";
import HorizonSvg from "@assets/icons/app/horizon.svg";
import IdCardSvg from "@assets/icons/app/id-card.svg";
import InterestsSvg from "@assets/icons/app/interests.svg";
import LetterSvg from "@assets/icons/app/letter.svg";
import LifestyleSvg from "@assets/icons/app/lifestyle.svg";
import LocationSvg from "@assets/icons/app/location.svg";
import MeterSvg from "@assets/icons/app/meter.svg";
import MirrorSvg from "@assets/icons/app/mirror.svg";
import PeopleSvg from "@assets/icons/app/people.svg";
import PhotosSvg from "@assets/icons/app/photos.svg";
import ResolveSvg from "@assets/icons/app/resolve.svg";
import RingsSvg from "@assets/icons/app/rings.svg";
import SettingsSvg from "@assets/icons/app/settings.svg";
import ShareSvg from "@assets/icons/app/share.svg";
import SignpostSvg from "@assets/icons/app/signpost.svg";
import SproutSvg from "@assets/icons/app/sprout.svg";
import TrustSvg from "@assets/icons/app/trust.svg";
import ValuesSvg from "@assets/icons/app/values.svg";
import VerifySvg from "@assets/icons/app/verify.svg";
import VideoSvg from "@assets/icons/app/video.svg";
import StarSvg from "@assets/icons/app/star.svg";
import LogoutSvg from "@assets/icons/app/logout.svg";
import SunSvg from "@assets/icons/app/sun.svg";
import MoonSvg from "@assets/icons/app/moon.svg";
import SupportSvg from "@assets/icons/app/support.svg";
import ChevronSvg from "@assets/icons/app/chevron.svg";
import PlaneSvg from "@assets/icons/app/plane.svg";
import FilterSvg from "@assets/icons/app/filter.svg";
import BackSvg from "@assets/icons/app/back.svg";
import BookmarkFilledSvg from "@assets/icons/app/bookmark-filled.svg";
import CalendarSvg from "@assets/icons/app/calendar.svg";
import CloseSvg from "@assets/icons/app/close.svg";
import FlameSvg from "@assets/icons/app/flame.svg";
import LanguageSvg from "@assets/icons/app/language.svg";
import OfflineSvg from "@assets/icons/app/offline.svg";
import QuoteSvg from "@assets/icons/app/quote.svg";
import VerifiedSvg from "@assets/icons/app/verified.svg";
import WorkSvg from "@assets/icons/app/work.svg";
import CheckSvg from "@assets/icons/app/check.svg";
import ArrowSvg from "@assets/icons/app/arrow.svg";
import PlusSvg from "@assets/icons/app/plus.svg";
import MenuSvg from "@assets/icons/app/menu.svg";
import EditSvg from "@assets/icons/app/edit.svg";
import PhoneSvg from "@assets/icons/app/phone.svg";
import MailSvg from "@assets/icons/app/mail.svg";
import CameraSvg from "@assets/icons/app/camera.svg";
import PersonSvg from "@assets/icons/app/person.svg";
import MaleSvg from "@assets/icons/app/male.svg";
import FemaleSvg from "@assets/icons/app/female.svg";
import CitySvg from "@assets/icons/app/city.svg";
import MapSvg from "@assets/icons/app/map.svg";
import HomeSvg from "@assets/icons/app/home.svg";
import WeightSvg from "@assets/icons/app/weight.svg";
import BloodSvg from "@assets/icons/app/blood.svg";
import HealthSvg from "@assets/icons/app/health.svg";
import BranchSvg from "@assets/icons/app/branch.svg";
import CollegeSvg from "@assets/icons/app/college.svg";
import IncomeSvg from "@assets/icons/app/income.svg";
import DietSvg from "@assets/icons/app/diet.svg";
import SmokeSvg from "@assets/icons/app/smoke.svg";
import DrinkSvg from "@assets/icons/app/drink.svg";
import PawSvg from "@assets/icons/app/paw.svg";
import BagSvg from "@assets/icons/app/bag.svg";
import MusicSvg from "@assets/icons/app/music.svg";
import BallSvg from "@assets/icons/app/ball.svg";
import GameSvg from "@assets/icons/app/game.svg";
import BrushSvg from "@assets/icons/app/brush.svg";
import BookSvg from "@assets/icons/app/book.svg";
import YogaSvg from "@assets/icons/app/yoga.svg";
import WavesSvg from "@assets/icons/app/waves.svg";
import StopwatchSvg from "@assets/icons/app/stopwatch.svg";
import AwardSvg from "@assets/icons/app/award.svg";
import SearchSvg from "@assets/icons/app/search.svg";
import ChecksSvg from "@assets/icons/app/checks.svg";
import HeartFilledSvg from "@assets/icons/app/heart-filled.svg";
import CallInSvg from "@assets/icons/app/call-in.svg";
import CallOutSvg from "@assets/icons/app/call-out.svg";
import CallMissedSvg from "@assets/icons/app/call-missed.svg";
import { useAppTheme } from "@/theme/useAppTheme";

/** Two-tone line icons, drawn on a 24px grid in assets/icons/app. */
const ICONS = {
  about: AboutSvg,
  bell: BellSvg,
  bookmark: BookmarkSvg,
  chat: ChatSvg,
  closeness: ClosenessSvg,
  crown: CrownSvg,
  education: EducationSvg,
  faith: FaithSvg,
  family: FamilySvg,
  heart: HeartSvg,
  height: HeightSvg,
  horizon: HorizonSvg,
  "id-card": IdCardSvg,
  interests: InterestsSvg,
  letter: LetterSvg,
  lifestyle: LifestyleSvg,
  location: LocationSvg,
  meter: MeterSvg,
  mirror: MirrorSvg,
  people: PeopleSvg,
  photos: PhotosSvg,
  resolve: ResolveSvg,
  rings: RingsSvg,
  settings: SettingsSvg,
  share: ShareSvg,
  signpost: SignpostSvg,
  sprout: SproutSvg,
  trust: TrustSvg,
  values: ValuesSvg,
  verify: VerifySvg,
  video: VideoSvg,
  filter: FilterSvg,
  star: StarSvg,
  logout: LogoutSvg,
  sun: SunSvg,
  moon: MoonSvg,
  support: SupportSvg,
  chevron: ChevronSvg,
  plane: PlaneSvg,
  back: BackSvg,
  "bookmark-filled": BookmarkFilledSvg,
  calendar: CalendarSvg,
  close: CloseSvg,
  flame: FlameSvg,
  language: LanguageSvg,
  offline: OfflineSvg,
  quote: QuoteSvg,
  verified: VerifiedSvg,
  work: WorkSvg,
  check: CheckSvg,
  arrow: ArrowSvg,
  plus: PlusSvg,
  menu: MenuSvg,
  edit: EditSvg,
  phone: PhoneSvg,
  mail: MailSvg,
  camera: CameraSvg,
  person: PersonSvg,
  male: MaleSvg,
  female: FemaleSvg,
  city: CitySvg,
  map: MapSvg,
  home: HomeSvg,
  weight: WeightSvg,
  blood: BloodSvg,
  health: HealthSvg,
  branch: BranchSvg,
  college: CollegeSvg,
  income: IncomeSvg,
  diet: DietSvg,
  smoke: SmokeSvg,
  drink: DrinkSvg,
  paw: PawSvg,
  bag: BagSvg,
  music: MusicSvg,
  ball: BallSvg,
  game: GameSvg,
  brush: BrushSvg,
  book: BookSvg,
  yoga: YogaSvg,
  waves: WavesSvg,
  stopwatch: StopwatchSvg,
  award: AwardSvg,
  search: SearchSvg,
  checks: ChecksSvg,
  "heart-filled": HeartFilledSvg,
  "call-in": CallInSvg,
  "call-out": CallOutSvg,
  "call-missed": CallMissedSvg,
} satisfies Record<string, FC<SvgProps>>;

export type AppIconName = keyof typeof ICONS;

type AppIconProps = {
  name: AppIconName;
  size: number;
  /** Outline. Defaults to the text color. */
  color?: string;
  /** The one filled detail. Defaults to the brand coral. */
  accent?: string;
};

export function AppIcon({ name, size, color, accent }: AppIconProps) {
  const { colors } = useAppTheme();
  const Icon = ICONS[name];
  return (
    <Icon
      width={size}
      height={size}
      color={color ?? colors.text}
      fill={accent ?? colors.primary}
    />
  );
}
