// main.js — FULLY WORKING WITH ALL FEATURES + MONGODB
require('dotenv').config();
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const readlineSync = require('readline-sync');

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/vaultdb?directConnection=true')
.then(() => console.log('MongoDB Connected'))
.catch(err => {
  console.log('MongoDB Connection Error:', err.message);
  console.log('Make sure MongoDB is running on localhost:27017');
});

// Record Schema
const RecordSchema = new mongoose.Schema({
  id: { type: Number, unique: true },
  name: String,
  created: { type: Date, default: Date.now }
});
const Record = mongoose.model('Record', RecordSchema);

// Auto backup function
async function createBackup() {
  try {
    if (!fs.existsSync('backups')) fs.mkdirSync('backups');
    const data = await Record.find().sort({ created: 1 });
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFile = path.join('backups', `backup_${timestamp}.json`);
    fs.writeFileSync(backupFile, JSON.stringify(data, null, 2));
    console.log(`Backup created: ${backupFile}`);
  } catch (err) {
    console.log('Backup failed');
  }
}

// Get next ID
async function getNextId() {
  const last = await Record.findOne().sort({ id: -1 });
  return last ? last.id + 1 : 1;
}

// Main Menu
function showMenu() {
  console.clear();
  console.log('='.repeat(40));
  console.log('     PERSONAL VAULT MANAGER');
  console.log('='.repeat(40));
  console.log('1. Add Record');
  console.log('2. View All Records');
  console.log('3. Delete Record');
  console.log('4. Search Records');
  console.log('5. Sort Records');
  console.log('6. Export Data');
  console.log('7. View Vault Statistics');
  console.log('8. Exit');
  console.log('='.repeat(40));
  
  const choice = readlineSync.question('Choose option (1-8): ');
  
  switch(choice) {
    case '1': addRecord(); break;
    case '2': viewRecords(); break;
    case '3': deleteRecord(); break;
    case '4': searchRecords(); break;
    case '5': sortRecords(); break;
    case '6': exportData(); break;
    case '7': viewStats(); break;
    case '8': console.log('Goodbye!'); process.exit(0);
    default: showMenu();
  }
}

// Add Record
async function addRecord() {
  const name = readlineSync.question('Enter name: ');
  const id = await getNextId();
  await Record.create({ id, name });
  await createBackup();
  console.log('Record added successfully!');
  readlineSync.question('Press Enter...');
  showMenu();
}

// View Records
async function viewRecords() {
  const records = await Record.find().sort({ created: 1 });
  if (records.length === 0) console.log('No records found.');
  else {
    console.log('All Records:');
    records.forEach((r, i) => {
      console.log(`${i+1}. ID: ${r.id} | Name: ${r.name} | Created: ${r.created.toISOString().split('T')[0]}`);
    });
  }
  readlineSync.question('Press Enter...');
  showMenu();
}

// Delete Record
async function deleteRecord() {
  const id = parseInt(readlineSync.question('Enter ID to delete: '));
  const result = await Record.deleteOne({ id });
  if (result.deletedCount > 0) {
    await createBackup();
    console.log('Record deleted!');
  } else console.log('Record not found.');
  readlineSync.question('Press Enter...');
  showMenu();
}

// Search Records
async function searchRecords() {
  const keyword = readlineSync.question('Enter search keyword: ').toLowerCase();
  const records = await Record.find({
    $or: [
      { name: { $regex: keyword, $options: 'i' } },
      { id: parseInt(keyword) || 0 }
    ]
  });
  if (records.length === 0) console.log('No records found.');
  else {
    console.log(`Found ${records.length} matching records:`);
    records.forEach((r, i) => {
      console.log(`${i+1}. ID: ${r.id} | Name: ${r.name} | Created: ${r.created.toISOString().split('T')[0]}`);
    });
  }
  readlineSync.question('Press Enter...');
  showMenu();
}

// Sort Records
async function sortRecords() {
  const field = readlineSync.question('Sort by (Name/Created): ');
  const order = readlineSync.question('Order (Ascending/Descending): ');
  const sortObj = {};
  sortObj[field.toLowerCase() === 'name' ? 'name' : 'created'] = 
    order.toLowerCase() === 'ascending' ? 1 : -1;
  
  const records = await Record.find().sort(sortObj);
  records.forEach((r, i) => {
    console.log(`${i+1}. ID: ${r.id} | Name: ${r.name} | Created: ${r.created.toISOString().split('T')[0]}`);
  });
  readlineSync.question('Press Enter...');
  showMenu();
}

// Export Data
async function exportData() {
  const records = await Record.find();
  let content = `Export Date: ${new Date().toISOString()}\n`;
  content += `Total Records: ${records.length}\n`;
  content += `File: export.txt\n\n`;
  records.forEach(r => {
    content += `ID: ${r.id} | Name: ${r.name} | Created: ${r.created.toISOString()}\n`;
  });
  fs.writeFileSync('export.txt', content);
  console.log('Data exported successfully to export.txt');
  readlineSync.question('Press Enter...');
  showMenu();
}

// View Statistics
async function viewStats() {
  const records = await Record.find();
  if (records.length === 0) {
    console.log('Vault is empty.');
  } else {
    const longest = records.reduce((a, b) => a.name.length > b.name.length ? a : b);
    const earliest = await Record.findOne().sort({ created: 1 });
    const latest = await Record.findOne().sort({ created: -1 });
    
    console.log('Vault Statistics:');
    console.log('--------------------------');
    console.log(`Total Records: ${records.length}`);
    console.log(`Last Modified: ${new Date().toISOString()}`);
    console.log(`Longest Name: ${longest.name} (${longest.name.length} characters)`);
    console.log(`Earliest Record: ${earliest.created.toISOString().split('T')[0]}`);
    console.log(`Latest Record: ${latest.created.toISOString().split('T')[0]}`);
  }
  readlineSync.question('Press Enter...');
  showMenu();
}

// Create required files
if (!fs.existsSync('.env')) {
  fs.writeFileSync('.env', 'MONGODB_URI=mongodb://localhost:27017/vaultdb\n');
}
if (!fs.existsSync('backups')) fs.mkdirSync('backups');

// Start app
console.log('Starting Personal Vault Manager...');
showMenu();
