require('dotenv').config();
console.log("Starting test...");
const { PrismaClient } = require('@prisma/client');

const dbUrl = process.env.DATABASE_URL;
console.log("DB URL available:", !!dbUrl);

try {
    console.log("Constructing client with explicit options...");
    const prisma = new PrismaClient({
        datasources: {
            db: {
                url: dbUrl
            }
        }
    });
    console.log("Client constructed.");

    prisma.$connect().then(() => {
        console.log("Connected successfully!");
        return prisma.$disconnect();
    }).catch(e => {
        console.error("Connect failed:", e);
        process.exit(1);
    });
} catch (e) {
    console.error("Construction failed:", e);
}
