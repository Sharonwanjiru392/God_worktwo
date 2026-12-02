'use strict';

const { Op } = require('sequelize');

const {
    sequelize,
    Campaign,
    CampaignTeam,
    CampaignPortfolio,
    CampaignAccount,
    CampaignAgent,
    Team,
    AuditLog,
    Portfolio,
    Agent,
    TeamMember,
    Account,
    Payment,
    Interaction,
    PortfolioTeam,
    TenantConfiguration,
    PlatformSetting
} = require('../modules');

const getTenantId = (req) => Number(req.user.tenantId);

const validStatuses = ['DRAFT', 'ACTIVE', 'PAUSED', 'COMPLETED', 'CANCELLED'];
const validPriorities = ['LOW', 'MEDIUM', 'HIGH'];

const campaignIncludes = [
    {
        model: Team,
        as: 'teams',
        through: { attributes: [] },
        required: false
    },
    {
        model: Portfolio,
        as: 'portfolios',
        through: { attributes: [] },
        required: false
    },
    {
        model: Agent,
        as: 'agents',
        through: { attributes: [] },
        required: false
    }
];

const sendError = (res, status, message, extra = {}) =>
    res.status(status).json({ success: false, message, ...extra });

const normalizeIds = (ids, fieldName) => {
    if (!Array.isArray(ids)) {
        return { error: `${fieldName} must be an array` };
    }

    const values = ids.map(Number);

    if (values.some(id => !Number.isInteger(id) || id <= 0)) {
        return {
            error: `Every ${fieldName} value must be a valid positive integer`
        };
    }

    return { ids: [...new Set(values)] };
};

const validateDates = (startDate, endDate) => {
    if (startDate && Number.isNaN(new Date(startDate).getTime())) {
        return 'start_date must be a valid date';
    }

    if (endDate && Number.isNaN(new Date(endDate).getTime())) {
        return 'end_date must be a valid date';
    }

    if (startDate && endDate && new Date(endDate) < new Date(startDate)) {
        return 'End date cannot be earlier than start date';
    }

    return null;
};

const validateGoals = (body) => {
    if (body.collection_rate_goal !== undefined) {
        const value = Number(body.collection_rate_goal);

        if (!Number.isFinite(value) || value < 0 || value > 100) {
            return 'collection_rate_goal must be between 0 and 100';
        }
    }

    return null;
};

const getCampaignByTenant = (campaignId, tenantId, transaction) =>
    Campaign.findOne({
        where: {
            campaign_id: campaignId,
            tenant_id: tenantId
        },
        transaction
    });

const getCampaignAccountIds = async (campaignId, tenantId, transaction) => {
    const assignments = await CampaignAccount.findAll({
        where: {
            campaign_id: campaignId,
            tenant_id: tenantId
        },
        attributes: ['account_id'],
        transaction
    });

    return assignments.map(item => Number(item.account_id));
};

// CAMPAIGN GOALS

const recalculateCampaignGoals = async (
    campaignId,
    tenantId,
    transaction
) => {
    const accountIds = await getCampaignAccountIds(
        campaignId,
        tenantId,
        transaction
    );

    const accounts = accountIds.length
        ? await Account.findAll({
            where: {
                tenant_id: tenantId,
                account_id: { [Op.in]: accountIds }
            },
            attributes: ['account_id', 'debt_amount'],
            transaction
        })
        : [];

    const recoveryGoal = accounts.reduce(
        (total, account) =>
            total + Number(account.debt_amount || 0),
        0
    );

    const contactGoal = accounts.length;
    const promiseToPayGoal = Math.ceil(contactGoal * 0.3);

    await Campaign.update(
        {
            recovery_goal: Number(recoveryGoal.toFixed(2)),
            contact_goal: contactGoal,
            promise_to_pay_goal: promiseToPayGoal
        },
        {
            where: {
                campaign_id: campaignId,
                tenant_id: tenantId
            },
            transaction
        }
    );

    return {
        recovery_goal: Number(recoveryGoal.toFixed(2)),
        contact_goal: contactGoal,
        promise_to_pay_goal: promiseToPayGoal
    };
};

// CAMPAIGN PERFORMANCE

const getCampaignPerformance = async (campaign) => {
    const campaignId = Number(campaign.campaign_id);
    const tenantId = Number(campaign.tenant_id);

    // Only campaign-attributed payments and interactions count.
    const paymentWhere = {
        tenant_id: tenantId,
        campaign_id: campaignId,
        status: 'RECORDED'
    };

    const interactionWhere = {
        tenant_id: tenantId,
        campaign_id: campaignId
    };

    const amountRecovered = Number(
        await Payment.sum('amount', {
            where: paymentWhere
        }) || 0
    );

    const interactionsCount = await Interaction.count({
        where: interactionWhere
    });

    const promisesToPayCount = await Interaction.count({
        where: {
            ...interactionWhere,
            outcome: 'PROMISED_TO_PAY'
        }
    });

    const promisedAmount = Number(
        await Interaction.sum('promise_amount', {
            where: {
                ...interactionWhere,
                outcome: 'PROMISED_TO_PAY'
            }
        }) || 0
    );

    const [teamPayments, agentPayments, agentInteractions] =
        await Promise.all([
            Payment.findAll({
                attributes: [
                    'team_id',
                    [
                        sequelize.fn('SUM', sequelize.col('amount')),
                        'amount_recovered'
                    ]
                ],
                where: paymentWhere,
                group: ['team_id'],
                raw: true
            }),

            Payment.findAll({
                attributes: [
                    'agent_id',
                    [
                        sequelize.fn('SUM', sequelize.col('amount')),
                        'amount_recovered'
                    ]
                ],
                where: paymentWhere,
                group: ['agent_id'],
                raw: true
            }),

            Interaction.findAll({
                attributes: [
                    'agent_id',
                    [
                        sequelize.fn(
                            'COUNT',
                            sequelize.col('interaction_id')
                        ),
                        'interactions_count'
                    ],
                    [
                        sequelize.literal(
                            "SUM(CASE WHEN `outcome` = 'PROMISED_TO_PAY' THEN 1 ELSE 0 END)"
                        ),
                        'promises_to_pay_count'
                    ],
                    [
                        sequelize.literal(
                            "COALESCE(SUM(CASE WHEN `outcome` = 'PROMISED_TO_PAY' THEN `promise_amount` ELSE 0 END), 0)"
                        ),
                        'promised_amount'
                    ]
                ],
                where: interactionWhere,
                group: ['agent_id'],
                raw: true
            })
        ]);

    const teamIds = [
        ...new Set(
            teamPayments
                .map(row => row.team_id)
                .filter(Boolean)
                .map(Number)
        )
    ];

    const agentIds = [
        ...new Set([
            ...agentPayments.map(row => row.agent_id),
            ...agentInteractions.map(row => row.agent_id)
        ].filter(Boolean).map(Number))
    ];

    const [teams, agents] = await Promise.all([
        teamIds.length
            ? Team.findAll({
                where: {
                    tenant_id: tenantId,
                    team_id: { [Op.in]: teamIds }
                },
                attributes: ['team_id', 'team_name']
            })
            : [],

        agentIds.length
            ? Agent.findAll({
                where: {
                    tenant_id: tenantId,
                    agent_id: { [Op.in]: agentIds }
                },
                attributes: [
                    'agent_id',
                    'first_name',
                    'last_name'
                ]
            })
            : []
    ]);

    const teamNames = new Map(
        teams.map(team => [
            Number(team.team_id),
            team.team_name
        ])
    );

    const agentNames = new Map(
        agents.map(agent => [
            Number(agent.agent_id),
            `${agent.first_name} ${agent.last_name}`.trim()
        ])
    );

    const paymentsByTeam = teamPayments.map(row => ({
        team_id: row.team_id,
        team_name: row.team_id == null
            ? 'Unassigned'
            : teamNames.get(Number(row.team_id)) || 'Unknown team',
        amount_recovered: Number(
            Number(row.amount_recovered || 0).toFixed(2)
        )
    }));

    const paymentsByAgent = agentPayments.map(row => ({
        agent_id: row.agent_id,
        agent_name: row.agent_id == null
            ? 'Unassigned'
            : agentNames.get(Number(row.agent_id)) || 'Unknown agent',
        amount_recovered: Number(
            Number(row.amount_recovered || 0).toFixed(2)
        )
    }));

    const interactionsByAgent = agentInteractions.map(row => ({
        agent_id: row.agent_id,
        agent_name: row.agent_id == null
            ? 'Unassigned'
            : agentNames.get(Number(row.agent_id)) || 'Unknown agent',
        interactions_count: Number(row.interactions_count || 0),
        promises_to_pay_count: Number(row.promises_to_pay_count || 0),
        promised_amount: Number(
            Number(row.promised_amount || 0).toFixed(2)
        )
    }));

    const recoveryGoal = Number(campaign.recovery_goal || 0);
    const remainingBalance = Math.max(
        recoveryGoal - amountRecovered,
        0
    );

    const recoveryProgress = recoveryGoal > 0
        ? Math.min((amountRecovered / recoveryGoal) * 100, 100)
        : 0;

    const actualCollectionRate = recoveryGoal > 0
        ? (amountRecovered / recoveryGoal) * 100
        : 0;

    return {
        ...campaign.toJSON(),
        amount_recovered: Number(amountRecovered.toFixed(2)),
        remaining_balance: Number(remainingBalance.toFixed(2)),
        recovery_progress: Number(recoveryProgress.toFixed(2)),
        interactions_count: interactionsCount,
        promises_to_pay_count: promisesToPayCount,
        promised_amount: Number(promisedAmount.toFixed(2)),
        actual_collection_rate: Number(
            actualCollectionRate.toFixed(2)
        ),
        payments_by_team: paymentsByTeam,
        payments_by_agent: paymentsByAgent,
        interactions_by_agent: interactionsByAgent
    };
};

