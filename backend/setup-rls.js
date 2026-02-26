const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function setupRLS() {
    console.log('Applying Row Level Security (RLS) policies to Supabase...');

    try {
        // 1. Enable RLS on all relevant tables
        const tables = [
            'User', 'ChildProfile', 'Activity', 'Task', 'Chore',
            'GroceryItem', 'GroceryCategory', 'CoParentRelation', 'CoParentInvitation'
        ];

        for (const table of tables) {
            console.log(`Enabling RLS on "${table}"...`);
            await prisma.$executeRawUnsafe(`ALTER TABLE "${table}" ENABLE ROW LEVEL SECURITY;`);
        }

        // 2. Create Policies
        // Note: We use auth.uid() which returns the UUID of the currently authenticated Supabase user.
        // In our app, since we migrated from Firebase, does the auth.uid() match the Prisma User ID?
        // YES, because we are using Supabase Auth, and the user id is stored in Prisma User id.

        console.log('Creating policies...');

        // User table
        await prisma.$executeRawUnsafe(`DROP POLICY IF EXISTS "Users can read own profile" ON "User";`);
        await prisma.$executeRawUnsafe(`CREATE POLICY "Users can read own profile" ON "User" FOR SELECT TO authenticated USING (id::text = auth.uid()::text);`);

        await prisma.$executeRawUnsafe(`DROP POLICY IF EXISTS "Users can update own profile" ON "User";`);
        await prisma.$executeRawUnsafe(`CREATE POLICY "Users can update own profile" ON "User" FOR UPDATE TO authenticated USING (id::text = auth.uid()::text);`);

        // ChildProfile table
        await prisma.$executeRawUnsafe(`DROP POLICY IF EXISTS "Parents can access own children" ON "ChildProfile";`);
        await prisma.$executeRawUnsafe(`CREATE POLICY "Parents can access own children" ON "ChildProfile" FOR ALL TO authenticated USING ("parentId"::text = auth.uid()::text) WITH CHECK ("parentId"::text = auth.uid()::text);`);

        // Activity table
        await prisma.$executeRawUnsafe(`DROP POLICY IF EXISTS "Users can access own activities" ON "Activity";`);
        await prisma.$executeRawUnsafe(`CREATE POLICY "Users can access own activities" ON "Activity" FOR ALL TO authenticated USING ("parentId"::text = auth.uid()::text) WITH CHECK ("parentId"::text = auth.uid()::text);`);

        // Task table
        await prisma.$executeRawUnsafe(`DROP POLICY IF EXISTS "Users can access own tasks" ON "Task";`);
        await prisma.$executeRawUnsafe(`CREATE POLICY "Users can access own tasks" ON "Task" FOR ALL TO authenticated USING ("parentId"::text = auth.uid()::text) WITH CHECK ("parentId"::text = auth.uid()::text);`);

        // Chore table
        await prisma.$executeRawUnsafe(`DROP POLICY IF EXISTS "Users can access own chores" ON "Chore";`);
        await prisma.$executeRawUnsafe(`CREATE POLICY "Users can access own chores" ON "Chore" FOR ALL TO authenticated USING ("parentId"::text = auth.uid()::text) WITH CHECK ("parentId"::text = auth.uid()::text);`);

        // GroceryCategory table
        await prisma.$executeRawUnsafe(`DROP POLICY IF EXISTS "Users can access own grocery categories" ON "GroceryCategory";`);
        await prisma.$executeRawUnsafe(`CREATE POLICY "Users can access own grocery categories" ON "GroceryCategory" FOR ALL TO authenticated USING ("familyId"::text = auth.uid()::text) WITH CHECK ("familyId"::text = auth.uid()::text);`);

        // GroceryItem table
        await prisma.$executeRawUnsafe(`DROP POLICY IF EXISTS "Users can access own grocery items" ON "GroceryItem";`);
        // Note: this should probably join with Category or allow addedBy for simplicity
        await prisma.$executeRawUnsafe(`CREATE POLICY "Users can access own grocery items" ON "GroceryItem" FOR ALL TO authenticated USING ("addedBy"::text = auth.uid()::text) WITH CHECK ("addedBy"::text = auth.uid()::text);`);

        console.log('RLS policies established successfully!');
    } catch (error) {
        console.error('Error applying RLS:', error);
    } finally {
        await prisma.$disconnect();
    }
}

setupRLS();
