import mongoose from 'mongoose';
import User from './models/User.js';
import dotenv from 'dotenv';

dotenv.config();

const getToken = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');
    
    const user = await User.findOne({ email: 'newtest2024@example.com' });
    if (user) {
      console.log('User found:');
      console.log('Email:', user.email);
      console.log('Is Verified:', user.isEmailVerified);
      console.log('Verification Token:', user.emailVerificationToken);
      console.log('Token Expires:', user.emailVerificationExpires);
    } else {
      console.log('User not found');
    }
    
    await mongoose.disconnect();
  } catch (error) {
    console.error('Error:', error);
  }
};

getToken();