// TEAM VALIDATION

const validateTenantTeams = async (
    teamIds,
    tenantId,
    transaction
) => {
    if (!teamIds.length) return null;

    const teams = await Team.findAll({
        where: {
            tenant_id: tenantId,
            team_id: { [Op.in]: teamIds },
            status: 'ACTIVE'
        },
        attributes: ['team_id'],
        transaction
    });

    return teams.length === teamIds.length
        ? null
        : 'One or more teams are invalid, inactive, or belong to another tenant';
};

// REPLACE CAMPAIGN TEAMS

const replaceCampaignTeams = async (
    campaign,
    teamIds,
    tenantId,
    transaction
) => {
    const validationError = await validateTenantTeams(
        teamIds,
        tenantId,
        transaction
    );

    if (validationError) return validationError;

    const accountIds = await getCampaignAccountIds(
        campaign.campaign_id,
        tenantId,
        transaction
    );

    let accounts = [];

    if (accountIds.length) {
        accounts = await Account.findAll({
            where: {
                tenant_id: tenantId,
                account_id: { [Op.in]: accountIds }
            },
            attributes: [
                'account_id',
                'account_number',
                'portfolio_id',
                'team_id'
            ],
            transaction
        });
    }

    // Do not remove a team while its accounts remain in the campaign.
    const removedTeamAccounts = accounts.filter(account =>
        account.team_id &&
        !teamIds.includes(Number(account.team_id))
    );

    if (removedTeamAccounts.length) {
        return 'Cannot remove a campaign team while accounts assigned to that team remain in the campaign. Remove or reassign those accounts first.';
    }

    // Check portfolio-team eligibility for assigned accounts.
    const assignedTeamAccounts = accounts.filter(account =>
        account.team_id
    );

    if (assignedTeamAccounts.length) {
        const portfolioTeamRows = await PortfolioTeam.findAll({
            where: {
                tenant_id: tenantId,
                portfolio_id: {
                    [Op.in]: [
                        ...new Set(
                            assignedTeamAccounts.map(account =>
                                Number(account.portfolio_id)
                            )
                        )
                    ]
                },
                team_id: {
                    [Op.in]: teamIds
                }
            },
            attributes: ['portfolio_id', 'team_id'],
            transaction
        });

        const validPairs = new Set(
            portfolioTeamRows.map(row =>
                `${Number(row.portfolio_id)}:${Number(row.team_id)}`
            )
        );

        const incompatible = assignedTeamAccounts.filter(account =>
            !validPairs.has(
                `${Number(account.portfolio_id)}:${Number(account.team_id)}`
            )
        );

        if (incompatible.length) {
            return 'Some campaign accounts belong to teams that are not eligible for their portfolios. Review the portfolio-team assignments first.';
        }
    }

    await CampaignTeam.destroy({
        where: {
            campaign_id: campaign.campaign_id,
            tenant_id: tenantId
        },
        transaction
    });

    if (teamIds.length) {
        await CampaignTeam.bulkCreate(
            teamIds.map(teamId => ({
                tenant_id: tenantId,
                campaign_id: campaign.campaign_id,
                team_id: teamId
            })),
            { transaction }
        );
    }

    return null;
};

// REPLACE CAMPAIGN PORTFOLIOS

const replaceCampaignPortfolios = async (
    campaign,
    portfolioIds,
    teamIds,
    tenantId,
    transaction
) => {
    if (!Array.isArray(portfolioIds)) {
        return 'portfolio_ids must be an array';
    }

    const normalized = [
        ...new Set(portfolioIds.map(Number))
    ];

    if (normalized.some(id =>
        !Number.isInteger(id) || id <= 0
    )) {
        return 'Every portfolio ID must be a valid positive integer';
    }

    if (normalized.length) {
        const portfolios = await Portfolio.findAll({
            where: {
                tenant_id: tenantId,
                portfolio_id: { [Op.in]: normalized }
            },
            attributes: ['portfolio_id'],
            transaction
        });

        if (portfolios.length !== normalized.length) {
            return 'One or more portfolios do not belong to your tenant';
        }
    }

    await CampaignPortfolio.destroy({
        where: {
            campaign_id: campaign.campaign_id,
            tenant_id: tenantId
        },
        transaction
    });

    if (normalized.length) {
        await CampaignPortfolio.bulkCreate(
            normalized.map(portfolioId => ({
                tenant_id: tenantId,
                campaign_id: campaign.campaign_id,
                portfolio_id: portfolioId
            })),
            { transaction }
        );
    }

    return null;
};

// VALIDATE CAMPAIGN ACCOUNTS BEFORE ACTIVATION

const validateCampaignAccounts = async (
    campaign,
    tenantId,
    transaction
) => {
    const accountIds = await getCampaignAccountIds(
        campaign.campaign_id,
        tenantId,
        transaction
    );

    if (!accountIds.length) {
        return {
            error: 'Campaign cannot be activated until at least one account is assigned.'
        };
    }

    const accounts = await Account.findAll({
        where: {
            tenant_id: tenantId,
            account_id: { [Op.in]: accountIds }
        },
        attributes: [
            'account_id',
            'account_number',
            'portfolio_id',
            'team_id',
            'assigned_agent_id'
        ],
        transaction
    });

    if (accounts.length !== accountIds.length) {
        return {
            error: 'Some selected accounts could not be found in this tenant.'
        };
    }

    const unassigned = accounts.filter(account =>
        !account.team_id || !account.assigned_agent_id
    );

    if (unassigned.length) {
        return {
            error: 'Every campaign account must have a responsible team and an assigned agent.',
            accounts: unassigned
        };
    }

    const campaignTeams = await CampaignTeam.findAll({
        where: {
            campaign_id: campaign.campaign_id,
            tenant_id: tenantId
        },
        attributes: ['team_id'],
        transaction
    });

    const teamIds = campaignTeams.map(row =>
        Number(row.team_id)
    );

    if (!teamIds.length) {
        return {
            error: 'Assign at least one team to the campaign before activation.'
        };
    }

    const ineligibleTeamAccounts = accounts.filter(account =>
        !teamIds.includes(Number(account.team_id))
    );

    if (ineligibleTeamAccounts.length) {
        return {
            error: 'Every account’s responsible team must be assigned to this campaign.',
            accounts: ineligibleTeamAccounts
        };
    }

    const campaignPortfolios = await CampaignPortfolio.findAll({
        where: {
            campaign_id: campaign.campaign_id,
            tenant_id: tenantId
        },
        attributes: ['portfolio_id'],
        transaction
    });

    const portfolioIds = campaignPortfolios.map(row =>
        Number(row.portfolio_id)
    );

    if (!portfolioIds.length) {
        return {
            error: 'Select at least one portfolio before activating the campaign.'
        };
    }

    const outsidePortfolios = accounts.filter(account =>
        !portfolioIds.includes(Number(account.portfolio_id))
    );

    if (outsidePortfolios.length) {
        return {
            error: 'Some campaign accounts are not in the campaign’s selected portfolios.',
            accounts: outsidePortfolios
        };
    }

    const portfolioIdsForAccounts = [
        ...new Set(
            accounts.map(row => Number(row.portfolio_id))
        )
    ];

    const portfolioTeamRows = await PortfolioTeam.findAll({
        where: {
            tenant_id: tenantId,
            portfolio_id: {
                [Op.in]: portfolioIdsForAccounts
            },
            team_id: {
                [Op.in]: teamIds
            }
        },
        attributes: ['portfolio_id', 'team_id'],
        transaction
    });

    const validPortfolioTeams = new Set(
        portfolioTeamRows.map(row =>
            `${Number(row.portfolio_id)}:${Number(row.team_id)}`
        )
    );

    const incompatibleAccounts = accounts.filter(account =>
        !validPortfolioTeams.has(
            `${Number(account.portfolio_id)}:${Number(account.team_id)}`
        )
    );

    if (incompatibleAccounts.length) {
        return {
            error: 'Some accounts’ responsible teams are not assigned to their portfolios.',
            accounts: incompatibleAccounts
        };
    }

    const agentIds = [
        ...new Set(
            accounts.map(row =>
                Number(row.assigned_agent_id)
            )
        )
    ];

    const [memberships, activeAgents] = await Promise.all([
        TeamMember.findAll({
            where: {
                team_id: { [Op.in]: teamIds },
                agent_id: { [Op.in]: agentIds }
            },
            attributes: ['team_id', 'agent_id'],
            transaction
        }),

        Agent.findAll({
            where: {
                tenant_id: tenantId,
                agent_id: { [Op.in]: agentIds },
                is_active: true
            },
            attributes: ['agent_id'],
            transaction
        })
    ]);

    const membershipSet = new Set(
        memberships.map(row =>
            `${Number(row.team_id)}:${Number(row.agent_id)}`
        )
    );

    const activeAgentIds = new Set(
        activeAgents.map(row =>
            Number(row.agent_id)
        )
    );

    const invalidAssignments = accounts.filter(account =>
        !membershipSet.has(
            `${Number(account.team_id)}:${Number(account.assigned_agent_id)}`
        ) ||
        !activeAgentIds.has(Number(account.assigned_agent_id))
    );

    if (invalidAssignments.length) {
        return {
            error: 'Every assigned agent must be active and belong to the account’s responsible team.',
            accounts: invalidAssignments
        };
    }

    return { accounts };
};

