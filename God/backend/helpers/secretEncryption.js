'use strict';
const crypto = require('crypto');
function key() {
  const value = process.env.INTEGRATION_ENCRYPTION_KEY || '';
  if (!/^[a-fA-F0-9]{64}$/.test(value)) throw new Error('INTEGRATION_ENCRYPTION_KEY must be a 32-byte hex key.');
  return Buffer.from(value, 'hex');
}
function encrypt(value) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const data = Buffer.concat([cipher.update(String(value), 'utf8'), cipher.final()]);
  return `v1:${iv.toString('hex')}:${cipher.getAuthTag().toString('hex')}:${data.toString('hex')}`;
}
function decrypt(value) {
  const [version, ivHex, tagHex, dataHex] = String(value || '').split(':');
  if (version !== 'v1' || !ivHex || !tagHex || !dataHex) throw new Error('Stored integration configuration has an invalid format.');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key(), Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  return Buffer.concat([decipher.update(Buffer.from(dataHex, 'hex')), decipher.final()]).toString('utf8');
}
module.exports = { encrypt, decrypt };
