const { Portfolio, Client, Tenant, Account, Payment, Team, PortfolioTeam } = require('../modules');


// Create Portfolio, Team, PortfolioTeam
const createPortfolio = async (req, res) => {
    try {

        const {
            portfolio_name,
            client_id
        } = req.body;


        // Validate required fields
        if (!portfolio_name || !client_id) {
            return res.status(400).json({
                success: false,
                message: 'Portfolio name and client are required'
            });
        }

        // Determine tenant
        console.log('Logged in user:', req.user);
        // Determine tenant
        let assignedTenantId = req.body.tenant_id;

        // Tenant Admin can only create portfolios for their own tenant
        if (req.user.role === 'TENANT_ADMIN') {
            assignedTenantId = req.user.tenantId;
        }


        // Tenant is required
        if (!assignedTenantId) {
            return res.status(400).json({
                success: false,
                message: 'Tenant is required'
            });
        }


        // Check tenant exists
        const tenant = await Tenant.findByPk(assignedTenantId);

        if (!tenant) {
            return res.status(404).json({
                success: false,
                message: 'Tenant not found'
            });
        }


        // Check client exists
        const client = await Client.findByPk(client_id);

        if (!client) {
            return res.status(404).json({
                success: false,
                message: 'Client not found'
            });
        }


        // Important: Client must belong to same tenant
        if (Number(client.tenant_id) !== Number(assignedTenantId)) {
            return res.status(400).json({
                success: false,
                message: 'Client does not belong to this tenant'
            });
        }


        // Prevent portfolio creation for inactive clients
        if (client.status !== 'ACTIVE') {
            return res.status(400).json({
                success: false,
                message: 'Cannot create a portfolio for an inactive client'
            });
        }


        // Create portfolio
        const portfolio = await Portfolio.create({
            portfolio_name,
            client_id,
            tenant_id: assignedTenantId,
            status: 'DRAFT'
        });


        return res.status(201).json({
            success: true,
            message: 'Portfolio created successfully',
            data: portfolio
        });

    } catch (error) {

        console.error('Create portfolio error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Get all portfolios
// Get all portfolios
const getAllPortfolios = async (req, res) => {
    try {
        let where = {};

        // Super Admin can see all portfolios
        if (req.user.role !== 'SUPER_ADMIN') {
            where.tenant_id = req.user.tenantId;
        }

        const portfolios = await Portfolio.findAll({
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
                    model: Team,
                    as: 'teams',
                    through: {
                        attributes: []
                    }
                }
            ],
            order: [['createdAt', 'DESC']]
        });

        return res.status(200).json({
            success: true,
            data: portfolios
        });

    } catch (error) {
        console.error('Get portfolios error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Get one portfolio with account performance
const getPortfolioById = async (req, res) => {
    try {
        const { id } = req.params;

        const portfolio = await Portfolio.findByPk(id, {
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
                    model: Team,
                    as: 'teams',
                    through: {
                        attributes: []
                    }
                }
            ]
        });

        if (!portfolio) {
            return res.status(404).json({
                success: false,
                message: 'Portfolio not found'
            });
        }

        // Enforce tenant isolation
        if (
            req.user.role !== 'SUPER_ADMIN' &&
            Number(portfolio.tenant_id) !== Number(req.user.tenantId)
        ) {
            return res.status(403).json({
                success: false,
                message: 'You do not have access to this portfolio'
            });
        }

        // Only count accounts belonging to this portfolio and tenant
        const accountWhere = {
            portfolio_id: portfolio.portfolio_id ?? portfolio.id,
            tenant_id: portfolio.tenant_id
        };

        const totalAccounts = await Account.count({
            where: accountWhere
        });

        const balanceResult = await Account.sum('current_balance', {
            where: accountWhere
        });

        const outstandingBalance = Number(balanceResult || 0);

const paymentResult = await Payment.sum('amount', {
    where: {
        tenant_id: portfolio.tenant_id,
        status: 'RECORDED'
    },
    include: [
        {
            model: Account,
            as: 'account',
            attributes: [],
            required: true,
            where: {
                portfolio_id: portfolio.portfolio_id ?? portfolio.id,
                tenant_id: portfolio.tenant_id
            }
        }
    ]
});

const recoveredAmount = Number(paymentResult || 0);

        return res.status(200).json({
            success: true,
            data: {
                ...portfolio.toJSON(),
                performance: {
                    totalAccounts,
                    outstandingBalance,
                    recoveredAmount
                }
            }
        });

    } catch (error) {
        console.error('Get portfolio error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Update Portfolio
const updatePortfolio = async (req, res) => {
    try {

        const { id } = req.params;

        const portfolio = await Portfolio.findByPk(id);

        if (!portfolio) {
            return res.status(404).json({
                success: false,
                message: 'Portfolio not found'
            });
        }


        // Tenant isolation
        if (
            req.user.role !== 'SUPER_ADMIN' &&
            Number(portfolio.tenant_id) !== Number(req.user.tenantId)
        ) {
            return res.status(403).json({
                success: false,
                message: 'You do not have access to this portfolio'
            });
        }


        const {
            portfolio_name,
            client_id
        } = req.body;


        // If changing client, validate it
        if (client_id && Number(client_id) !== Number(portfolio.client_id)) {

            const client = await Client.findByPk(client_id);

            if (!client) {
                return res.status(404).json({
                    success: false,
                    message: 'Client not found'
                });
            }


            // Client must belong to same tenant
            if (
                Number(client.tenant_id) !==
                Number(portfolio.tenant_id)
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Client must belong to the same tenant'
                });
            }


            // Client must be active
            if (client.status !== 'ACTIVE') {
                return res.status(400).json({
                    success: false,
                    message: 'Cannot assign portfolio to an inactive client'
                });
            }
        }


        await portfolio.update({

            portfolio_name:
                portfolio_name ?? portfolio.portfolio_name,

            client_id:
                client_id ?? portfolio.client_id

        });


        return res.status(200).json({
            success: true,
            message: 'Portfolio updated successfully',
            data: portfolio
        });

    } catch (error) {

        console.error('Update portfolio error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Update Portfolio Status
const updatePortfolioStatus = async (req, res) => {
    try {

        const { id } = req.params;
        const { status } = req.body;

        const allowedStatuses = [
            'DRAFT',
            'UPLOADED',
            'ONGOING',
            'COMPLETED',
            'CLOSED'
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid portfolio status'
            });
        }


        const portfolio = await Portfolio.findByPk(id);

        if (!portfolio) {
            return res.status(404).json({
                success: false,
                message: 'Portfolio not found'
            });
        }


        // Tenant isolation
        if (
            req.user.role !== 'SUPER_ADMIN' &&
            Number(portfolio.tenant_id) !== Number(req.user.tenantId)
        ) {
            return res.status(403).json({
                success: false,
                message: 'You do not have access to this portfolio'
            });
        }


        await portfolio.update({
            status
        });


        return res.status(200).json({
            success: true,
            message: 'Portfolio status updated successfully',
            data: portfolio
        });

    } catch (error) {

        console.error('Update portfolio status error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

 // =========================
// ASSIGN TEAMS TO PORTFOLIO
// =========================

const assignTeamsToPortfolio = async (req, res) => {
    try {
        const { id } = req.params;
        const { team_ids } = req.body;

        if (!Array.isArray(team_ids)) {
            return res.status(400).json({
                success: false,
                message: 'team_ids must be an array of team IDs'
            });
        }

        const portfolio = await Portfolio.findByPk(id);

        if (!portfolio) {
            return res.status(404).json({
                success: false,
                message: 'Portfolio not found'
            });
        }

        // Enforce tenant access.
        if (
            req.user.role !== 'SUPER_ADMIN' &&
            Number(portfolio.tenant_id) !== Number(req.user.tenantId)
        ) {
            return res.status(403).json({
                success: false,
                message: 'You do not have access to this portfolio'
            });
        }

        // An empty array removes all team assignments.
        const uniqueTeamIds = [
            ...new Set(
                team_ids.map(Number)
            )
        ];

        if (
            uniqueTeamIds.some(
                teamId => !Number.isInteger(teamId) || teamId <= 0
            )
        ) {
            return res.status(400).json({
                success: false,
                message: 'Every team ID must be a valid positive integer'
            });
        }

        // Confirm every requested team belongs to this portfolio's tenant.
        const teams = uniqueTeamIds.length
            ? await Team.findAll({
                where: {
                    team_id: uniqueTeamIds,
                    tenant_id: portfolio.tenant_id
                }
            })
            : [];

        if (teams.length !== uniqueTeamIds.length) {
            return res.status(400).json({
                success: false,
                message: 'One or more teams do not belong to this portfolio tenant'
            });
        }

        const inactiveTeam = teams.find(
            team => team.status !== 'ACTIVE'
        );

        if (inactiveTeam) {
            return res.status(400).json({
                success: false,
                message: `Team ${inactiveTeam.team_name} is inactive`
            });
        }

        // Replace the portfolio's current team assignments.
        // Existing assignments are preserved if validation fails above.
        await Portfolio.sequelize.transaction(async (transaction) => {
            await PortfolioTeam.destroy({
                where: {
                    portfolio_id: portfolio.portfolio_id,
                    tenant_id: portfolio.tenant_id
                },
                transaction
            });

            if (uniqueTeamIds.length > 0) {
                await PortfolioTeam.bulkCreate(
                    uniqueTeamIds.map(teamId => ({
                        tenant_id: portfolio.tenant_id,
                        portfolio_id: portfolio.portfolio_id,
                        team_id: teamId
                    })),
                    { transaction }
                );
            }
        });

        const updatedPortfolio = await Portfolio.findByPk(
            portfolio.portfolio_id,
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
                        model: Team,
                        as: 'teams',
                        through: {
                            attributes: []
                        }
                    }
                ]
            }
        );

        return res.status(200).json({
            success: true,
            message: 'Portfolio teams updated successfully',
            data: updatedPortfolio
        });
    } catch (error) {
        console.error('Assign teams to portfolio error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to assign teams to portfolio'
        });
    }
};
module.exports = {
    createPortfolio,
    getAllPortfolios,
    getPortfolioById,
    updatePortfolio,
    updatePortfolioStatus,
    assignTeamsToPortfolio
};