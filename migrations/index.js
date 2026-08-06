    require('dotenv').config();
const { Sequelize } = require('sequelize');
const { Umzug, SequelizeStorage } = require('umzug');
const path = require('path');

// Load environment variables
const host = process.env.POSTGRES_HOST;
const username = process.env.POSTGRES_USER;
const password = process.env.POSTGRES_PASSWORD;
const database = process.env.POSTGRES_DB;
const port = process.env.POSTGRES_PORT;

// Log configuration (avoid logging sensitive data like passwords in production)
console.log('DB config:', { host, username, database, port });

// Validate environment variables
if (!database || !host || !username || !password || !port || isNaN(parseInt(port))) {
    throw new Error('Missing or invalid database configuration. Please set PG_HOST, PG_USER, PG_PASSWORD, PG_DATABASE, and PG_PORT environment variables.');
}

// Initialize Sequelize
const sequelize = new Sequelize(database, username, password, {
    host,
    dialect: 'postgres',
    port: parseInt(port),
    logging: false,
});

// Initialize Umzug for migrations
const umzug = new Umzug({
    migrations: {
        glob: ['migrations/*.js', { cwd: path.resolve(__dirname) }],
    },
    context: sequelize.getQueryInterface(),
    storage: new SequelizeStorage({ sequelize }),
    logger: console,
});

// Graceful shutdown function
const shutdown = async () => {
    try {
        await sequelize.close();
        console.log('Database connection closed.');
        process.exit(0);
    } catch (error) {
        console.error('Error closing database connection:', error);
        process.exit(1);
    }
};

// Handle process termination signals
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

// Main function to run migrations
const runMigrations = async () => {
    try {
        // Test database connection
        await sequelize.authenticate();
        console.log('Database connection established successfully.');

        // Check if a specific migration is requested via command line argument
        const migrationName = process.argv[2];

        let executed;
        if (migrationName) {
            // Run specific migration
            console.log(`Running specific migration: ${migrationName}`);
            executed = await umzug.up({ migrations: [migrationName] });
            console.log(
                'Migration performed successfully:',
                executed.map((m) => m.name)
            );
        } else {
            // Run all pending migrations
            executed = await umzug.up();
            console.log(
                'Migrations performed successfully:',
                executed.map((m) => m.name)
            );
        }

        // Exit gracefully after successful migrations
        await shutdown();
    } catch (error) {
        console.error('Error during database operation:', error);

        // Log specific error details if available
        if (error.name === 'SequelizeConnectionError') {
            console.error('Connection error details:', {
                message: error.message,
                parent: error.parent ? error.parent.message : null,
            });
        } else if (error.name === 'SequelizeValidationError') {
            console.error('Validation error details:', error.errors);
        }

        await shutdown();
    }
};

// Execute migrations
runMigrations().catch((error) => {
    console.error('Unexpected error:', error);
    shutdown();
});