export enum FileType {
  UserAvatar = 1,
  PostImageAttachment = 2,
}

export enum FileVariantName {
  Original = 'original',
  Preview = 'preview',
  Small = 'small',
}

export type File = {
  id: string;
  bucket: string;
  storageKey: string;
  publicUrl: string;
  type: FileType;
  originalName: string;
  mimeType: string;
  size: number;
  createdBy: string | null;
  deletedAt: Date | null;
  createdAt: Date;
};
