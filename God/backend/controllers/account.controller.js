const {
    Account,
    Portfolio,
    Client,
    Tenant,
    Agent
} = require('../modules');


// =========================
// CREATE ACCOUNT
// =========================

const createAccount = async (req, res) => {
    try {

        const {
            portfolio_id,
            account_number,
            cfid,
            angaza_id,
            randomised_id,
            region,
            area,
            registration_date,
            product_name,
            percent_paid_off,
            days_disabled,
            debt_amount,
            total_paid,
            current_balance,
            customer_name,
            customer_phone,
            secondary_phone,
            identification_number,
            email,
            address,
            alternate_contact_1,
            alternate_contact_2,
            alternate_contact_3,
            alternate_contact_4,
            alternate_contact_5,
            assigned_agent_id
        } = req.body;


        // =========================
        // VALIDATION
        // =========================

        if (!portfolio_id) {
            return res.status(400).json({
                success: false,
                message: 'Portfolio is required'
            });
        }

        if (!customer_name) {
            return res.status(400).json({
                success: false,
                message: 'Customer name is required'
            });
        }

        if (!account_number) {
            return res.status(400).json({
                success: false,
                message: 'Account number is required'
            });
        }


        // =========================
        // DETERMINE TENANT
        // =========================

        let assignedTenantId = req.body.tenant_id;

        if (req.user.role === 'TENANT_ADMIN') {
            assignedTenantId = req.user.tenantId;
        }

        if (!assignedTenantId) {
            return res.status(400).json({
                success: false,
                message: 'Tenant is required'
            });
        }


        // =========================
        // CHECK TENANT
        // =========================

        const tenant = await Tenant.findByPk(
            assignedTenantId
        );

        if (!tenant) {
            return res.status(404).json({
                success: false,
                message: 'Tenant not found'
            });
        }


        // =========================
        // CHECK PORTFOLIO
        // =========================

        const portfolio = await Portfolio.findByPk(
            portfolio_id
        );

        if (!portfolio) {
            return res.status(404).json({
                success: false,
                message: 'Portfolio not found'
            });
        }


        // Portfolio must belong to same tenant

        if (
            Number(portfolio.tenant_id) !==
            Number(assignedTenantId)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Portfolio does not belong to this tenant'
            });
        }


        // =========================
        // CHECK CLIENT
        // =========================

        const client = await Client.findByPk(
            portfolio.client_id
        );

        if (!client) {
            return res.status(404).json({
                success: false,
                message: 'Client not found'
            });
        }


        // Client must belong to same tenant

        if (
            Number(client.tenant_id) !==
            Number(assignedTenantId)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Client does not belong to this tenant'
            });
        }


        // =========================
        // CHECK AGENT
        // =========================

        if (assigned_agent_id) {

            const agent = await Agent.findByPk(
                assigned_agent_id
            );

            if (!agent) {
                return res.status(404).json({
                    success: false,
                    message: 'Agent not found'
                });
            }

            if (
                Number(agent.tenant_id) !==
                Number(assignedTenantId)
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Agent does not belong to this tenant'
                });
            }
        }


        // =========================
        // CREATE ACCOUNT
        // =========================

        const account = await Account.create({

            tenant_id: assignedTenantId,

            client_id: portfolio.client_id,

            portfolio_id,

            account_number,
            cfid,
            angaza_id,
            randomised_id,

            region,
            area,
            registration_date,
            product_name,

            percent_paid_off:
                percent_paid_off ?? 0,

            days_disabled:
                days_disabled ?? 0,

            debt_amount:
                debt_amount ?? 0,

            total_paid:
                total_paid ?? 0,

            current_balance:
                current_balance ??
                debt_amount ??
                0,

            customer_name,
            customer_phone,
            secondary_phone,

            identification_number,

            email,
            address,

            alternate_contact_1,
            alternate_contact_2,
            alternate_contact_3,
            alternate_contact_4,
            alternate_contact_5,

            assigned_agent_id:
                assigned_agent_id || null,

            collection_status:
                'NO_STATUS',

            next_action_date:
                null

        });


        // =========================
        // SUCCESS
        // =========================

        return res.status(201).json({

            success: true,

            message:
                'Account created successfully',

            data:
                account

        });

    } catch (error) {

        console.error(
            'Create account error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Internal server error'

        });
    }
};


