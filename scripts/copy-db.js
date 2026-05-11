const { MongoClient } = require('mongodb');
require('dotenv').config();

// Source: preprod via tunnel SSH
const srcUrl = 'mongodb://cooptaliteApp:cooptaliteApp123456@127.0.0.1:27017/test?authSource=test&replicaSet=rs0';
// Destination: Atlas
const dstUrl = process.env.DATA_BASE_URL2;

async function main() {
  const src = new MongoClient(srcUrl);
  const dst = new MongoClient(dstUrl);
  await src.connect();
  await dst.connect();

  const srcDb = src.db('test');
  const dstDb = dst.db('test');

  const cols = await srcDb.listCollections().toArray();
  console.log(cols.length + ' collections a copier\n');

  let total = 0;
  for (const c of cols) {
    const docs = await srcDb.collection(c.name).find({}).toArray();
    if (!docs.length) continue;
    try { await dstDb.collection(c.name).drop(); } catch (e) {}
    await dstDb.collection(c.name).insertMany(docs);
    total += docs.length;
    console.log('  ' + c.name + ': ' + docs.length);
  }

  console.log('\nTotal: ' + total + ' documents copies');
  await src.close();
  await dst.close();
}

main().catch(e => console.error('Erreur:', e.message));
