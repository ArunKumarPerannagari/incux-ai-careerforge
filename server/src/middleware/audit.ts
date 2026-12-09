import { Request, Response, NextFunction } from 'express';
import { AuditLog } from '../models/AuditLog.js';

export async function recordAudit(params: {
  actorId?: string;
  actorRole: 'student' | 'admin' | 'system';
  action: string;
  resourceType: string;
  resourceId?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
}): Promise<void> {
  try {
    const safeMetadata = params.metadata ? { ...params.metadata } : undefined;
    if (safeMetadata) {
      delete safeMetadata.password;
      delete safeMetadata.passwordHash;
      delete safeMetadata.token;
      delete safeMetadata.apiKey;
    }

    await AuditLog.create({
      actorId: params.actorId,
      actorRole: params.actorRole,
      action: params.action,
      resourceType: params.resourceType,
      resourceId: params.resourceId,
      metadata: safeMetadata,
      ipAddress: params.ipAddress,
    });
  } catch (err) {
    console.error('Audit log write failed:', err);
  }
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  const errObj = err as { status?: number; name?: string; code?: number };
  let status = errObj?.status || 500;
  let message = 'An unexpected server error occurred.';

  if (errObj?.name === 'CastError' || errObj?.name === 'ValidationError') {
    status = 400;
    message = 'Invalid request data or identifier.';
  } else if (errObj?.code === 11000) {
    status = 409;
    message = 'A record with that unique identifier already exists.';
  } else if (errObj?.name === 'MulterError') {
    status = (errObj as { code?: string }).code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    message = status === 413 ? 'Uploaded file exceeds the 5MB limit.' : 'Invalid file upload.';
  } else if (err instanceof Error && status < 500) {
    message = err.message;
  } else if (status === 413) {
    message = 'Uploaded file or payload exceeds the maximum allowed size.';
  }

  if (status >= 500) {
    console.error('Unhandled server error:', err);
  }

  res.status(status).json({ error: message });
}