// CREATE CAMPAIGN

const createCampaign = async (req, res) => {
    let transaction;

    try {
        transaction = await sequelize.transaction();

        const tenantId = getTenantId(req);
        const tenantConfiguration = await TenantConfiguration.findOne({ where: { tenant_id: tenantId }, transaction });
        const campaignPolicies = await PlatformSetting.findAll({ where:{setting_key:['default_campaign_priority','default_campaign_duration_days']}, transaction });
        const campaignDefaults = Object.fromEntries(campaignPolicies.map(row=>[row.setting_key,row.setting_value]));
        const campaignSettings = { default_priority:campaignDefaults.default_campaign_priority || 'MEDIUM', default_duration_days:Number(campaignDefaults.default_campaign_duration_days || 30), ...(tenantConfiguration?.settings?.campaign || {}) };
        const {
            campaign_name,
            description,
            status,
            priority,
            start_date,
            end_date,
            collection_rate_goal,
            team_ids = [],
            portfolio_ids = []
        } = req.body;

        if (
            typeof campaign_name !== 'string' ||
            !campaign_name.trim()
        ) {
            await transaction.rollback();
            return sendError(res, 400, 'Campaign name is required');
        }

        if (status !== undefined && !validStatuses.includes(status)) {
            await transaction.rollback();
            return sendError(res, 400, 'Invalid campaign status');
        }

        if (status === 'ACTIVE') {
            await transaction.rollback();
            return sendError(
                res,
                400,
                'New campaigns must be created as DRAFT. Assign accounts before activating.'
            );
        }

        if (
            priority !== undefined &&
            !validPriorities.includes(priority)
        ) {
            await transaction.rollback();
            return sendError(
                res,
                400,
                'Priority must be LOW, MEDIUM, or HIGH'
            );
        }

        const effectiveStartDate = start_date || new Date();
        let effectiveEndDate = end_date;
        if (!effectiveEndDate) { effectiveEndDate = new Date(effectiveStartDate); effectiveEndDate.setDate(effectiveEndDate.getDate() + Number(campaignSettings.default_duration_days || 30)); }

        if (campaignSettings.require_recovery_goal && Number(collection_rate_goal || 0) <= 0) { await transaction.rollback(); return sendError(res, 400, 'A recovery goal is required by your tenant campaign settings.'); }

        const dateError = validateDates(effectiveStartDate, effectiveEndDate);
        const goalError = validateGoals(req.body);

        if (dateError || goalError) {
            await transaction.rollback();
            return sendError(
                res,
                400,
                dateError || goalError
            );
        }

        const normalizedTeams = normalizeIds(
            team_ids,
            'team_ids'
        );

        const normalizedPortfolios = normalizeIds(
            portfolio_ids,
            'portfolio_ids'
        );

        if (
            normalizedTeams.error ||
            normalizedPortfolios.error
        ) {
            await transaction.rollback();
            return sendError(
                res,
                400,
                normalizedTeams.error || normalizedPortfolios.error
            );
        }

        const campaign = await Campaign.create({
            tenant_id: tenantId,
            campaign_name: campaign_name.trim(),
            description: description || null,
            status: status || 'DRAFT',
            priority: priority || campaignSettings.default_priority || 'MEDIUM',
            start_date: effectiveStartDate,
            end_date: effectiveEndDate,
            recovery_goal: 0,
            contact_goal: 0,
            promise_to_pay_goal: 0,
            collection_rate_goal: collection_rate_goal ?? 0
        }, { transaction });

        let error = await replaceCampaignTeams(
            campaign,
            normalizedTeams.ids,
            tenantId,
            transaction
        );

        if (!error) {
            error = await replaceCampaignPortfolios(
                campaign,
                normalizedPortfolios.ids,
                normalizedTeams.ids,
                tenantId,
                transaction
            );
        }

        if (error) {
            await transaction.rollback();
            return sendError(res, 400, error);
        }

        await transaction.commit();

        const result = await Campaign.findOne({
            where: {
                campaign_id: campaign.campaign_id,
                tenant_id: tenantId
            },
            include: campaignIncludes
        });

        return res.status(201).json({
            success: true,
            message: 'Campaign created successfully',
            data: await getCampaignPerformance(result)
        });

    } catch (error) {
        if (transaction && !transaction.finished) {
            await transaction.rollback();
        }

        console.error('Create campaign error:', error);

        return sendError(
            res,
            500,
            'Failed to create campaign',
            { error: error.message }
        );
    }
};

// GET ALL CAMPAIGNS

const getCampaigns = async (req, res) => {
    try {
        const tenantId = getTenantId(req);
        const campaigns = await Campaign.findAll({
            where: { tenant_id: tenantId },
            include: campaignIncludes,
            order: [['created_at', 'DESC']]
        });

        return res.status(200).json({
            success: true,
            data: await Promise.all(
                campaigns.map(getCampaignPerformance)
            )
        });

    } catch (error) {
        console.error('Get campaigns error:', error);

        return sendError(
            res,
            500,
            'Failed to fetch campaigns',
            { error: error.message }
        );
    }
};

// GET ONE CAMPAIGN

const getCampaignById = async (req, res) => {
    try {
        const tenantId = getTenantId(req);
        const campaign = await Campaign.findOne({
            where: {
                campaign_id: Number(req.params.id),
                tenant_id: tenantId
            },
            include: campaignIncludes
        });

        if (!campaign) {
            return sendError(res, 404, 'Campaign not found');
        }

        return res.status(200).json({
            success: true,
            data: await getCampaignPerformance(campaign)
        });

    } catch (error) {
        console.error('Get campaign error:', error);

        return sendError(
            res,
            500,
            'Failed to fetch campaign',
            { error: error.message }
        );
    }
};

// GET CAMPAIGN ACCOUNTS

const getCampaignAccounts = async (req, res) => {
    try {
        const tenantId = getTenantId(req);
        const campaignId = Number(req.params.id);

        const campaign = await getCampaignByTenant(
            campaignId,
            tenantId
        );

        if (!campaign) {
            return sendError(res, 404, 'Campaign not found');
        }

        const accountIds = await getCampaignAccountIds(
            campaignId,
            tenantId
        );

        const accounts = accountIds.length
            ? await Account.findAll({
                where: {
                    tenant_id: tenantId,
                    account_id: { [Op.in]: accountIds }
                },
                order: [['account_id', 'DESC']]
            })
            : [];

        return res.status(200).json({
            success: true,
            data: {
                campaign_id: campaignId,
                campaign_name: campaign.campaign_name,
                total_accounts: accounts.length,
                accounts
            }
        });

    } catch (error) {
        console.error('Get campaign accounts error:', error);

        return sendError(
            res,
            500,
            'Failed to fetch campaign accounts',
            { error: error.message }
        );
    }
};


