
const {
    Account,
    Portfolio,
    Client,
    Tenant,
    Agent,
    Campaign,
    Team,
    TeamMember,
    PortfolioTeam,
    TenantConfiguration,
    PlatformSetting
} = require('../modules');

const { Op } = require('sequelize');
const XLSX = require('xlsx');

// =========================
// SHARED HELPERS
// =========================

const cleanValue = (value) => {
    if (value === null || value === undefined) return null;

    const cleaned = String(value).trim();
    return cleaned === '' ? null : cleaned;
};

const cleanHeader = (header) => {
    if (header === null || header === undefined) return '';

    return String(header)
        .replace(/^\uFEFF/, '')
        .replace(/\u00A0/g, ' ')
        .replace(/<br\s*\/?>/gi, ' ')
        .replace(/&nbsp;/gi, ' ')
        .replace(/[\r\n\t]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase()
        .replace(/[_-]+/g, ' ')
        .replace(/[^\w\s]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
};

const convertExcelDate = (value) => {
    if (value === null || value === undefined || value === '') {
        return null;
    }

    if (value instanceof Date) {
        return Number.isNaN(value.getTime()) ? null : value;
    }

    if (typeof value === 'number' && value > 0) {
        const date = new Date(
            Date.UTC(1899, 11, 30) + value * 86400000
        );

        return Number.isNaN(date.getTime()) ? null : date;
    }

    const text = String(value).trim();

    // Handle dates such as 11/16/2023 and 06/11/2023
    // when the spreadsheet uses month/day/year.
    const usDate = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);

    if (usDate) {
        const month = Number(usDate[1]);
        const day = Number(usDate[2]);
        const year = Number(usDate[3]);

        if (month < 1 || month > 12 || day < 1 || day > 31) {
            return null;
        }

        const date = new Date(Date.UTC(year, month - 1, day));

        if (
            date.getUTCFullYear() !== year ||
            date.getUTCMonth() !== month - 1 ||
            date.getUTCDate() !== day
        ) {
            return null;
        }

        return date;
    }

    const parsed = new Date(text);

    return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const convertNumber = (value, fieldName, defaultValue = 0) => {
    if (value === null || value === undefined || value === '') {
        return defaultValue;
    }

    const normalized = typeof value === 'string'
        ? value.replace(/,/g, '').replace(/^Ksh\s*/i, '').trim()
        : value;

    const number = Number(normalized);

    if (!Number.isFinite(number)) {
        throw new Error(`${fieldName} must be a valid number`);
    }

    return number;
};




const accountIncludes = [
    {
        model: Client,
        as: 'client',
        attributes: [
            'client_id',
            'client_name',
            'status'
        ],
        required: false
    },
    {
        model: Team,
        as: 'team',
        attributes: [
            'team_id',
            'team_name',
            'status'
        ],
        required: false
    },
    {
        model: Portfolio,
        as: 'portfolio',
        attributes: [
            'portfolio_id',
            'portfolio_name',
            'status',
            'client_id'
        ],
        include: [
            {
                model: Team,
                as: 'teams',
                attributes: [
                    'team_id',
                    'team_name',
                    'status'
                ],
                through: {
                    attributes: []
                },
                required: false
            }
        ],
        required: false
    },
    {
        model: Campaign,
        as: 'campaigns',
        required: false
    },
    {
        model: Agent,
        as: 'agent',
        required: false
    }
];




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
            assigned_agent_id,
            team_id
        } = req.body;

        if (!portfolio_id) {
            return res.status(400).json({
                success: false,
                message: 'Portfolio is required'
            });
        }

        const normalizedAccountNumber = cleanValue(account_number);
        const normalizedCustomerName = cleanValue(customer_name);

        if (!normalizedCustomerName || !normalizedAccountNumber) {
            return res.status(400).json({
                success: false,
                message: 'Customer name and account number are required'
            });
        }

        let tenantId = req.body.tenant_id;

        if (req.user.role !== 'SUPER_ADMIN') {
            tenantId = req.user.tenantId;
        }

        if (!tenantId) {
            return res.status(400).json({
                success: false,
                message: 'Tenant is required'
            });
        }

        const tenant = await Tenant.findByPk(tenantId);

        if (!tenant) {
            return res.status(404).json({
                success: false,
                message: 'Tenant not found'
            });
        }

        const portfolio = await Portfolio.findByPk(portfolio_id);

        if (
            !portfolio ||
            Number(portfolio.tenant_id) !== Number(tenantId)
        ) {
            return res.status(404).json({
                success: false,
                message: 'Portfolio not found in this tenant'
            });
        }

        const client = await Client.findByPk(portfolio.client_id);

        if (
            !client ||
            Number(client.tenant_id) !== Number(tenantId)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Client does not belong to this tenant'
            });
        }

        // If an agent is supplied, validate the agent and team eligibility.
        // let validatedAgentId = null;

        // if (
        //     assigned_agent_id !== undefined &&
        //     assigned_agent_id !== null &&
        //     String(assigned_agent_id).trim() !== ''
        // ) {
        //     if (
        //         !Number.isInteger(Number(assigned_agent_id)) ||
        //         Number(assigned_agent_id) <= 0
        //     ) {
        //         return res.status(400).json({
        //             success: false,
        //             message: 'A valid assigned agent is required'
        //         });
        //     }

        //     const agent = await Agent.findByPk(
        //         Number(assigned_agent_id)
        //     );

        //     if (
        //         !agent ||
        //         Number(agent.tenant_id) !== Number(tenantId)
        //     ) {
        //         return res.status(400).json({
        //             success: false,
        //             message: 'Agent not found in this tenant'
        //         });
        //     }

        //     if (agent.is_active === false) {
        //         return res.status(400).json({
        //             success: false,
        //             message: 'Cannot assign account to an inactive agent'
        //         });
        //     }

        //     // Find teams assigned to this portfolio.
        //     const portfolioTeams = await PortfolioTeam.findAll({
        //         where: {
        //             portfolio_id: portfolio.portfolio_id,
        //             tenant_id: tenantId
        //         },
        //         attributes: ['team_id']
        //     });

        //     const teamIds = portfolioTeams.map(
        //         assignment => Number(assignment.team_id)
        //     );

        //     if (teamIds.length === 0) {
        //         return res.status(400).json({
        //             success: false,
        //             message: 'Assign at least one team to this portfolio before assigning an account'
        //         });
        //     }

        //     // Verify the agent belongs to at least one of those teams.
        //     const membership = await TeamMember.findOne({
        //         where: {
        //             agent_id: agent.agent_id,
        //             team_id: {
        //                 [Op.in]: teamIds
        //             }
        //         }
        //     });

        //     if (!membership) {
        //         return res.status(400).json({
        //             success: false,
        //             message: 'This agent does not belong to a team assigned to this portfolio'
        //         });
        //     }

        //     validatedAgentId = agent.agent_id;
        // }

        // Validate the selected team and assigned agent.
        let validatedAgentId = null;
        let validatedTeamId = null;

        const hasTeamId =
            team_id !== undefined &&
            team_id !== null &&
            String(team_id).trim() !== '';

        const hasAgentId =
            assigned_agent_id !== undefined &&
            assigned_agent_id !== null &&
            String(assigned_agent_id).trim() !== '';

        // An agent cannot be assigned without a responsible team.
        if (hasAgentId && !hasTeamId) {
            return res.status(400).json({
                success: false,
                message: 'Select a team before assigning an agent'
            });
        }

        // Validate the selected team.
        if (hasTeamId) {
            if (
                !Number.isInteger(Number(team_id)) ||
                Number(team_id) <= 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'A valid team is required'
                });
            }

            const portfolioTeam = await PortfolioTeam.findOne({
                where: {
                    portfolio_id: portfolio.portfolio_id,
                    team_id: Number(team_id),
                    tenant_id: tenantId
                }
            });

            if (!portfolioTeam) {
                return res.status(400).json({
                    success: false,
                    message: 'This team is not assigned to the selected portfolio'
                });
            }

            validatedTeamId = Number(team_id);
        }

        // Validate the agent belongs to the exact selected team.
        if (hasAgentId) {
            if (
                !Number.isInteger(Number(assigned_agent_id)) ||
                Number(assigned_agent_id) <= 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'A valid assigned agent is required'
                });
            }

            const agent = await Agent.findByPk(
                Number(assigned_agent_id)
            );

            if (
                !agent ||
                Number(agent.tenant_id) !== Number(tenantId)
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Agent not found in this tenant'
                });
            }

            if (agent.is_active === false) {
                return res.status(400).json({
                    success: false,
                    message: 'Cannot assign account to an inactive agent'
                });
            }

            const membership = await TeamMember.findOne({
                where: {
                    agent_id: agent.agent_id,
                    team_id: validatedTeamId
                }
            });

            if (!membership) {
                return res.status(400).json({
                    success: false,
                    message: 'This agent is not a member of the selected team'
                });
            }

            validatedAgentId = agent.agent_id;
        }

        const existingAccount = await Account.findOne({
            where: {
                tenant_id: tenantId,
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

        const tenantConfiguration = await TenantConfiguration.findOne({ where: { tenant_id: tenantId } });
        const globalDefaultStatus = await PlatformSetting.findOne({ where:{setting_key:'default_collection_status'} });
        const defaultCollectionStatus = tenantConfiguration?.settings?.collection?.default_collection_status || globalDefaultStatus?.setting_value || 'NO_STATUS';

        const account = await Account.create({
            tenant_id: tenantId,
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
            customer_name: normalizedCustomerName,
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
            team_id: validatedTeamId,
            assigned_agent_id: validatedAgentId,
            collection_status: defaultCollectionStatus,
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

        // Agents can access accounts in portfolios assigned
        // to any team they belong to.
        if (req.user.role === 'AGENT') {
            const { Agent, TeamMember, PortfolioTeam } = require('../modules');

            const agent = await Agent.findOne({
                where: {
                    user_id: req.user.userId,
                    tenant_id: req.user.tenantId,
                    is_active: true
                }
            });

            if (!agent) {
                return res.status(200).json({
                    success: true,
                    summary: { total_accounts: 0 },
                    data: []
                });
            }

            const memberships = await TeamMember.findAll({
                where: { agent_id: agent.agent_id },
                attributes: ['team_id']
            });

            const teamIds = memberships.map(member => member.team_id);

            if (teamIds.length === 0) {
                return res.status(200).json({
                    success: true,
                    summary: { total_accounts: 0 },
                    data: []
                });
            }

            const portfolioAssignments = await PortfolioTeam.findAll({
                where: {
                    tenant_id: req.user.tenantId,
                    team_id: teamIds
                },
                attributes: ['portfolio_id']
            });

            const portfolioIds = [
                ...new Set(
                    portfolioAssignments.map(item => item.portfolio_id)
                )
            ];

            if (portfolioIds.length === 0) {
                return res.status(200).json({
                    success: true,
                    summary: { total_accounts: 0 },
                    data: []
                });
            }

            where.portfolio_id = portfolioIds;
        }

        const accounts = await Account.findAll({
            where,
            include: accountIncludes,
            order: [['createdAt', 'DESC']]
        });

        return res.status(200).json({
            success: true,
            summary: {
                total_accounts: accounts.length
            },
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
            include: accountIncludes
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
        const account = await Account.findByPk(req.params.id);
        const { agent_id, team_id } = req.body;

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

        if (
            team_id === undefined ||
            team_id === null ||
            String(team_id).trim() === '' ||
            !Number.isInteger(Number(team_id)) ||
            Number(team_id) <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: 'A valid team is required'
            });
        }

        if (
            agent_id === undefined ||
            agent_id === null ||
            String(agent_id).trim() === '' ||
            !Number.isInteger(Number(agent_id)) ||
            Number(agent_id) <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: 'A valid agent is required'
            });
        }

        // Prevent changing an account's responsible team.
if (
    account.team_id !== null &&
    account.team_id !== undefined &&
    Number(account.team_id) !== Number(team_id)
) {
    return res.status(400).json({
        success: false,
        message: 'This account already belongs to another responsible team. No changes were made.',
        current_team_id: account.team_id,
        selected_team_id: Number(team_id)
    });
}
        // Confirm that the selected team is assigned to this portfolio.
        const portfolioTeam = await PortfolioTeam.findOne({
            where: {
                portfolio_id: account.portfolio_id,
                team_id: Number(team_id),
                tenant_id: account.tenant_id
            }
        });

        if (!portfolioTeam) {
            return res.status(400).json({
                success: false,
                message: 'This team is not assigned to the account portfolio'
            });
        }

        // Confirm that the agent belongs to the same tenant.
        const agent = await Agent.findByPk(Number(agent_id));

        if (
            !agent ||
            Number(agent.tenant_id) !== Number(account.tenant_id)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Agent not found in this tenant'
            });
        }

        if (agent.is_active === false) {
            return res.status(400).json({
                success: false,
                message: 'Cannot assign account to an inactive agent'
            });
        }

        // The agent must belong to the exact selected team.
        const membership = await TeamMember.findOne({
            where: {
                agent_id: agent.agent_id,
                team_id: Number(team_id)
            }
        });

        if (!membership) {
            return res.status(400).json({
                success: false,
                message: 'This agent is not a member of the selected team'
            });
        }

        // Save both the responsible team and the assigned agent.
        await account.update({
            team_id: Number(team_id),
            assigned_agent_id: agent.agent_id
        });

        const updatedAccount = await Account.findByPk(
            account.account_id,
            { include: accountIncludes }
        );

        return res.status(200).json({
            success: true,
            message: 'Account assigned to team and agent successfully',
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
            include: accountIncludes,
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

        const tenantId = req.user.tenantId;
        const { portfolio_id } = req.body;

        if (!tenantId) {
            return res.status(400).json({
                success: false,
                message: 'Tenant information is missing'
            });
        }

        if (!portfolio_id) {
            return res.status(400).json({
                success: false,
                message: 'Portfolio is required'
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
            return res.status(400).json({
                success: false,
                message: 'Portfolio client does not belong to your tenant'
            });
        }

        const workbook = XLSX.read(req.file.buffer, {
            type: 'buffer',
            cellDates: true
        });

        const sheetName = workbook.SheetNames[0];

        if (!sheetName) {
            return res.status(400).json({
                success: false,
                message: 'The uploaded file contains no worksheet'
            });
        }

        const worksheet = workbook.Sheets[sheetName];

        // Read the worksheet as arrays so we can normalize the original
        // headers before XLSX converts them into object property names.
        const sheetRows = XLSX.utils.sheet_to_json(worksheet, {
            header: 1,
            defval: null,
            raw: true,
            blankrows: false
        });

        if (sheetRows.length < 2) {
            return res.status(400).json({
                success: false,
                message: 'The file must contain a header row and at least one data row'
            });
        }

        const headers = sheetRows[0].map(cleanHeader);

        const dataRows = sheetRows.slice(1);

        const successfulRows = [];
        const updatedRows = [];
        const failedRows = [];

        const getCell = (values, ...aliases) => {
            for (const alias of aliases) {
                const wanted = cleanHeader(alias);
                const index = headers.findIndex(
                    header => header === wanted
                );

                if (index !== -1) {
                    const value = values[index];

                    if (
                        value !== null &&
                        value !== undefined &&
                        String(value).trim() !== ''
                    ) {
                        return value;
                    }
                }
            }

            return null;
        };

        for (let index = 0; index < dataRows.length; index++) {
            const values = dataRows[index];
            const excelRowNumber = index + 2;

            // Ignore completely empty rows.
            if (
                !values ||
                values.every(
                    value =>
                        value === null ||
                        value === undefined ||
                        String(value).trim() === ''
                )
            ) {
                continue;
            }

            try {
                const accountNumber = cleanValue(getCell(
                    values,
                    'Accounts Account Number',
                    'Account Number',
                    'Account No',
                    'Account No.',
                    'account_number'
                ));

                const customerName = cleanValue(getCell(
                    values,
                    'Accounts Customer Name',
                    'Customer Name',
                    'Full Name',
                    'Customer Full Name',
                    'Debtor Name',
                    'customer_name'
                ));

                if (!accountNumber) {
                    throw new Error(
                        'Account number is missing. Check the Account Number column header and cell.'
                    );
                }

                if (!customerName) {
                    throw new Error(
                        'Customer name is missing. Check the Customer Name column header and cell.'
                    );
                }

                const region = cleanValue(getCell(
                    values,
                    'Accounts Region',
                    'Region'
                ));

                const area = cleanValue(getCell(
                    values,
                    'Accounts Area',
                    'Area',
                    'Location Area'
                ));

                const dateValue = getCell(
                    values,
                    'Accounts Registration Date Date',
                    'Accounts Registration Date',
                    'Registration Date Date',
                    'Registration Date',
                    'registration_date'
                );

                const registrationDate = convertExcelDate(dateValue);

                if (
                    dateValue !== null &&
                    dateValue !== undefined &&
                    String(dateValue).trim() !== '' &&
                    registrationDate === null
                ) {
                    throw new Error(
                        'Registration date is invalid. Check the date format.'
                    );
                }

                const productName = cleanValue(getCell(
                    values,
                    'Accounts Product Name',
                    'Product Name',
                    'Product',
                    'product_name'
                ));

                const cfid = cleanValue(getCell(
                    values,
                    'CFID',
                    'Accounts CFID',
                    'cfid'
                ));

                const angazaId = cleanValue(getCell(
                    values,
                    'Accounts Angaza ID',
                    'Angaza ID',
                    'angaza_id'
                ));

                const randomisedId = cleanValue(getCell(
                    values,
                    'Accounts Randomised ID',
                    'Randomised ID',
                    'Randomized ID',
                    'randomised_id'
                ));

                const customerPhone = cleanValue(getCell(
                    values,
                    'Accounts Customer Phone Number',
                    'Customer Phone Number',
                    'Customer Phone',
                    'Phone Number',
                    'Phone',
                    'customer_phone'
                ));

                const secondaryPhone = cleanValue(getCell(
                    values,
                    'Accounts Customer Secondary Phone Number',
                    'Customer Secondary Phone Number',
                    'Secondary Phone Number',
                    'Alternative Phone',
                    'secondary_phone'
                ));

                const identificationNumber = cleanValue(getCell(
                    values,
                    'Accounts Customer Identification Number',
                    'Customer Identification Number',
                    'Identification Number',
                    'National ID',
                    'ID Number',
                    'identification_number'
                ));

                const alternateContact1 = cleanValue(getCell(
                    values,
                    'Best Alternate Contact',
                    'Best Alternate Contact<br>',
                    'Accounts Best Alternate Contact',
                    'First Best Alternate Contact',
                    'Alternate Contact 1',
                    'alternate_contact_1'
                ));

                const alternateContact2 = cleanValue(getCell(
                    values,
                    'Second Best Alternate Contact',
                    'Alternate Contact 2',
                    'alternate_contact_2'
                ));

                const alternateContact3 = cleanValue(getCell(
                    values,
                    'Third Best Alternate Contact',
                    'Alternate Contact 3',
                    'alternate_contact_3'
                ));

                const alternateContact4 = cleanValue(getCell(
                    values,
                    'Fourth Best Alternate Contact',
                    'Alternate Contact 4',
                    'alternate_contact_4'
                ));

                const alternateContact5 = cleanValue(getCell(
                    values,
                    'Fifth Best Alternate Contact',
                    'Alternate Contact 5',
                    'alternate_contact_5'
                ));

                const balanceValue = getCell(
                    values,
                    'Accounts Balance to Collect',
                    'Balance to Collect',
                    'Outstanding Balance',
                    'Current Balance',
                    'Debt Balance',
                    'current_balance'
                );

                const balance = balanceValue === null
                    ? null
                    : convertNumber(
                        balanceValue,
                        'Balance to Collect'
                    );

                if (balance !== null && balance < 0) {
                    throw new Error(
                        'Balance to Collect cannot be negative'
                    );
                }

                const percentValue = getCell(
                    values,
                    'Percent Paid Off',
                    'Percentage Paid Off',
                    'percent_paid_off'
                );

                const percentPaidOff = percentValue === null
                    ? null
                    : convertNumber(
                        percentValue,
                        'Percent Paid Off'
                    );

                if (
                    percentPaidOff !== null &&
                    (percentPaidOff < 0 || percentPaidOff > 100)
                ) {
                    throw new Error(
                        'Percent Paid Off must be between 0 and 100'
                    );
                }

                const daysValue = getCell(
                    values,
                    'Days Disabled',
                    'Days in Arrears',
                    'days_disabled'
                );

                const daysDisabled = daysValue === null
                    ? null
                    : convertNumber(daysValue, 'Days Disabled');

                if (
                    daysDisabled !== null &&
                    (!Number.isInteger(daysDisabled) || daysDisabled < 0)
                ) {
                    throw new Error(
                        'Days Disabled must be a non-negative whole number'
                    );
                }

                const normalizedAccountNumber = String(
                    accountNumber
                ).trim();

                const existingAccount = await Account.findOne({
                    where: {
                        tenant_id: tenantId,
                        portfolio_id: portfolio.portfolio_id,
                        account_number: normalizedAccountNumber
                    }
                });

                if (existingAccount) {
                    // Only update supplied customer/account details.
                    // Never overwrite payment history, balances, assigned
                    // agent, campaign, collection status or next action date.
                    const updateData = {
                        customer_name: customerName
                    };

                    const suppliedFields = {
                        cfid,
                        angaza_id: angazaId,
                        randomised_id: randomisedId,
                        region,
                        area,
                        registration_date: registrationDate,
                        product_name: productName,
                        customer_phone: customerPhone,
                        secondary_phone: secondaryPhone,
                        identification_number: identificationNumber,
                        alternate_contact_1: alternateContact1,
                        alternate_contact_2: alternateContact2,
                        alternate_contact_3: alternateContact3,
                        alternate_contact_4: alternateContact4,
                        alternate_contact_5: alternateContact5
                    };

                    for (const [field, value] of Object.entries(suppliedFields)) {
                        // Blank spreadsheet cells do not erase stored values.
                        if (value !== null && value !== undefined) {
                            updateData[field] = value;
                        }
                    }

                    if (percentPaidOff !== null) {
                        updateData.percent_paid_off = percentPaidOff;
                    }

                    if (daysDisabled !== null) {
                        updateData.days_disabled = daysDisabled;
                    }

                    await existingAccount.update(updateData);

                    updatedRows.push({
                        row: excelRowNumber,
                        account_id: existingAccount.account_id,
                        account_number: existingAccount.account_number,
                        customer_name: customerName
                    });

                    continue;
                }

                // For a new account, Balance to Collect is treated as the
                // starting outstanding balance. No payment is recorded.
                const startingBalance = balance ?? 0;

                const account = await Account.create({
                    tenant_id: tenantId,
                    client_id: portfolio.client_id,
                    portfolio_id: portfolio.portfolio_id,
                    account_number: normalizedAccountNumber,
                    cfid,
                    angaza_id: angazaId,
                    randomised_id: randomisedId,
                    region,
                    area,
                    registration_date: registrationDate,
                    product_name: productName,
                    percent_paid_off: percentPaidOff ?? 0,
                    days_disabled: daysDisabled ?? 0,
                    debt_amount: startingBalance,
                    total_paid: 0,
                    current_balance: startingBalance,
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
                failedRows.push({
                    row: excelRowNumber,
                    account_number: cleanValue(
                        getCell(
                            values,
                            'Accounts Account Number',
                            'Account Number',
                            'Account No',
                            'account_number'
                        )
                    ),
                    customer_name: cleanValue(
                        getCell(
                            values,
                            'Accounts Customer Name',
                            'Customer Name',
                            'Full Name',
                            'Customer Full Name',
                            'Debtor Name',
                            'customer_name'
                        )
                    ),
                    error: rowError.message
                });
            }
        }

        return res.status(200).json({
            success: true,
            message: 'Bulk account upload completed',
            summary: {
                total_rows: dataRows.filter(
                    row => row && row.some(
                        value =>
                            value !== null &&
                            value !== undefined &&
                            String(value).trim() !== ''
                    )
                ).length,
                successful: successfulRows.length,
                updated: updatedRows.length,
                failed: failedRows.length,
                skipped_duplicates: 0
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
            updated_rows: updatedRows,
            failed_rows: failedRows,
            skipped_duplicates: []
        });
    } catch (error) {
        console.error('Bulk upload error:', error);

        return res.status(500).json({
            success: false,
            message: 'Bulk account upload failed',
            error: error.message
        });
    }
};

// =========================
// BULK ASSIGN ACCOUNTS TO ONE AGENT
// =========================



const bulkAssignAccountsToAgent = async (req, res) => {
    try {
        const { account_ids, team_id, agent_id } = req.body;
        const tenantId = req.user.tenantId;
        const isSuperAdmin = req.user.role === 'SUPER_ADMIN';

        if (!Array.isArray(account_ids) || account_ids.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'account_ids must be a non-empty array'
            });
        }

        if (
            team_id === undefined ||
            team_id === null ||
            String(team_id).trim() === '' ||
            !Number.isInteger(Number(team_id)) ||
            Number(team_id) <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: 'A valid team is required'
            });
        }

        if (
            agent_id === undefined ||
            agent_id === null ||
            String(agent_id).trim() === '' ||
            !Number.isInteger(Number(agent_id)) ||
            Number(agent_id) <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: 'A valid agent is required'
            });
        }

        if (!tenantId && !isSuperAdmin) {
            return res.status(400).json({
                success: false,
                message: 'Tenant is required'
            });
        }

        const uniqueIds = [...new Set(account_ids.map(Number))];

        if (
            uniqueIds.some(id => !Number.isInteger(id) || id <= 0)
        ) {
            return res.status(400).json({
                success: false,
                message: 'All account IDs must be valid positive integers'
            });
        }

        const accountWhere = {
            account_id: { [Op.in]: uniqueIds }
        };

        if (!isSuperAdmin) {
            accountWhere.tenant_id = tenantId;
        } else if (tenantId) {
            accountWhere.tenant_id = tenantId;
        }

        const accounts = await Account.findAll({
            where: accountWhere
        });

        if (accounts.length !== uniqueIds.length) {
            return res.status(404).json({
                success: false,
                message: 'Some accounts were not found or are outside your permitted tenant'
            });
        }

        // All selected accounts must belong to the same tenant.
        const accountTenantIds = [
            ...new Set(accounts.map(account => Number(account.tenant_id)))
        ];

        if (accountTenantIds.length !== 1) {
            return res.status(400).json({
                success: false,
                message: 'All selected accounts must belong to the same tenant'
            });
        }

        const accountTenantId = accountTenantIds[0];

        // Validate the selected agent.
        const agent = await Agent.findByPk(Number(agent_id));

        if (
            !agent ||
            Number(agent.tenant_id) !== accountTenantId
        ) {
            return res.status(400).json({
                success: false,
                message: 'Agent not found in the accounts tenant'
            });
        }

        if (agent.is_active === false) {
            return res.status(400).json({
                success: false,
                message: 'Cannot assign accounts to an inactive agent'
            });
        }

        // Prevent accounts from being moved to another responsible team.
const accountsWithDifferentTeams = accounts
    .filter(
        account =>
            account.team_id !== null &&
            account.team_id !== undefined &&
            Number(account.team_id) !== Number(team_id)
    )
    .map(account => ({
        account_id: account.account_id,
        account_number: account.account_number,
        current_team_id: account.team_id,
        selected_team_id: Number(team_id)
    }));

if (accountsWithDifferentTeams.length > 0) {
    return res.status(400).json({
        success: false,
        message: 'Some accounts already belong to another responsible team. No accounts were changed.',
        accounts: accountsWithDifferentTeams
    });
}

        // Validate that the selected team belongs to the same tenant
        // and is assigned to every selected account's portfolio.
        const portfolioIds = [
            ...new Set(accounts.map(account => Number(account.portfolio_id)))
        ];

        const portfolioTeams = await PortfolioTeam.findAll({
            where: {
                portfolio_id: { [Op.in]: portfolioIds },
                team_id: Number(team_id),
                tenant_id: accountTenantId
            },
            attributes: ['portfolio_id', 'team_id']
        });

        const portfoliosWithTeam = new Set(
            portfolioTeams.map(item => Number(item.portfolio_id))
        );

        const ineligibleAccounts = accounts
            .filter(account =>
                !portfoliosWithTeam.has(Number(account.portfolio_id))
            )
            .map(account => ({
                account_id: account.account_id,
                account_number: account.account_number,
                portfolio_id: account.portfolio_id,
                reason: 'Selected team is not assigned to this portfolio'
            }));

        if (ineligibleAccounts.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'The selected team must be assigned to every selected account portfolio. No accounts were changed.',
                ineligible_accounts: ineligibleAccounts
            });
        }

        // Confirm the agent belongs to this exact team.
        const membership = await TeamMember.findOne({
            where: {
                team_id: Number(team_id),
                agent_id: agent.agent_id
            }
        });

        if (!membership) {
            return res.status(400).json({
                success: false,
                message: 'The selected agent is not a member of the selected team. No accounts were changed.'
            });
        }

        // Update only after every account and assignment has passed validation.
        await Account.update(
            {
                team_id: Number(team_id),
                assigned_agent_id: agent.agent_id
            },
            {
                where: accountWhere
            }
        );

        const updatedAccounts = await Account.findAll({
            where: accountWhere,
            attributes: [
                'account_id',
                'account_number',
                'customer_name',
                'portfolio_id',
                'team_id',
                'assigned_agent_id'
            ]
        });

        return res.status(200).json({
            success: true,
            message: 'Accounts assigned to team and agent successfully',
            summary: {
                total_accounts: updatedAccounts.length
            },
            team: {
                team_id: Number(team_id)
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
            message: 'Internal server error'
        });
    }
};


