require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');

connectDB().then(async () => {
  if (global.__usingMemoryDB) {
    const count = await require('./models/Product').countDocuments();
    if (count === 0) {
      console.log('Empty database — auto-seeding demo data...');
      await require('./seeder')();
    }
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
