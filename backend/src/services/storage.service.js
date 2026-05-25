import * as Minio from 'minio';
import { env } from '../config/env.js';

class StorageService {
  constructor() {
    this.client = new Minio.Client({
      endPoint: env.minio.endpoint,
      port: env.minio.port,
      useSSL: env.minio.useSsl,
      accessKey: env.minio.accessKey,
      secretKey: env.minio.secretKey,
    });
    this.bucketName = env.minio.bucketName;
  }

  async ensureBucket() {
    const exists = await this.client.bucketExists(this.bucketName);
    if (!exists) {
      await this.client.makeBucket(this.bucketName);
      const policy = {
        Version: '2012-10-17',
        Statement: [
          {
            Action: ['s3:GetBucketLocation', 's3:ListBucket'],
            Effect: 'Allow',
            Principal: { AWS: ['*'] },
            Resource: [`arn:aws:s3:::${this.bucketName}`],
          },
          {
            Action: ['s3:GetObject'],
            Effect: 'Allow',
            Principal: { AWS: ['*'] },
            Resource: [`arn:aws:s3:::${this.bucketName}/*`],
          },
        ],
      };
      await this.client.setBucketPolicy(this.bucketName, JSON.stringify(policy));
    }
  }

  async uploadFile(fileBuffer, fileName, mimeType) {
    await this.ensureBucket();
    const uniqueName = `${Date.now()}-${fileName}`;
    await this.client.putObject(this.bucketName, uniqueName, fileBuffer, {
      'Content-Type': mimeType,
    });
    return uniqueName;
  }

  async statFile(fileName) {
    return this.client.statObject(this.bucketName, fileName);
  }

  async getFileStream(fileName) {
    return this.client.getObject(this.bucketName, fileName);
  }

  async deleteFile(fileName) {
    if (!fileName) return;
    try {
      await this.client.removeObject(this.bucketName, fileName);
    } catch (error) {
      console.error('StorageService Delete Error:', error);
    }
  }
}

export const storageService = new StorageService();
