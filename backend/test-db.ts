import { PrismaClient } from '@prisma/client'
import * as dotenv from 'dotenv'
dotenv.config()
console.log("DB URL exists:", !!process.env.DATABASE_URL)
const prisma = new PrismaClient()
async function main() {
    try {
        console.log("Attempting to connect...")
        await prisma.$connect()
        console.log("Connected successfully")
        const count = await prisma.user.count();
        console.log(`User count: ${count}`)
    } catch (e) {
        console.error("Connection failed:")
        console.error(e)
    } finally {
        await prisma.$disconnect()
    }
}
main()
