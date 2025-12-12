import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting database seed...");

  // Clear existing data (optional - comment out in production)
  await prisma.task.deleteMany();
  await prisma.card.deleteMany();
  await prisma.column.deleteMany();
  await prisma.boardMember.deleteMany();
  await prisma.board.deleteMany();
  await prisma.user.deleteMany();
  await prisma.idempotencyKey.deleteMany();

  // Create admin user
  const adminPassword = await bcrypt.hash("admin123", 10);
  const admin = await prisma.user.create({
    data: {
      email: "admin@kanban.com",
      passwordHash: adminPassword,
      role: "ADMIN",
    },
  });
  console.log("Created admin user:", admin.email);

  // Create member user
  const memberPassword = await bcrypt.hash("member123", 10);
  const member = await prisma.user.create({
    data: {
      email: "member@kanban.com",
      passwordHash: memberPassword,
      role: "MEMBER",
    },
  });
  console.log("Created member user:", member.email);

  // Create a sample board owned by admin
  const board = await prisma.board.create({
    data: {
      title: "Product Development",
      ownerId: admin.id,
    },
  });
  console.log("Created board:", board.title);

  // Add member as board member
  await prisma.boardMember.create({
    data: {
      boardId: board.id,
      userId: member.id,
      role: "MEMBER",
    },
  });
  console.log("Added member to board");

  // Create columns
  const columns = await Promise.all([
    prisma.column.create({
      data: {
        title: "To Do",
        position: 0,
        boardId: board.id,
      },
    }),
    prisma.column.create({
      data: {
        title: "In Progress",
        position: 1,
        boardId: board.id,
      },
    }),
    prisma.column.create({
      data: {
        title: "Done",
        position: 2,
        boardId: board.id,
      },
    }),
  ]);
  console.log("Created columns:", columns.map((c) => c.title).join(", "));

  // Create sample cards
  await prisma.card.createMany({
    data: [
      {
        title: "Setup project repository",
        description: "Initialize Git repository and configure CI/CD",
        columnId: columns[2].id, // Done
      },
      {
        title: "Design database schema",
        description: "Create ERD and define relationships",
        columnId: columns[2].id, // Done
      },
      {
        title: "Implement authentication",
        description: "Add JWT-based auth with access and refresh tokens",
        columnId: columns[1].id, // In Progress
      },
      {
        title: "Build API endpoints",
        description: "Create RESTful endpoints for CRUD operations",
        columnId: columns[1].id, // In Progress
      },
      {
        title: "Write unit tests",
        description: "Achieve 80% code coverage",
        columnId: columns[0].id, // To Do
      },
      {
        title: "Deploy to production",
        description: "Setup cloud infrastructure and deploy",
        columnId: columns[0].id, // To Do
      },
    ],
  });
  console.log("Created sample cards");

  console.log("\n🎉 Seed completed successfully!");
  console.log("\n📝 Test credentials:");
  console.log("Admin: admin@kanban.com / admin123");
  console.log("Member: member@kanban.com / member123");
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
