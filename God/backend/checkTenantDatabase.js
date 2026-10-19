require('dotenv').config();

const mysql = require('mysql2/promise');

const check = async () => {

    let connection;

    try {

        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            port: process.env.DB_PORT,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: 'collectpro_test_tenant'
        });

        console.log('Connected to collectpro_test_tenant.');

        const [tables] = await connection.query(
            'SHOW TABLES'
        );

        console.log('Tables found:');
        console.table(tables);

    } catch (error) {

        console.error('ERROR:', error);

    } finally {

        if (connection) {
            await connection.end();
        }

    }
};

check();