const { scryptSync, randomBytes } = require("node:crypto");
const { createInterface } = require("node:readline/promises");

async function main() {
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const password = await rl.question("Enter your new admin password: ");
  rl.close();

  if (!password) {
    throw new Error("Password cannot be empty.");
  }

  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");

  console.log("\nYour ADMIN_PASSWORD_HASH is:\n");
  console.log(`scrypt$${salt}$${hash}`);
}

main();