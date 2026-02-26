const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function fixRLS() {
    console.log('Dropping dependent RLS policy...');
    try {
        await prisma.$executeRawUnsafe(`DROP POLICY IF EXISTS "Users can access own grocery items" ON "GroceryItem";`);
        await prisma.$executeRawUnsafe(`DROP POLICY IF EXISTS "Users can access own grocery categories" ON "GroceryCategory";`);
        // Note: GroceryCategory table is being dropped/renamed to GroceryList by Prisma, so its policies should be dropped too.
        console.log('Successfully dropped old policies');
    } catch (error) {
        console.error('Error:', error);
    } finally {
        await prisma.$disconnect();
    }
}

fixRLS();