// =========================
// GET ALL ACCOUNTS
// =========================

const getAllAccounts = async (req, res) => {
    try {

        let where = {};

        // Super Admin sees all accounts.
        // Other users only see accounts
        // belonging to their tenant.

        if (req.user.role !== 'SUPER_ADMIN') {
            where.tenant_id = req.user.tenantId;
        }


        const accounts = await Account.findAll({

            where,

            include: [

                {
                    model: Client,
                    as: 'client',
                    attributes: [
                        'client_id',
                        'client_name',
                        'status'
                    ]
                },

                {
                    model: Portfolio,
                    as: 'portfolio',
                    attributes: [
                        'portfolio_id',
                        'portfolio_name',
                        'status'
                    ]
                },

                {
                    model: Agent,
                    as: 'agent',
                    attributes: [
                        'agent_id',
                        'first_name',
                        'last_name',
                        'extension_number',
                        'status'
                    ],
                    required: false
                }

            ],

            order: [
                ['createdAt', 'DESC']
            ]

        });


        return res.status(200).json({

            success: true,

            data:
                accounts

        });

    } catch (error) {

        console.error(
            'Get accounts error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Internal server error'

        });
    }
};


// =========================
// GET ACCOUNT BY ID
// =========================

const getAccountById = async (req, res) => {
    try {

        const { id } = req.params;


        const account = await Account.findByPk(
            id,
            {

                include: [

                    {
                        model: Client,
                        as: 'client',
                        attributes: [
                            'client_id',
                            'client_name',
                            'status'
                        ]
                    },

                    {
                        model: Portfolio,
                        as: 'portfolio',
                        attributes: [
                            'portfolio_id',
                            'portfolio_name',
                            'status'
                        ]
                    },

                    {
                        model: Agent,
                        as: 'agent',
                        attributes: [
                            'agent_id',
                            'first_name',
                            'last_name',
                            'extension_number',
                            'status'
                        ],
                        required: false
                    }

                ]

            }
        );


        if (!account) {
            return res.status(404).json({

                success: false,

                message:
                    'Account not found'

            });
        }


        // =========================
        // TENANT ISOLATION
        // =========================

        if (
            req.user.role !== 'SUPER_ADMIN' &&
            Number(account.tenant_id) !==
            Number(req.user.tenantId)
        ) {

            return res.status(403).json({

                success: false,

                message:
                    'You do not have access to this account'

            });

        }


        return res.status(200).json({

            success: true,

            data:
                account

        });

    } catch (error) {

        console.error(
            'Get account error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Internal server error'

        });
    }
};


// =========================
// ASSIGN ACCOUNT TO AGENT
// =========================

