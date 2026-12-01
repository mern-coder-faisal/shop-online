const mongoose = require('mongoose');

const connectDB = async () => {
  let uri = process.env.MONGODB_URI;
  const isPlaceholder = !uri || uri.includes('<user>') || uri.includes('<password>');

  if (isPlaceholder) {
    console.log('No Atlas URI found — using in-memory MongoDB for development.');
    const { MongoMemoryServer } = require('mongodb-memory-server');
    const mem = await MongoMemoryServer.create();
    uri = mem.getUri('ecommerce');
    global.__mongoMemoryServer = mem;
    global.__usingMemoryDB = true;
  }

  try {
    const conn = await mongoose.connect(uri);
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (err) {
    console.error(`MongoDB connection error: ${err.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
