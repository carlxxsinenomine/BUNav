const { MongoClient } = require('mongodb');
require('dotenv').config();

async function checkDb() {
  const uri = process.env.MONGODB_URI;
  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db(process.env.DATABASE_NAME);
    const collection = db.collection(process.env.P_COL || "college_poi");
    const docs = await collection.find({}).toArray();
    console.log(JSON.stringify(docs, null, 2));
  } catch (e) {
    console.error(e);
  } finally {
    await client.close();
  }
}
checkDb();