const assignAccountToAgent = async (req, res) => {
    try {

        const { id } = req.params;

        const { agent_id } = req.body;


        // =========================
        // VALIDATION
        // =========================

        if (!agent_id) {
            return res.status(400).json({

                success: false,

                message:
                    'Agent is required'

            });
        }


        // =========================
        // FIND ACCOUNT
        // =========================

        const account =
            await Account.findByPk(id);


        if (!account) {
            return res.status(404).json({

                success: false,

                message:
                    'Account not found'

            });
        }


        // =========================
        // TENANT ISOLATION
        // =========================

        if (
            req.user.role !== 'SUPER_ADMIN' &&
            Number(account.tenant_id) !==
            Number(req.user.tenantId)
        ) {

            return res.status(403).json({

                success: false,

                message:
                    'You do not have access to this account'

            });

        }


        // =========================
        // FIND AGENT
        // =========================

        const agent =
            await Agent.findByPk(agent_id);


        if (!agent) {
            return res.status(404).json({

                success: false,

                message:
                    'Agent not found'

            });
        }


        // =========================
        // AGENT TENANT CHECK
        // =========================

        if (
            Number(agent.tenant_id) !==
            Number(account.tenant_id)
        ) {

            return res.status(400).json({

                success: false,

                message:
                    'Agent does not belong to this tenant'

            });

        }


        // =========================
        // AGENT ACTIVE CHECK
        // =========================

        if (agent.is_active === false) {

            return res.status(400).json({

                success: false,

                message:
                    'Cannot assign account to an inactive agent'

            });

        }


        // =========================
        // ASSIGN ACCOUNT
        // =========================

        await account.update({

            assigned_agent_id:
                agent.agent_id

        });


        // =========================
        // GET UPDATED ACCOUNT
        // =========================

        const updatedAccount =
            await Account.findByPk(
                id,
                {

                    include: [

                        {
                            model: Client,
                            as: 'client',
                            attributes: [
                                'client_id',
                                'client_name',
                                'status'
                            ]
                        },

                        {
                            model: Portfolio,
                            as: 'portfolio',
                            attributes: [
                                'portfolio_id',
                                'portfolio_name',
                                'status'
                            ]
                        },

                        {
                            model: Agent,
                            as: 'agent',
                            attributes: [
                                'agent_id',
                                'first_name',
                                'last_name',
                                'extension_number',
                                'status'
                            ]
                        }

                    ]

                }
            );


        return res.status(200).json({

            success: true,

            message:
                'Account assigned to agent successfully',

            data:
                updatedAccount

        });

    } catch (error) {

        console.error(
            'Assign account error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Internal server error'

        });
    }
};


// =========================
// GET MY CASES
// =========================

const getMyCases = async (req, res) => {
    try {

        // Find the agent linked to
        // the logged-in user.

        const agent =
            await Agent.findOne({

                where: {

                    user_id:
                        req.user.userId,

                    tenant_id:
                        req.user.tenantId

                }

            });


        if (!agent) {

            return res.status(404).json({

                success: false,

                message:
                    'Agent profile not found for this user'

            });

        }


        // Find accounts assigned
        // to this agent.

        const accounts =
            await Account.findAll({

                where: {

                    tenant_id:
                        req.user.tenantId,

                    assigned_agent_id:
                        agent.agent_id

                },

                include: [

                    {
                        model: Client,
                        as: 'client',
                        attributes: [
                            'client_id',
                            'client_name',
                            'status'
                        ]
                    },

                    {
                        model: Portfolio,
                        as: 'portfolio',
                        attributes: [
                            'portfolio_id',
                            'portfolio_name',
                            'status'
                        ]
                    },

                    {
                        model: Agent,
                        as: 'agent',
                        attributes: [
                            'agent_id',
                            'first_name',
                            'last_name',
                            'extension_number',
                            'status'
                        ]
                    }

                ],

                order: [

                    ['next_action_date', 'ASC'],

                    ['createdAt', 'DESC']

                ]

            });


        return res.status(200).json({

            success: true,

            agent: {

                agent_id:
                    agent.agent_id,

                first_name:
                    agent.first_name,

                last_name:
                    agent.last_name,

                extension_number:
                    agent.extension_number,

                status:
                    agent.status

            },

            total_cases:
                accounts.length,

            data:
                accounts

        });

    } catch (error) {

        console.error(
            'Get my cases error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Internal server error'

        });
    }
};


// =========================
// BULK UPLOAD ACCOUNTS
// =========================

