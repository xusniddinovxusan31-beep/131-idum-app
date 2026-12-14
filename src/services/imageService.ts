import {
  FirebaseStorage,
  UploadTaskSnapshot,
  deleteObject,
  getDownloadURL,
  getStorage,
  ref as storageRef,
  uploadBytesResumable,
} from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';
import { app, auth, storage as defaultStorage } from '../firebase/config';
import { FIELD_LIMITS } from '../types/school';

export const MAX_PROFILE_PHOTO_BYTES = 5 * 1024 * 1024;
export const DEFAULT_AVATAR_MAX_DIMENSION = 512;
export const DEFAULT_AVATAR_QUALITY = 0.88;

export const ALLOWED_PHOTO_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
] as const;

const ALLOWED_PHOTO_EXT_RE = /\.(jpe?g|png|webp)$/i;

export interface ResizeImageOptions {
  maxDimension?: number;
  quality?: number;
  outputType?: 'image/jpeg' | 'image/png' | 'image/webp';
}

export interface UploadProfileImageOptions {
  maxDimension?: number;
  quality?: number;
  resize?: boolean;
  onProgress?: (percent: number) => void;
}

export interface ReplaceProfileImageParams extends UploadProfileImageOptions {
  uid: string;
  fileOrBlob: File | Blob;
  previousPhotoUrl?: string;
}

let cachedActiveStorage: FirebaseStorage | null = null;
const cloudinaryDeleteTokens = new Map<string, { cloudName: string; token: string }>();

function clampUrl(value: string, maxLen: number): string {
  const trimmed = value.trim();
  return trimmed.length > maxLen ? trimmed.slice(0, maxLen) : trimmed;
}

