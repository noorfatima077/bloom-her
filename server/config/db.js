
const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    if (mongoose.connection.readyState === 1) {
      return;
    }

    const conn = await mongoose.connect(process.env.MONGO_URI);

    console.log(`MongoDB connected: ${conn.connection.host}`);

    const hello = await conn.connection.db.admin().command({ hello: 1 });

    if (!hello.setName && hello.msg !== 'isdbgrid') {
      console.warn('MongoDB replica set is required for transaction-based stock updates.');
    }
  } catch (error) {
    console.error('MongoDB connection error:', error.message);
    throw error;
  }
};

module.exports = connectDB;
