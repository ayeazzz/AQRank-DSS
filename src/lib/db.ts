import mysql from "mysql2/promise";

const globalForMysql = globalThis as unknown as {
  mysqlPool?: mysql.Pool;
};

/**
 * Connection pool ke database MySQL/MariaDB (`airqual`).
 * Hanya boleh di-import di sisi BACKEND (Route Handlers `src/app/api/*`, Server Actions, atau Server Components).
 */
export const db =
  globalForMysql.mysqlPool ??
  mysql.createPool({
    host: process.env.DB_HOST ?? "127.0.0.1",
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER ?? "root",
    password: process.env.DB_PASSWORD ?? "",
    database: process.env.DB_NAME ?? "airqual",
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  });

if (process.env.NODE_ENV !== "production") {
  globalForMysql.mysqlPool = db;
}
