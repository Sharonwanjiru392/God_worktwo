const mysql = require('mysql2/promise');
require('dotenv').config();

const checkTenantAgents = async () => {
    let connection;

    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            port: process.env.DB_PORT,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: 'collectpro_tenant_14'
        });

        console.log('\n=== AGENTS TABLE STRUCTURE ===\n');

        const [columns] = await connection.query(
            'DESCRIBE agents'
        );

        console.table(columns);

        console.log('\n=== AGENTS TABLE CREATE STATEMENT ===\n');

        const [createTable] = await connection.query(
            'SHOW CREATE TABLE agents'
        );

        console.log(createTable[0]['Create Table']);

        console.log('\n=== CURRENT AGENTS ===\n');

        const [agents] = await connection.query(
            'SELECT * FROM agents'
        );

        console.table(agents);

    } catch (error) {
        console.error('Error checking agents table:', error);
    } finally {
        if (connection) {
            await connection.end();
        }
    }
};

checkTenantAgents();