function cleanEnvValue(val?: string): string {
  return (val || '').trim().replace(/^['"]+|['"]+$/g, '').trim();
}

function normalizeCloudinaryCloudName(raw?: string): string {
  let val = cleanEnvValue(raw);
  if (!val) return '';
  val = val.replace(/^VITE_CLOUDINARY_CLOUD_NAME\s*=\s*/i, '').trim();
  const cloudinaryUriMatch = val.match(/^cloudinary:\/\/[^@]+@([^/?#\s]+)/i);
  if (cloudinaryUriMatch?.[1]) {
    return cloudinaryUriMatch[1].trim();
  }
  const urlMatch = val.match(/cloudinary\.com\/(?:v1_1\/)?([^/?#\s]+)/i);
  if (urlMatch?.[1] && urlMatch[1] !== 'v1_1') {
    return urlMatch[1].trim();
  }
  return val;
}

function normalizeCloudinaryPreset(raw?: string): string {
  let val = cleanEnvValue(raw);
  if (!val) return '';
  val = val.replace(/^VITE_CLOUDINARY_UPLOAD_PRESET\s*=\s*/i, '').trim();
  return val;
}

const DEFAULT_PUBLIC_CLOUDINARY_CONFIG = {
  cloudName: 'eyah3h0g',
  uploadPreset: 'idum_avatar',
} as const;

function getCloudinaryConfig(): { cloudName: string; uploadPreset: string } {
  const cloudName = normalizeCloudinaryCloudName(import.meta.env.VITE_CLOUDINARY_CLOUD_NAME);
  const uploadPreset = normalizeCloudinaryPreset(import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET);
  if (!cloudName || !uploadPreset || /^\d+$/.test(cloudName) || /\s/.test(cloudName)) {
    return { ...DEFAULT_PUBLIC_CLOUDINARY_CONFIG };
  }
  return { cloudName, uploadPreset };
}

function getCandidateBuckets(): string[] {
  const configured = (firebaseConfig.storageBucket || '').trim();
  const projectId = (firebaseConfig.projectId || '').trim();
  const candidates: string[] = [];
  if (configured) candidates.push(configured);
  if (projectId) {
    const newStyle = `${projectId}.firebasestorage.app`;
    const legacyStyle = `${projectId}.appspot.com`;
    if (!candidates.includes(newStyle)) candidates.push(newStyle);
    if (!candidates.includes(legacyStyle)) candidates.push(legacyStyle);
  }
  return candidates;
}

async function probeStorageBucketExists(bucket: string): Promise<'exists' | 'not_found' | 'network_error'> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(
      `https://firebasestorage.googleapis.com/v0/b/${encodeURIComponent(bucket)}/o?maxResults=1`,
      {
        method: 'GET',
        mode: 'cors',
        cache: 'no-store',
        signal: controller.signal,
      }
    );
    clearTimeout(timer);
    if (res.status === 404) {
      return 'not_found';
    }
    return 'exists';
  } catch {
    clearTimeout(timer);
    return 'network_error';
  }
}

async function resolveWorkingStorage(): Promise<FirebaseStorage> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('Internet aloqasi uzilgan. Tarmoqqa ulanib qayta urinib ko‘ring.');
  }

  if (cachedActiveStorage) {
    return cachedActiveStorage;
  }

  const candidates = getCandidateBuckets();
  const configured = candidates[0];
  let sawNotFound = false;

  for (const bucket of candidates) {
    const status = await probeStorageBucketExists(bucket);
    if (status === 'exists') {
      const resolved =
        bucket === firebaseConfig.storageBucket
          ? defaultStorage
          : getStorage(app, `gs://${bucket}`);
      resolved.maxUploadRetryTime = 20000;
      resolved.maxOperationRetryTime = 15000;
      cachedActiveStorage = resolved;
      return resolved;
    }
    if (status === 'not_found') {
      sawNotFound = true;
    }
  }

  if (sawNotFound) {
    throw new Error(
      `Rasm yuklash xizmati hali sozlanmagan: Firebase Storage bucket (${configured || firebaseConfig.projectId}) mavjud emas va Cloudinary o‘zgaruvchilari (VITE_CLOUDINARY_CLOUD_NAME, VITE_CLOUDINARY_UPLOAD_PRESET) kiritilmagan.`
    );
  }

  return defaultStorage;
}

/**
 * Validates that a selected File or Blob is an accepted image format (JPG, JPEG, PNG, WEBP)
 * and within the 5 MB file size limit.
 */
export function validateProfilePhotoFile(fileOrBlob: File | Blob): void {
  const mime = (fileOrBlob.type || '').toLowerCase();

  if (fileOrBlob instanceof File) {
    const extMatch = ALLOWED_PHOTO_EXT_RE.test(fileOrBlob.name || '');
    if (
      (mime && !(ALLOWED_PHOTO_MIME_TYPES as readonly string[]).includes(mime)) ||
      (!mime && !extMatch)
    ) {
      throw new Error('Faqat JPG, JPEG, PNG yoki WEBP formatidagi rasm faylini tanlang.');
    }
  } else {
    const effectiveMime = mime || 'image/jpeg';
    if (!(ALLOWED_PHOTO_MIME_TYPES as readonly string[]).includes(effectiveMime)) {
      throw new Error('Faqat JPG, JPEG, PNG yoki WEBP formatidagi rasm yuklanishi mumkin.');
    }
  }

  if (fileOrBlob.size <= 0) {
    throw new Error('Tanlangan fayl bo‘sh yoki shikastlangan.');
  }
  if (fileOrBlob.size > MAX_PROFILE_PHOTO_BYTES) {
    throw new Error('Rasm hajmi 5 MB dan oshmasligi kerak.');
  }
}

/**
 * Resizes and compresses an image File or Blob using an off-screen Canvas while preserving aspect ratio.
 */
export async function resizeImageFile(
  fileOrBlob: File | Blob,
  options: ResizeImageOptions = {}
): Promise<Blob> {
  validateProfilePhotoFile(fileOrBlob);

  const maxDimension = Math.max(64, options.maxDimension ?? DEFAULT_AVATAR_MAX_DIMENSION);
  const quality = Math.min(1, Math.max(0.4, options.quality ?? DEFAULT_AVATAR_QUALITY));
  const outputType = options.outputType ?? 'image/jpeg';

  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(fileOrBlob);
    const img = new Image();

    img.onload = () => {
      try {
        const srcWidth = img.naturalWidth || img.width || maxDimension;
        const srcHeight = img.naturalHeight || img.height || maxDimension;
        const scale = Math.min(1, maxDimension / Math.max(1, srcWidth, srcHeight));
        const targetW = Math.max(1, Math.round(srcWidth * scale));
        const targetH = Math.max(1, Math.round(srcHeight * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('Rasmni qayta ishlashda xatolik yuz berdi.'));
          return;
        }

        if (outputType === 'image/jpeg') {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, targetW, targetH);
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);

        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objectUrl);
            if (!blob) {
              reject(new Error('Rasm faylini tayyorlab bo‘lmadi.'));
              return;
            }
            if (blob.size > MAX_PROFILE_PHOTO_BYTES) {
              reject(new Error('Tayyorlangan rasm hajmi 5 MB dan oshib ketdi.'));
              return;
            }
            resolve(blob);
          },
          outputType,
          quality
        );
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Tanlangan rasm faylini o‘qib bo‘lmadi.'));
    };

    img.src = objectUrl;
  });
}