// =========================
// BULK DISTRIBUTE ACCOUNTS
// =========================




const bulkDistributeAccountsToAgents = async (req, res) => {
    const { account_ids, agent_ids, team_id } = req.body;
    const tenantId = req.user.tenantId;
    const isSuperAdmin = req.user.role === 'SUPER_ADMIN';

    let transaction;

    try {
        if (!tenantId && !isSuperAdmin) {
            return res.status(400).json({
                success: false,
                message: 'Tenant information is missing'
            });
        }

        if (
            !Number.isInteger(Number(team_id)) ||
            team_id === undefined ||
            team_id === null ||
            String(team_id).trim() === '' ||
            Number(team_id) <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: 'A valid team is required'
            });
        }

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

        const uniqueAccountIds = [...new Set(account_ids.map(Number))];
        const uniqueAgentIds = [...new Set(agent_ids.map(Number))];
        const selectedTeamId = Number(team_id);

        if (
            uniqueAccountIds.some(id => !Number.isInteger(id) || id <= 0) ||
            uniqueAgentIds.some(id => !Number.isInteger(id) || id <= 0)
        ) {
            return res.status(400).json({
                success: false,
                message: 'All account and agent IDs must be positive integers'
            });
        }

        const accountWhere = {
            account_id: { [Op.in]: uniqueAccountIds }
        };

        const agentWhere = {
            agent_id: { [Op.in]: uniqueAgentIds }
        };

        if (!isSuperAdmin) {
            accountWhere.tenant_id = tenantId;
            agentWhere.tenant_id = tenantId;
        } else if (tenantId) {
            accountWhere.tenant_id = tenantId;
            agentWhere.tenant_id = tenantId;
        }

        const accounts = await Account.findAll({
            where: accountWhere,
            order: [['account_id', 'ASC']]
        });

        if (accounts.length !== uniqueAccountIds.length) {
            return res.status(400).json({
                success: false,
                message: 'One or more accounts were not found in your permitted tenant'
            });
        }

        const actualTenantId = Number(accounts[0].tenant_id);

        if (
            accounts.some(
                account => Number(account.tenant_id) !== actualTenantId
            )
        ) {
            return res.status(400).json({
                success: false,
                message: 'All selected accounts must belong to the same tenant'
            });
        }

        if (tenantId && Number(tenantId) !== actualTenantId) {
            return res.status(403).json({
                success: false,
                message: 'You cannot distribute accounts outside your tenant'
            });
        }

        const team = await Team.findOne({
            where: {
                team_id: selectedTeamId,
                tenant_id: actualTenantId,
                status: 'ACTIVE'
            }
        });

        if (!team) {
            return res.status(400).json({
                success: false,
                message: 'The selected team is not active or does not belong to this tenant'
            });
        }

        // An account already assigned to a responsible team