const getActiveCampaignAccountIds = async (req, res) => {
    try {
        const tenantId = getTenantId(req);
        const activeCampaigns = await Campaign.findAll({
            where: {
                tenant_id: tenantId,
                status: 'ACTIVE'
            },
            attributes: [
                'campaign_id',
                'campaign_name'
            ]
        });

        const activeCampaignIds = activeCampaigns.map(
            campaign => Number(campaign.campaign_id)
        );

        if (!activeCampaignIds.length) {
            return res.status(200).json({
                success: true,
                data: {
                    accounts: []
                }
            });
        }

        const assignments = await CampaignAccount.findAll({
            where: {
                tenant_id: tenantId,
                campaign_id: {
                    [Op.in]: activeCampaignIds
                }
            },
            attributes: [
                'account_id',
                'campaign_id'
            ]
        });

        const campaignNames = new Map(
            activeCampaigns.map(campaign => [
                Number(campaign.campaign_id),
                campaign.campaign_name
            ])
        );

        const accounts = assignments.map(assignment => ({
            account_id: Number(assignment.account_id),
            campaign_id: Number(assignment.campaign_id),
            campaign_name: campaignNames.get(
                Number(assignment.campaign_id)
            )
        }));

        return res.status(200).json({
            success: true,
            data: {
                accounts
            }
        });

    } catch (error) {
        console.error(
            'Get active campaign accounts error:',
            error
        );

        return sendError(
            res,
            500,
            'Failed to fetch active campaign accounts',
            { error: error.message }
        );
    }
};

// UPDATE CAMPAIGN

const updateCampaign = async (req, res) => {
    let transaction;

    try {
        transaction = await sequelize.transaction();

        const tenantId = getTenantId(req);
        const campaignId = Number(req.params.id);

        const campaign = await getCampaignByTenant(
            campaignId,
            tenantId,
            transaction
        );

        if (!campaign) {
            await transaction.rollback();
            return sendError(res, 404, 'Campaign not found');
        }

        const {
            campaign_name,
            description,
            status,
            priority,
            start_date,
            end_date,
            collection_rate_goal,
            team_ids,
            portfolio_ids
        } = req.body;

        if (
            campaign_name !== undefined &&
            (
                typeof campaign_name !== 'string' ||
                !campaign_name.trim()
            )
        ) {
            await transaction.rollback();
            return sendError(
                res,
                400,
                'Campaign name cannot be empty'
            );
        }

        if (status !== undefined && !validStatuses.includes(status)) {
            await transaction.rollback();
            return sendError(res, 400, 'Invalid campaign status');
        }

        if (
            priority !== undefined &&
            !validPriorities.includes(priority)
        ) {
            await transaction.rollback();
            return sendError(
                res,
                400,
                'Priority must be LOW, MEDIUM, or HIGH'
            );
        }

        const dateError = validateDates(
            start_date !== undefined
                ? start_date
                : campaign.start_date,
            end_date !== undefined
                ? end_date
                : campaign.end_date
        );

        const goalError = validateGoals(req.body);

        if (dateError || goalError) {
            await transaction.rollback();
            return sendError(
                res,
                400,
                dateError || goalError
            );
        }

        if (campaign_name !== undefined) {
            campaign.campaign_name = campaign_name.trim();
        }

        if (description !== undefined) {
            campaign.description = description || null;
        }

        if (priority !== undefined) {
            campaign.priority = priority;
        }

        if (start_date !== undefined) {
            campaign.start_date = start_date || null;
        }

        if (end_date !== undefined) {
            campaign.end_date = end_date || null;
        }

        if (collection_rate_goal !== undefined) {
            campaign.collection_rate_goal = collection_rate_goal;
        }

        if (team_ids !== undefined) {
            const parsed = normalizeIds(team_ids, 'team_ids');

            if (parsed.error) {
                await transaction.rollback();
                return sendError(res, 400, parsed.error);
            }

            const error = await replaceCampaignTeams(
                campaign,
                parsed.ids,
                tenantId,
                transaction
            );

            if (error) {
                await transaction.rollback();
                return sendError(res, 400, error);
            }
        }

        const currentTeams = await CampaignTeam.findAll({
            where: {
                campaign_id: campaignId,
                tenant_id: tenantId
            },
            attributes: ['team_id'],
            transaction
        });

        const currentTeamIds = currentTeams.map(row =>
            Number(row.team_id)
        );

        if (portfolio_ids !== undefined) {
            const error = await replaceCampaignPortfolios(
                campaign,
                portfolio_ids,
                currentTeamIds,
                tenantId,
                transaction
            );

            if (error) {
                await transaction.rollback();
                return sendError(res, 400, error);
            }
        }

        const newStatus = status !== undefined
            ? status
            : campaign.status;

        if (newStatus === 'ACTIVE') {
            const validation = await validateCampaignAccounts(
                campaign,
                tenantId,
                transaction
            );

            if (validation.error) {
                await transaction.rollback();

                return sendError(
                    res,
                    400,
                    validation.error,
                    {
                        accounts: (validation.accounts || []).map(account => ({
                            account_id: account.account_id,
                            account_number: account.account_number,
                            portfolio_id: account.portfolio_id,
                            team_id: account.team_id,
                            assigned_agent_id: account.assigned_agent_id
                        }))
                    }
                );
            }

            // Prevent an account from being active in two campaigns.
            const accountIds = await getCampaignAccountIds(
                campaignId,
                tenantId,
                transaction
            );

            const otherAssignments = accountIds.length
                ? await CampaignAccount.findAll({
                    where: {
                        tenant_id: tenantId,
                        account_id: { [Op.in]: accountIds },
                        campaign_id: { [Op.ne]: campaignId }
                    },
                    attributes: ['campaign_id', 'account_id'],
                    transaction
                })
                : [];

            if (otherAssignments.length) {
                const otherCampaignIds = [
                    ...new Set(
                        otherAssignments.map(row =>
                            Number(row.campaign_id)
                        )
                    )
                ];

                const activeCampaigns = await Campaign.findAll({
                    where: {
                        tenant_id: tenantId,
                        campaign_id: { [Op.in]: otherCampaignIds },
                        status: 'ACTIVE'
                    },
                    attributes: ['campaign_id', 'campaign_name'],
                    transaction
                });

                const activeCampaignMap = new Map(
                    activeCampaigns.map(row => [
                        Number(row.campaign_id),
                        row.campaign_name
                    ])
                );

                const conflicts = otherAssignments
                    .filter(row =>
                        activeCampaignMap.has(Number(row.campaign_id))
                    )
                    .map(row => ({
                        account_id: Number(row.account_id),
                        campaign_id: Number(row.campaign_id),
                        campaign_name: activeCampaignMap.get(
                            Number(row.campaign_id)
                        )
                    }));

                if (conflicts.length) {
                    await transaction.rollback();

                    return sendError(
                        res,
                        400,
                        'Some accounts already belong to another active campaign.',
                        { conflicts }
                    );
                }
            }
        }

        if (status !== undefined) {
            campaign.status = status;
        }

        await campaign.save({ transaction });
        await transaction.commit();

        const result = await Campaign.findOne({
            where: {
                campaign_id: campaignId,
                tenant_id: tenantId
            },
            include: campaignIncludes
        });

        return res.status(200).json({
            success: true,
            message: 'Campaign updated successfully',
            data: await getCampaignPerformance(result)
        });

    } catch (error) {
        if (transaction && !transaction.finished) {
            await transaction.rollback();
        }

        console.error('Update campaign error:', error);

        return sendError(
            res,
            500,
            'Failed to update campaign',
            { error: error.message }
        );
    }
};


/* =========================================================
   UPDATE COMPLETE CAMPAIGN CONFIGURATION
   PATCH /campaigns/:id/configuration
========================================================= */

