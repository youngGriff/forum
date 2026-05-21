export type PutFileInput = {
  key: string;
  body: Uint8Array;
  contentType: string;
  cacheControl?: string;
  contentDisposition?: string;
};

export type StoredFile = {
  key: string;
  url: string;
};

export interface IFileStorage {
  putFile(input: PutFileInput): Promise<StoredFile>;
  putManyFiles(inputs: PutFileInput[]): Promise<StoredFile[]>;
  deleteFile(key: string): Promise<void>;
  getPublicUrl(key: string): string;
  ensureBucketExists?(): Promise<void>;
}
