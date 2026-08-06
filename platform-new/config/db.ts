import { Pool, PoolConfig, QueryResult, QueryResultRow, PoolClient } from "pg";
import { DbConfig } from "../types";
import { logger } from "../utils";

// Database configuration with defaults
const dbConfig: DbConfig = {
  host: process.env["POSTGRES_HOST"]!,
  port: Number(process.env["POSTGRES_PORT"]!),
  user: process.env["POSTGRES_USER"]!,
  password: process.env["POSTGRES_PASSWORD"]!,
  database: process.env["POSTGRES_DB"]!,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
};

// Validate required environment variables
const validateConfig = (config: DbConfig): void => {
  const required = ["host", "port", "database", "user", "password"] as const;
  for (const key of required) {
    if (!config[key]) {
      throw new Error(
        `Missing required environment variable: ${key.toUpperCase()}`,
      );
    }
  }
};

// Retry mechanism with exponential backoff
const connectWithRetry = async (
  pool: Pool,
  maxRetries: number = 5,
  baseDelay: number = 1000,
): Promise<void> => {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      // Test connection with a simple query
      const result: QueryResult = await pool.query("SELECT NOW()");
      logger.info(`Database connected successfully at ${result.rows[0].now}`);
      return;
    } catch (error: unknown) {
      const err = error as Error;
      if (attempt === maxRetries) {
        logger.error(
          `Failed to connect to database after ${maxRetries} attempts: ${err.message}`,
        );
        throw err;
      }
      const delay = baseDelay * 2 ** (attempt - 1); // Exponential backoff
      logger.warn(
        `Connection attempt ${attempt} failed: ${err.message}. Retrying in ${delay}ms...`,
      );
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
};

// Interface for transaction client
export interface TransactionClient {
  client: PoolClient;
  release: () => void;
}

export class Database {
  private static pool: Pool;

  static async init(): Promise<void> {
    try {
      validateConfig(dbConfig);

      const poolConfig: PoolConfig = {
        ...dbConfig,
        ssl:
          process.env["PG_SSL"] === "true"
            ? { rejectUnauthorized: false }
            : false,
      };

      this.pool = new Pool(poolConfig);

      // Set up event listeners
      this.pool.on("connect", () =>
        logger.info("New client connected to pool"),
      );
      this.pool.on("error", (err: Error) => {
        logger.error(`Unexpected pool error: ${err.message}`);
      });
      this.pool.on("remove", () => logger.info("Client removed from pool"));

      // Test connection with retry
      await connectWithRetry(this.pool);

      logger.info(
        `Pool initialized with ${this.pool.totalCount} total clients`,
      );
    } catch (error: unknown) {
      const err = error as Error;
      logger.error(`Failed to initialize database: ${err.message}`);
      throw err;
    }
  }

  static getPool(): Pool {
    if (!this.pool) {
      throw new Error(
        "Database pool not initialized. Call Database.init() first.",
      );
    }
    return this.pool;
  }

  // Start a transaction and return a client
  static async beginTransaction(): Promise<TransactionClient> {
    const pool = this.getPool();
    try {
      const client = await pool.connect();
      await client.query("BEGIN");
      logger.debug("Transaction started");
      return {
        client,
        release: () => {
          client.release();
          logger.debug("Transaction client released");
        },
      };
    } catch (error: unknown) {
      const err = error as Error;
      logger.error(`Failed to start transaction: ${err.message}`);
      throw err;
    }
  }

  // Commit a transaction
  static async commitTransaction(
    transaction: TransactionClient,
  ): Promise<void> {
    try {
      await transaction.client.query("COMMIT");
      logger.debug("Transaction committed");
    } catch (error: unknown) {
      const err = Error(
        `Failed to commit transaction: ${(error as Error).message}`,
      );
      logger.error(err.message);
      throw err;
    } finally {
      transaction.release();
    }
  }

  // Rollback a transaction
  static async rollbackTransaction(
    transaction: TransactionClient,
  ): Promise<void> {
    try {
      await transaction.client.query("ROLLBACK");
      logger.debug("Transaction rolled back");
    } catch (error: unknown) {
      const err = Error(
        `Failed to rollback transaction: ${(error as Error).message}`,
      );
      logger.error(err.message);
      throw err;
    } finally {
      transaction.release();
    }
  }

  // Execute a query, optionally within a transaction
  static async query<T extends QueryResultRow = any>(
    text: string,
    params: any[] = [],
    transaction?: TransactionClient,
  ): Promise<QueryResult<T>> {
    const executor = transaction ? transaction.client : this.getPool();
    try {
      const start = Date.now();
      const result = await executor.query<T>(text, params);
      logger.debug(`Query executed in ${Date.now() - start}ms: ${text}`);
      return result;
    } catch (error: unknown) {
      const err = error as Error;
      logger.error(`Query failed: ${text}, Error: ${err.message}`);
      throw err;
    }
  }

  static async shutdown(): Promise<void> {
    if (this.pool) {
      try {
        await this.pool.end();
        logger.info("Database pool closed");
      } catch (error: unknown) {
        const err = error as Error;
        logger.error(`Failed to close pool: ${err.message}`);
        throw err;
      }
    }
  }
}

// Handle process termination
process.on("SIGTERM", async () => {
  logger.info("Received SIGTERM. Shutting down database pool...");
  await Database.shutdown();
  process.exit(0);
});

process.on("SIGINT", async () => {
  logger.info("Received SIGINT. Shutting down database pool...");
  await Database.shutdown();
  process.exit(0);
});