const bulkUploadAccounts = async (req, res) => {
    try {

        // =========================
        // CHECK FILE
        // =========================

        if (!req.file) {

            return res.status(400).json({

                success: false,

                message:
                    'Excel or CSV file is required'

            });

        }


        // =========================
        // CHECK PORTFOLIO
        // =========================

        const { portfolio_id } =
            req.body;


        if (!portfolio_id) {

            return res.status(400).json({

                success: false,

                message:
                    'Portfolio is required'

            });

        }


        // =========================
        // GET TENANT
        // =========================

        const tenantId =
            req.user.tenantId;


        if (!tenantId) {

            return res.status(400).json({

                success: false,

                message:
                    'Tenant information is missing'

            });

        }


        // =========================
        // LOAD XLSX
        // =========================

        const XLSX =
            require('xlsx');


        // =========================
        // READ FILE
        // =========================

        const workbook =
            XLSX.read(
                req.file.buffer,
                {
                    type: 'buffer',
                    cellDates: false
                }
            );


        const sheetName =
            workbook.SheetNames[0];


        const worksheet =
            workbook.Sheets[sheetName];


        const rows =
            XLSX.utils.sheet_to_json(
                worksheet,
                {
                    defval: null,
                    raw: true
                }
            );


        if (!rows.length) {

            return res.status(400).json({

                success: false,

                message:
                    'The uploaded file contains no data'

            });

        }


        // =========================
        // CHECK PORTFOLIO
        // =========================

        const portfolio =
            await Portfolio.findByPk(
                portfolio_id
            );


        if (!portfolio) {

            return res.status(404).json({

                success: false,

                message:
                    'Portfolio not found'

            });

        }


        // Portfolio must belong to
        // logged-in user's tenant.

        if (
            Number(portfolio.tenant_id) !==
            Number(tenantId)
        ) {

            return res.status(403).json({

                success: false,

                message:
                    'Portfolio does not belong to your tenant'

            });

        }


        // =========================
        // CHECK CLIENT
        // =========================

        const client =
            await Client.findByPk(
                portfolio.client_id
            );


        if (!client) {

            return res.status(404).json({

                success: false,

                message:
                    'Client linked to portfolio not found'

            });

        }


        if (
            Number(client.tenant_id) !==
            Number(tenantId)
        ) {

            return res.status(403).json({

                success: false,

                message:
                    'Client does not belong to your tenant'

            });

        }


        // =========================
        // HELPER FUNCTIONS
        // =========================

        const cleanHeader = (header) => {

            if (!header) {
                return '';
            }

            return String(header)
                .replace(/\u00A0/g, ' ')
                .trim()
                .replace(/\s+/g, ' ');

        };


        const cleanValue = (value) => {

            if (
                value === null ||
                value === undefined
            ) {

                return null;

            }

            return String(value).trim();

        };


        const convertExcelDate = (value) => {

            if (
                value === null ||
                value === undefined ||
                value === ''
            ) {

                return null;

            }


            if (value instanceof Date) {

                return value;

            }


            if (
                typeof value === 'number' &&
                value > 0
            ) {

                const excelEpoch =
                    new Date(
                        Date.UTC(
                            1899,
                            11,
                            30
                        )
                    );


                const milliseconds =
                    value *
                    24 *
                    60 *
                    60 *
                    1000;


                return new Date(
                    excelEpoch.getTime() +
                    milliseconds
                );

            }


            const parsed =
                new Date(value);


            if (
                !isNaN(
                    parsed.getTime()
                )
            ) {

                return parsed;

            }


            return null;

        };


        const convertNumber = (value) => {

            if (
                value === null ||
                value === undefined ||
                value === ''
            ) {

                return 0;

            }


            const number =
                Number(value);


            return isNaN(number)
                ? 0
                : number;

        };


        // =========================
        // IMPORT RESULTS
        // =========================

        const successfulRows = [];

        const failedRows = [];


        // =========================
        // PROCESS ROWS
        // =========================

        for (
            let index = 0;
            index < rows.length;
            index++
        ) {

            const originalRow =
                rows[index];


            const excelRowNumber =
                index + 2;


            try {

                // =========================
                // NORMALIZE HEADERS
                // =========================

                const row = {};


                Object.keys(originalRow)
                    .forEach((header) => {

                        const cleanedHeader =
                            cleanHeader(header);

                        row[cleanedHeader] =
                            originalRow[header];

                    });


                // =========================
                // GET VALUES
                // =========================

                const accountNumber =
                    cleanValue(
                        row[
                            'Accounts Account Number'
                        ]
                    );


                const angazaId =
                    cleanValue(
                        row[
                            'Accounts Angaza ID'
                        ]
                    );


                const randomisedId =
                    cleanValue(
                        row[
                            'Accounts Randomised ID'
                        ]
                    );


                const region =
                    cleanValue(
                        row[
                            'Accounts Region'
                        ]
                    );


                const area =
                    cleanValue(
                        row[
                            'Accounts Area'
                        ]
                    );


                const registrationDate =
                    convertExcelDate(
                        row[
                            'Accounts Registration Date Date'
                        ]
                    );


                const productName =
                    cleanValue(
                        row[
                            'Accounts Product Name'
                        ]
                    );


                const percentPaidOff =
                    convertNumber(
                        row[
                            'Accounts Percent Paid Off'
                        ]
                    );


                const daysDisabled =
                    convertNumber(
                        row[
                            'Accounts Days Disabled'
                        ]
                    );


                const currentBalance =
                    convertNumber(
                        row[
                            'Accounts Balance to Collect'
                        ]
                    );


                const totalPaid =
                    convertNumber(
                        row[
                            'Accounts Total Paid'
                        ]
                    );


                const customerName =
                    cleanValue(
                        row[
                            'Accounts Customer Name'
                        ]
                    );


                const customerPhone =
                    cleanValue(
                        row[
                            'Accounts Customer Phone Number'
                        ]
                    );


                const secondaryPhone =
                    cleanValue(
                        row[
                            'Accounts Customer Secondary Phone Number'
                        ]
                    );


                const identificationNumber =
                    cleanValue(
                        row[
                            'Accounts Customer Identification Number'
                        ]
                    );


                const alternateContact1 =
                    cleanValue(
                        row[
                            'Alternate Best Payment Contacts First Best Alternate Contact'
                        ]
                    );


                const alternateContact2 =
                    cleanValue(
                        row[
                            'Alternate Best Payment Contacts Second Best Alternate Contact'
                        ]
                    );


                const alternateContact3 =
                    cleanValue(
                        row[
                            'Alternate Best Payment Contacts Third Best Alternate Contact'
                        ]
                    );


                const alternateContact4 =
                    cleanValue(
                        row[
                            'Alternate Best Payment Contacts Fourth Best Alternate Contact'
                        ]
                    );


                const alternateContact5 =
                    cleanValue(
                        row[
                            'Alternate Best Payment Contacts Fifth Best Alternate Contact'
                        ]
                    );


                // =========================
                // VALIDATION
                // =========================

                if (!customerName) {

                    throw new Error(
                        'Customer name is required'
                    );

                }


                if (!accountNumber) {

                    throw new Error(
                        'Account number is required'
                    );

                }


                // =========================
                // CREATE ACCOUNT
                // =========================

                const account =
                    await Account.create({

                        tenant_id:
                            tenantId,

                        client_id:
                            portfolio.client_id,

                        portfolio_id:
                            portfolio.portfolio_id,

                        account_number:
                            accountNumber,

                        cfid:
                            null,

                        angaza_id:
                            angazaId,

                        randomised_id:
                            randomisedId,

                        region,

                        area,

                        registration_date:
                            registrationDate,

                        product_name:
                            productName,

                        percent_paid_off:
                            percentPaidOff,

                        days_disabled:
                            daysDisabled,

                        debt_amount:
                            currentBalance,

                        total_paid:
                            totalPaid,

                        current_balance:
                            currentBalance,

                        customer_name:
                            customerName,

                        customer_phone:
                            customerPhone,

                        secondary_phone:
                            secondaryPhone,

                        identification_number:
                            identificationNumber,

                        email:
                            null,

                        address:
                            null,

                        alternate_contact_1:
                            alternateContact1,

                        alternate_contact_2:
                            alternateContact2,

                        alternate_contact_3:
                            alternateContact3,

                        alternate_contact_4:
                            alternateContact4,

                        alternate_contact_5:
                            alternateContact5,

                        assigned_agent_id:
                            null,

                        collection_status:
                            'NO_STATUS',

                        next_action_date:
                            null

                    });


                // =========================
                // SUCCESS
                // =========================

                successfulRows.push({

                    row:
                        excelRowNumber,

                    account_id:
                        account.account_id,

                    account_number:
                        account.account_number,

                    customer_name:
                        account.customer_name

                });


            } catch (rowError) {

                // =========================
                // FAILED ROW
                // =========================

                failedRows.push({

                    row:
                        excelRowNumber,

                    customer_name:
                        originalRow[
                            'Accounts Customer Name'
                        ] || null,

                    account_number:
                        originalRow[
                            'Accounts Account Number'
                        ] || null,

                    error:
                        rowError.message

                });

            }

        }


        // =========================
        // RETURN RESULT
        // =========================

        return res.status(200).json({

            success: true,

            message:
                'Bulk account upload completed',

            summary: {

                total_rows:
                    rows.length,

                successful:
                    successfulRows.length,

                failed:
                    failedRows.length

            },

            portfolio: {

                portfolio_id:
                    portfolio.portfolio_id,

                portfolio_name:
                    portfolio.portfolio_name

            },

            client: {

                client_id:
                    client.client_id,

                client_name:
                    client.client_name

            },

            successful_rows:
                successfulRows,

            failed_rows:
                failedRows

        });


    } catch (error) {

        console.error(
            'Bulk upload error:',
            error
        );


        return res.status(500).json({

            success: false,

            message:
                'Internal server error',

            error:
                error.message

        });

    }
};