// cannot be moved to another team during agent distribution.
const accountsWithDifferentTeams = accounts
    .filter(
        account =>
            account.team_id !== null &&
            account.team_id !== undefined &&
            Number(account.team_id) !== selectedTeamId
    )
    .map(account => ({
        account_id: account.account_id,
        account_number: account.account_number,
        current_team_id: account.team_id,
        selected_team_id: selectedTeamId
    }));

if (accountsWithDifferentTeams.length > 0) {
    return res.status(400).json({
        success: false,
        message: 'Some accounts already belong to another responsible team. No accounts were changed.',
        accounts: accountsWithDifferentTeams
    });
}

        const portfolioIds = [
            ...new Set(accounts.map(account => Number(account.portfolio_id)))
        ];

        const portfolioTeams = await PortfolioTeam.findAll({
            where: {
                portfolio_id: { [Op.in]: portfolioIds },
                team_id: selectedTeamId,
                tenant_id: actualTenantId
            },
            attributes: ['portfolio_id']
        });

        const assignedPortfolioIds = new Set(
            portfolioTeams.map(item => Number(item.portfolio_id))
        );

        const ineligibleAccounts = accounts
            .filter(account =>
                !assignedPortfolioIds.has(Number(account.portfolio_id))
            )
            .map(account => ({
                account_id: account.account_id,
                account_number: account.account_number,
                portfolio_id: account.portfolio_id,
                reason: 'The selected team is not assigned to this account portfolio'
            }));

        if (ineligibleAccounts.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Distribution cancelled. Assign the selected team to every selected account portfolio first. No accounts were changed.',
                ineligible_accounts: ineligibleAccounts
            });
        }

        const agents = await Agent.findAll({
            where: agentWhere,
            order: [['agent_id', 'ASC']]
        });

        if (agents.length !== uniqueAgentIds.length) {
            return res.status(400).json({
                success: false,
                message: 'One or more selected agents were not found in your permitted tenant'
            });
        }

        const inactiveAgent = agents.find(
            agent =>
                agent.is_active === false ||
                Number(agent.tenant_id) !== actualTenantId
        );

        if (inactiveAgent) {
            return res.status(400).json({
                success: false,
                message: 'All selected agents must be active and belong to the accounts tenant'
            });
        }

        const memberships = await TeamMember.findAll({
            where: {
                team_id: selectedTeamId,
                agent_id: { [Op.in]: uniqueAgentIds }
            },
            attributes: ['agent_id']
        });

        const memberAgentIds = new Set(
            memberships.map(item => Number(item.agent_id))
        );

        const invalidAgents = agents.filter(
    agent => !memberAgentIds.has(Number(agent.agent_id))
);

