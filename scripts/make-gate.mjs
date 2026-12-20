// يولّد access-gate.json (البصمة والملح فقط) من ACCESS_KEY — المفتاح نفسه لا يُكتب.
import { pbkdf2Sync, randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';
const key = process.env.ACCESS_KEY;
if (!key) { console.error('ACCESS_KEY مطلوب'); process.exit(1); }
const salt = randomBytes(16);
const hash = pbkdf2Sync(key.trim().toUpperCase(), salt, 210000, 32, 'sha256');
writeFileSync('access-gate.json', JSON.stringify({ hash: hash.toString('base64'), salt: salt.toString('base64') }, null, 2) + '\n');
console.log('access-gate.json written');
