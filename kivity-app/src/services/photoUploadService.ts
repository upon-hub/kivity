import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { storage } from '../config/firebase';
import { logger } from '../utils/logger';

/**
 * Upload a photo to Firebase Storage and return the download URL
 * @param userId - The user ID to organize photos by user
 * @param file - The image file to upload
 * @param previousPhotoURL - Optional previous photo URL to delete
 * @returns The download URL of the uploaded photo
 */
export const uploadUserPhoto = async (
  userId: string,
  file: File,
  previousPhotoURL?: string
): Promise<string> => {
  try {
    logger.info('Uploading user photo', { userId, fileName: file.name, fileSize: file.size });

    // Validate file type
    if (!file.type.startsWith('image/')) {
      throw new Error('File must be an image');
    }

    // Validate file size (max 5MB)
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      throw new Error('Image size must be less than 5MB');
    }

    // Create a unique filename with timestamp
    const timestamp = Date.now();
    const fileExtension = file.name.split('.').pop() || 'jpg';
    const fileName = `profile_${timestamp}.${fileExtension}`;

    // Create a reference to the storage location
    const storageRef = ref(storage, `users/${userId}/profile/${fileName}`);

    // Upload the file
    logger.info('Uploading file to Firebase Storage', { path: storageRef.fullPath });
    const uploadResult = await uploadBytes(storageRef, file);
    logger.info('File uploaded successfully', { path: uploadResult.ref.fullPath });

    // Get the download URL
    const downloadURL = await getDownloadURL(uploadResult.ref);
    logger.info('Download URL obtained', { url: downloadURL });

    // Delete the previous photo if it exists and is from Firebase Storage
    if (previousPhotoURL && previousPhotoURL.includes('firebasestorage.googleapis.com')) {
      try {
        await deleteUserPhoto(previousPhotoURL);
      } catch (deleteError) {
        logger.warn('Failed to delete previous photo', deleteError);
        // Don't throw - the new photo was uploaded successfully
      }
    }

    return downloadURL;
  } catch (error) {
    logger.error('Error uploading user photo', error);
    throw error;
  }
};

/**
 * Delete a user photo from Firebase Storage
 * @param photoURL - The download URL of the photo to delete
 */
export const deleteUserPhoto = async (photoURL: string): Promise<void> => {
  try {
    // Only delete if it's a Firebase Storage URL
    if (!photoURL || !photoURL.includes('firebasestorage.googleapis.com')) {
      logger.warn('Photo URL is not from Firebase Storage, skipping delete', { photoURL });
      return;
    }

    logger.info('Deleting user photo', { photoURL });

    // Extract the storage path from the URL
    // URL format: https://firebasestorage.googleapis.com/v0/b/[bucket]/o/[path]?token=[token]
    const urlParts = photoURL.split('/o/');
    if (urlParts.length < 2) {
      logger.error('Invalid Firebase Storage URL format', { photoURL });
      return;
    }

    const pathWithToken = urlParts[1];
    const path = decodeURIComponent(pathWithToken.split('?')[0]);

    const storageRef = ref(storage, path);
    await deleteObject(storageRef);
    logger.info('Photo deleted successfully', { path });
  } catch (error: any) {
    // Ignore 'object not found' errors
    if (error?.code === 'storage/object-not-found') {
      logger.warn('Photo already deleted or not found', { photoURL });
      return;
    }
    logger.error('Error deleting user photo', error);
    throw error;
  }
};

/**
 * Compress an image file before uploading
 * @param file - The image file to compress
 * @param maxWidth - Maximum width in pixels
 * @param maxHeight - Maximum height in pixels
 * @param quality - JPEG quality (0-1)
 * @returns Compressed image file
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

        // Calculate new dimensions while maintaining aspect ratio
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

        // Convert canvas to blob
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
