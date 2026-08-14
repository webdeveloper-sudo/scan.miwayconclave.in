const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');
const crypto = require('crypto');

const prisma = new PrismaClient({
  log: ['error', 'warn']
});

function cleanMobile(raw) {
  if (!raw) return '';
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.substring(2);
  }
  return digits;
}

function parseBlocks(rawText) {
  const lines = rawText.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
  const timestampRegex = /^\d{1,2}\/\d{1,2}\/\d{4}\s+\d{1,2}:\d{2}:\d{2}$/;
  
  const blocks = [];
  let currentBlock = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (timestampRegex.test(line)) {
      if (currentBlock) {
        blocks.push(currentBlock);
      }
      currentBlock = [line];
    } else if (currentBlock) {
      currentBlock.push(line);
    }
  }
  if (currentBlock) {
    blocks.push(currentBlock);
  }

  const parsedParticipants = [];

  for (const block of blocks) {
    const timestamp = block[0];
    const rest = block.slice(1);

    let phoneIndex = -1;
    for (let j = 0; j < rest.length; j++) {
      const clean = rest[j].replace(/\D/g, '');
      if (clean.length >= 9 && clean.length <= 13 && /^\d+$/.test(clean)) {
        phoneIndex = j;
        break;
      }
    }

    if (phoneIndex === -1) {
      continue;
    }

    const phone = cleanMobile(rest[phoneIndex]);
    const prePhone = rest.slice(0, phoneIndex);
    let regType = 'individual';
    let name = '';
    let designation = '';
    let institution = '';

    if (prePhone.length === 4) {
      regType = prePhone[0];
      name = prePhone[1];
      designation = prePhone[2];
      institution = prePhone[3];
    } else if (prePhone.length === 3) {
      name = prePhone[0];
      designation = prePhone[1];
      institution = prePhone[2];
    } else if (prePhone.length === 2) {
      name = prePhone[0];
      designation = prePhone[1];
    } else if (prePhone.length === 1) {
      name = prePhone[0];
    } else if (prePhone.length > 4) {
      regType = prePhone[0];
      name = prePhone[1];
      designation = prePhone[2];
      institution = prePhone.slice(3).join(', ');
    }

    const postPhone = rest.slice(phoneIndex + 1);
    
    let emailIndex = -1;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    for (let j = 0; j < postPhone.length; j++) {
      if (emailRegex.test(postPhone[j].replace(/[\[\]\(\)]/g, ''))) {
        emailIndex = j;
        break;
      }
    }

    let state = '';
    let district = '';
    let email = '';

    if (emailIndex !== -1) {
      email = postPhone[emailIndex].replace(/[\[\]\(\)]/g, '').trim();
      if (emailIndex === 2) {
        state = postPhone[0];
        district = postPhone[1];
      } else if (emailIndex === 1) {
        state = postPhone[0];
      }
    } else if (postPhone.length > 0) {
      state = postPhone[0] || '';
      district = postPhone[1] || '';
    }

    const categoryKeywords = ['Leader', 'Principal', 'Educator', 'Teacher', 'Management', 'Trustee', 'EdTech', 'Industry', 'Academician', 'Researcher', 'HOD', 'Coordinator', 'Other', 'Media'];
    const dietaryKeywords = ['Vegetarian', 'Non-Vegetarian', 'Vegan', 'Jain'];

    let category = '';
    let dietary = '';
    let utr = '';
    let totalAmount = '';

    for (const item of postPhone) {
      if (!category && categoryKeywords.some(kw => item.toLowerCase().includes(kw.toLowerCase()))) {
        category = item;
      } else if (!dietary && dietaryKeywords.some(kw => item.toLowerCase().includes(kw.toLowerCase()))) {
        dietary = item;
      } else if (!utr && /^\d{10,16}$/.test(item)) {
        utr = item;
      } else if (!totalAmount && /^\d{3,6}$/.test(item)) {
        totalAmount = item;
      }
    }

    name = name.replace(/\d{8,12}/g, '').trim();
    name = name.replace(/发挥/g, ' ').trim();

    parsedParticipants.push({
      name,
      mobile: phone,
      email: email || null,
      organization: institution || null,
      designation: designation || null,
      customFields: {
        timestamp,
        regType,
        state: state || null,
        district: district || null,
        category: category || null,
        dietary: dietary || null,
        utr: utr || null,
        totalAmount: totalAmount || null,
      }
    });
  }

  return parsedParticipants;
}

async function main() {
  console.log('Connecting to database...');
  const testConn = await prisma.$queryRaw`SELECT 1 as result`;
  console.log('Database connected successfully:', testConn);

  const filePath = path.join(__dirname, '../prisma/raw_participants.txt');
  const rawText = fs.readFileSync(filePath, 'utf-8');

  const participants = parseBlocks(rawText);
  console.log(`Parsed ${participants.length} total participant records.`);

  const uniqueParticipants = new Map();
  const duplicateList = [];

  for (const p of participants) {
    if (!p.mobile || p.mobile.length < 8) continue;

    if (uniqueParticipants.has(p.mobile)) {
      duplicateList.push({
        mobile: p.mobile,
        name: p.name,
        existing: uniqueParticipants.get(p.mobile).name,
      });
      const existing = uniqueParticipants.get(p.mobile);
      if (!existing.email && p.email) existing.email = p.email;
      if (!existing.organization && p.organization) existing.organization = p.organization;
      if (!existing.designation && p.designation) existing.designation = p.designation;
    } else {
      uniqueParticipants.set(p.mobile, p);
    }
  }

  console.log(`Unique participants to seed: ${uniqueParticipants.size} (Deduplicated ${duplicateList.length} duplicate entries)`);

  const list = Array.from(uniqueParticipants.values());
  let processed = 0;

  // Process in concurrent batches of 10 for high performance
  const batchSize = 10;
  for (let i = 0; i < list.length; i += batchSize) {
    const batch = list.slice(i, i + batchSize);
    await Promise.all(
      batch.map(async (p) => {
        const qrToken = `QR-${crypto.randomUUID().slice(0, 8).toUpperCase()}-${p.mobile.slice(-4)}`;
        return prisma.participant.upsert({
          where: { mobile: p.mobile },
          update: {
            name: p.name,
            email: p.email,
            organization: p.organization,
            designation: p.designation,
            customFields: p.customFields,
          },
          create: {
            name: p.name,
            mobile: p.mobile,
            email: p.email,
            organization: p.organization,
            designation: p.designation,
            customFields: p.customFields,
            qrToken,
          },
        });
      })
    );
    processed += batch.length;
    console.log(`Processed ${processed}/${list.length} participants...`);
  }

  const finalCount = await prisma.participant.count();
  console.log(`\n================ SEEDING COMPLETE ================`);
  console.log(`Total participants in database now: ${finalCount}`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
