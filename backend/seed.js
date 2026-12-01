require('dotenv').config();
const connectDB = require('./config/db');
const seedDatabase = require('./seeder');

const run = async () => {
  await connectDB();
  await seedDatabase();
  process.exit(0);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
