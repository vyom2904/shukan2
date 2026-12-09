/**
 * Seeds a realistic test society: 20 residents + 1 admin + 1 pending request,
 * and 30 vehicles. Safe to re-run: members are matched by phone, vehicles by plate.
 *
 * Flats follow the real layout: A and B blocks have 4 floors with 4 flats each
 * (A-101..A-404), C block is row houses 1-5, D block is row houses 1-10.
 *
 *   npm run seed            # add/update sample data
 *   npm run seed -- --reset # wipe members, vehicles, reports and audit logs first
 */
import 'dotenv/config';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { Member } from '../src/models/Member.js';
import { Vehicle } from '../src/models/Vehicle.js';
import { AuditLog } from '../src/models/AuditLog.js';
import { Report } from '../src/models/Report.js';
import { env } from '../src/config/env.js';

const RESET = process.argv.includes('--reset') || process.env.SEED_RESET === 'true';

const RESIDENT_PASSWORD = process.env.SEED_DEFAULT_PASSWORD || 'Resident@123';
const ADMIN_PHONE = process.env.SEED_ADMIN_PHONE || '9876543210';
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'Admin@12345';

const members = [
  { name: 'Rajesh Sharma', phone: '9820011001', flatNumber: '101', wing: 'A', role: 'owner', email: 'rajesh.sharma@example.com' },
  { name: 'Priya Mehta', phone: '9820011002', flatNumber: '102', wing: 'A', role: 'owner', email: 'priya.mehta@example.com' },
  { name: 'Amit Desai', phone: '9820011003', flatNumber: '103', wing: 'A', role: 'tenant' },
  { name: 'Sneha Kulkarni', phone: '9820011004', flatNumber: '104', wing: 'A', role: 'owner' },
  { name: 'Vikram Patil', phone: '9820011005', flatNumber: '201', wing: 'A', role: 'owner' },
  { name: 'Anjali Nair', phone: '9820011006', flatNumber: '202', wing: 'A', role: 'tenant', email: 'anjali.nair@example.com' },
  { name: 'Suresh Iyer', phone: '9820011007', flatNumber: '203', wing: 'A', role: 'owner' },
  { name: 'Kavita Joshi', phone: '9820011008', flatNumber: '204', wing: 'A', role: 'owner' },
  { name: 'Manoj Gupta', phone: '9820011009', flatNumber: '301', wing: 'A', role: 'owner', email: 'manoj.gupta@example.com' },
  { name: 'Deepa Menon', phone: '9820011010', flatNumber: '302', wing: 'A', role: 'tenant' },
  { name: 'Arjun Reddy', phone: '9820011011', flatNumber: '101', wing: 'B', role: 'owner' },
  { name: 'Nisha Agarwal', phone: '9820011012', flatNumber: '102', wing: 'B', role: 'owner', email: 'nisha.a@example.com' },
  { name: 'Rahul Verma', phone: '9820011013', flatNumber: '103', wing: 'B', role: 'tenant' },
  { name: 'Pooja Bhatt', phone: '9820011014', flatNumber: '201', wing: 'B', role: 'owner' },
  { name: 'Sanjay Singh', phone: '9820011015', flatNumber: '202', wing: 'B', role: 'owner' },
  { name: 'Meera Pillai', phone: '9820011016', flatNumber: '204', wing: 'B', role: 'owner', email: 'meera.pillai@example.com' },
  { name: 'Karan Malhotra', phone: '9820011017', flatNumber: '1', wing: 'C', role: 'owner' },
  { name: 'Ritu Saxena', phone: '9820011018', flatNumber: '3', wing: 'C', role: 'owner' },
  { name: 'Farhan Sheikh', phone: '9820011019', flatNumber: '5', wing: 'C', role: 'tenant' },
  { name: 'Lakshmi Rao', phone: '9820011020', flatNumber: '2', wing: 'D', role: 'owner', email: 'lakshmi.rao@example.com' },
];

/** A pending registration so the approval screen has something to show. */
const pendingRequests = [
  { name: 'Neha Kapoor', phone: '9820011021', flatNumber: '6', wing: 'D', role: 'tenant' },
];

