import { create } from 'zustand';

type PhotoError = { title: string; message: string };

type PhotoErrorState = {
  visible: boolean;
  /** Kept after closing so the text doesn't vanish while the sheet fades out. */
  error: PhotoError | null;
  show: (error: PhotoError) => void;
  hide: () => void;
};

export const usePhotoErrorStore = create<PhotoErrorState>()((set) => ({
  visible: false,
  error: null,
  show: (error) => set({ visible: true, error }),
  hide: () => set({ visible: false }),
}));

/** Shows the in-app message for a photo that can't be used. */
export function showPhotoError(error: PhotoError): void {
  usePhotoErrorStore.getState().show(error);
}
