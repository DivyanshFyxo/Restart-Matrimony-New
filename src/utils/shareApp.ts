import { Share } from "react-native";

import { SUPPORT } from "@/content/help";
import { notify } from "@/utils/notify";

/** Opens the phone's share sheet. */
export async function shareMessage(message: string): Promise<void> {
  try {
    await Share.share({ message });
  } catch {
    notify("Couldn’t open share sheet");
  }
}

export const APP_SHARE_MESSAGE = `I’m using Restart Matrimony to find meaningful second chances. Join me: ${SUPPORT.website}`;

/** Invites someone to the app. */
export const shareApp = () => shareMessage(APP_SHARE_MESSAGE);