const vehicles = [
  { vehicleNumber: 'MH12AB4521', ownerPhone: '9820011001', type: 'car', make: 'Maruti', model: 'Swift', color: 'white', parkingSlot: 'A-01' },
  { vehicleNumber: 'MH12CD7788', ownerPhone: '9820011001', type: 'scooter', make: 'Honda', model: 'Activa', color: 'grey', parkingSlot: 'A-01' },
  { vehicleNumber: 'MH14XY9087', ownerPhone: '9820011002', type: 'car', make: 'Hyundai', model: 'i20', color: 'red', parkingSlot: 'A-02' },
  { vehicleNumber: 'MH12XY9090', ownerPhone: '9820011002', type: 'scooter', make: 'TVS', model: 'Jupiter', color: 'white' },
  { vehicleNumber: 'MH12GH3344', ownerPhone: '9820011003', type: 'car', make: 'Tata', model: 'Nexon', color: 'blue', parkingSlot: 'A-03' },
  { vehicleNumber: 'MH12JK5566', ownerPhone: '9820011004', type: 'car', make: 'Maruti', model: 'Baleno', color: 'silver', parkingSlot: 'A-04' },
  { vehicleNumber: 'MH12JK5567', ownerPhone: '9820011004', type: 'scooter', make: 'TVS', model: 'Jupiter', color: 'black' },
  { vehicleNumber: 'MH12LM1122', ownerPhone: '9820011005', type: 'car', make: 'Toyota', model: 'Innova Crysta', color: 'white', parkingSlot: 'A-05' },
  { vehicleNumber: 'MH12LM1123', ownerPhone: '9820011005', type: 'bike', make: 'Royal Enfield', model: 'Classic 350', color: 'black' },
  { vehicleNumber: 'MH12NP3345', ownerPhone: '9820011006', type: 'car', make: 'Honda', model: 'City', color: 'grey', parkingSlot: 'A-06' },
  { vehicleNumber: 'MH12QR5567', ownerPhone: '9820011007', type: 'bike', make: 'Bajaj', model: 'Pulsar 150', color: 'black', parkingSlot: 'A-07' },
  { vehicleNumber: 'MH12ST7789', ownerPhone: '9820011008', type: 'car', make: 'Maruti', model: 'WagonR', color: 'white', parkingSlot: 'A-08' },
  { vehicleNumber: 'MH12UV9900', ownerPhone: '9820011009', type: 'car', make: 'Mahindra', model: 'XUV700', color: 'black', parkingSlot: 'A-09' },
  { vehicleNumber: 'MH12UV9901', ownerPhone: '9820011009', type: 'bike', make: 'Hero', model: 'Splendor Plus', color: 'blue' },
  { vehicleNumber: 'MH12WX1234', ownerPhone: '9820011010', type: 'car', make: 'Kia', model: 'Seltos', color: 'red', parkingSlot: 'A-10' },
  { vehicleNumber: 'MH12YZ5678', ownerPhone: '9820011011', type: 'car', make: 'Hyundai', model: 'Creta', color: 'white', parkingSlot: 'B-01' },
  { vehicleNumber: 'MH12YZ5679', ownerPhone: '9820011011', type: 'bike', make: 'Yamaha', model: 'FZ-S', color: 'blue' },
  { vehicleNumber: 'MH12AA1100', ownerPhone: '9820011012', type: 'scooter', make: 'Suzuki', model: 'Access 125', color: 'white', parkingSlot: 'B-02' },
  { vehicleNumber: 'MH12BB2200', ownerPhone: '9820011013', type: 'car', make: 'Maruti', model: 'Dzire', color: 'silver', parkingSlot: 'B-03' },
  { vehicleNumber: 'MH12CC3300', ownerPhone: '9820011014', type: 'car', make: 'Tata', model: 'Punch', color: 'blue', parkingSlot: 'B-04' },
  { vehicleNumber: 'MH12CC3301', ownerPhone: '9820011014', type: 'scooter', make: 'Ola', model: 'S1 Pro', color: 'grey' },
  { vehicleNumber: 'MH12DD4400', ownerPhone: '9820011015', type: 'car', make: 'Honda', model: 'Amaze', color: 'white', parkingSlot: 'B-05' },
  { vehicleNumber: 'MH12EE5500', ownerPhone: '9820011016', type: 'car', make: 'Renault', model: 'Kwid', color: 'yellow', parkingSlot: 'B-06' },
  { vehicleNumber: 'MH12FF6600', ownerPhone: '9820011017', type: 'car', make: 'Skoda', model: 'Slavia', color: 'red', parkingSlot: 'C-01' },
  { vehicleNumber: 'MH12GG7700', ownerPhone: '9820011018', type: 'car', make: 'Maruti', model: 'Ertiga', color: 'white', parkingSlot: 'C-02' },
  { vehicleNumber: 'MH12GG7701', ownerPhone: '9820011018', type: 'scooter', make: 'Honda', model: 'Dio', color: 'black' },
  { vehicleNumber: 'MH12HH8800', ownerPhone: '9820011019', type: 'car', make: 'MG', model: 'Hector', color: 'black', parkingSlot: 'C-03' },
  { vehicleNumber: 'MH12HH8801', ownerPhone: '9820011019', type: 'scooter', make: 'Ather', model: '450X', color: 'white' },
  { vehicleNumber: 'MH12II9900', ownerPhone: '9820011020', type: 'car', make: 'Hyundai', model: 'Verna', color: 'silver', parkingSlot: 'C-04' },
  { vehicleNumber: 'MH12AD0001', ownerPhone: ADMIN_PHONE, type: 'car', make: 'Maruti', model: 'Eeco', color: 'white', parkingSlot: 'Office' },
];