// =========================
// BULK ASSIGN ACCOUNTS
// TO ONE AGENT
// =========================

const bulkAssignAccountsToAgent = async (req, res) => {
    try {

        const {
            account_ids,
            agent_id
        } = req.body;


        // =========================
        // VALIDATION
        // =========================

        if (
            !Array.isArray(account_ids) ||
            account_ids.length === 0
        ) {

            return res.status(400).json({

                success: false,

                message:
                    'account_ids must be a non-empty array'

            });

        }


        if (!agent_id) {

            return res.status(400).json({

                success: false,

                message:
                    'Agent is required'

            });

        }


        // =========================
        // GET TENANT
        // =========================

        const tenantId =
            req.user.tenantId;


        if (!tenantId) {

            return res.status(400).json({

                success: false,

                message:
                    'Tenant information is missing'

            });

        }


        // =========================
        // CHECK AGENT
        // =========================

        const agent =
            await Agent.findByPk(
                agent_id
            );


        if (!agent) {

            return res.status(404).json({

                success: false,

                message:
                    'Agent not found'

            });

        }


        if (
            Number(agent.tenant_id) !==
            Number(tenantId)
        ) {

            return res.status(403).json({

                success: false,

                message:
                    'Agent does not belong to your tenant'

            });

        }


        if (agent.is_active === false) {

            return res.status(400).json({

                success: false,

                message:
                    'Cannot assign accounts to an inactive agent'

            });

        }


        // =========================
        // FIND ACCOUNTS
        // =========================

        const accounts =
            await Account.findAll({

                where: {

                    account_id:
                        account_ids,

                    tenant_id:
                        tenantId

                }

            });


        // =========================
        // CHECK ALL ACCOUNTS
        // =========================

        const foundAccountIds =
            accounts.map(
                account =>
                    Number(
                        account.account_id
                    )
            );


        const missingAccountIds =
            account_ids.filter(
                id =>
                    !foundAccountIds.includes(
                        Number(id)
                    )
            );


        if (
            missingAccountIds.length > 0
        ) {

            return res.status(404).json({

                success: false,

                message:
                    'Some accounts were not found',

                missing_account_ids:
                    missingAccountIds

            });

        }


        // =========================
        // ASSIGN ACCOUNTS
        // =========================

        await Account.update(

            {
                assigned_agent_id:
                    agent.agent_id
            },

            {
                where: {

                    account_id:
                        account_ids,

                    tenant_id:
                        tenantId

                }

            }

        );


        // =========================
        // GET UPDATED ACCOUNTS
        // =========================

        const updatedAccounts =
            await Account.findAll({

                where: {

                    account_id:
                        account_ids,

                    tenant_id:
                        tenantId

                },

                attributes: [

                    'account_id',
                    'account_number',
                    'customer_name',
                    'assigned_agent_id'

                ]

            });


        return res.status(200).json({

            success: true,

            message:
                'Accounts assigned to agent successfully',

            summary: {

                total_accounts:
                    updatedAccounts.length

            },

            agent: {

                agent_id:
                    agent.agent_id,

                first_name:
                    agent.first_name,

                last_name:
                    agent.last_name,

                extension_number:
                    agent.extension_number

            },

            accounts:
                updatedAccounts

        });

    } catch (error) {

        console.error(
            'Bulk assign accounts error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Internal server error',

            error:
                error.message

        });

    }
};


