export type File = {
  id: string;
  bucket: string;
  storageKey: string;
  publicUrl: string;
  originalName: string;
  mimeType: string;
  size: number;
  createdBy: string | null;
  deletedAt: Date | null;
  createdAt: Date;
};