const updateCampaignConfiguration = async (req, res) => {
    let transaction;

    try {
        const tenantId = getTenantId(req);
        const campaignId = Number(req.params.id);

        if (!Number.isInteger(campaignId) || campaignId <= 0) {
            return sendError(res, 400, 'Invalid campaign ID');
        }

        const {
            campaign_name,
            description,
            priority,
            start_date,
            end_date,
            collection_rate_goal,
            team_ids,
            portfolio_ids,
            account_ids
        } = req.body;

        // Validate complete configuration.
        if (
            typeof campaign_name !== 'string' ||
            !campaign_name.trim()
        ) {
            return sendError(res, 400, 'Campaign name is required');
        }

        if (!validPriorities.includes(priority)) {
            return sendError(res, 400, 'Invalid campaign priority');
        }

        const effectiveStartDate = start_date || new Date();
        let effectiveEndDate = end_date;
        if (!effectiveEndDate) { effectiveEndDate = new Date(effectiveStartDate); effectiveEndDate.setDate(effectiveEndDate.getDate() + Number(campaignSettings.default_duration_days || 30)); }

        if (campaignSettings.require_recovery_goal && Number(collection_rate_goal || 0) <= 0) { await transaction.rollback(); return sendError(res, 400, 'A recovery goal is required by your tenant campaign settings.'); }

        const dateError = validateDates(effectiveStartDate, effectiveEndDate);
        const goalError = validateGoals(req.body);

        if (dateError || goalError) {
            return sendError(res, 400, dateError || goalError);
        }

        const parsedTeams = normalizeIds(team_ids, 'team_ids');
        const parsedPortfolios = normalizeIds(
            portfolio_ids,
            'portfolio_ids'
        );
        const parsedAccounts = normalizeIds(
            account_ids,
            'account_ids'
        );

        const inputError =
            parsedTeams.error ||
            parsedPortfolios.error ||
            parsedAccounts.error;

        if (inputError) {
            return sendError(res, 400, inputError);
        }

        const teamIds = parsedTeams.ids;
        const portfolioIds = parsedPortfolios.ids;
        const accountIds = parsedAccounts.ids;

        if (!teamIds.length) {
            return sendError(
                res,
                400,
                'Select at least one campaign team'
            );
        }

        if (!portfolioIds.length) {
            return sendError(
                res,
                400,
                'Select at least one portfolio'
            );
        }

        if (!accountIds.length) {
            return sendError(
                res,
                400,
                'Select at least one account'
            );
        }

        transaction = await sequelize.transaction();

        const campaign = await Campaign.findOne({
            where: {
                campaign_id: campaignId,
                tenant_id: tenantId
            },
            transaction,
            lock: transaction.LOCK.UPDATE
        });

        if (!campaign) {
            await transaction.rollback();
            return sendError(res, 404, 'Campaign not found');
        }

        // Status changes remain managed by the existing endpoint.
        const isActive = campaign.status === 'ACTIVE';
        const isTerminal = ['COMPLETED', 'CANCELLED'].includes(
            campaign.status
        );

        const previousAccountIds = await getCampaignAccountIds(
            campaignId,
            tenantId,
            transaction
        );

        const previousSet = new Set(previousAccountIds);
        const selectedSet = new Set(accountIds);

        const addedIds = accountIds.filter(
            id => !previousSet.has(id)
        );

        const removedIds = previousAccountIds.filter(
            id => !selectedSet.has(id)
        );

        if (isTerminal && (addedIds.length || removedIds.length)) {
            await transaction.rollback();

            return sendError(
                res,
                400,
                'Cannot change accounts in a completed or cancelled campaign'
            );
        }

        // Validate teams.
        const teamError = await validateTenantTeams(
            teamIds,
            tenantId,
            transaction
        );

        if (teamError) {
            await transaction.rollback();
            return sendError(res, 400, teamError);
        }

        // Validate portfolios.
        const validPortfolios = await Portfolio.findAll({
            where: {
                tenant_id: tenantId,
                portfolio_id: { [Op.in]: portfolioIds }
            },
            attributes: ['portfolio_id'],
            transaction
        });

        if (validPortfolios.length !== portfolioIds.length) {
            await transaction.rollback();

            return sendError(
                res,
                400,
                'One or more portfolios are invalid'
            );
        }

        // Lock selected and previously assigned accounts.
        // Transfer operations must use the same account locks.
        const affectedIds = [
            ...new Set([...accountIds, ...previousAccountIds])
        ].sort((a, b) => a - b);

        const affectedAccounts = await Account.findAll({
            where: {
                tenant_id: tenantId,
                account_id: { [Op.in]: affectedIds }
            },
            attributes: [
                'account_id',
                'account_number',
                'portfolio_id',
                'team_id',
                'assigned_agent_id',
                'campaign_id'
            ],
            order: [['account_id', 'ASC']],
            transaction,
            lock: transaction.LOCK.UPDATE
        });

        const accountMap = new Map(
            affectedAccounts.map(account => [
                Number(account.account_id),
                account
            ])
        );

        const accounts = accountIds
            .map(id => accountMap.get(id))
            .filter(Boolean);

        if (accounts.length !== accountIds.length) {
            await transaction.rollback();

            return sendError(
                res,
                400,
                'Some selected accounts were not found in this tenant'
            );
        }

        // Every selected account must belong to a selected portfolio.
        const portfolioSet = new Set(portfolioIds);

        const invalidPortfolios = accounts.filter(
            account =>
                !portfolioSet.has(Number(account.portfolio_id))
        );

        if (invalidPortfolios.length) {
            await transaction.rollback();

            return sendError(
                res,
                400,
                'Some accounts do not belong to the selected portfolios',
                {
                    accounts: invalidPortfolios
                }
            );
        }

        // DRAFT campaigns may contain unassigned accounts.
        // Assigned accounts must have a selected responsible team.
        const teamSet = new Set(teamIds);

        const invalidTeams = accounts.filter(
            account =>
                account.team_id &&
                !teamSet.has(Number(account.team_id))
        );

        if (invalidTeams.length) {
            await transaction.rollback();

            return sendError(
                res,
                400,
                'Some accounts belong to teams not selected for this campaign',
                {
                    accounts: invalidTeams
                }
            );
        }

        // Validate exact portfolio/team pairs.
        const assignedAccounts = accounts.filter(
            account => account.team_id
        );

        if (assignedAccounts.length) {
            const pairs = await PortfolioTeam.findAll({
                where: {
                    tenant_id: tenantId,
                    portfolio_id: { [Op.in]: portfolioIds },
                    team_id: { [Op.in]: teamIds }
                },
                attributes: ['portfolio_id', 'team_id'],
                transaction
            });

            const validPairs = new Set(
                pairs.map(row =>
                    `${Number(row.portfolio_id)}:${Number(row.team_id)}`
                )
            );

            const incompatible = assignedAccounts.filter(
                account =>
                    !validPairs.has(
                        `${Number(account.portfolio_id)}:${Number(account.team_id)}`
                    )
            );

            if (incompatible.length) {
                await transaction.rollback();

                return sendError(
                    res,
                    400,
                    'Some selected accounts belong to teams that are not eligible for their portfolios',
                    {
                        accounts: incompatible
                    }
                );
            }
        }

        // Prevent duplicate ACTIVE campaign ownership.
        // For an ACTIVE campaign, validate every selected account,
        // including accounts that were already assigned.
        if (isActive) {
            const otherAssignments = await CampaignAccount.findAll({
                where: {
                    tenant_id: tenantId,
                    account_id: { [Op.in]: accountIds },
                    campaign_id: { [Op.ne]: campaignId }
                },
                attributes: ['account_id', 'campaign_id'],
                transaction
            });

            if (otherAssignments.length) {
                const otherCampaignIds = [
                    ...new Set(
                        otherAssignments.map(row =>
                            Number(row.campaign_id)
                        )
                    )
                ];

                const activeCampaigns = await Campaign.findAll({
                    where: {
                        tenant_id: tenantId,
                        campaign_id: {
                            [Op.in]: otherCampaignIds
                        },
                        status: 'ACTIVE'
                    },
                    attributes: ['campaign_id', 'campaign_name'],
                    transaction
                });

                const activeMap = new Map(
                    activeCampaigns.map(row => [
                        Number(row.campaign_id),
                        row.campaign_name
                    ])
                );

                const conflicts = otherAssignments
                    .filter(row =>
                        activeMap.has(Number(row.campaign_id))
                    )
                    .map(row => ({
                        account_id: Number(row.account_id),
                        campaign_id: Number(row.campaign_id),
                        campaign_name: activeMap.get(
                            Number(row.campaign_id)
                        )
                    }));

                if (conflicts.length) {
                    await transaction.rollback();

                    return sendError(
                        res,
                        409,
                        'Some accounts already belong to another active campaign',
                        { conflicts }
                    );
                }
            }
        }

        // Save basic campaign details.
        campaign.campaign_name = campaign_name.trim();
        campaign.description = description || null;
        campaign.priority = priority;
        campaign.start_date = start_date || null;
        campaign.end_date = end_date || null;
        campaign.collection_rate_goal =
            Number(collection_rate_goal ?? 0);

        await campaign.save({ transaction });

        // Replace teams and portfolios together.
        // Final account selection has already been validated,
        // so we do not call replaceCampaignTeams here because
        // that helper validates the OLD account selection.
        await CampaignTeam.destroy({
            where: {
                tenant_id: tenantId,
                campaign_id: campaignId
            },
            transaction
        });

        await CampaignTeam.bulkCreate(
            teamIds.map(teamId => ({
                tenant_id: tenantId,
                campaign_id: campaignId,
                team_id: teamId
            })),
            { transaction }
        );

        await CampaignPortfolio.destroy({
            where: {
                tenant_id: tenantId,
                campaign_id: campaignId
            },
            transaction
        });

        await CampaignPortfolio.bulkCreate(
            portfolioIds.map(portfolioId => ({
                tenant_id: tenantId,
                campaign_id: campaignId,
                portfolio_id: portfolioId
            })),
            { transaction }
        );

        // Replace campaign account membership.
        if (removedIds.length) {
            await CampaignAccount.destroy({
                where: {
                    tenant_id: tenantId,
                    campaign_id: campaignId,
                    account_id: { [Op.in]: removedIds }
                },
                transaction
            });
        }

        if (addedIds.length) {
            await CampaignAccount.bulkCreate(
                addedIds.map(accountId => ({
                    tenant_id: tenantId,
                    campaign_id: campaignId,
                    account_id: accountId
                })),
                { transaction }
            );
        }

        // Synchronize the current campaign reference for ACTIVE
        // campaigns. Do not overwrite references to another
        // campaign when editing a DRAFT or PAUSED campaign.
        if (isActive) {
            await Account.update(
                { campaign_id: campaignId },
                {
                    where: {
                        tenant_id: tenantId,
                        account_id: { [Op.in]: accountIds }
                    },
                    transaction
                }
            );
        }

        if (removedIds.length) {
            await Account.update(
                { campaign_id: null },
                {
                    where: {
                        tenant_id: tenantId,
                        account_id: { [Op.in]: removedIds },
                        campaign_id: campaignId
                    },
                    transaction
                }
            );
        }

        // Reuse existing activation validation.
        if (isActive) {
            const validation = await validateCampaignAccounts(
                campaign,
                tenantId,
                transaction
            );

            if (validation.error) {
                await transaction.rollback();

                return sendError(
                    res,
                    400,
                    validation.error,
                    {
                        accounts: validation.accounts || []
                    }
                );
            }
        }

        // Recalculate goals using the final account membership.
        const goals = await recalculateCampaignGoals(
            campaignId,
            tenantId,
            transaction
        );

        await transaction.commit();
        transaction = null;

        const updatedCampaign = await Campaign.findOne({
            where: {
                campaign_id: campaignId,
                tenant_id: tenantId
            },
            include: campaignIncludes
        });

        return res.status(200).json({
            success: true,
            message: 'Campaign configuration updated successfully',
            data: {
                campaign: await getCampaignPerformance(
                    updatedCampaign
                ),
                accounts_added: addedIds.length,
                accounts_removed: removedIds.length,
                total_accounts: accountIds.length,
                goals
            }
        });

    } catch (error) {
        if (transaction && !transaction.finished) {
            await transaction.rollback();
        }

        console.error(
            'Update campaign configuration error:',
            error
        );

        return sendError(
            res,
            500,
            'Failed to update campaign configuration',
            { error: error.message }
        );
    }
};

