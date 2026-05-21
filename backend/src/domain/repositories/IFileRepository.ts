import { File, FileType } from '../entities/File';

export type CreateFileDTO = {
  bucket: string;
  storageKey: string;
  publicUrl: string;
  type: FileType;
  originalName: string;
  mimeType: string;
  size: number;
  createdBy?: string | null;
};

export interface IFileRepository {
  create(dto: CreateFileDTO): Promise<File>;
  findById(id: string): Promise<File | null>;
  softDelete(id: string): Promise<void>;
}
