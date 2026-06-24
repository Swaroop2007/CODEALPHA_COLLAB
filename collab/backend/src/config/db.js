const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
require('dotenv').config();

let mongod;

const connectDB = async () => {
  const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/collab_db';

  try {
    await mongoose.connect(mongoURI);
    console.log('✅ Connected to MongoDB');
    return;
  } catch (err) {
    console.warn('⚠️ MongoDB connection failed:', err.message);
  }

  try {
    mongod = await MongoMemoryServer.create();
    const memoryUri = mongod.getUri();
    await mongoose.connect(memoryUri);
    console.log('✅ Connected to in-memory MongoDB');
  } catch (err) {
    console.error('❌ In-memory MongoDB connection error:', err.message);
    process.exit(1);
  }
};

module.exports = connectDB;
