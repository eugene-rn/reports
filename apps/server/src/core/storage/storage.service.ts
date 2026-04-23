import { Injectable, Logger } from '@nestjs/common';
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly client: S3Client;
  private readonly presignClient: S3Client;
  private readonly bucket: string;

  constructor() {
    this.bucket = process.env.S3_BUCKET || 'reports';

    const region = process.env.S3_REGION || 'us-east-1';
    const credentials = {
      accessKeyId: process.env.S3_ACCESS_KEY || '',
      secretAccessKey: process.env.S3_SECRET_KEY || '',
    };

    this.client = new S3Client({
      endpoint: process.env.S3_ENDPOINT,
      region,
      credentials,
      forcePathStyle: true,
    });

    // Presigned URLs must be signed with the endpoint the browser will use.
    // Using the internal endpoint (minio:9000) would produce a signature that
    // fails when accessed via the public endpoint (localhost:9000).
    this.presignClient = new S3Client({
      endpoint: process.env.S3_PUBLIC_ENDPOINT || process.env.S3_ENDPOINT,
      region,
      credentials,
      forcePathStyle: true,
    });
  }

  async upload(buffer: Buffer, filename: string): Promise<string> {
    const key = `reports/${Date.now()}-${filename}`;
    await this.client.send(
      new PutObjectCommand({ Bucket: this.bucket, Key: key, Body: buffer }),
    );
    this.logger.log(`Uploaded ${key}`);
    return key;
  }

  async getPresignedDownloadUrl(key: string): Promise<string> {
    return getSignedUrl(
      this.presignClient,
      new GetObjectCommand({ Bucket: this.bucket, Key: key }),
      { expiresIn: 900 },
    );
  }

  async delete(key: string): Promise<void> {
    await this.client.send(
      new DeleteObjectCommand({ Bucket: this.bucket, Key: key }),
    );
  }
}