// DELETE CAMPAIGN

const deleteCampaign = async (req, res) => {
    let transaction;

    try {
        transaction = await sequelize.transaction();

        const tenantId = getTenantId(req);
        const campaignId = Number(req.params.id);

        const campaign = await getCampaignByTenant(
            campaignId,
            tenantId,
            transaction
        );

        if (!campaign) {
            await transaction.rollback();
            return sendError(res, 404, 'Campaign not found');
        }

        if (
            campaign.status === 'ACTIVE' ||
            campaign.status === 'SCHEDULED'
        ) {
            await transaction.rollback();

            return sendError(
                res,
                400,
                'An active or scheduled campaign cannot be deleted. Change its status first.'
            );
        }

        await CampaignAccount.destroy({
            where: {
                campaign_id: campaignId,
                tenant_id: tenantId
            },
            transaction
        });

        await CampaignAgent.destroy({
            where: {
                campaign_id: campaignId,
                tenant_id: tenantId
            },
            transaction
        });

        await CampaignTeam.destroy({
            where: {
                campaign_id: campaignId,
                tenant_id: tenantId
            },
            transaction
        });

        await CampaignPortfolio.destroy({
            where: {
                campaign_id: campaignId,
                tenant_id: tenantId
            },
            transaction
        });

        await campaign.destroy({ transaction });

        await transaction.commit();

        return res.status(200).json({
            success: true,
            message: 'Campaign deleted successfully'
        });

    } catch (error) {
        if (transaction && !transaction.finished) {
            await transaction.rollback();
        }

        console.error('Delete campaign error:', error);

        return sendError(
            res,
            500,
            'Failed to delete campaign',
            { error: error.message }
        );
    }
};

// ASSIGN ACCOUNTS TO CAMPAIGN

