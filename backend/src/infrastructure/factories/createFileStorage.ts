import { env } from '../config/env';
import { S3CompatibleFileStorage } from '../services/S3CompatibleFileStorage';

export const createFileStorage = () => {
  return new S3CompatibleFileStorage({
    endpoint: env.storage.endpoint,
    publicBaseUrl: env.storage.publicBaseUrl,
    region: env.storage.region,
    bucket: env.storage.bucket,
    accessKeyId: env.storage.accessKeyId,
    secretAccessKey: env.storage.secretAccessKey,
    forcePathStyle: env.storage.forcePathStyle,
  });
};
