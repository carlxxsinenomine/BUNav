const { MongoClient } = require('mongodb');
const fs = require('fs');
require('dotenv').config();

const uri = process.env.MONGODB_URI;
const dbName = process.env.DATABASE_NAME;
const collectionName = process.env.P_COL || "college_poi";

async function main() {
  if (!uri) {
    console.error("No MONGODB_URI found in .env");
    return;
  }
  const client = new MongoClient(uri);
  try {
    await client.connect();
    console.log("Connected to MongoDB");
    const db = client.db(dbName);
    const collection = db.collection(collectionName);
    
    const data = JSON.parse(fs.readFileSync('./college_poi.json', 'utf8'));
    
    await collection.deleteMany({});
    const result = await collection.insertOne(data);
    console.log(`Successfully uploaded college_poi.json to the '${collectionName}' collection with _id: ${result.insertedId}`);
  } catch (e) {
    console.error(e);
  } finally {
    await client.close();
  }
}

main().catch(console.error);