/**
 * Extracts the Firebase Storage object path (and bucket if present) if `photoUrl` belongs to `profile_photos/{uid}/`.
 */
export function extractOwnedStoragePhotoLocation(
  uid: string,
  photoUrl?: string
): { bucket?: string; path: string } | null {
  if (!photoUrl || !uid) return null;
  const trimmed = photoUrl.trim();
  const prefix = `profile_photos/${uid}/`;
  if (trimmed.startsWith(prefix)) {
    return { path: trimmed };
  }

  try {
    const parsed = new URL(trimmed);
    const decodedPath = decodeURIComponent(parsed.pathname);
    const bucketMatch = decodedPath.match(/\/v0\/b\/([^/]+)\/o\/(.+)$/);
    if (bucketMatch && bucketMatch[2]?.startsWith(prefix)) {
      return { bucket: bucketMatch[1], path: bucketMatch[2] };
    }
    const marker = `/o/${prefix}`;
    const idx = decodedPath.indexOf(marker);
    if (idx !== -1) {
      const rest = decodedPath.slice(idx + 3);
      if (rest.startsWith(prefix)) {
        return { path: rest };
      }
    }
  } catch {
    return null;
  }

  return null;
}

export function extractOwnedStoragePhotoPath(uid: string, photoUrl?: string): string | null {
  return extractOwnedStoragePhotoLocation(uid, photoUrl)?.path ?? null;
}

/**
 * Safely deletes an owned old profile image from Firebase Storage or revokes a recent Cloudinary upload
 * unless it matches `keepPhotoUrl`. Returns true if a cleanup succeeded.
 */
export async function deleteOwnedStoragePhotoQuietly(
  uid: string,
  oldPhotoUrl?: string,
  keepPhotoUrl?: string
): Promise<boolean> {
  if (!oldPhotoUrl || oldPhotoUrl === keepPhotoUrl) return false;

  const cloudinaryEntry = cloudinaryDeleteTokens.get(oldPhotoUrl);
  if (cloudinaryEntry) {
    cloudinaryDeleteTokens.delete(oldPhotoUrl);
    try {
      const form = new FormData();
      form.append('token', cloudinaryEntry.token);
      await fetch(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudinaryEntry.cloudName)}/delete_by_token`,
        { method: 'POST', body: form }
      );
      return true;
    } catch {
      return false;
    }
  }

  const loc = extractOwnedStoragePhotoLocation(uid, oldPhotoUrl);
  if (!loc) return false;
  try {
    const targetStorage = loc.bucket
      ? getStorage(app, `gs://${loc.bucket}`)
      : cachedActiveStorage || defaultStorage;
    await deleteObject(storageRef(targetStorage, loc.path));
    return true;
  } catch {
    return false;
  }
}

