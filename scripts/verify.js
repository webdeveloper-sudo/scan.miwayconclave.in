const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const count = await prisma.participant.count();
  const sample = await prisma.participant.findMany({
    take: 5,
    select: {
      id: true,
      name: true,
      mobile: true,
      email: true,
      organization: true,
      designation: true,
      qrToken: true,
      attendanceStatus: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  console.log('Total participants in DB:', count);
  console.log('Sample participants:\n', JSON.stringify(sample, null, 2));
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
