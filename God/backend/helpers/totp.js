'use strict';
const crypto=require('crypto');
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function encodeBase32(buffer){let bits=0,value=0,out='';for(const byte of buffer){value=(value<<8)|byte;bits+=8;while(bits>=5){out+=alphabet[(value>>>(bits-5))&31];bits-=5;}}if(bits)out+=alphabet[(value<<(5-bits))&31];return out;}
function decodeBase32(text){let bits=0,value=0;const bytes=[];for(const char of String(text).toUpperCase().replace(/=+$/,'')){const index=alphabet.indexOf(char);if(index<0)throw new Error('Invalid base32 secret');value=(value<<5)|index;bits+=5;if(bits>=8){bytes.push((value>>>(bits-8))&255);bits-=8;}}return Buffer.from(bytes);}
function generateSecret(){return encodeBase32(crypto.randomBytes(20));}
function tokenAt(secret,seconds){const counter=Math.floor(seconds/30);const buffer=Buffer.alloc(8);buffer.writeBigUInt64BE(BigInt(counter));const hmac=crypto.createHmac('sha1',decodeBase32(secret)).update(buffer).digest();const offset=hmac[hmac.length-1]&15;const binary=((hmac[offset]&127)<<24)|((hmac[offset+1]&255)<<16)|((hmac[offset+2]&255)<<8)|(hmac[offset+3]&255);return String(binary%1000000).padStart(6,'0');}
function verifyToken(secret,token,at=Date.now()){if(!/^\d{6}$/.test(String(token||'')))return false;for(let delta=-1;delta<=1;delta++){if(crypto.timingSafeEqual(Buffer.from(tokenAt(secret,at/1000+delta)),Buffer.from(String(token))))return true;}return false;}
module.exports={generateSecret,verifyToken};
