import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import { ingestNewsArticles } from './services/newsIngestor.js';

async function main() {
  try {
    await connectDB();
    const result = await ingestNewsArticles();
    if (!result.success) {
      process.exitCode = 1;
    }
  } catch (error) {
    console.error('News Ingestion failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
    console.log('Database connection closed.');
  }
}

main();
