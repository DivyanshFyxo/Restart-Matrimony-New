import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

const PHOTO_DIRECTORY = 'profile-photos';

/**
 * Image picker URIs live in a cache directory that the OS can clear. Copy each
 * picked image into the app's document directory so saved photos survive restarts.
 */
export async function persistPickedPhoto(uri: string): Promise<string> {
  if (Platform.OS === 'web' || !uri) return uri;

  try {
    const source = new File(uri);
    const directory = new Directory(Paths.document, PHOTO_DIRECTORY);
    if (!directory.exists) directory.create();

    const name = `photo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}${source.extension || '.jpg'}`;
    const destination = new File(directory, name);
    await source.copy(destination);
    return destination.uri;
  } catch {
    // Some picker URIs (e.g. Android content://) cannot be copied; keep the original.
    return uri;
  }
}

/** Deletes a photo only when it is one we created in the profile directory. */
export async function removePersistedPhoto(uri: string): Promise<void> {
  if (Platform.OS === 'web' || !uri.includes(PHOTO_DIRECTORY)) return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // Already gone or unreadable — nothing to clean up.
  }
}
