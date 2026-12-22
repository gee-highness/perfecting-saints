import mongoose from 'mongoose';
import { config } from './config.js';

export async function connectDb(uri: string = config.mongoUri): Promise<typeof mongoose> {
  if (!uri) {
    throw new Error('MONGODB_URI is not set. Copy apps/api/.env.example to apps/api/.env and fill it in.');
  }
  mongoose.set('strictQuery', true);
  if (mongoose.connection.readyState === 1) return mongoose;
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
  return mongoose;
}

export async function disconnectDb(): Promise<void> {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
}
