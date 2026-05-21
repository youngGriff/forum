import { FileType, FileVariantName } from '../entities/File';

export type TransformFileInput = {
  fileType: FileType;
  sourceBuffer: Uint8Array;
};

export type TransformedFileVariant = {
  buffer: Uint8Array;
  contentType: string;
};

export type TransformedVariantFiles = Partial<Record<FileVariantName, TransformedFileVariant>>;

export interface IFileTransformationService {
  transform(input: TransformFileInput): Promise<TransformedVariantFiles>;
}
