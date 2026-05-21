import sharp from 'sharp';
import type {
  IFileTransformationService,
  TransformFileInput,
  TransformedVariantFiles,
} from '../../domain/services/IFileTransformationService';
import { transformConfig, type TransformRule } from './fileTransforms/transformConfig';

const TRANSFORM_CONTENT_TYPES: Record<TransformRule['format'], string> = {
  webp: 'image/webp',
  jpeg: 'image/jpeg',
  png: 'image/png',
};

export class S3FileTransformationService implements IFileTransformationService {
  public async transform(input: TransformFileInput): Promise<TransformedVariantFiles> {
    const rules = transformConfig[input.fileType] ?? [];
    if (rules.length === 0) {
      return {};
    }

    const variantFiles: TransformedVariantFiles = {};
    for (const rule of rules) {
      const transformedBuffer = await this.transformVariant(input.sourceBuffer, rule);
      variantFiles[rule.variantName] = {
        buffer: transformedBuffer,
        contentType: TRANSFORM_CONTENT_TYPES[rule.format],
      };
    }

    return variantFiles;
  }

  public async transformVariant(sourceBuffer: Uint8Array, rule: Omit<TransformRule, 'variantName'>): Promise<Uint8Array> {
    return sharp(sourceBuffer)
      .rotate()
      .resize({
        width: rule.width,
        height: rule.height,
        fit: 'cover',
        position: 'centre',
      })
      .toFormat(rule.format)
      .toBuffer();
  }
}
