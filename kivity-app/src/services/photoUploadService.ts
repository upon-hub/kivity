import { supabase } from '../config/supabase';
import { logger } from '../utils/logger';

const STORAGE_BUCKET = 'profiles'; // Requires a 'profiles' bucket to be created in Supabase Dashboard

/**
 * Upload a photo to Supabase Storage and return the public URL
 */
export const uploadUserPhoto = async (
  userId: string,
  file: File,
  previousPhotoURL?: string
): Promise<string> => {
  try {
    logger.info('Uploading user photo to Supabase', { userId, fileName: file.name, fileSize: file.size });

    if (!file.type.startsWith('image/')) {
      throw new Error('File must be an image');
    }

    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      throw new Error('Image size must be less than 5MB');
    }

    const timestamp = Date.now();
    const fileExtension = file.name.split('.').pop() || 'jpg';
    const fileName = `profile_${timestamp}.${fileExtension}`;
    const filePath = `${userId}/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(filePath, file, { upsert: true });

    if (uploadError) throw uploadError;

    const { data } = supabase.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(filePath);

    if (previousPhotoURL && previousPhotoURL.includes('supabase.co')) {
      try {
        await deleteUserPhoto(previousPhotoURL);
      } catch (e) {
        logger.warn('Failed to delete previous photo', e);
      }
    }

    return data.publicUrl;
  } catch (error) {
    logger.error('Error uploading user photo', error);
    throw error;
  }
};

/**
 * Delete a user photo from Supabase Storage
 */
export const deleteUserPhoto = async (photoURL: string): Promise<void> => {
  try {
    if (!photoURL || !photoURL.includes('supabase.co')) {
      return;
    }

    // Extract file path from URL (e.g., https://[project].supabase.co/storage/v1/object/public/profiles/userId/fileName)
    const urlParts = photoURL.split(`/public/${STORAGE_BUCKET}/`);
    if (urlParts.length < 2) return;

    const filePath = decodeURIComponent(urlParts[1]);

    const { error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .remove([filePath]);

    if (error) throw error;
    logger.info('Photo deleted successfully', { path: filePath });
  } catch (error) {
    logger.error('Error deleting user photo', error);
    throw error;
  }
};

/**
 * Compress an image file before uploading
 */
export const compressImage = async (
  file: File,
  maxWidth: number = 800,
  maxHeight: number = 800,
  quality: number = 0.8
): Promise<File> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Failed to get canvas context'));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Failed to compress image'));
              return;
            }
            const compressedFile = new File([blob], file.name, {
              type: 'image/jpeg',
              lastModified: Date.now(),
            });
            resolve(compressedFile);
          },
          'image/jpeg',
          quality
        );
      };
      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = e.target?.result as string;
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
};
