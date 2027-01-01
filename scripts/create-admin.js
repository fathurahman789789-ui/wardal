import { hash } from "bcryptjs";
import { Pool } from "pg";

async function main() {
  const { DATABASE_URL, ADMIN_USERNAME, ADMIN_PASSWORD, ADMIN_FULL_NAME } =
    process.env;

  if (!DATABASE_URL || !ADMIN_USERNAME || !ADMIN_PASSWORD || !ADMIN_FULL_NAME) {
    throw new Error("Konfigurasi environment admin belum lengkap");
  }

  if (ADMIN_PASSWORD.length < 12) {
    throw new Error("Password admin minimal 12 karakter");
  }

  const pool = new Pool({
    connectionString: DATABASE_URL,
  });

  try {
    const existing = await pool.query(
      "SELECT id FROM users WHERE LOWER(username) = LOWER($1)",
      [ADMIN_USERNAME]
    );

    if (existing.rowCount > 0) {
      throw new Error("Username tersebut sudah digunakan");
    }

    const passwordHash = await hash(ADMIN_PASSWORD, 12);

    await pool.query(
      `INSERT INTO users
        (username, full_name, password_hash, role)
       VALUES ($1, $2, $3, 'ADMIN')`,
      [ADMIN_USERNAME, ADMIN_FULL_NAME, passwordHash]
    );

    console.log("Akun admin berhasil dibuat.");
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error("Gagal membuat admin:", error.message);
  process.exitCode = 1;
});
