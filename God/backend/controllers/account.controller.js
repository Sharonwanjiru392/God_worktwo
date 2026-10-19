const {
    Account,
    Portfolio,
    Client,
    Tenant,
    Agent,
    Campaign
} = require('../modules');

const { Op } = require('sequelize');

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

        if (!portfolio_id) {
            return res.status(400).json({
                success: false,
                message: 'Portfolio is required'
            });
        }

        if (!customer_name || !account_number) {
            return res.status(400).json({
                success: false,
                message: 'Customer name and account number are required'
            });
        }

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

        const tenant = await Tenant.findByPk(assignedTenantId);

        if (!tenant) {
            return res.status(404).json({
                success: false,
                message: 'Tenant not found'
            });
        }

        const portfolio = await Portfolio.findByPk(portfolio_id);

        if (!portfolio) {
            return res.status(404).json({
                success: false,
                message: 'Portfolio not found'
            });
        }

        if (Number(portfolio.tenant_id) !== Number(assignedTenantId)) {
            return res.status(403).json({
                success: false,
                message: 'Portfolio does not belong to this tenant'
            });
        }

        const client = await Client.findByPk(portfolio.client_id);

        if (!client || Number(client.tenant_id) !== Number(assignedTenantId)) {
            return res.status(400).json({
                success: false,
                message: 'Client not found or does not belong to this tenant'
            });
        }

        if (assigned_agent_id) {
            const agent = await Agent.findByPk(assigned_agent_id);

            if (!agent || Number(agent.tenant_id) !== Number(assignedTenantId)) {
                return res.status(400).json({
                    success: false,
                    message: 'Agent not found or does not belong to this tenant'
                });
            }

            if (agent.is_active === false) {
                return res.status(400).json({
                    success: false,
                    message: 'Cannot assign account to an inactive agent'
                });
            }
        }

        // Prevent duplicate account numbers within the same portfolio.
        const normalizedAccountNumber = String(account_number).trim();

        console.log('IMPORT CHECK:', {
    tenantId,
    portfolioId: portfolio.portfolio_id,
    accountNumber: JSON.stringify(accountNumber),
    customerName
});

        const existingAccount = await Account.findOne({
            where: {
                tenant_id: assignedTenantId,
                portfolio_id: portfolio.portfolio_id,
                account_number: normalizedAccountNumber
            }
        });

        if (existingAccount) {
            return res.status(409).json({
                success: false,
                message: 'This account number already exists in this portfolio'
            });
        }

        console.log(
    'DUPLICATE MATCH:',
    existingAccount ? existingAccount.account_number : 'NO MATCH'
);

        const account = await Account.create({
            tenant_id: assignedTenantId,
            client_id: portfolio.client_id,
            portfolio_id: portfolio.portfolio_id,
            account_number: normalizedAccountNumber,
            cfid,
            angaza_id,
            randomised_id,
            region,
            area,
            registration_date,
            product_name,
            percent_paid_off: percent_paid_off ?? 0,
            days_disabled: days_disabled ?? 0,
            debt_amount: debt_amount ?? 0,
            total_paid: total_paid ?? 0,
            current_balance: current_balance ?? debt_amount ?? 0,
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
            assigned_agent_id: assigned_agent_id || null,
            collection_status: 'NO_STATUS',
            next_action_date: null
        });

        return res.status(201).json({
            success: true,
            message: 'Account created successfully',
            data: account
        });
    } catch (error) {
        console.error('Create account error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// =========================
// GET ALL ACCOUNTS
// =========================
const getAllAccounts = async (req, res) => {
    try {
        const where = {};

        if (req.user.role !== 'SUPER_ADMIN') {
            where.tenant_id = req.user.tenantId;
        }

        const accounts = await Account.findAll({
            where,
            include: [
                {
                    model: Client,
                    as: 'client',
                    attributes: ['client_id', 'client_name', 'status']
                },
                {
                    model: Portfolio,
                    as: 'portfolio',
                    attributes: ['portfolio_id', 'portfolio_name', 'status']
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
            order: [['createdAt', 'DESC']]
        });

        return res.status(200).json({
            success: true,
            data: accounts
        });
    } catch (error) {
        console.error('Get accounts error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// =========================
// GET ACCOUNT BY ID
// =========================
const getAccountById = async (req, res) => {
    try {
        const account = await Account.findByPk(req.params.id, {
            include: [
                {
                    model: Client,
                    as: 'client',
                    attributes: ['client_id', 'client_name', 'status']
                },
                {
                    model: Portfolio,
                    as: 'portfolio',
                    attributes: ['portfolio_id', 'portfolio_name', 'status']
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
        });

        if (!account) {
            return res.status(404).json({
                success: false,
                message: 'Account not found'
            });
        }

        if (
            req.user.role !== 'SUPER_ADMIN' &&
            Number(account.tenant_id) !== Number(req.user.tenantId)
        ) {
            return res.status(403).json({
                success: false,
                message: 'You do not have access to this account'
            });
        }

        return res.status(200).json({
            success: true,
            data: account
        });
    } catch (error) {
        console.error('Get account error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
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

        if (!agent_id) {
            return res.status(400).json({
                success: false,
                message: 'Agent is required'
            });
        }

        const account = await Account.findByPk(id);

        if (!account) {
            return res.status(404).json({
                success: false,
                message: 'Account not found'
            });
        }

        if (
            req.user.role !== 'SUPER_ADMIN' &&
            Number(account.tenant_id) !== Number(req.user.tenantId)
        ) {
            return res.status(403).json({
                success: false,
                message: 'You do not have access to this account'
            });
        }

        const agent = await Agent.findByPk(agent_id);

        if (!agent) {
            return res.status(404).json({
                success: false,
                message: 'Agent not found'
            });
        }

        if (Number(agent.tenant_id) !== Number(account.tenant_id)) {
            return res.status(400).json({
                success: false,
                message: 'Agent does not belong to this tenant'
            });
        }

        if (agent.is_active === false) {
            return res.status(400).json({
                success: false,
                message: 'Cannot assign account to an inactive agent'
            });
        }

        await account.update({
            assigned_agent_id: agent.agent_id
        });

        const updatedAccount = await Account.findByPk(id, {
            include: [
                {
                    model: Client,
                    as: 'client',
                    attributes: ['client_id', 'client_name', 'status']
                },
                {
                    model: Portfolio,
                    as: 'portfolio',
                    attributes: ['portfolio_id', 'portfolio_name', 'status']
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
        });

        return res.status(200).json({
            success: true,
            message: 'Account assigned to agent successfully',
            data: updatedAccount
        });
    } catch (error) {
        console.error('Assign account error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// =========================
// GET MY CASES
// =========================
const getMyCases = async (req, res) => {
    try {
        const agent = await Agent.findOne({
            where: {
                user_id: req.user.userId,
                tenant_id: req.user.tenantId
            }
        });

        if (!agent) {
            return res.status(404).json({
                success: false,
                message: 'Agent profile not found for this user'
            });
        }

        const accounts = await Account.findAll({
            where: {
                tenant_id: req.user.tenantId,
                assigned_agent_id: agent.agent_id
            },
            include: [
                {
                    model: Client,
                    as: 'client',
                    attributes: ['client_id', 'client_name', 'status']
                },
                {
                    model: Portfolio,
                    as: 'portfolio',
                    attributes: ['portfolio_id', 'portfolio_name', 'status']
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
                ['next_action_date', 'ASC'],
                ['createdAt', 'DESC']
            ]
        });

        return res.status(200).json({
            success: true,
            agent: {
                agent_id: agent.agent_id,
                first_name: agent.first_name,
                last_name: agent.last_name,
                extension_number: agent.extension_number,
                status: agent.status
            },
            total_cases: accounts.length,
            data: accounts
        });
    } catch (error) {
        console.error('Get my cases error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// =========================
// BULK UPLOAD ACCOUNTS
// =========================

const bulkUploadAccounts = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'Excel or CSV file is required'
            });
        }

        const { portfolio_id } = req.body;
        const tenantId = req.user.tenantId;

        if (!portfolio_id) {
            return res.status(400).json({
                success: false,
                message: 'Portfolio is required'
            });
        }

        if (!tenantId) {
            return res.status(400).json({
                success: false,
                message: 'Tenant information is missing'
            });
        }

        const XLSX = require('xlsx');

        const workbook = XLSX.read(req.file.buffer, {
            type: 'buffer',
            cellDates: false
        });

        const sheetName = workbook.SheetNames[0];

        if (!sheetName) {
            return res.status(400).json({
                success: false,
                message: 'The uploaded file contains no worksheet'
            });
        }

        const worksheet = workbook.Sheets[sheetName];

        const rows = XLSX.utils.sheet_to_json(worksheet, {
            defval: null,
            raw: true
        });

        if (!rows.length) {
            return res.status(400).json({
                success: false,
                message: 'The uploaded file contains no data'
            });
        }

        const portfolio = await Portfolio.findByPk(portfolio_id);

        if (
            !portfolio ||
            Number(portfolio.tenant_id) !== Number(tenantId)
        ) {
            return res.status(404).json({
                success: false,
                message: 'Portfolio not found in your tenant'
            });
        }

        const client = await Client.findByPk(portfolio.client_id);

        if (
            !client ||
            Number(client.tenant_id) !== Number(tenantId)
        ) {
            return res.status(404).json({
                success: false,
                message: 'Client linked to this portfolio was not found in your tenant'
            });
        }

        const cleanHeader = (header) => {
            if (!header) return '';

            return String(header)
                .replace(/^\uFEFF/, '')
                .replace(/\u00A0/g, ' ')
                .trim()
                .replace(/\s+/g, ' ')
                .toLowerCase()
                .replace(/[_-]+/g, ' ')
                .replace(/[^\w\s]/g, '')
                .replace(/\s+/g, ' ')
                .trim();
        };

        const cleanValue = (value) => {
            if (value === null || value === undefined) {
                return null;
            }

            const cleaned = String(value).trim();

            return cleaned === '' ? null : cleaned;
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
                return Number.isNaN(value.getTime()) ? null : value;
            }

            if (typeof value === 'number' && value > 0) {
                return new Date(
                    Date.UTC(1899, 11, 30) +
                    value * 86400000
                );
            }

            const parsed = new Date(value);

            return Number.isNaN(parsed.getTime()) ? null : parsed;
        };

        const convertNumber = (value, fieldName) => {
            if (
                value === null ||
                value === undefined ||
                value === ''
            ) {
                return 0;
            }

            const number = Number(value);

            if (!Number.isFinite(number)) {
                throw new Error(`${fieldName} must be a valid number`);
            }

            return number;
        };

        const successfulRows = [];
        const failedRows = [];
        const skippedDuplicates = [];

        for (let index = 0; index < rows.length; index++) {
            const originalRow = rows[index];
            const excelRowNumber = index + 2;

            try {
                const row = {};

                Object.keys(originalRow).forEach((header) => {
                    row[cleanHeader(header)] = originalRow[header];
                });

                const getValue = (...headers) => {
                    for (const header of headers) {
                        const key = cleanHeader(header);
                        const value = row[key];

                        if (
                            value !== null &&
                            value !== undefined &&
                            String(value).trim() !== ''
                        ) {
                            return value;
                        }
                    }

                    return null;
                };

                const accountNumber = cleanValue(getValue(
                    'Accounts Account Number',
                    'Account Number',
                    'Account No',
                    'Account No.',
                    'Account Number ID',
                    'account_number',
                    'accountnumber'
                ));

                const customerName = cleanValue(getValue(
                    'Accounts Customer Name',
                    'Customer Name',
                    'Full Name',
                    'Customer Full Name',
                    'Debtor Name',
                    'Client Name',
                    'customer_name',
                    'customername'
                ));

                const angazaId = cleanValue(getValue(
                    'Accounts Angaza ID',
                    'Angaza ID',
                    'angaza_id'
                ));

                const randomisedId = cleanValue(getValue(
                    'Accounts Randomised ID',
                    'Randomised ID',
                    'Randomized ID',
                    'randomised_id',
                    'randomized_id'
                ));

                const region = cleanValue(getValue(
                    'Accounts Region',
                    'Region'
                ));

                const area = cleanValue(getValue(
                    'Accounts Area',
                    'Area',
                    'Location Area'
                ));

                const registrationDate = convertExcelDate(getValue(
                    'Accounts Registration Date Date',
                    'Accounts Registration Date',
                    'Registration Date',
                    'Registration Date Date',
                    'registration_date'
                ));

                const productName = cleanValue(getValue(
                    'Accounts Product Name',
                    'Product Name',
                    'Product',
                    'product_name'
                ));

                const percentPaidOff = convertNumber(getValue(
                    'Accounts Percent Paid Off',
                    'Percent Paid Off',
                    'Percentage Paid Off',
                    'percent_paid_off'
                ), 'Percent paid off');

                const daysDisabled = convertNumber(getValue(
                    'Accounts Days Disabled',
                    'Days Disabled',
                    'Days in Arrears',
                    'days_disabled'
                ), 'Days disabled');

                const currentBalance = convertNumber(getValue(
                    'Accounts Balance to Collect',
                    'Balance to Collect',
                    'Outstanding Balance',
                    'Current Balance',
                    'Debt Balance',
                    'current_balance'
                ), 'Balance to collect');

                const totalPaid = convertNumber(getValue(
                    'Accounts Total Paid',
                    'Total Paid',
                    'Total Payments',
                    'total_paid'
                ), 'Total paid');

                const customerPhone = cleanValue(getValue(
                    'Accounts Customer Phone Number',
                    'Customer Phone Number',
                    'Customer Phone',
                    'Phone Number',
                    'Phone',
                    'customer_phone'
                ));

                const secondaryPhone = cleanValue(getValue(
                    'Accounts Customer Secondary Phone Number',
                    'Customer Secondary Phone Number',
                    'Secondary Phone Number',
                    'Alternative Phone',
                    'secondary_phone'
                ));

                const identificationNumber = cleanValue(getValue(
                    'Accounts Customer Identification Number',
                    'Customer Identification Number',
                    'Identification Number',
                    'National ID',
                    'ID Number',
                    'identification_number'
                ));

                const alternateContact1 = cleanValue(getValue(
                    'Alternate Best Payment Contacts First Best Alternate Contact',
                    'First Best Alternate Contact',
                    'Alternate Contact 1',
                    'alternate_contact_1'
                ));

                const alternateContact2 = cleanValue(getValue(
                    'Alternate Best Payment Contacts Second Best Alternate Contact',
                    'Second Best Alternate Contact',
                    'Alternate Contact 2',
                    'alternate_contact_2'
                ));

                const alternateContact3 = cleanValue(getValue(
                    'Alternate Best Payment Contacts Third Best Alternate Contact',
                    'Third Best Alternate Contact',
                    'Alternate Contact 3',
                    'alternate_contact_3'
                ));

                const alternateContact4 = cleanValue(getValue(
                    'Alternate Best Payment Contacts Fourth Best Alternate Contact',
                    'Fourth Best Alternate Contact',
                    'Alternate Contact 4',
                    'alternate_contact_4'
                ));

                const alternateContact5 = cleanValue(getValue(
                    'Alternate Best Payment Contacts Fifth Best Alternate Contact',
                    'Fifth Best Alternate Contact',
                    'Alternate Contact 5',
                    'alternate_contact_5'
                ));

                if (!customerName) {
                    throw new Error('Customer name is required');
                }

                if (!accountNumber) {
                    throw new Error('Account number is required');
                }

                if (percentPaidOff < 0 || percentPaidOff > 100) {
                    throw new Error(
                        'Percent paid off must be between 0 and 100'
                    );
                }

                if (!Number.isInteger(daysDisabled) || daysDisabled < 0) {
                    throw new Error(
                        'Days disabled must be a non-negative whole number'
                    );
                }

                if (currentBalance < 0 || totalPaid < 0) {
                    throw new Error(
                        'Balance and total paid cannot be negative'
                    );
                }

                const existingAccount = await Account.findOne({
                    where: {
                        tenant_id: tenantId,
                        portfolio_id: portfolio.portfolio_id,
                        account_number: accountNumber
                    }
                });

                if (existingAccount) {
                    skippedDuplicates.push({
                        row: excelRowNumber,
                        account_number: accountNumber,
                        customer_name: customerName,
                        reason: 'Account number already exists in this portfolio'
                    });

                    continue;
                }

                const account = await Account.create({
                    tenant_id: tenantId,
                    client_id: portfolio.client_id,
                    portfolio_id: portfolio.portfolio_id,
                    account_number: accountNumber,
                    cfid: null,
                    angaza_id: angazaId,
                    randomised_id: randomisedId,
                    region,
                    area,
                    registration_date: registrationDate,
                    product_name: productName,
                    percent_paid_off: percentPaidOff,
                    days_disabled: daysDisabled,
                    debt_amount: currentBalance,
                    total_paid: totalPaid,
                    current_balance: currentBalance,
                    customer_name: customerName,
                    customer_phone: customerPhone,
                    secondary_phone: secondaryPhone,
                    identification_number: identificationNumber,
                    email: null,
                    address: null,
                    alternate_contact_1: alternateContact1,
                    alternate_contact_2: alternateContact2,
                    alternate_contact_3: alternateContact3,
                    alternate_contact_4: alternateContact4,
                    alternate_contact_5: alternateContact5,
                    assigned_agent_id: null,
                    collection_status: 'NO_STATUS',
                    next_action_date: null
                });

                successfulRows.push({
                    row: excelRowNumber,
                    account_id: account.account_id,
                    account_number: account.account_number,
                    customer_name: account.customer_name
                });
            } catch (rowError) {
                const originalHeaders = Object.keys(originalRow);

                const findOriginalValue = (terms) => {
                    const header = originalHeaders.find((item) => {
                        const normalized = cleanHeader(item);
                        return terms.some((term) =>
                            normalized.includes(cleanHeader(term))
                        );
                    });

                    return header ? originalRow[header] : null;
                };

                failedRows.push({
                    row: excelRowNumber,
                    customer_name: cleanValue(
                        findOriginalValue(['customer name', 'full name', 'debtor name'])
                    ),
                    account_number: cleanValue(
                        findOriginalValue(['account number', 'account no'])
                    ),
                    error: rowError.message
                });
            }
        }

        return res.status(200).json({
            success: true,
            message: 'Bulk account upload completed',
            summary: {
                total_rows: rows.length,
                successful: successfulRows.length,
                failed: failedRows.length,
                skipped_duplicates: skippedDuplicates.length
            },
            portfolio: {
                portfolio_id: portfolio.portfolio_id,
                portfolio_name: portfolio.portfolio_name
            },
            client: {
                client_id: client.client_id,
                client_name: client.client_name
            },
            successful_rows: successfulRows,
            failed_rows: failedRows,
            skipped_duplicates: skippedDuplicates
        });
    } catch (error) {
        console.error('Bulk upload error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};


// =========================
// BULK ASSIGN ACCOUNTS TO ONE AGENT
// =========================
const bulkAssignAccountsToAgent = async (req, res) => {
    try {
        const { account_ids, agent_id } = req.body;
        const tenantId = req.user.tenantId;

        if (!Array.isArray(account_ids) || account_ids.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'account_ids must be a non-empty array'
            });
        }

        if (!agent_id) {
            return res.status(400).json({
                success: false,
                message: 'Agent is required'
            });
        }

        if (!tenantId) {
            return res.status(400).json({
                success: false,
                message: 'Tenant information is missing'
            });
        }

        const agent = await Agent.findByPk(agent_id);

        if (!agent || Number(agent.tenant_id) !== Number(tenantId)) {
            return res.status(404).json({
                success: false,
                message: 'Agent not found in your tenant'
            });
        }

        if (agent.is_active === false) {
            return res.status(400).json({
                success: false,
                message: 'Cannot assign accounts to an inactive agent'
            });
        }

        const accounts = await Account.findAll({
            where: {
                account_id: { [Op.in]: account_ids },
                tenant_id: tenantId
            }
        });

        const foundIds = accounts.map(
            account => Number(account.account_id)
        );

        const missingIds = account_ids.filter(
            id => !foundIds.includes(Number(id))
        );

        if (missingIds.length > 0) {
            return res.status(404).json({
                success: false,
                message: 'Some accounts were not found',
                missing_account_ids: missingIds
            });
        }

        await Account.update(
            { assigned_agent_id: agent.agent_id },
            {
                where: {
                    account_id: { [Op.in]: account_ids },
                    tenant_id: tenantId
                }
            }
        );

        const updatedAccounts = await Account.findAll({
            where: {
                account_id: { [Op.in]: account_ids },
                tenant_id: tenantId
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
            message: 'Accounts assigned to agent successfully',
            summary: {
                total_accounts: updatedAccounts.length
            },
            agent: {
                agent_id: agent.agent_id,
                first_name: agent.first_name,
                last_name: agent.last_name,
                extension_number: agent.extension_number
            },
            accounts: updatedAccounts
        });
    } catch (error) {
        console.error('Bulk assign accounts error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// =========================
// BULK DISTRIBUTE ACCOUNTS
// =========================
const bulkDistributeAccountsToAgents = async (req, res) => {
    try {
        const { account_ids, agent_ids } = req.body;
        const tenantId = req.user.tenantId;

        if (!Array.isArray(account_ids) || account_ids.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Account IDs are required'
            });
        }

        if (!Array.isArray(agent_ids) || agent_ids.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Agent IDs are required'
            });
        }

        if (!tenantId) {
            return res.status(400).json({
                success: false,
                message: 'Tenant information is missing'
            });
        }

        const uniqueAgentIds = [...new Set(agent_ids.map(Number))];
        const uniqueAccountIds = [...new Set(account_ids.map(Number))];

        const agents = await Agent.findAll({
            where: {
                agent_id: { [Op.in]: uniqueAgentIds },
                tenant_id: tenantId
            },
            order: [['agent_id', 'ASC']]
        });

        if (agents.length !== uniqueAgentIds.length) {
            return res.status(400).json({
                success: false,
                message: 'One or more agents do not belong to your tenant'
            });
        }

        const inactiveAgent = agents.find(
            agent => agent.is_active === false
        );

        if (inactiveAgent) {
            return res.status(400).json({
                success: false,
                message: `Agent ${inactiveAgent.agent_id} is inactive`
            });
        }

        const accounts = await Account.findAll({
            where: {
                account_id: { [Op.in]: uniqueAccountIds },
                tenant_id: tenantId
            },
            order: [['account_id', 'ASC']]
        });

        if (accounts.length !== uniqueAccountIds.length) {
            return res.status(400).json({
                success: false,
                message: 'One or more accounts do not belong to your tenant'
            });
        }

        const assignments = [];

        for (let index = 0; index < accounts.length; index++) {
            const account = accounts[index];
            const agent = agents[index % agents.length];

            await account.update({
                assigned_agent_id: agent.agent_id
            });

            assignments.push({
                account_id: account.account_id,
                account_number: account.account_number,
                customer_name: account.customer_name,
                assigned_agent_id: agent.agent_id,
                agent_name: `${agent.first_name} ${agent.last_name}`,
                extension_number: agent.extension_number
            });
        }

        const agentSummary = agents.map(agent => {
            const assigned = assignments.filter(
                item =>
                    Number(item.assigned_agent_id) ===
                    Number(agent.agent_id)
            );

            return {
                agent_id: agent.agent_id,
                first_name: agent.first_name,
                last_name: agent.last_name,
                extension_number: agent.extension_number,
                total_accounts: assigned.length
            };
        });

        return res.status(200).json({
            success: true,
            message: 'Accounts distributed among agents successfully',
            summary: {
                total_accounts: accounts.length,
                total_agents: agents.length
            },
            agents: agentSummary,
            assignments
        });
    } catch (error) {
        console.error('Bulk distribute accounts error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// =========================
// UPDATE ACCOUNT
// =========================
const updateAccount = async (req, res) => {
    try {
        const { id } = req.params;
        const { campaign_id } = req.body;

        const account = await Account.findByPk(id);

        if (!account) {
            return res.status(404).json({
                success: false,
                message: 'Account not found'
            });
        }

        if (
            req.user.role !== 'SUPER_ADMIN' &&
            Number(account.tenant_id) !== Number(req.user.tenantId)
        ) {
            return res.status(403).json({
                success: false,
                message: 'You do not have access to this account'
            });
        }

        if (campaign_id !== undefined && campaign_id !== null) {
            const campaign = await Campaign.findByPk(campaign_id);

            if (!campaign) {
                return res.status(404).json({
                    success: false,
                    message: 'Campaign not found'
                });
            }

            if (Number(campaign.tenant_id) !== Number(account.tenant_id)) {
                return res.status(400).json({
                    success: false,
                    message: 'Campaign does not belong to this tenant'
                });
            }
        }

        if (campaign_id !== undefined) {
            account.campaign_id =
                campaign_id === null ? null : campaign_id;
        }

        await account.save();

        const updatedAccount = await Account.findByPk(id, {
            include: [
                {
                    model: Client,
                    as: 'client',
                    attributes: ['client_id', 'client_name', 'status']
                },
                {
                    model: Portfolio,
                    as: 'portfolio',
                    attributes: ['portfolio_id', 'portfolio_name', 'status']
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
        });

        return res.status(200).json({
            success: true,
            message: 'Account updated successfully',
            data: updatedAccount
        });
    } catch (error) {
        console.error('Update account error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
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