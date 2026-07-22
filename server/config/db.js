const mongoose = require('mongoose');

let isConnectedToMongo = false;

const connectDB = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/ashana_kitchen';
  try {
    console.log(`Connecting to MongoDB at: ${uri.split('@').pop()}...`);
    await mongoose.connect(uri);
    isConnectedToMongo = true;
    console.log('MongoDB Connected Successfully.');
  } catch (err) {
    console.error(`Critical Failure: MongoDB connection failed: ${err.message}`);
    console.warn('Backend server will continue running without database connectivity.');
    isConnectedToMongo = false;
    throw err;
  }
};

const getIsConnectedToMongo = () => isConnectedToMongo;

module.exports = { connectDB, getIsConnectedToMongo };

