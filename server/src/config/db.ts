import mongoose from 'mongoose';
import dns from 'dns';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { env } from './env.js';

let memoryServer: MongoMemoryServer | null = null;
let connectionMode: 'atlas' | 'memory' = 'atlas';

export function getDatabaseMode(): 'atlas' | 'memory' {
  return connectionMode;
}

export async function connectDatabase(): Promise<void> {
  if (mongoose.connection.readyState === 1) return;

  if (env.NODE_ENV !== 'test' && env.MONGODB_URI && env.MONGODB_URI.trim().length > 0) {
    if (env.MONGODB_URI.startsWith('mongodb+srv://')) {
      try {
        dns.setServers(['8.8.8.8', '1.1.1.1']);
      } catch {
        // Ignore if DNS override is unsupported in the host environment
      }
    }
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
