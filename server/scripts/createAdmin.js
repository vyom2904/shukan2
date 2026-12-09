/**
 * Creates or promotes an admin account.
 *
 *   node scripts/createAdmin.js 9876543210 "Admin@12345" "Secretary"
 */
import 'dotenv/config';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { Member } from '../src/models/Member.js';
import { env } from '../src/config/env.js';
import { normalizePhone } from '../src/utils/normalize.js';

async function main() {
  const [phoneArg, passwordArg, nameArg] = process.argv.slice(2);
  const phone = normalizePhone(phoneArg || process.env.SEED_ADMIN_PHONE || '');
  const password = passwordArg || process.env.SEED_ADMIN_PASSWORD || '';
  const name = nameArg || 'Society Admin';

  if (!phone || phone.length < 10) {
    console.error('Usage: node scripts/createAdmin.js <phone> <password> [name]');
    process.exit(1);
  }
  if (!password || password.length < 8) {
    console.error('Password must be at least 8 characters.');
    process.exit(1);
  }

  await connectDatabase(env.mongoUri);

  let member = await Member.findOne({ phone }).select('+passwordHash');
  if (member) {
    await member.setPassword(password);
    member.isAdmin = true;
    member.status = 'active';
    member.isActive = true;
    if (nameArg) member.name = name;
    await member.save();
    console.log(`[admin] promoted existing member ${member.name} (${phone}) to admin`);
  } else {
    member = new Member({
      name,
      phone,
      flatNumber: process.env.SEED_ADMIN_FLAT || 'Office',
      wing: '',
      role: 'owner',
      isAdmin: true,
      status: 'active',
      isActive: true,
    });
    await member.setPassword(password);
    await member.save();
    console.log(`[admin] created admin ${member.name} (${phone})`);
  }

  await disconnectDatabase();
}

main().catch(async (error) => {
  console.error('[admin] failed', error.message);
  await disconnectDatabase().catch(() => {});
  process.exit(1);
});
