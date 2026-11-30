const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB connected: ${conn.connection.host}`);
        const hello = await conn.connection.db.admin().command({ hello: 1 });
    if (!hello.setName && hello.msg !== 'isdbgrid') {
      console.warn(
        'WARNING: this MongoDB is a standalone server, so completing orders (stock updates) will fail. ' +
          'Use a free MongoDB Atlas cluster, or start local mongod with --replSet rs0 and run rs.initiate().'
      );
    }
  } catch (error) {
    console.error('MongoDB connection error:', error.message);
    process.exit(1);
  }
};

module.exports = connectDB;