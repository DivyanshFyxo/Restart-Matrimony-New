import { File, FileMode } from 'expo-file-system';
import {
  UIImagePickerPreferredAssetRepresentationMode,
  type ImagePickerAsset,
  type ImagePickerOptions,
} from 'expo-image-picker';
import { Platform } from 'react-native';

const MAX_IMAGE_SIZE_MB = 15;
const MAX_IMAGE_SIZE_BYTES = MAX_IMAGE_SIZE_MB * 1024 * 1024;

/** Compared in lower case, so JPG and jpg are both accepted. */
const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'heic'];
/** Some Android devices report HEIC photos as image/heif. */
const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
];

const EXTENSIONS_BY_TYPE = {
  'image/jpeg': ['jpg', 'jpeg'],
  'image/png': ['png'],
  'image/webp': ['webp'],
  'image/heic': ['heic'],
} as const;

type ImageType = keyof typeof EXTENSIONS_BY_TYPE;

export const IMAGE_RULES_HINT = `JPG, JPEG, PNG, WEBP or HEIC, up to ${MAX_IMAGE_SIZE_MB} MB each.`;

/**
 * Library options that return the original file. Cropping or compressing makes the picker
 * convert other formats (TIFF, AVIF, DNG…) to JPG or PNG, which would hide them from validation.
 */
export const ORIGINAL_IMAGE_OPTIONS = {
  mediaTypes: ['images'],
  quality: 1,
  allowsEditing: false,
  preferredAssetRepresentationMode: UIImagePickerPreferredAssetRepresentationMode.Current,
} satisfies ImagePickerOptions;

export type ImageValidationError = { title: string; message: string };

/** Thrown before the upload API is called when a photo breaks the rules. */
export class InvalidImageError extends Error {
  readonly title: string;

  constructor({ title, message }: ImageValidationError) {
    super(message);
    this.name = 'InvalidImageError';
    this.title = title;
  }
}

type PickedImage = Pick<ImagePickerAsset, 'uri' | 'fileName' | 'fileSize' | 'mimeType'>;

const UNSUPPORTED_FORMAT: ImageValidationError = {
  title: 'This photo is not supported',
  message: 'Please choose a JPG, JPEG, PNG, WEBP or HEIC photo.',
};

const TOO_LARGE: ImageValidationError = {
  title: 'This photo is too large',
  message: `Please choose a photo of ${MAX_IMAGE_SIZE_MB} MB or less.`,
};

function getExtension(name: string): string | undefined {
  return /\.([a-z0-9]+)$/i.exec(name.trim())?.[1]?.toLowerCase();
}

/** Identifies the real format from the file's first bytes, whatever its name says. */
export function detectImageType(bytes: Uint8Array): ImageType | null {
  const text = String.fromCharCode(...bytes);
  if (text.startsWith('\xff\xd8\xff')) return 'image/jpeg';
  if (text.startsWith('\x89PNG\r\n\x1a\n')) return 'image/png';
  if (text.startsWith('RIFF') && text.slice(8, 12) === 'WEBP') return 'image/webp';
  if (text.slice(4, 8) === 'ftyp') {
    // Major brand, then (after a 4-byte version) the compatible brands, up to the box length.
    const boxLength = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(0);
    const brands = (text.slice(8, 12) + text.slice(16, boxLength)).match(/.{4}/gs) ?? [];
    if (brands.some((brand) => /^avi[fs]$/.test(brand))) return null;
    if (brands.some((brand) => /^he(ic|ix|im|is)$/.test(brand))) return 'image/heic';
  }
  return null;
}

function readImageType(uri: string): ImageType | null {
  try {
    const handle = new File(uri).open(FileMode.ReadOnly);
    try {
      return detectImageType(handle.readBytesSync(64));
    } finally {
      handle.close();
    }
  } catch {
    return null;
  }
}

function hasAllowedType({ uri, fileName, mimeType }: PickedImage): boolean {
  const mime = mimeType?.trim().toLowerCase();
  if (mime && !ALLOWED_MIME_TYPES.includes(mime)) return false;

  const isWeb = Platform.OS === 'web';
  // Web URIs are blob: or data: URLs, which have no extension or readable file.
  const extensions = [getExtension(fileName ?? ''), isWeb ? undefined : getExtension(uri)].filter(
    (extension) => extension !== undefined,
  );
  if (!extensions.length || !extensions.every((item) => ALLOWED_EXTENSIONS.includes(item))) {
    return false;
  }
  return isWeb || readImageType(uri) !== null;
}

/** Android reports the original's size, not the exported file's, so check both. */
function getSizeInBytes({ uri, fileSize }: PickedImage): number {
  const reported = fileSize ?? 0;
  if (Platform.OS === 'web') return reported;
  try {
    return Math.max(reported, new File(uri).size);
  } catch {
    return reported;
  }
}

/** Readable size of a photo stored on the device, or undefined for remote or unreadable files. */
export function getLocalImageSizeLabel(uri: string): string | undefined {
  if (Platform.OS === 'web' || /^https?:/i.test(uri)) return undefined;
  const bytes = getSizeInBytes({ uri });
  if (bytes <= 0) return undefined;
  const megabytes = bytes / (1024 * 1024);
  return megabytes >= 1 ? `${megabytes.toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** Checks a picked image. Returns the error to show, or null when valid. */
export function validateImage(image: PickedImage): ImageValidationError | null {
  if (!hasAllowedType(image)) return UNSUPPORTED_FORMAT;
  if (getSizeInBytes(image) > MAX_IMAGE_SIZE_BYTES) return TOO_LARGE;
  return null;
}

/** Checks local photos before any of them is uploaded. Throws InvalidImageError for a bad one. */
export function assertValidImages(uris: string[]): void {
  if (Platform.OS === 'web') return;
  for (const uri of uris) {
    const invalid = validateImage({ uri });
    if (invalid) throw new InvalidImageError(invalid);
  }
}

/**
 * Last check before the upload API. Throws a user-facing error for an invalid file, otherwise
 * returns the form part with the MIME type and extension matching the file's real format.
 */
export function createImageUploadPart(uri: string, baseName?: string): Blob {
  const fileName = uri.split('/').pop() || 'photo.jpg';
  let type: ImageType = 'image/jpeg';
  if (Platform.OS !== 'web') {
    assertValidImages([uri]);
    type = readImageType(uri) ?? type;
  }

  const allowed: readonly string[] = EXTENSIONS_BY_TYPE[type];
  const current = getExtension(fileName) ?? '';
  const extension = allowed.includes(current) ? current : allowed[0];
  const name = `${baseName ?? fileName.replace(/\.[^.]*$/, '')}.${extension}`;
  // React Native FormData accepts this object shape.
  return { uri, name, type } as unknown as Blob;
}
