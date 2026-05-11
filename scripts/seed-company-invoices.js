/**
 * Script de création de jeu de données de test pour les factures clients (CompanyInvoice).
 *
 * Usage:
 *   node scripts/seed-company-invoices.js
 *
 * Connexion: utilise DATA_BASE_URL du .env
 */

const { MongoClient, ObjectId } = require('mongodb');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const DB_URL = process.env.DATA_BASE_URL;

async function main() {
  console.log('Connexion à MongoDB...');
  const client = new MongoClient(DB_URL);
  await client.connect();
  const db = client.db();
  console.log('Connecté à:', DB_URL.replace(/\/\/.*@/, '//***@'));

  // ── 1. Récupérer des users et companies existants
  const users = await db.collection('users').find({}).limit(10).toArray();
  const companies = await db.collection('companies').find({}).limit(5).toArray();

  if (users.length === 0 || companies.length === 0) {
    console.error('Pas assez de users ou companies dans la base. Abandon.');
    await client.close();
    return;
  }

  console.log(`Trouvé ${users.length} users et ${companies.length} companies`);
  console.log('Users:', users.map(u => `${u.firstName} ${u.lastName} (${u._id})`).join(', '));
  console.log('Companies:', companies.map(c => `${c.name} (${c._id})`).join(', '));

  // ── 2. Définir les données de test
  const statuses = ['init', 'valid', 'rejected', 'pending', 'payed', 'sent'];
  const months = [
    '2025-10', '2025-11', '2025-12',
    '2026-01', '2026-02', '2026-03',
  ];
  const prestations = [
    'Développement web',
    'Consulting IT',
    'Gestion de projet',
    'Architecture logicielle',
    'Formation technique',
    'Support et maintenance',
    'Analyse de données',
    'Design UX/UI',
  ];

  const invoices = [];
  let numFactCounter = 20260001;

  for (const month of months) {
    // 3 à 5 factures par mois
    const nbInvoices = 3 + Math.floor(Math.random() * 3);

    for (let i = 0; i < nbInvoices; i++) {
      const user = users[Math.floor(Math.random() * users.length)];
      const company = companies[Math.floor(Math.random() * companies.length)];
      const structure = companies[Math.floor(Math.random() * companies.length)];
      const status = statuses[Math.floor(Math.random() * statuses.length)];
      const prestation = prestations[Math.floor(Math.random() * prestations.length)];

      const nbdays = (10 + Math.floor(Math.random() * 13)).toString(); // 10-22 jours
      const tjm = 400 + Math.floor(Math.random() * 400); // 400-800€
      const amountHT = (parseInt(nbdays) * tjm).toFixed(2);
      const tvaRate = 0.20;
      const amountTVA = (parseFloat(amountHT) * tvaRate).toFixed(2);
      const amountTTC = (parseFloat(amountHT) + parseFloat(amountTVA)).toFixed(2);

      // Dates
      const [year, mon] = month.split('-');
      const dueDate = `${parseInt(mon) + 1 > 12 ? parseInt(year) + 1 : year}-${String((parseInt(mon) % 12) + 1).padStart(2, '0')}-15`;
      const prestationDueDate = `${year}-${mon}-${String(20 + Math.floor(Math.random() * 10)).padStart(2, '0')}`;
      const paymentDate = status === 'payed'
        ? `${year}-${mon}-${String(25 + Math.floor(Math.random() * 5)).padStart(2, '0')}`
        : '';

      const invoice = {
        client: company._id,
        intervenant: user._id,
        structure: structure._id,
        invoicefile: '',
        month,
        prestationDueDate,
        prestation,
        dueDate,
        allowGenFact: status !== 'init',
        IBAN: `FR76${Math.floor(1000 + Math.random() * 9000)}${Math.floor(1000 + Math.random() * 9000)}${Math.floor(1000 + Math.random() * 9000)}`,
        numFact: `FACT-${numFactCounter++}`,
        nbdays,
        totalamountHT: amountHT,
        totalamountTVA: amountTVA,
        totalamountTTC: amountTTC,
        etablissement: 'PORTALITE',
        paymentDate,
        paymentDateExpected: dueDate,
        list: [
          {
            description: prestation,
            quantity: nbdays,
            unitPrice: tjm.toString(),
            total: amountHT,
          },
        ],
        type: 'standard',
        status,
        amountTTC,
        amountTVA,
        amountHT,
        rejectReason: status === 'rejected' ? 'Montant incorrect' : '',
        creactionDate: `${year}-${mon}-01`,
        createdAt: new Date(`${year}-${mon}-01T10:00:00Z`),
        updatedAt: new Date(),
      };

      invoices.push(invoice);
    }
  }

  console.log(`\n${invoices.length} factures de test à insérer:`);

  // Résumé par status
  const byStatus = {};
  invoices.forEach(inv => {
    byStatus[inv.status] = (byStatus[inv.status] || 0) + 1;
  });
  console.log('Par statut:', byStatus);

  // Résumé par mois
  const byMonth = {};
  invoices.forEach(inv => {
    byMonth[inv.month] = (byMonth[inv.month] || 0) + 1;
  });
  console.log('Par mois:', byMonth);

  // Total HT
  const totalHT = invoices.reduce((s, inv) => s + parseFloat(inv.amountHT), 0);
  console.log(`Montant total HT: ${totalHT.toFixed(2)}€`);

  // ── 3. Insérer
  const readline = require('readline');
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

  const answer = await new Promise(resolve => {
    rl.question('\nInsérer ces factures ? (oui/non): ', resolve);
  });
  rl.close();

  if (answer.toLowerCase() === 'oui' || answer.toLowerCase() === 'o') {
    const result = await db.collection('companyinvoices').insertMany(invoices);
    console.log(`\n${result.insertedCount} factures insérées avec succès !`);
  } else {
    console.log('Annulé.');
  }

  await client.close();
  console.log('Déconnecté.');
}

main().catch(err => {
  console.error('Erreur:', err.message);
  process.exit(1);
});