// =========================
// BULK DISTRIBUTE ACCOUNTS
// TO MULTIPLE AGENTS
// =========================

const bulkDistributeAccountsToAgents = async (
    req,
    res
) => {
    try {

        const {
            account_ids,
            agent_ids
        } = req.body;


        // =========================
        // VALIDATION
        // =========================

        if (
            !Array.isArray(account_ids) ||
            account_ids.length === 0
        ) {

            return res.status(400).json({

                success: false,

                message:
                    'Account IDs are required'

            });

        }


        if (
            !Array.isArray(agent_ids) ||
            agent_ids.length === 0
        ) {

            return res.status(400).json({

                success: false,

                message:
                    'Agent IDs are required'

            });

        }


        const tenantId =
            req.user.tenantId;


        if (!tenantId) {

            return res.status(400).json({

                success: false,

                message:
                    'Tenant information is missing'

            });

        }


        // =========================
        // FIND AGENTS
        // =========================

        const agents =
            await Agent.findAll({

                where: {

                    agent_id:
                        agent_ids,

                    tenant_id:
                        tenantId

                },

                order: [

                    ['agent_id', 'ASC']

                ]

            });


        if (
            agents.length !==
            agent_ids.length
        ) {

            return res.status(400).json({

                success: false,

                message:
                    'One or more agents do not belong to your tenant'

            });

        }


        // =========================
        // CHECK AGENTS ACTIVE
        // =========================

        const inactiveAgent =
            agents.find(
                agent =>
                    agent.is_active === false
            );


        if (inactiveAgent) {

            return res.status(400).json({

                success: false,

                message:
                    `Agent ${inactiveAgent.agent_id} is inactive`

            });

        }


        // =========================
        // FIND ACCOUNTS
        // =========================

        const accounts =
            await Account.findAll({

                where: {

                    account_id:
                        account_ids,

                    tenant_id:
                        tenantId

                },

                order: [

                    ['account_id', 'ASC']

                ]

            });


        if (
            accounts.length !==
            account_ids.length
        ) {

            return res.status(400).json({

                success: false,

                message:
                    'One or more accounts do not belong to your tenant'

            });

        }


        // =========================
        // DISTRIBUTE ACCOUNTS
        // =========================

        const assignments = [];


        for (
            let index = 0;
            index < accounts.length;
            index++
        ) {

            const account =
                accounts[index];


            // Round-robin distribution

            const agent =
                agents[
                    index % agents.length
                ];


            await account.update({

                assigned_agent_id:
                    agent.agent_id

            });


            assignments.push({

                account_id:
                    account.account_id,

                account_number:
                    account.account_number,

                customer_name:
                    account.customer_name,

                assigned_agent_id:
                    agent.agent_id,

                agent_name:
                    `${agent.first_name} ${agent.last_name}`,

                extension_number:
                    agent.extension_number

            });

        }


        // =========================
        // BUILD SUMMARY
        // =========================

        const agentSummary =
            agents.map(agent => {

                const assigned =
                    assignments.filter(
                        item =>
                            item.assigned_agent_id ===
                            agent.agent_id
                    );


                return {

                    agent_id:
                        agent.agent_id,

                    first_name:
                        agent.first_name,

                    last_name:
                        agent.last_name,

                    extension_number:
                        agent.extension_number,

                    total_accounts:
                        assigned.length

                };

            });


        // =========================
        // RETURN RESULT
        // =========================

        return res.status(200).json({

            success: true,

            message:
                'Accounts distributed among agents successfully',

            summary: {

                total_accounts:
                    accounts.length,

                total_agents:
                    agents.length

            },

            agents:
                agentSummary,

            assignments

        });


    } catch (error) {

        console.error(
            'Bulk assign accounts error:',
            error
        );


        return res.status(500).json({

            success: false,

            message:
                'Internal server error',

            error:
                error.message

        });

    }
};


