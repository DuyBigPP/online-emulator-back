import { prisma } from "./lib/prisma.js";
async function main() {
    const [users, games, saves] = await Promise.all([
        prisma.user.count(),
        prisma.gameProfile.count(),
        prisma.saveFile.count(),
    ]);
    console.dir({ users, games, saves }, { depth: null });
}
main()
    .catch((error) => {
    console.error(error);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