async function seed() {
  await connectDatabase(env.mongoUri);

  if (RESET) {
    console.log('[seed] --reset: clearing members, vehicles, reports and audit logs');
    await Promise.all([
      Member.deleteMany({}),
      Vehicle.deleteMany({}),
      Report.deleteMany({}),
      AuditLog.deleteMany({}),
    ]);
  }

  const admin = await upsertMember(
    {
      name: 'Society Admin',
      phone: ADMIN_PHONE,
      flatNumber: 'Office', // non-residential: allowed by readFlat for the committee office
      wing: '',
      role: 'owner',
      isAdmin: true,
      status: 'active',
    },
    ADMIN_PASSWORD
  );

  const byPhone = new Map();
  for (const record of members) {
    const member = await upsertMember({ ...record, isAdmin: false, status: 'active' }, RESIDENT_PASSWORD);
    byPhone.set(member.phone, member);
  }

  for (const record of pendingRequests) {
    const existing = await Member.findOne({ phone: record.phone });
    if (existing) {
      console.log(`[seed] pending request for ${record.name} already exists`);
      continue;
    }
    const member = new Member({ ...record, status: 'pending', isActive: true, isAdmin: false });
    await member.setPassword(RESIDENT_PASSWORD);
    await member.save();
    console.log(`[seed] pending registration created: ${record.name} (${record.wing}-${record.flatNumber})`);
  }

  let createdVehicles = 0;
  for (const record of vehicles) {
    const owner = record.ownerPhone === ADMIN_PHONE ? admin : byPhone.get(record.ownerPhone);
    if (!owner) {
      console.warn(`[seed] no owner for ${record.vehicleNumber}, skipping`);
      continue;
    }
    const { ownerPhone, ...fields } = record;
    const result = await Vehicle.updateOne(
      { vehicleNumber: fields.vehicleNumber },
      { $set: { ...fields, owner: owner._id } },
      { upsert: true }
    );
    if (result.upsertedCount) createdVehicles += 1;
  }

  console.log('\n[seed] done');
  console.log(`  members: ${await Member.countDocuments()}  vehicles: ${await Vehicle.countDocuments()}`);
  console.log('  admin login    :', ADMIN_PHONE, '/', ADMIN_PASSWORD);
  console.log('  resident login :', members[0].phone, '/', RESIDENT_PASSWORD);
  console.log('  try searching  : "4521", "white swift", "B-204", "rajesh"\n');

  await disconnectDatabase();
}

async function upsertMember(record, password) {
  let member = await Member.findOne({ phone: record.phone }).select('+passwordHash');
  if (member) {
    Object.assign(member, record);
    await member.save();
    return member;
  }
  member = new Member(record);
  await member.setPassword(password);
  await member.save();
  return member;
}

seed().catch(async (error) => {
  console.error('[seed] failed', error);
  await disconnectDatabase().catch(() => {});
  process.exit(1);
});