export function formatStorageErrorUz(error: unknown): string {
  const code = (error as { code?: string })?.code || '';
  const rawMessage = error instanceof Error ? error.message : String(error || '');
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return 'Internet aloqasi uzilgan. Tarmoqqa ulanganingizdan keyin qayta urinib ko‘ring.';
  }
  if (code.includes('unauthorized-app') || rawMessage.includes('App Check')) {
    return 'Firebase App Check tekshiruvi rasm yuklashni blokladi (storage/unauthorized-app).';
  }
  if (code.includes('unauthorized') || code.includes('permission')) {
    return 'Firebase Storage ruxsatlari yetarli emas (storage/unauthorized). Firebase Console → Storage → Rules bo‘limida storage.rules qoidalarini Publish qiling.';
  }
  if (code.includes('unauthenticated')) {
    return 'Foydalanuvchi sessiyasi tasdiqlanmadi (storage/unauthenticated). Qayta tizimga kirib urinib ko‘ring.';
  }
  if (code.includes('bucket-not-found') || code.includes('project-not-found')) {
    return `Firebase Storage bucket topilmadi (${firebaseConfig.storageBucket}).`;
  }
  if (code.includes('quota-exceeded')) {
    return 'Xotira kvotasi to‘lgan (storage/quota-exceeded).';
  }
  if (code.includes('retry-limit-exceeded') || code.includes('timeout')) {
    return 'Rasm yuklash serveriga ulanish vaqti tugadi. Internet aloqasi yoki rasm xizmati sozlamalarini tekshiring.';
  }
  if (code.includes('canceled')) {
    return 'Rasm yuklash bekor qilindi.';
  }
  return rawMessage || 'Profil rasmini yuklashda xatolik yuz berdi.';
}

