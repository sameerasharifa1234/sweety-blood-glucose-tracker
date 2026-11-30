export interface IStorageService {
  uploadAvatar(userId: string, base64OrBuffer: string | Buffer, contentType?: string): Promise<string>;
}
