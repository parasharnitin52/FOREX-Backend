const dotenv = require('dotenv');
dotenv.config({ path: "../.env.user" });


const common = {
  username: process.env.DB_USER || "ggsforex",
  password: process.env.DB_PASSWORD || "12345",
  database: process.env.DB_NAME || "user_service_db",
  host: process.env.DB_HOST || "localhost",
  dialect: "postgres",
  port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 5432
};

module.exports = {
  development: { ...common },
  production: { ...common },
  test: { ...common }
};