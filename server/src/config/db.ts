import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { env } from './env.js';

let memoryServer: MongoMemoryServer | null = null;
let connectionMode: 'atlas' | 'memory' = 'atlas';

export function getDatabaseMode(): 'atlas' | 'memory' {
  return connectionMode;
}

export async function connectDatabase(): Promise<void> {
  if (mongoose.connection.readyState === 1) return;

  if (env.MONGODB_URI && env.MONGODB_URI.trim().length > 0) {
    await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 8000,
    });
    connectionMode = 'atlas';
    return;
  }

  if (env.NODE_ENV === 'production') {
    throw new Error('MONGODB_URI must be configured in production mode.');
  }

  memoryServer = await MongoMemoryServer.create({
    instance: {
      dbName: 'incux_careerforge',
    },
  });
  const uri = memoryServer.getUri();
  await mongoose.connect(uri);
  connectionMode = 'memory';
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
