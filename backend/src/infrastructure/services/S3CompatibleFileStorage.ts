import {
  CreateBucketCommand,
  DeleteObjectCommand,
  HeadBucketCommand,
  PutBucketPolicyCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import type { IFileStorage, PutFileInput, StoredFile } from '../../domain/services/IFileStorage';

type S3CompatibleFileStorageOptions = {
  endpoint?: string;
  publicBaseUrl: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  forcePathStyle: boolean;
};

const PUBLIC_READ_POLICY_VERSION = '2012-10-17';

const sleep = async (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const trimSlashes = (value: string) => value.replace(/^\/+|\/+$/g, '');

const encodeObjectKey = (key: string) => {
  return trimSlashes(key)
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
};

const joinUrl = (base: string, path: string) => {
  return `${base.replace(/\/$/, '')}/${trimSlashes(path)}`;
};

const isMissingBucketError = (error: unknown) => {
  const code =
    typeof error === 'object' && error !== null && 'name' in error ? String(error.name) : '';
  const statusCode =
    typeof error === 'object' && error !== null && '$metadata' in error
      ? Number(
          (
            error as {
              $metadata?: { httpStatusCode?: number };
            }
          ).$metadata?.httpStatusCode,
        )
      : NaN;

  return code === 'NotFound' || code === 'NoSuchBucket' || statusCode === 404;
};

export class S3CompatibleFileStorage implements IFileStorage {
  private readonly client: S3Client;
  private readonly publicBaseUrl: string;
  private readonly bucket: string;
  private readonly forcePathStyle: boolean;

  constructor(options: S3CompatibleFileStorageOptions) {
    this.publicBaseUrl = options.publicBaseUrl.replace(/\/$/, '');
    this.bucket = options.bucket;
    this.forcePathStyle = options.forcePathStyle;
    this.client = new S3Client({
      region: options.region,
      forcePathStyle: options.forcePathStyle,
      ...(options.endpoint ? { endpoint: options.endpoint } : {}),
      credentials: {
        accessKeyId: options.accessKeyId,
        secretAccessKey: options.secretAccessKey,
      },
    });
  }

  async putFile(input: PutFileInput): Promise<StoredFile> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: input.key,
        Body: input.body,
        ContentType: input.contentType,
        CacheControl: input.cacheControl,
        ContentDisposition: input.contentDisposition,
      }),
    );

    return {
      key: input.key,
      url: this.getPublicUrl(input.key),
    };
  }

  async putManyFiles(inputs: PutFileInput[]): Promise<StoredFile[]> {
    const uploadResults = await Promise.allSettled(inputs.map((input) => this.putFile(input)));
    const failedResult = uploadResults.find(
      (result): result is PromiseRejectedResult => result.status === 'rejected',
    );

    if (failedResult) {
      const uploadedFiles = uploadResults
        .filter((result): result is PromiseFulfilledResult<StoredFile> => result.status === 'fulfilled')
        .map((result) => result.value);
      await Promise.allSettled(uploadedFiles.map((file) => this.deleteFile(file.key)));
      throw failedResult.reason;
    }

    return uploadResults.map((result) => (result as PromiseFulfilledResult<StoredFile>).value);
  }

  async deleteFile(key: string): Promise<void> {
    await this.client.send(
      new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: key,
      }),
    );
  }

  getPublicUrl(key: string): string {
    const normalizedKey = encodeObjectKey(key);

    if (this.forcePathStyle) {
      return joinUrl(this.publicBaseUrl, `${this.bucket}/${normalizedKey}`);
    }

    const publicUrl = new URL(this.publicBaseUrl);
    return `${publicUrl.protocol}//${this.bucket}.${publicUrl.host}/${normalizedKey}`;
  }

  async ensureBucketExists(): Promise<void> {
    await this.withRetry(async () => {
      try {
        await this.client.send(new HeadBucketCommand({ Bucket: this.bucket }));
      } catch (error) {
        if (!isMissingBucketError(error)) {
          throw error;
        }

        await this.client.send(new CreateBucketCommand({ Bucket: this.bucket }));
      }

      await this.client.send(
        new PutBucketPolicyCommand({
          Bucket: this.bucket,
          Policy: JSON.stringify({
            Version: PUBLIC_READ_POLICY_VERSION,
            Statement: [
              {
                Sid: 'PublicReadObjects',
                Effect: 'Allow',
                Principal: '*',
                Action: ['s3:GetObject'],
                Resource: [`arn:aws:s3:::${this.bucket}/*`],
              },
            ],
          }),
        }),
      );
    });
  }

  private async withRetry<T>(work: () => Promise<T>, attempts = 5): Promise<T> {
    let lastError: unknown;

    for (let attempt = 1; attempt <= attempts; attempt += 1) {
      try {
        return await work();
      } catch (error) {
        lastError = error;

        if (attempt === attempts) {
          break;
        }

        await sleep(attempt * 500);
      }
    }

    throw lastError;
  }
}
