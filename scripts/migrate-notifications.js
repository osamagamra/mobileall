/**
 * Migration one-shot : ancien schema { userId, list: [] } → nouveau schema plat (1 doc/notif)
 *
 * Exécution :
 *   node scripts/migrate-notifications.js
 *
 * Ce script :
 *  1. Lit tous les documents de l'ancienne collection "notifications"
 *  2. Aplatit chaque list[] en documents individuels dans la nouvelle collection
 *  3. Supprime les notifications lues de plus de 90 jours (nettoyage initial)
 *  4. Renomme l'ancienne collection en "notifications_backup" (sécurité)
 *
 * Idempotent : vérifie d'abord si la migration a déjà été faite.
 */

const { MongoClient } = require('mongodb');
require('dotenv').config();

const MONGO_URI =
  process.env.DATA_BASE_URL ||
  process.env.DATA_BASE_URL2 ||
  'mongodb://localhost:27017/test';

const OLD_COLLECTION = 'notifications';
const BACKUP_COLLECTION = 'notifications_backup';
const CUTOFF_DAYS = 90; // notifs lues > 90j supprimées

async function run() {
  const client = new MongoClient(MONGO_URI);

  try {
    await client.connect();
    const db = client.db();

    console.log(`\n🔗 Connecté à ${MONGO_URI.replace(/:[^:@]*@/, ':***@')}\n`);

    const collections = await db.listCollections().toArray();
    const names = collections.map((c) => c.name);

    // Vérifier si la migration a déjà été faite
    if (names.includes(BACKUP_COLLECTION)) {
      const backupCount = await db.collection(BACKUP_COLLECTION).countDocuments();
      const newCount = await db.collection(OLD_COLLECTION).countDocuments();
      console.log(`⚠️  Backup déjà existant (${backupCount} docs) et nouvelle collection (${newCount} docs).`);
      console.log(`   Migration déjà effectuée. Rien à faire.\n`);
      return;
    }

    if (!names.includes(OLD_COLLECTION)) {
      console.log(`ℹ️  Collection "${OLD_COLLECTION}" introuvable. Rien à migrer.\n`);
      return;
    }

    const oldDocs = await db.collection(OLD_COLLECTION).find({}).toArray();
    console.log(`📦 ${oldDocs.length} documents trouvés dans "${OLD_COLLECTION}"`);

    const cutoffDate = new Date(Date.now() - CUTOFF_DAYS * 24 * 60 * 60 * 1000);

    let totalNotifs = 0;
    let skippedOld = 0;
    const newDocs = [];

    for (const doc of oldDocs) {
      const list = Array.isArray(doc.list) ? doc.list : [];
      totalNotifs += list.length;

      for (const notif of list) {
        // Supprimer les notifs lues de plus de 90 jours
        if (notif.isOpened) {
          // Tenter de parser la date du notif
          const notifDate = notif.date ? new Date(notif.date) : null;
          if (notifDate && !isNaN(notifDate.getTime()) && notifDate < cutoffDate) {
            skippedOld++;
            continue;
          }
        }

        // Parser la date
        let createdAt = new Date();
        if (notif.date) {
          const parsed = new Date(notif.date);
          if (!isNaN(parsed.getTime())) createdAt = parsed;
        }

        // readAt = date de lecture si isOpened
        const readAt = notif.isOpened ? createdAt : null;

        newDocs.push({
          userId: doc.userId,
          type: notif.type || 'unknown',
          title: notif.title || '',
          subtitle: notif.subtitle || '',
          link: notif.link || '',
          avatarIcon: notif.avatarIcon || '',
          avatarContent: notif.avatarContent || '',
          color: notif.color || '',
          img: notif.img || '',
          isOpened: notif.isOpened || false,
          readAt,
          createdAt,
          updatedAt: createdAt,
        });
      }
    }

    console.log(`\n📊 Résumé avant insertion :`);
    console.log(`   Total notifs dans l'ancien schema : ${totalNotifs}`);
    console.log(`   Notifs lues > ${CUTOFF_DAYS}j supprimées  : ${skippedOld}`);
    console.log(`   Notifs à migrer                   : ${newDocs.length}`);

    if (newDocs.length === 0) {
      console.log(`\nℹ️  Aucune notification à migrer.\n`);
    } else {
      // Insérer par lots de 1000
      const BATCH = 1000;
      let inserted = 0;
      for (let i = 0; i < newDocs.length; i += BATCH) {
        const batch = newDocs.slice(i, i + BATCH);
        await db.collection(OLD_COLLECTION).insertMany(batch);
        inserted += batch.length;
        process.stdout.write(`\r   ⬆️  Inséré ${inserted}/${newDocs.length}...`);
      }
      console.log(`\n   ✅ ${inserted} documents insérés\n`);
    }

    // Sauvegarder les anciens documents dans une collection backup
    // (on renomme en déplaçant les docs avec userId + list — ceux sans type sont les anciens)
    const oldStyleDocs = await db.collection(OLD_COLLECTION)
      .find({ list: { $exists: true } })
      .toArray();

    if (oldStyleDocs.length > 0) {
      await db.collection(BACKUP_COLLECTION).insertMany(oldStyleDocs);
      await db.collection(OLD_COLLECTION).deleteMany({ list: { $exists: true } });
      console.log(`📁 ${oldStyleDocs.length} anciens documents sauvegardés dans "${BACKUP_COLLECTION}"`);
    }

    console.log(`\n✅ Migration terminée avec succès !`);
    console.log(`   Pour supprimer le backup : db.${BACKUP_COLLECTION}.drop()\n`);

  } catch (err) {
    console.error('\n❌ Erreur pendant la migration :', err.message);
    process.exit(1);
  } finally {
    await client.close();
  }
}

run();
