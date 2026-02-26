const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function fixRLS() {
    console.log('Appying RLS policy to Groceries...');
    try {
        await prisma.$executeRawUnsafe(`ALTER TABLE "GroceryList" ENABLE ROW LEVEL SECURITY;`);
        await prisma.$executeRawUnsafe(`CREATE POLICY "Users can access own grocery lists" ON "GroceryList" FOR ALL TO authenticated USING ("parentId"::text = auth.uid()::text) WITH CHECK ("parentId"::text = auth.uid()::text);`);

        await prisma.$executeRawUnsafe(`ALTER TABLE "GroceryItem" ENABLE ROW LEVEL SECURITY;`);
        await prisma.$executeRawUnsafe(`CREATE POLICY "Users can access own grocery items" ON "GroceryItem" FOR ALL TO authenticated USING ("parentId"::text = auth.uid()::text) WITH CHECK ("parentId"::text = auth.uid()::text);`);
        console.log('Successfully applied policies');
    } catch (error) {
        console.error('Error:', error);
    } finally {
        await prisma.$disconnect();
    }
}

fixRLS();
