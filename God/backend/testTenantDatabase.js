require('dotenv').config();

const {
    createTenantDatabase
} = require('./services/tenantDatabase.service');

const test = async () => {
    try {

        await createTenantDatabase(
            'collectpro_test_tenant'
        );

        console.log(
            'SUCCESS: Tenant database was created.'
        );

        process.exit(0);

    } catch (error) {

        console.error(
            'FAILED: Tenant database could not be created.'
        );

        process.exit(1);
    }
};

test();