/**
 * Recreate the BUNav database from the root GeoJSON files.
 * Each collection holds ONE document containing the whole FeatureCollection,
 * because the API reads it with findOne({}).
 *
 * Usage: node seed_all.cjs
 */
const { MongoClient } = require('mongodb');
const fs = require('fs');
require('dotenv').config();

const uri = process.env.MONGODB_URI;
const dbName = process.env.DATABASE_NAME;
if (!uri || !dbName) throw new Error('Set MONGODB_URI and DATABASE_NAME in .env');

// One document per collection = the whole FeatureCollection.
const files = {
  [process.env.B_COL || 'buildings']: 'buildings.json',
  [process.env.C_COL || 'campuses']: 'campuses.json',
  [process.env.P_COL || 'college_poi']: 'college_poi.json',
  [process.env.G_COL || 'main_gates']: 'main_gates.json', // merged into college_poi by migrate_gates.cjs
};

(async () => {
  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db(dbName);
    for (const [collection, file] of Object.entries(files)) {
      const data = JSON.parse(fs.readFileSync(file, 'utf8'));
      await db.collection(collection).deleteMany({});
      await db.collection(collection).insertOne(data);
      console.log(`Seeded ${file} -> ${collection}`);
    }
  } finally {
    await client.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