const assignAccountsToCampaign = async (req, res) => {
    let transaction;

    try {
        transaction = await sequelize.transaction();

        const tenantId = getTenantId(req);
        const campaignId = Number(req.params.id);
        const { account_ids } = req.body;

        const campaign = await getCampaignByTenant(
            campaignId,
            tenantId,
            transaction
        );

        if (!campaign) {
            await transaction.rollback();
            return sendError(res, 404, 'Campaign not found');
        }

        if (
            ['COMPLETED', 'CANCELLED'].includes(campaign.status)
        ) {
            await transaction.rollback();

            return sendError(
                res,
                400,
                'Accounts cannot be assigned to a completed or cancelled campaign'
            );
        }

        const parsed = normalizeIds(account_ids, 'account_ids');

        if (parsed.error) {
            await transaction.rollback();
            return sendError(res, 400, parsed.error);
        }

        if (!parsed.ids.length) {
            await transaction.rollback();
            return sendError(
                res,
                400,
                'Select at least one account'
            );
        }

        const accounts = await Account.findAll({
            where: {
                tenant_id: tenantId,
                account_id: { [Op.in]: parsed.ids }
            },
            attributes: [
                'account_id',
                'account_number',
                'portfolio_id',
                'team_id',
                'assigned_agent_id'
            ],
            transaction
        });

        if (accounts.length !== parsed.ids.length) {
            await transaction.rollback();

            return sendError(
                res,
                400,
                'One or more selected accounts do not exist or belong to another tenant'
            );
        }

        const campaignTeams = await CampaignTeam.findAll({
            where: {
                campaign_id: campaignId,
                tenant_id: tenantId
            },
            attributes: ['team_id'],
            transaction
        });

        const teamIds = campaignTeams.map(row =>
            Number(row.team_id)
        );

        const campaignPortfolios = await CampaignPortfolio.findAll({
            where: {
                campaign_id: campaignId,
                tenant_id: tenantId
            },
            attributes: ['portfolio_id'],
            transaction
        });

        const portfolioIds = campaignPortfolios.map(row =>
            Number(row.portfolio_id)
        );

        if (!portfolioIds.length) {
            await transaction.rollback();

            return sendError(
                res,
                400,
                'Select at least one portfolio before assigning accounts'
            );
        }

        const invalidPortfolioAccounts = accounts.filter(account =>
            !portfolioIds.includes(Number(account.portfolio_id))
        );

        if (invalidPortfolioAccounts.length) {
            await transaction.rollback();

            return sendError(
                res,
                400,
                'Some selected accounts are outside the portfolios assigned to this campaign',
                {
                    accounts: invalidPortfolioAccounts.map(account => ({
                        account_id: account.account_id,
                        account_number: account.account_number,
                        portfolio_id: account.portfolio_id
                    }))
                }
            );
        }

        // Accounts without a responsible team are allowed in DRAFT.
        const invalidTeamAccounts = accounts.filter(account =>
            account.team_id &&
            !teamIds.includes(Number(account.team_id))
        );

        if (invalidTeamAccounts.length) {
            await transaction.rollback();

            return sendError(
                res,
                400,
                'Some selected accounts belong to teams that are not assigned to this campaign',
                {
                    accounts: invalidTeamAccounts.map(account => ({
                        account_id: account.account_id,
                        account_number: account.account_number,
                        team_id: account.team_id
                    }))
                }
            );
        }

        // Check portfolio-team eligibility only for allocated accounts.
        const assignedTeamAccounts = accounts.filter(account =>
            account.team_id
        );

        if (assignedTeamAccounts.length) {
            const portfolioIdsToCheck = [
                ...new Set(
                    assignedTeamAccounts.map(account =>
                        Number(account.portfolio_id)
                    )
                )
            ];

            const responsibleTeamIds = [
                ...new Set(
                    assignedTeamAccounts.map(account =>
                        Number(account.team_id)
                    )
                )
            ];

            const portfolioTeamRows = await PortfolioTeam.findAll({
                where: {
                    tenant_id: tenantId,
                    portfolio_id: {
                        [Op.in]: portfolioIdsToCheck
                    },
                    team_id: {
                        [Op.in]: responsibleTeamIds
                    }
                },
                attributes: ['portfolio_id', 'team_id'],
                transaction
            });

            const validPairs = new Set(
                portfolioTeamRows.map(row =>
                    `${Number(row.portfolio_id)}:${Number(row.team_id)}`
                )
            );

            const incompatible = assignedTeamAccounts.filter(account =>
                !validPairs.has(
                    `${Number(account.portfolio_id)}:${Number(account.team_id)}`
                )
            );

            if (incompatible.length) {
                await transaction.rollback();

                return sendError(
                    res,
                    400,
                    'Some selected accounts belong to teams that are not eligible for their portfolios',
                    {
                        accounts: incompatible.map(account => ({
                            account_id: account.account_id,
                            account_number: account.account_number,
                            portfolio_id: account.portfolio_id,
                            team_id: account.team_id
                        }))
                    }
                );
            }
        }

        // Remove accounts that are no longer selected.
        await CampaignAccount.destroy({
            where: {
                campaign_id: campaignId,
                tenant_id: tenantId,
                account_id: { [Op.notIn]: parsed.ids }
            },
            transaction
        });

        const existing = await CampaignAccount.findAll({
            where: {
                campaign_id: campaignId,
                tenant_id: tenantId,
                account_id: { [Op.in]: parsed.ids }
            },
            attributes: ['account_id'],
            transaction
        });

        const existingIds = new Set(
            existing.map(row => Number(row.account_id))
        );

        const newAccounts = parsed.ids.filter(id =>
            !existingIds.has(id)
        );

        // An account cannot be in another ACTIVE campaign.
        if (campaign.status === 'ACTIVE' && newAccounts.length) {
            const otherAssignments = await CampaignAccount.findAll({
                where: {
                    tenant_id: tenantId,
                    account_id: { [Op.in]: newAccounts },
                    campaign_id: { [Op.ne]: campaignId }
                },
                attributes: ['campaign_id', 'account_id'],
                transaction
            });

            if (otherAssignments.length) {
                const otherCampaignIds = [
                    ...new Set(
                        otherAssignments.map(row =>
                            Number(row.campaign_id)
                        )
                    )
                ];

                const activeCampaigns = await Campaign.findAll({
                    where: {
                        tenant_id: tenantId,
                        campaign_id: {
                            [Op.in]: otherCampaignIds
                        },
                        status: 'ACTIVE'
                    },
                    attributes: ['campaign_id', 'campaign_name'],
                    transaction
                });

                const activeCampaignMap = new Map(
                    activeCampaigns.map(row => [
                        Number(row.campaign_id),
                        row.campaign_name
                    ])
                );

                const conflicts = otherAssignments
                    .filter(row =>
                        activeCampaignMap.has(Number(row.campaign_id))
                    )
                    .map(row => ({
                        account_id: Number(row.account_id),
                        campaign_id: Number(row.campaign_id),
                        campaign_name: activeCampaignMap.get(
                            Number(row.campaign_id)
                        )
                    }));

                if (conflicts.length) {
                    await transaction.rollback();

                    return sendError(
                        res,
                        400,
                        'Some selected accounts already belong to another active campaign.',
                        { conflicts }
                    );
                }
            }
        }

        if (newAccounts.length) {
            await CampaignAccount.bulkCreate(
                newAccounts.map(accountId => ({
                    tenant_id: tenantId,
                    campaign_id: campaignId,
                    account_id: accountId
                })),
                { transaction }
            );
        }

        // Revalidate all accounts when adding to an ACTIVE campaign.
        if (campaign.status === 'ACTIVE') {
            const validation = await validateCampaignAccounts(
                campaign,
                tenantId,
                transaction
            );

            if (validation.error) {
                await transaction.rollback();

                return sendError(
                    res,
                    400,
                    validation.error,
                    {
                        accounts: (validation.accounts || []).map(account => ({
                            account_id: account.account_id,
                            account_number: account.account_number,
                            portfolio_id: account.portfolio_id,
                            team_id: account.team_id,
                            assigned_agent_id: account.assigned_agent_id
                        }))
                    }
                );
            }
        }

        const goals = await recalculateCampaignGoals(
            campaignId,
            tenantId,
            transaction
        );

        await transaction.commit();

        return res.status(200).json({
            success: true,
            message: 'Accounts assigned to campaign successfully',
            data: {
                campaign_id: campaignId,
                newly_assigned: newAccounts.length,
                already_assigned: existingIds.size,
                goals
            }
        });

    } catch (error) {
        if (transaction && !transaction.finished) {
            await transaction.rollback();
        }

        console.error('Assign campaign accounts error:', error);

        return sendError(
            res,
            500,
            'Failed to assign accounts to campaign',
            { error: error.message }
        );
    }
};


