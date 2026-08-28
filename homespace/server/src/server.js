import { env } from "./config/env.js";
import { prisma } from "./prisma.js";
import { app } from "./app.js";

async function main() {
  // Fail fast on a broken database connection.
  await prisma.$connect();

  const server = app.listen(env.port, () => {
    console.log(`🛋  HomeSpace API listening on :${env.port} (${env.nodeEnv})`);
    console.log(`   Health: http://localhost:${env.port}/api/health`);
  });

  const shutdown = async (signal) => {
    console.log(`\n${signal} received — shutting down gracefully…`);
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 8000).unref();
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

main().catch((err) => {
  console.error("Fatal startup error:", err.message);
  process.exit(1);
});
