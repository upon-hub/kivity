const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
    try {
        const actCount = await prisma.activity.count();
        console.log('Activity count:', actCount);

        // Also, reload PostgREST schema cache
        await prisma.$executeRawUnsafe(`NOTIFY pgrst, 'reload schema'`);
        console.log('Schema cache reload triggered.');
    } catch (err) {
        console.error('Error:', err);
    } finally {
        await prisma.$disconnect();
    }
}

check();