const transferCampaignAccount = async (req, res) => {
    let transaction;

    try {
        const tenantId = getTenantId(req);
        const destinationCampaignId = Number(req.params.id);
        const accountId = Number(req.body.account_id);
        const reason = String(req.body.reason || '').trim();

        const allowedRoles = ['TENANT_ADMIN', 'MANAGER'];

        if (!allowedRoles.includes(req.user?.role)) {
            return sendError(res, 403, 'You are not allowed to transfer accounts');
        }

        if (
            !Number.isInteger(destinationCampaignId) ||
            destinationCampaignId <= 0 ||
            !Number.isInteger(accountId) ||
            accountId <= 0
        ) {
            return sendError(res, 400, 'Valid campaign and account IDs are required');
        }

        if (!reason) {
            return sendError(res, 400, 'A transfer reason is required');
        }

        transaction = await sequelize.transaction();

        // Lock the account. Payment and interaction creation
        // must acquire this same lock.
        const account = await Account.findOne({
            where: {
                account_id: accountId,
                tenant_id: tenantId
            },
            transaction,
            lock: transaction.LOCK.UPDATE
        });

        if (!account) {
            await transaction.rollback();
            return sendError(res, 404, 'Account not found');
        }

        const destination = await getCampaignByTenant(
            destinationCampaignId,
            tenantId,
            transaction
        );

        if (!destination || destination.status !== 'ACTIVE') {
            await transaction.rollback();

            return sendError(
                res,
                400,
                'Destination campaign must exist and be ACTIVE'
            );
        }

        // Identify the account's current ACTIVE campaign.
        const memberships = await CampaignAccount.findAll({
            where: {
                tenant_id: tenantId,
                account_id: accountId
            },
            include: [{
                model: Campaign,
                as: 'campaign',
                where: {
                    tenant_id: tenantId,
                    status: 'ACTIVE'
                },
                required: true,
                attributes: ['campaign_id', 'campaign_name']
            }],
            transaction
        });

        if (memberships.length !== 1) {
            await transaction.rollback();

            return sendError(
                res,
                409,
                'Account must belong to exactly one ACTIVE campaign before transfer'
            );
        }

        const sourceCampaignId = Number(memberships[0].campaign_id);

        if (sourceCampaignId === destinationCampaignId) {
            await transaction.rollback();

            return sendError(
                res,
                400,
                'Account already belongs to the destination campaign'
            );
        }

        // Validate the destination portfolio.
        const destinationPortfolio = await CampaignPortfolio.findOne({
            where: {
                tenant_id: tenantId,
                campaign_id: destinationCampaignId,
                portfolio_id: account.portfolio_id
            },
            transaction
        });

        if (!destinationPortfolio) {
            await transaction.rollback();

            return sendError(
                res,
                400,
                'Account portfolio is not assigned to the destination campaign'
            );
        }

        // Validate the responsible team.
        if (!account.team_id || !account.assigned_agent_id) {
            await transaction.rollback();

            return sendError(
                res,
                400,
                'Account must have a responsible team and assigned agent'
            );
        }

        const destinationTeam = await CampaignTeam.findOne({
            where: {
                tenant_id: tenantId,
                campaign_id: destinationCampaignId,
                team_id: account.team_id
            },
            transaction
        });

        if (!destinationTeam) {
            await transaction.rollback();

            return sendError(
                res,
                400,
                'Account responsible team is not assigned to the destination campaign'
            );
        }

        const portfolioTeam = await PortfolioTeam.findOne({
            where: {
                tenant_id: tenantId,
                portfolio_id: account.portfolio_id,
                team_id: account.team_id
            },
            transaction
        });

        if (!portfolioTeam) {
            await transaction.rollback();

            return sendError(
                res,
                400,
                'Responsible team is not eligible for the account portfolio'
            );
        }

        // Confirm the assigned agent belongs to the responsible team.
        const teamMembership = await TeamMember.findOne({
            where: {
                team_id: account.team_id,
                agent_id: account.assigned_agent_id
            },
            transaction
        });

        if (!teamMembership) {
            await transaction.rollback();

            return sendError(
                res,
                400,
                'Assigned agent is not a member of the responsible team'
            );
        }

        // Remove the account from the source campaign's workload.
        await CampaignAccount.destroy({
            where: {
                tenant_id: tenantId,
                campaign_id: sourceCampaignId,
                account_id: accountId
            },
            transaction
        });

        // The account may already be in the destination as a
        // historical/draft membership. Avoid duplicate rows.
        const destinationMembership = await CampaignAccount.findOne({
            where: {
                tenant_id: tenantId,
                campaign_id: destinationCampaignId,
                account_id: accountId
            },
            transaction
        });

        if (!destinationMembership) {
            await CampaignAccount.create({
                tenant_id: tenantId,
                campaign_id: destinationCampaignId,
                account_id: accountId
            }, {
                transaction
            });
        }

        // Update the account's current campaign reference.
        await account.update({
            campaign_id: destinationCampaignId
        }, {
            transaction
        });

        // Keep previous payments and interactions unchanged.
        const sourceGoals = await recalculateCampaignGoals(
            sourceCampaignId,
            tenantId,
            transaction
        );

        const destinationGoals = await recalculateCampaignGoals(
            destinationCampaignId,
            tenantId,
            transaction
        );

        // Record who transferred the account and why.
        await AuditLog.create({
            tenant_id: tenantId,
            user_id: req.user.userId,
            action: 'CAMPAIGN_ACCOUNT_TRANSFER',
            entity_type: 'ACCOUNT',
            entity_id: accountId,
            description: JSON.stringify({
                from_campaign_id: sourceCampaignId,
                to_campaign_id: destinationCampaignId,
                reason
            }),
            ip_address: req.ip || null,
            user_agent: req.get('user-agent') || null
        }, {
            transaction
        });

        await transaction.commit();

        return res.status(200).json({
            success: true,
            message: 'Account transferred successfully',
            data: {
                account_id: accountId,
                from_campaign_id: sourceCampaignId,
                to_campaign_id: destinationCampaignId,
                source_goals: sourceGoals,
                destination_goals: destinationGoals
            }
        });

    } catch (error) {
        if (transaction && !transaction.finished) {
            await transaction.rollback();
        }

        console.error('Transfer campaign account error:', error);

        return sendError(
            res,
            500,
            'Failed to transfer campaign account',
            { error: error.message }
        );
    }
};

// GET CAMPAIGN ACTIVITY

const getCampaignActivity = async (req, res) => {
    try {
        const tenantId = getTenantId(req);
        const campaignId = Number(req.params.id);

        const campaign = await getCampaignByTenant(
            campaignId,
            tenantId
        );

        if (!campaign) {
            return sendError(res, 404, 'Campaign not found');
        }

        // Fetch campaign-attributed interactions and payments.
        const [interactions, payments] = await Promise.all([
            Interaction.findAll({
                where: {
                    tenant_id: tenantId,
                    campaign_id: campaignId
                },
                order: [['createdAt', 'DESC']]
            }),

            Payment.findAll({
                where: {
                    tenant_id: tenantId,
                    campaign_id: campaignId
                },
                order: [['payment_date', 'DESC']]
            })
        ]);

        // Collect account and agent IDs for display details.
        const accountIds = [
            ...new Set([
                ...interactions.map(item => Number(item.account_id)),
                ...payments.map(item => Number(item.account_id))
            ].filter(Boolean))
        ];

        const agentIds = [
            ...new Set([
                ...interactions.map(item => Number(item.agent_id)),
                ...payments.map(item => Number(item.agent_id))
            ].filter(Boolean))
        ];

        const [accounts, agents] = await Promise.all([
            accountIds.length
                ? Account.findAll({
                    where: {
                        tenant_id: tenantId,
                        account_id: { [Op.in]: accountIds }
                    },
                    attributes: ['account_id', 'account_number']
                })
                : [],

            agentIds.length
                ? Agent.findAll({
                    where: {
                        tenant_id: tenantId,
                        agent_id: { [Op.in]: agentIds }
                    },
                    attributes: [
                        'agent_id',
                        'first_name',
                        'last_name'
                    ]
                })
                : []
        ]);

        const accountMap = new Map(
            accounts.map(account => [
                Number(account.account_id),
                account.account_number
            ])
        );

        const agentMap = new Map(
            agents.map(agent => [
                Number(agent.agent_id),
                `${agent.first_name} ${agent.last_name}`.trim()
            ])
        );

        // Convert interactions into activity events.
        const interactionEvents = interactions.map(item => ({
            id: `interaction-${item.interaction_id}`,
            type: 'INTERACTION',
            description: `${item.type || 'Interaction'}: ${item.outcome || 'No outcome recorded'}`,
            timestamp: item.createdAt,
            user_name:
                agentMap.get(Number(item.agent_id)) || 'Unknown agent',
            account_id: item.account_id,
            account_number:
                accountMap.get(Number(item.account_id)) || 'Unknown account',
            interaction_type: item.type,
            outcome: item.outcome,
            notes: item.notes,
            promise_amount: Number(item.promise_amount || 0),
            promise_date: item.promise_date,
            next_action_date: item.next_action_date
        }));

        const paymentEvents = payments.map(item => ({
            id: `payment-${item.payment_id}`,
            type: 'PAYMENT',
            description: item.status === 'REVERSED'
                ? `Payment reversed (original amount: KES ${Number(item.amount || 0).toLocaleString('en-KE')})`
                : item.status === 'RECORDED'
                    ? `Payment received: KES ${Number(item.amount || 0).toLocaleString('en-KE')}`
                    : `Payment record (unverified status): KES ${Number(item.amount || 0).toLocaleString('en-KE')}`,
            timestamp: item.payment_date || item.createdAt,
            user_name:
                agentMap.get(Number(item.agent_id)) || 'Unknown agent',
            account_id: item.account_id,
            account_number:
                accountMap.get(Number(item.account_id)) || 'Unknown account',
            payment_id: item.payment_id,
            status: item.status,
            reversed_at: item.reversed_at,
            amount: Number(item.amount || 0),
            valid_collection_amount: item.status === 'RECORDED'
                ? Number(item.amount || 0) : 0,
            reversed_amount: item.status === 'REVERSED'
                ? Number(item.amount || 0) : 0,
            payment_method: item.payment_method,
            transaction_reference: item.transaction_reference,
            notes: item.notes
        }));

        const activity = [
            ...interactionEvents,
            ...paymentEvents
        ].sort((a, b) =>
            new Date(b.timestamp || 0) -
            new Date(a.timestamp || 0)
        );

        return res.status(200).json({
            success: true,
            data: {
                campaign_id: campaignId,
                campaign_name: campaign.campaign_name,
                total_events: activity.length,
                items: activity
            }
        });
    } catch (error) {
        console.error('Get campaign activity error:', error);

        return sendError(
            res,
            500,
            'Failed to fetch campaign activity',
            { error: error.message }
        );
    }
};

// MANUAL AGENT ASSIGNMENT IS DISABLED

const assignAgentsToCampaign = async (req, res) => {
    return sendError(
        res,
        400,
        'Manual agent assignment is disabled. Campaign agents are determined by the selected accounts and their responsible agents.'
    );
};

module.exports = {
    createCampaign,
    getCampaigns,
    getCampaignById,
    getCampaignAccounts,
    getActiveCampaignAccountIds,
    getCampaignActivity,
    updateCampaign,
    updateCampaignConfiguration,
    deleteCampaign,
    assignAccountsToCampaign,
    transferCampaignAccount,
    assignAgentsToCampaign
};