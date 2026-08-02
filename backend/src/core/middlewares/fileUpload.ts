import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { randomBytes } from 'node:crypto';
import { env } from '@config/env';
import { BadRequestException } from '@core/exceptions/BadRequestException';

const uploadRoot = path.join(process.cwd(), env.upload.dir);

if (!fs.existsSync(uploadRoot)) {
  fs.mkdirSync(uploadRoot, { recursive: true });
}

const allowedMimeSet = new Set(env.upload.allowedMime);
const maxSizeBytes = env.upload.maxSizeMB * 1024 * 1024;

export const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadRoot),
    filename: (_req, file, cb) => {
      const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
      cb(null, `${Date.now()}-${cryptoRandom()}-${safeName}`);
    }
  }),
  limits: {
    fileSize: maxSizeBytes,
    files: 10
  },
  fileFilter: (_req, file, cb) => {
    if (allowedMimeSet.size > 0 && !allowedMimeSet.has(file.mimetype)) {
      cb(new BadRequestException(`File type ${file.mimetype} is not allowed`));
      return;
    }
    cb(null, true);
  }
});

export const uploadSingle = (field: string) => upload.single(field);
export const uploadMultiple = (field: string, maxCount = 5) => upload.array(field, maxCount);
export const uploadFields = (fields: multer.Field[]) => upload.fields(fields);

export function handleUploadError(
  error: unknown,
  _req: Request,
  _res: Response,
  next: NextFunction
): void {
  if (error instanceof multer.MulterError) {
    next(new BadRequestException(`Upload error: ${error.message}`));
    return;
  }
  next(error);
}

function cryptoRandom(): string {
  return randomBytes(6).toString('hex');
}
