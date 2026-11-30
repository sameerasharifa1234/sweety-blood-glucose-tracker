import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { IStorageService } from '../application/interfaces/IStorageService';
import { config } from '../config';
import { Logger } from '../shared/logger';
import { BadRequestError } from '../shared/error';

export class SupabaseStorageService implements IStorageService {
  private client: SupabaseClient | null = null;
  private bucket: string;

  constructor() {
    this.bucket = config.supabase.bucket || 'avatars';
    if (config.supabase.url && config.supabase.key) {
      this.client = createClient(config.supabase.url, config.supabase.key);
      Logger.info(`Supabase Storage client initialized for bucket "${this.bucket}".`);
    } else {
      Logger.warn('Supabase URL or Key not set. Supabase storage will operate in local data-URL fallback mode.');
    }
  }

  public async uploadAvatar(
    userId: string,
    base64OrBuffer: string | Buffer,
    contentType: string = 'image/png'
  ): Promise<string> {
    let fileBuffer: Buffer;
    let mimeType = contentType;

    if (typeof base64OrBuffer === 'string') {
      // Check if it is a data URI like "data:image/jpeg;base64,..."
      const match = base64OrBuffer.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
      if (match && match[1] && match[2]) {
        mimeType = match[1];
        fileBuffer = Buffer.from(match[2], 'base64');
      } else {
        // Plain base64 string
        fileBuffer = Buffer.from(base64OrBuffer, 'base64');
      }
    } else {
      fileBuffer = base64OrBuffer;
    }

    if (!fileBuffer || fileBuffer.length === 0) {
      throw new BadRequestError('Invalid or empty image data.');
    }

    // Maximum file size check (5MB)
    if (fileBuffer.length > 5 * 1024 * 1024) {
      throw new BadRequestError('Image size exceeds 5MB limit.');
    }

    const extension = mimeType.split('/')[1] || 'png';
    const filename = `avatar-${userId}-${Date.now()}.${extension}`;
    const filePath = `${userId}/${filename}`;

    // If Supabase client is configured, upload to S3 / Supabase Storage bucket
    if (this.client) {
      try {
        const { data, error } = await this.client.storage
          .from(this.bucket)
          .upload(filePath, fileBuffer, {
            contentType: mimeType,
            upsert: true,
          });

        if (error) {
          Logger.error('Supabase storage upload error:', error);
          throw new BadRequestError(`Failed to upload image to Supabase Storage: ${error.message}`);
        }

        // Get public URL
        const { data: publicUrlData } = this.client.storage
          .from(this.bucket)
          .getPublicUrl(data.path);

        Logger.info(`Avatar uploaded to Supabase Storage: ${publicUrlData.publicUrl}`);
        return publicUrlData.publicUrl;
      } catch (err: any) {
        Logger.error('Failed to upload avatar to Supabase bucket:', err);
        throw err;
      }
    } else {
      // Development fallback: return base64 data-URL so UI works even before Supabase credentials are wired
      Logger.info(`[Dev Fallback] Avatar converted to data-URL for user ${userId}`);
      return `data:${mimeType};base64,${fileBuffer.toString('base64')}`;
    }
  }
}