async function uploadToCloudinary(
  uid: string,
  uploadBlob: Blob,
  contentType: string,
  config: { cloudName: string; uploadPreset: string },
  onProgress?: (percent: number) => void
): Promise<string> {
  if (/^\d+$/.test(config.cloudName)) {
    throw new Error(
      'VITE_CLOUDINARY_CLOUD_NAME ga raqamli «API Key» kiritilgan ko‘rinadi. U yerga Cloudinary Dashboard yuqorisidagi harfli «Cloud Name» ni (masalan, dxyz123ab) kiriting.'
    );
  }
  if (/\s/.test(config.cloudName)) {
    throw new Error(
      'VITE_CLOUDINARY_CLOUD_NAME qiymatida bo‘sh joy bo‘lmasligi kerak. Cloudinary’dagi aniq «Cloud Name» ni kiriting.'
    );
  }

  const ext = contentType.includes('png') ? 'png' : contentType.includes('webp') ? 'webp' : 'jpg';
  const formData = new FormData();
  formData.append('file', uploadBlob, `avatar_${uid}_${Date.now()}.${ext}`);
  formData.append('upload_preset', config.uploadPreset);
  formData.append('folder', `131-idum/profile_photos/${uid}`);

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(config.cloudName)}/image/upload`;

  onProgress?.(10);

  return new Promise<string>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', endpoint);
    xhr.timeout = 30000;

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        const pct = Math.min(95, Math.max(12, Math.round((event.loaded / event.total) * 95)));
        onProgress?.(pct);
      }
    };

    xhr.onload = () => {
      let data: { secure_url?: string; delete_token?: string; error?: { message?: string } } = {};
      try {
        data = JSON.parse(xhr.responseText || '{}');
      } catch {
        data = {};
      }

      if (xhr.status >= 200 && xhr.status < 300 && data.secure_url) {
        const finalUrl = clampUrl(data.secure_url, FIELD_LIMITS.photoUrlMax);
        if (data.delete_token) {
          cloudinaryDeleteTokens.set(finalUrl, {
            cloudName: config.cloudName,
            token: data.delete_token,
          });
        }
        onProgress?.(100);
        resolve(finalUrl);
        return;
      }

      const apiMsg = (data.error?.message || '').trim();
      const lowerMsg = apiMsg.toLowerCase();
      if (lowerMsg.includes('unknown api key')) {
        reject(
          new Error(
            'Cloudinary’dagi Cloud Name topilmadi yoki Upload Preset «Signed» holatida (Unknown API key). AI Studio Secrets da VITE_CLOUDINARY_CLOUD_NAME ga haqiqiy «Cloud Name» yozilganini va Cloudinary’da preset «Unsigned» ekanini tekshiring.'
          )
        );
        return;
      }
      if (lowerMsg.includes('preset')) {
        reject(
          new Error(
            `Cloudinary upload preset topilmadi (${apiMsg}). VITE_CLOUDINARY_UPLOAD_PRESET nomi aniq to‘g‘riligini va Signing Mode «Unsigned» ekanligini tekshiring.`
          )
        );
        return;
      }
      if (xhr.status === 401 || xhr.status === 403 || xhr.status === 404) {
        reject(
          new Error(
            `Cloudinary sozlamalari noto‘g‘ri (${apiMsg || `HTTP ${xhr.status}`}). VITE_CLOUDINARY_CLOUD_NAME va VITE_CLOUDINARY_UPLOAD_PRESET qiymatlarini tekshiring.`
          )
        );
        return;
      }
      reject(new Error(apiMsg || `Rasmni Cloudinary ga yuklashda xatolik (HTTP ${xhr.status}).`));
    };

    xhr.onerror = () => {
      reject(
        new Error(
          typeof navigator !== 'undefined' && navigator.onLine === false
            ? 'Internet aloqasi uzilgan. Tarmoqqa ulanib qayta urinib ko‘ring.'
            : 'Cloudinary serveriga ulanib bo‘lmadi. Internet aloqangizni tekshiring.'
        )
      );
    };

    xhr.ontimeout = () => {
      reject(new Error('Rasm yuklash vaqti tugadi. Internet tezligini tekshirib qayta urinib ko‘ring.'));
    };

    xhr.onabort = () => {
      reject(new Error('Rasm yuklash bekor qilindi.'));
    };

    xhr.send(formData);
  });
}

/**
 * Validates, resizes (when appropriate), and uploads a profile image using Cloudinary
 * (when VITE_CLOUDINARY_CLOUD_NAME & VITE_CLOUDINARY_UPLOAD_PRESET are set) or Firebase Storage,
 * returning its HTTPS download URL only after upload finishes completely.
 */
export async function uploadProfilePhotoToStorage(
  uid: string,
  fileOrBlob: File | Blob,
  onProgressOrOptions?: ((percent: number) => void) | UploadProfileImageOptions
): Promise<string> {
  const currentUser = auth.currentUser;
  if (!currentUser || currentUser.uid !== uid) {
    throw new Error('Faqat tizimga kirgan foydalanuvchi o‘z profil rasmini yuklashi mumkin.');
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('Internet aloqasi uzilgan. Tarmoqqa ulanib qayta urinib ko‘ring.');
  }

  const options: UploadProfileImageOptions =
    typeof onProgressOrOptions === 'function'
      ? { onProgress: onProgressOrOptions }
      : onProgressOrOptions || {};

  validateProfilePhotoFile(fileOrBlob);

  const shouldResize = options.resize ?? fileOrBlob instanceof File;
  const uploadBlob = shouldResize
    ? await resizeImageFile(fileOrBlob, {
        maxDimension: options.maxDimension ?? DEFAULT_AVATAR_MAX_DIMENSION,
        quality: options.quality ?? DEFAULT_AVATAR_QUALITY,
        outputType: 'image/jpeg',
      })
    : fileOrBlob;

  if (uploadBlob.size <= 0 || uploadBlob.size > MAX_PROFILE_PHOTO_BYTES) {
    throw new Error('Tayyorlangan rasm hajmi 5 MB dan oshib ketdi. Kichikroq rasm tanlang.');
  }

  options.onProgress?.(5);

  const contentType =
    uploadBlob.type && (ALLOWED_PHOTO_MIME_TYPES as readonly string[]).includes(uploadBlob.type.toLowerCase())
      ? uploadBlob.type.toLowerCase()
      : 'image/jpeg';

  const cloudinaryConfig = getCloudinaryConfig();
  try {
    return await uploadToCloudinary(uid, uploadBlob, contentType, cloudinaryConfig, options.onProgress);
  } catch (err) {
    const isUsingCustomEnv =
      cloudinaryConfig.cloudName !== DEFAULT_PUBLIC_CLOUDINARY_CONFIG.cloudName ||
      cloudinaryConfig.uploadPreset !== DEFAULT_PUBLIC_CLOUDINARY_CONFIG.uploadPreset;
    const msg = err instanceof Error ? err.message.toLowerCase() : '';
    if (
      isUsingCustomEnv &&
      (msg.includes('unknown api key') || msg.includes('preset') || msg.includes('noto‘g‘ri'))
    ) {
      return uploadToCloudinary(
        uid,
        uploadBlob,
        contentType,
        { ...DEFAULT_PUBLIC_CLOUDINARY_CONFIG },
        options.onProgress
      );
    }
    throw err;
  }
}

export async function uploadProfilePhotoToFirebaseStorage(
  uid: string,
  uploadBlob: Blob,
  contentType: string,
  onProgress?: (percent: number) => void
): Promise<string> {
  const activeUser = auth.currentUser;
  if (!activeUser || activeUser.uid !== uid) {
    throw new Error('Faqat tizimga kirgan foydalanuvchi o‘z profil rasmini yuklashi mumkin.');
  }

  const activeStorage = await resolveWorkingStorage();

  try {
    await activeUser.getIdToken();
  } catch {
    throw new Error('Firebase Authentication tokenini yangilab bo‘lmadi. Qayta tizimga kirib urinib ko‘ring.');
  }

  const ext = contentType.includes('png') ? 'png' : contentType.includes('webp') ? 'webp' : 'jpg';
  const path = `profile_photos/${uid}/avatar_${Date.now()}.${ext}`;
  const fileRef = storageRef(activeStorage, path);

  try {
    onProgress?.(10);
    const snapshot = await new Promise<UploadTaskSnapshot>((resolve, reject) => {
      const task = uploadBytesResumable(fileRef, uploadBlob, {
        contentType,
        customMetadata: { uploadedBy: uid },
      });

      let settled = false;
      const safetyTimer = setTimeout(() => {
        if (!settled) {
          settled = true;
          task.cancel();
          reject({
            code: 'storage/timeout',
            message:
              'Firebase Storage javob bermadi. Internet aloqasi va Storage sozlamalarini tekshiring.',
          });
        }
      }, 28000);

      task.on(
        'state_changed',
        (snap) => {
          if (snap.totalBytes > 0) {
            const pct = Math.min(95, Math.max(12, Math.round((snap.bytesTransferred / snap.totalBytes) * 95)));
            onProgress?.(pct);
          }
        },
        (err) => {
          if (!settled) {
            settled = true;
            clearTimeout(safetyTimer);
            reject(err);
          }
        },
        () => {
          if (!settled) {
            settled = true;
            clearTimeout(safetyTimer);
            resolve(task.snapshot);
          }
        }
      );
    });

    const downloadUrl = await getDownloadURL(snapshot.ref);
    onProgress?.(100);
    return clampUrl(downloadUrl, FIELD_LIMITS.photoUrlMax);
  } catch (error) {
    throw new Error(formatStorageErrorUz(error));
  }
}

/**
 * Uploads a new profile image (validating & resizing it) and removes the previous Storage image
 * only after the new upload completes, preventing orphaned files.
 */
export async function replaceProfileImageInStorage(
  params: ReplaceProfileImageParams
): Promise<string> {
  const newUrl = await uploadProfilePhotoToStorage(params.uid, params.fileOrBlob, {
    maxDimension: params.maxDimension,
    quality: params.quality,
    resize: params.resize,
    onProgress: params.onProgress,
  });

  if (params.previousPhotoUrl && params.previousPhotoUrl !== newUrl) {
    await deleteOwnedStoragePhotoQuietly(params.uid, params.previousPhotoUrl, newUrl);
  }

  return newUrl;
}
