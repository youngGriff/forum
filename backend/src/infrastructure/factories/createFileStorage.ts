import { env } from '../config/env';
import { S3FileStorage } from '../services/S3FileStorage';

export const createFileStorage = () => {
  if (env.storage.provider === 'minio') {
    return new S3FileStorage({
      endpoint: env.storage.endpoint,
      publicBaseUrl: env.storage.publicBaseUrl,
      region: env.storage.region,
      bucket: env.storage.bucket,
      accessKeyId: env.storage.accessKeyId,
      secretAccessKey: env.storage.secretAccessKey,
      forcePathStyle: env.storage.forcePathStyle,
    });
  }

  return new S3FileStorage({
    endpoint: env.storage.endpoint,
    publicBaseUrl: env.storage.publicBaseUrl,
    region: env.storage.region,
    bucket: env.storage.bucket,
    accessKeyId: env.storage.accessKeyId,
    secretAccessKey: env.storage.secretAccessKey,
    forcePathStyle: env.storage.forcePathStyle,
  });
};
