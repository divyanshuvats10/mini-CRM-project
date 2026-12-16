// Load the demo dataset into the database named by MONGO_URI.
//   npm run seed:demo            add demo data (skips if demo customers already exist)
//   npm run seed:demo -- --reset remove earlier demo data, then add it again
//   npm run seed:demo -- --remove remove demo data only
const mongoose = require('mongoose');
const { connectMongo } = require('../lib/db');
const Customer = require('../models/customer');
const { DEMO_DOMAIN, seedDemoData, removeDemoData } = require('../lib/demoData');

(async () => {
  const args = process.argv.slice(2);
  await connectMongo();
  if (args.includes('--remove')) {
    await removeDemoData();
    console.log('Demo data removed.');
  } else {
    const reset = args.includes('--reset');
    const existing = await Customer.countDocuments({ email: new RegExp(`@${DEMO_DOMAIN.replace(/\./g, '\\.')}$`) });
    if (existing && !reset) {
      console.log(`${existing} demo customers already exist. Use --reset to regenerate them.`);
    } else {
      const r = await seedDemoData({ reset });
      console.log(`Seeded ${r.customers} customers, ${r.orders} orders, ${r.segments} segments, ${r.campaigns} campaigns.`);
    }
  }
  await mongoose.disconnect();
})().catch(async (err) => {
  console.error('Seeding failed:', err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
