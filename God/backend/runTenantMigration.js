require('dotenv').config();

const { Sequelize } = require('sequelize');

const usersMigration = require(
    './tenant-migrations/20261007121419-create-users'
);

const agentsMigration = require(
    './tenant-migrations/20261007122715-create-agents'
);

const clientsMigration = require(
    './tenant-migrations/20261007123614-20261007140000-create-clients'
);

const portfoliosMigration = require(
    './tenant-migrations/20261007124359-20261007140000-create-portfolios'
);

const campaignsMigration = require(
    './tenant-migrations/20261007124822-20261007140000-create-campaigns'
);

const accountsMigration = require(
    './tenant-migrations/20261007130157-20261007140000-create-accounts'
);

const paymentsMigration = require(
    './tenant-migrations/20261007131236-create-payments'
);

const interactionsMigration = require(
    './tenant-migrations/20261007131508-create-interactions'
);

const auditLogsMigration = require(
    './tenant-migrations/20261008080741-create-audit-logs'
);


const run = async () => {

    const sequelize = new Sequelize(
        'collectpro_test_tenant',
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

        console.log('Connecting to tenant database...');

        await sequelize.authenticate();

        console.log('Connected successfully.');

        const queryInterface = sequelize.getQueryInterface();


        // ==========================================
        // 1. USERS TABLE
        // ==========================================

        const usersTableExists =
            await queryInterface.tableExists('users');

        if (usersTableExists) {

            console.log(
                'Users table already exists. Skipping.'
            );

        } else {

            console.log(
                'Running users migration...'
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
        // 2. AGENTS TABLE
        // ==========================================

        const agentsTableExists =
            await queryInterface.tableExists('agents');

        if (agentsTableExists) {

            console.log(
                'Agents table already exists. Skipping.'
            );

        } else {

            console.log(
                'Running agents migration...'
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
        // 3. CLIENTS TABLE
        // ==========================================

        const clientsTableExists =
            await queryInterface.tableExists('clients');

        if (clientsTableExists) {

            console.log(
                'Clients table already exists. Skipping.'
            );

        } else {

            console.log(
                'Running clients migration...'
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
        // 4. PORTFOLIOS TABLE
        // ==========================================

        const portfoliosTableExists =
            await queryInterface.tableExists('portfolios');

        if (portfoliosTableExists) {

            console.log(
                'Portfolios table already exists. Skipping.'
            );

        } else {

            console.log(
                'Running portfolios migration...'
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
        // 5. CAMPAIGNS TABLE
        // ==========================================

        const campaignsTableExists =
            await queryInterface.tableExists('campaigns');

        if (campaignsTableExists) {

            console.log(
                'Campaigns table already exists. Skipping.'
            );

        } else {

            console.log(
                'Running campaigns migration...'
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
        // 6. ACCOUNTS TABLE
        // ==========================================

        const accountsTableExists =
            await queryInterface.tableExists('accounts');

        if (accountsTableExists) {

            console.log(
                'Accounts table already exists. Skipping.'
            );

        } else {

            console.log(
                'Running accounts migration...'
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
        // 7. PAYMENTS TABLE
        // ==========================================

        const paymentsTableExists =
            await queryInterface.tableExists('payments');

        if (paymentsTableExists) {

            console.log(
                'Payments table already exists. Skipping.'
            );

        } else {

            console.log(
                'Running payments migration...'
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
        // 8. INTERACTIONS TABLE
        // ==========================================

        const interactionsTableExists =
            await queryInterface.tableExists('interactions');

        if (interactionsTableExists) {

            console.log(
                'Interactions table already exists. Skipping.'
            );

        } else {

            console.log(
                'Running interactions migration...'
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
        // 9. AUDIT LOGS TABLE
        // ==========================================

        const auditLogsTableExists =
            await queryInterface.tableExists('audit_logs');

        if (auditLogsTableExists) {

            console.log(
                'Audit Logs table already exists. Skipping.'
            );

        } else {

            console.log(
                'Running audit logs migration...'
            );

            await auditLogsMigration.up(
                queryInterface,
                Sequelize
            );

            console.log(
                'SUCCESS: Audit Logs table created.'
            );
        }


        // ==========================================
        // COMPLETED
        // ==========================================

        console.log(
            '\nTenant migrations completed successfully.'
        );

    } catch (error) {

        console.error(
            '\nMIGRATION FAILED:'
        );

        console.error(error);

    } finally {

        await sequelize.close();

    }

};

run();