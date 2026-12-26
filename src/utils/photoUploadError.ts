import { getErrorMessage, hasHttpStatus } from '@/api/errors';
import { showPhotoError } from '@/store/photoErrorStore';

import { InvalidImageError } from './imageValidation';

/** Shows any failed photo upload in the in-app sheet. `title` is used for general failures. */
export function showPhotoUploadError(title: string, error: unknown): void {
  if (error instanceof InvalidImageError) {
    showPhotoError({ title: error.title, message: error.message });
  } else if (hasHttpStatus(error, 413)) {
    // The server's own limit can be lower than the app's.
    showPhotoError({
      title: 'This photo is too large',
      message: 'Please choose a smaller photo.',
    });
  } else {
    showPhotoError({ title, message: getErrorMessage(error) });
  }
}
