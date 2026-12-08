const mysql = require('mysql2/promise');
const { Sequelize } = require('sequelize');

const usersMigration = require(
    '../tenant-migrations/20261007121419-create-users'
);

const agentsMigration = require(
    '../tenant-migrations/20261007122715-create-agents'
);

const clientsMigration = require(
    '../tenant-migrations/20261007123614-20261007140000-create-clients'
);

const portfoliosMigration = require(
    '../tenant-migrations/20261007124359-20261007140000-create-portfolios'
);

const campaignsMigration = require(
    '../tenant-migrations/20261007124822-20261007140000-create-campaigns'
);

const accountsMigration = require(
    '../tenant-migrations/20261007130157-20261007140000-create-accounts'
);

const paymentsMigration = require(
    '../tenant-migrations/20261007131236-create-payments'
);

const interactionsMigration = require(
    '../tenant-migrations/20261007131508-create-interactions'
);

const auditLogsMigration = require(
    '../tenant-migrations/20261008080741-create-audit-logs'
);


/**
 * Create a new database for a tenant.
 */
const createTenantDatabase = async (databaseName) => {

    let connection;

    try {

        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            port: process.env.DB_PORT,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD
        });

        await connection.query(
            `CREATE DATABASE IF NOT EXISTS \`${databaseName}\``
        );

        console.log(
            `Tenant database created: ${databaseName}`
        );

        return databaseName;

    } catch (error) {

        console.error(
            'Error creating tenant database:',
            error
        );

        throw error;

    } finally {

        if (connection) {
            await connection.end();
        }

    }
};

const dropTenantDatabase = async (databaseName) => {
    if (!/^collectpro_tenant_\d+$/.test(databaseName)) {
        throw new Error('Invalid tenant database name.');
    }
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST,
        port: process.env.DB_PORT,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD
    });
    try {
        await connection.query(`DROP DATABASE IF EXISTS \`${databaseName}\``);
    } finally {
        await connection.end();
    }
};


/**
 * Run all tenant migrations.
 */
const runTenantMigrations = async (databaseName) => {

    const sequelize = new Sequelize(
        databaseName,
        process.env.DB_USER,
        process.env.DB_PASSWORD,
        {
            host: process.env.DB_HOST,
            port: process.env.DB_PORT,
            dialect: 'mysql',
            logging: false
        }
    );

    try {

        console.log(
            `Connecting to tenant database: ${databaseName}`
        );

        await sequelize.authenticate();

        console.log(
            'Tenant database connected successfully.'
        );

        const queryInterface =
            sequelize.getQueryInterface();


        // ==========================================
        // 1. USERS
        // ==========================================

        if (
            await queryInterface.tableExists('users')
        ) {

            console.log(
                'Users table already exists. Skipping.'
            );

        } else {

            console.log(
                'Creating users table...'
            );

            await usersMigration.up(
                queryInterface,
                Sequelize
            );

            console.log(
                'SUCCESS: Users table created.'
            );
        }


        // ==========================================
        // 2. AGENTS
        // ==========================================

        if (
            await queryInterface.tableExists('agents')
        ) {

            console.log(
                'Agents table already exists. Skipping.'
            );

        } else {

            console.log(
                'Creating agents table...'
            );

            await agentsMigration.up(
                queryInterface,
                Sequelize
            );

            console.log(
                'SUCCESS: Agents table created.'
            );
        }


        // ==========================================
        // 3. CLIENTS
        // ==========================================

        if (
            await queryInterface.tableExists('clients')
        ) {

            console.log(
                'Clients table already exists. Skipping.'
            );

        } else {

            console.log(
                'Creating clients table...'
            );

            await clientsMigration.up(
                queryInterface,
                Sequelize
            );

            console.log(
                'SUCCESS: Clients table created.'
            );
        }


        // ==========================================
        // 4. PORTFOLIOS
        // ==========================================

        if (
            await queryInterface.tableExists('portfolios')
        ) {

            console.log(
                'Portfolios table already exists. Skipping.'
            );

        } else {

            console.log(
                'Creating portfolios table...'
            );

            await portfoliosMigration.up(
                queryInterface,
                Sequelize
            );

            console.log(
                'SUCCESS: Portfolios table created.'
            );
        }


        // ==========================================
        // 5. CAMPAIGNS
        // ==========================================

        if (
            await queryInterface.tableExists('campaigns')
        ) {

            console.log(
                'Campaigns table already exists. Skipping.'
            );

        } else {

            console.log(
                'Creating campaigns table...'
            );

            await campaignsMigration.up(
                queryInterface,
                Sequelize
            );

            console.log(
                'SUCCESS: Campaigns table created.'
            );
        }


        // ==========================================
        // 6. ACCOUNTS
        // ==========================================

        if (
            await queryInterface.tableExists('accounts')
        ) {

            console.log(
                'Accounts table already exists. Skipping.'
            );

        } else {

            console.log(
                'Creating accounts table...'
            );

            await accountsMigration.up(
                queryInterface,
                Sequelize
            );

            console.log(
                'SUCCESS: Accounts table created.'
            );
        }


        // ==========================================
        // 7. PAYMENTS
        // ==========================================

        if (
            await queryInterface.tableExists('payments')
        ) {

            console.log(
                'Payments table already exists. Skipping.'
            );

        } else {

            console.log(
                'Creating payments table...'
            );

            await paymentsMigration.up(
                queryInterface,
                Sequelize
            );

            console.log(
                'SUCCESS: Payments table created.'
            );
        }


        // ==========================================
        // 8. INTERACTIONS
        // ==========================================

        if (
            await queryInterface.tableExists('interactions')
        ) {

            console.log(
                'Interactions table already exists. Skipping.'
            );

        } else {

            console.log(
                'Creating interactions table...'
            );

            await interactionsMigration.up(
                queryInterface,
                Sequelize
            );

            console.log(
                'SUCCESS: Interactions table created.'
            );
        }


        // ==========================================
        // 9. AUDIT LOGS
        // ==========================================

        if (
            await queryInterface.tableExists('audit_logs')
        ) {

            console.log(
                'Audit Logs table already exists. Skipping.'
            );

        } else {

            console.log(
                'Creating audit logs table...'
            );

            await auditLogsMigration.up(
                queryInterface,
                Sequelize
            );

            console.log(
                'SUCCESS: Audit Logs table created.'
            );
        }


        console.log(
            `All tenant tables are ready in ${databaseName}.`
        );

    } catch (error) {

        console.error(
            `Error running tenant migrations for ${databaseName}:`,
            error
        );

        throw error;

    } finally {

        await sequelize.close();

    }
};


module.exports = {
    createTenantDatabase,
    runTenantMigrations,
    dropTenantDatabase
};
