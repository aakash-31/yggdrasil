import mongoose from 'mongoose';
import Category from '../models/Category.js';

const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error('MONGO_URI environment variable is required');
  }

  const conn = await mongoose.connect(mongoUri);
  console.log(`MongoDB Connected: ${conn.connection.host}`);

  // Seed initial categories (idempotent)
  await seedCategories();
  return conn;
};

const seedCategories = async () => {
  try {
    const defaultCategories = [
      {
        name: 'History',
        slug: 'history',
        description: 'The chronological record of human endeavor and folly.'
      },
      {
        name: 'Geography',
        slug: 'geography',
        description: 'The spatial canvas upon which history unfolds.'
      },
      {
        name: 'Current Affairs',
        slug: 'current-affairs',
        description: 'The immediate ripples of structural changes in the modern world.'
      },
      {
        name: 'Science',
        slug: 'science',
        description: 'The systematic pursuit of objective truths and natural laws.'
      },
      {
        name: 'Cinema',
        slug: 'cinema',
        description: 'The study of the moving image as a vessel for collective memory.'
      },
      {
        name: 'Finance',
        slug: 'finance',
        description: 'The architecture of value exchange and capital flows.'
      }
    ];

    const existingCategories = await Category.find();
    if (existingCategories.length === 0) {
      console.log('Seeding categories...');
      await Category.insertMany(defaultCategories);
      console.log('Categories seeded successfully.');
    }
  } catch (error) {
    console.error(`Error seeding database categories: ${error.message}`);
  }
};

export default connectDB;
