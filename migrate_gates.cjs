const { MongoClient } = require('mongodb');
require('dotenv').config();

async function mergeDb() {
  const uri = process.env.MONGODB_URI;
  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db(process.env.DATABASE_NAME);
    const poiCol = db.collection(process.env.P_COL || "college_poi");
    const gatesCol = db.collection(process.env.G_COL || "main_gates");
    
    const poiDoc = await poiCol.findOne({});
    const gatesDoc = await gatesCol.findOne({});
    
    if (gatesDoc && gatesDoc.features && gatesDoc.features.length > 0) {
      const modifiedGates = gatesDoc.features.map(f => {
        if (!f.properties) f.properties = {};
        f.properties.color = f.properties.color || '#ff6b6b';
        f.properties.category = 'Main Gates';
        return f;
      });

      if (poiDoc && poiDoc.features) {
        await poiCol.updateOne(
          { _id: poiDoc._id },
          { $push: { features: { $each: modifiedGates } } }
        );
      } else {
        await poiCol.insertOne({
          type: "FeatureCollection",
          features: modifiedGates
        });
      }
      
      console.log(`Merged ${modifiedGates.length} gates into college_poi.`);
      
      try {
        await gatesCol.drop();
        console.log(`Dropped main_gates collection.`);
      } catch (err) {
        console.log(`Could not drop main_gates collection. It might not exist.`);
      }
    } else {
      console.log('No gates found to merge.');
    }
  } catch (e) {
    console.error(e);
  } finally {
    await client.close();
  }
}
mergeDb();
