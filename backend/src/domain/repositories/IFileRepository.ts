import { File } from '../entities/File';

export type CreateFileDTO = {
  bucket: string;
  storageKey: string;
  publicUrl: string;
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