if (invalidAgents.length > 0) {
    return res.status(400).json({
        success: false,
        message: 'All selected agents must belong to the selected team. No accounts were changed.',
        invalid_agents: invalidAgents.map(agent => ({
            agent_id: agent.agent_id,
            first_name: agent.first_name,
            last_name: agent.last_name
        }))
    });
}

const eligibleAgents = agents;

        const distributionPlan = eligibleAgents.map(agent => ({
            agent,
            total_accounts: 0
        }));

        // Distribute evenly among eligible agents.
        accounts.forEach((account, index) => {
            const selected = distributionPlan[
                index % distributionPlan.length
            ];

            selected.total_accounts++;

            account.setDataValue(
                '_distribution_agent_id',
                selected.agent.agent_id
            );
        });

        const { sequelize } = require('../modules');
        transaction = await sequelize.transaction();

        for (const account of accounts) {
            await account.update(
                {
                    team_id: selectedTeamId,
                    assigned_agent_id: account.get(
                        '_distribution_agent_id'
                    )
                },
                { transaction }
            );
        }

        await transaction.commit();
        transaction = null;

        const assignments = accounts.map(account => {
            const agent = eligibleAgents.find(
                item =>
                    Number(item.agent_id) ===
                    Number(account.get('_distribution_agent_id'))
            );

            return {
                account_id: account.account_id,
                account_number: account.account_number,
                customer_name: account.customer_name,
                portfolio_id: account.portfolio_id,
                team_id: selectedTeamId,
                assigned_agent_id: agent.agent_id,
                agent_name: `${agent.first_name} ${agent.last_name}`,
                extension_number: agent.extension_number
            };
        });

        const agentSummary = eligibleAgents.map(agent => ({
            agent_id: agent.agent_id,
            first_name: agent.first_name,
            last_name: agent.last_name,
            extension_number: agent.extension_number,
            total_accounts: assignments.filter(
                item =>
                    Number(item.assigned_agent_id) ===
                    Number(agent.agent_id)
            ).length
        }));

        return res.status(200).json({
            success: true,
            message: 'Accounts distributed successfully within the selected team',
            team: {
                team_id: team.team_id,
                team_name: team.team_name
            },
            summary: {
                total_accounts: assignments.length,
                total_agents: eligibleAgents.length,
                agents_receiving_accounts: agentSummary.filter(
                    agent => agent.total_accounts > 0
                ).length
            },
            agents: agentSummary,
            assignments
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
        }

        console.error('Bulk distribute accounts error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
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

            if (
                !campaign ||
                Number(campaign.tenant_id) !== Number(account.tenant_id)
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Campaign not found in this tenant'
                });
            }
        }

        if (campaign_id !== undefined) {
            account.campaign_id =
                campaign_id === null ? null : campaign_id;
        }

        await account.save();

        const updatedAccount = await Account.findByPk(id, {
            include: accountIncludes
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