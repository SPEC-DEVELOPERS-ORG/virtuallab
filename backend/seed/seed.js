const { loadEnv } = require('../config/env');
const { connectDatabase, disconnectDatabase } = require('../config/database');
const Experiment = require('../models/Experiment');
const experimentsData = require('./experiments.data');

/**
 * Idempotently seeds all V1 MVP physics experiments into MongoDB.
 * Uses slug as the unique key so repeated runs update in place without duplicates.
 *
 * @returns {Promise<number>} Number of experiments upserted
 */
async function seedExperiments() {
  let count = 0;

  for (const experiment of experimentsData) {
    await Experiment.findOneAndUpdate(
      { slug: experiment.slug },
      { $set: experiment },
      { upsert: true, new: true, runValidators: true }
    );
    count += 1;
  }

  return count;
}

async function runSeed() {
  const env = loadEnv();
  await connectDatabase(env.mongodbUri);

  try {
    const count = await seedExperiments();
    console.log(`[SEED] Successfully seeded ${count} experiments.`);
  } finally {
    await disconnectDatabase();
  }
}

if (require.main === module) {
  runSeed()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error('[SEED] Failed to seed experiments:', error.message);
      process.exit(1);
    });
}

module.exports = {
  seedExperiments,
};