// =========================
// UPDATE ACCOUNT
// =========================

const updateAccount = async (req, res) => {
    try {

        const { id } =
            req.params;


        const {
            campaign_id
        } = req.body;


        // =========================
        // FIND ACCOUNT
        // =========================

        const account =
            await Account.findByPk(id);


        if (!account) {

            return res.status(404).json({

                success: false,

                message:
                    'Account not found'

            });

        }


        // =========================
        // TENANT ISOLATION
        // =========================

        if (
            req.user.role !== 'SUPER_ADMIN' &&
            Number(account.tenant_id) !==
            Number(req.user.tenantId)
        ) {

            return res.status(403).json({

                success: false,

                message:
                    'You do not have access to this account'

            });

        }


        // =========================
        // CHECK CAMPAIGN
        // =========================

        if (
            campaign_id !== undefined &&
            campaign_id !== null
        ) {

            const {
                Campaign
            } = require('../modules');


            const campaign =
                await Campaign.findByPk(
                    campaign_id
                );


            if (!campaign) {

                return res.status(404).json({

                    success: false,

                    message:
                        'Campaign not found'

                });

            }


            if (
                Number(campaign.tenant_id) !==
                Number(account.tenant_id)
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        'Campaign does not belong to this tenant'

                });

            }

        }


        // =========================
        // UPDATE ACCOUNT
        // =========================

        if (
            campaign_id !== undefined
        ) {

            account.campaign_id =
                campaign_id === null
                    ? null
                    : campaign_id;

        }


        await account.save();


        // =========================
        // RETURN UPDATED ACCOUNT
        // =========================

        const updatedAccount =
            await Account.findByPk(
                id,
                {

                    include: [

                        {
                            model: Client,
                            as: 'client',
                            attributes: [
                                'client_id',
                                'client_name',
                                'status'
                            ]
                        },

                        {
                            model: Portfolio,
                            as: 'portfolio',
                            attributes: [
                                'portfolio_id',
                                'portfolio_name',
                                'status'
                            ]
                        },

                        {
                            model: Agent,
                            as: 'agent',
                            attributes: [
                                'agent_id',
                                'first_name',
                                'last_name',
                                'extension_number',
                                'status'
                            ],
                            required: false
                        }

                    ]

                }
            );


        return res.status(200).json({

            success: true,

            message:
                'Account updated successfully',

            data:
                updatedAccount

        });


    } catch (error) {

        console.error(
            'Update account error:',
            error
        );


        return res.status(500).json({

            success: false,

            message:
                'Internal server error'

        });

    }
};


// =========================
// EXPORTS
// =========================

module.exports = {

    createAccount,

    getAllAccounts,

    getAccountById,

    assignAccountToAgent,

    getMyCases,

    bulkUploadAccounts,

    bulkAssignAccountsToAgent,

    bulkDistributeAccountsToAgents,

    updateAccount

};