import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import User from './models/User.js';

async function seedAdmin() {
  const username = process.env.ADMIN_USERNAME?.trim();
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!email) {
    console.error('ADMIN_EMAIL is required. Set ADMIN_EMAIL (and ADMIN_USERNAME, ADMIN_PASSWORD for new users).');
    process.exit(1);
  }

  try {
    await connectDB();

    const existing = await User.findOne({ email });
    if (existing) {
      if (existing.role === 'admin') {
        console.log(`User ${email} is already an admin.`);
      } else {
        existing.role = 'admin';
        await existing.save();
        console.log(`Promoted existing user ${email} to admin.`);
      }
      return;
    }

    if (!username || !password || password.length < 8) {
      console.error('To create a new admin user, provide ADMIN_USERNAME and ADMIN_PASSWORD (min 8 characters).');
      process.exitCode = 1;
      return;
    }

    await User.create({ username, email, password, role: 'admin' });
    console.log(`Created admin user ${email}.`);
  } catch (error) {
    console.error('Failed to seed admin:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
}

seedAdmin();
