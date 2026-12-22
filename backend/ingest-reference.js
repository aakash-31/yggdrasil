import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import { ingestReferenceArticles } from './services/referenceIngestor.js';

async function main() {
  try {
    await connectDB();
    const result = await ingestReferenceArticles({ onlyIfEmpty: false });
    if (!result.success) {
      process.exitCode = 1;
    }
  } catch (error) {
    console.error('Ingestion process failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
    console.log('Database connection closed.');
  }
}

main();
