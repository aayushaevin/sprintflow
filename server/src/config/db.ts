import dns from 'dns';
import mongoose from 'mongoose';
import { env } from './env';

export async function connectDB(): Promise<void> {
  try {
    if (env.NODE_ENV === 'development') {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
    }

    await mongoose.connect(env.MONGO_URI);
    console.log('MongoDB connected successfully');
  } catch (error) {
    console.error('MongoDB connection failed:', error);
    process.exit(1);
  }
}