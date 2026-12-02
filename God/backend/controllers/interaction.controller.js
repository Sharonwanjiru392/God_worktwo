
'use strict';

const {
    Interaction,
    Account,
    Agent,
    TeamMember,
    PortfolioTeam,
    CampaignAccount,
    Campaign,
    TenantConfiguration,
    PlatformSetting
} = require('../modules');

// =====================================================
// CREATE INTERACTION
// =====================================================


const createInteraction = async (req, res) => {
    let transaction;

    try {
        const tenantId = req.user?.tenantId;
        const userId = req.user?.userId;
        const role = req.user?.role;

        const {
            account_id,
            agent_id,
            interaction_type,
            outcome,
            notes,
            promise_amount,
            promise_date,
            next_action_date
        } = req.body;

        if (!tenantId) {
            return res.status(400).json({
                success: false,
                message: 'Tenant information is missing'
            });
        }

        const configRow = await TenantConfiguration.findOne({ where: { tenant_id: tenantId } });
const platformCollectionRows = await PlatformSetting.findAll({ where:{setting_key:['ptp_max_days','follow_up_interval_hours','max_contact_attempts']} });
        const platformCollection = Object.fromEntries(platformCollectionRows.map(row=>[row.setting_key,Number(row.setting_value)]));
        const tenantCollection=configRow?.settings?.collection||{};
const collectionSettings={ptp_max_days:Math.min(Number(platformCollection.ptp_max_days||30),Number(tenantCollection.ptp_max_days||platformCollection.ptp_max_days||30)),follow_up_interval_hours:Number(tenantCollection.follow_up_interval_hours||platformCollection.follow_up_interval_hours||24),max_contact_attempts:Math.min(Number(platformCollection.max_contact_attempts||5),Number(tenantCollection.max_contact_attempts||platformCollection.max_contact_attempts||5)),...tenantCollection};
collectionSettings.ptp_max_days=Math.min(Number(platformCollection.ptp_max_days||30),Number(tenantCollection.ptp_max_days||platformCollection.ptp_max_days||30));
collectionSettings.max_contact_attempts=Math.min(Number(platformCollection.max_contact_attempts||5),Number(tenantCollection.max_contact_attempts||platformCollection.max_contact_attempts||5));
        const accountId = Number(account_id);

        if (!Number.isInteger(accountId) || accountId <= 0) {
            return res.status(400).json({
                success: false,
                message: 'A valid account_id is required'
            });
        }

        const validInteractionTypes = [
            'CALL',
            'SMS',
            'WHATSAPP',
            'EMAIL',
            'VISIT'
        ];

        const validOutcomes = [
            'PROMISED_TO_PAY',
            'PAID',
            'NO_ANSWER',
            'REFUSED_TO_PAY',
            'WRONG_NUMBER',
            'CALL_BACK_LATER',
            'DISPUTE',
            'UNREACHABLE',
            'OTHER'
        ];

        if (!validInteractionTypes.includes(interaction_type)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid interaction type'
            });
        }

        if (!validOutcomes.includes(outcome)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid interaction outcome'
            });
        }

        // Validate promise-to-pay details.
        let promiseAmount = null;
        let promiseDate = null;

        if (outcome === 'PROMISED_TO_PAY') {
            promiseAmount = Number(promise_amount);

            if (
                !Number.isFinite(promiseAmount) ||
                promiseAmount <= 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'promise_amount must be greater than 0'
                });
            }

            if (!promise_date) {
                return res.status(400).json({
                    success: false,
                    message: 'promise_date is required for PROMISED_TO_PAY'
                });
            }

            promiseDate = new Date(promise_date);

            if (Number.isNaN(promiseDate.getTime())) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid promise_date'
                });
            }
        }

        if (outcome === 'PROMISED_TO_PAY' && promiseDate) {
            const maxDate = new Date(); maxDate.setDate(maxDate.getDate() + Number(collectionSettings.ptp_max_days || 30));
            if (promiseDate > maxDate) return res.status(400).json({ success:false, message:`Promise date cannot be more than ${Number(collectionSettings.ptp_max_days || 30)} days ahead.` });
        }

        let nextActionDate = null;

        if (next_action_date) {
            nextActionDate = new Date(next_action_date);

            if (Number.isNaN(nextActionDate.getTime())) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid next_action_date'
                });
            }
        }

        if (!next_action_date && ['CALL_BACK_LATER','NO_ANSWER'].includes(outcome)) {
    nextActionDate = new Date(Date.now() + Number(collectionSettings.follow_up_interval_hours || 24) * 60 * 60 * 1000);
}
transaction = await sequelize.transaction();

        // Lock the account while recording the interaction.
        // Transfers must acquire the same lock.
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

            return res.status(404).json({
                success: false,
                message: 'Account not found'
            });
        }

        const attemptCount = await Interaction.count({ where:{ tenant_id:tenantId, account_id:accountId }, transaction });
        const maxAttempts = Number(collectionSettings.max_contact_attempts || 5);
        if (maxAttempts > 0 && attemptCount >= maxAttempts) {
            await transaction.rollback();
            return res.status(409).json({ success:false, message:`Maximum contact attempts (${maxAttempts}) reached for this account.` });
        }
        // Find the current ACTIVE campaign.
        const campaignMemberships = await CampaignAccount.findAll({
            where: {
                tenant_id: tenantId,
                account_id: accountId
            },
            include: [
                {
                    model: Campaign,
                    as: 'campaign',
                    where: {
                        tenant_id: tenantId,
                        status: 'ACTIVE'
                    },
                    required: true,
                    attributes: [
                        'campaign_id',
                        'campaign_name',
                        'status'
                    ]
                }
            ],
            transaction
        });

        if (campaignMemberships.length > 1) {
            await transaction.rollback();

            return res.status(409).json({
                success: false,
                message:
                    'This account belongs to multiple ACTIVE campaigns. Resolve the conflict before recording an interaction.'
            });
        }

        const campaignId = campaignMemberships.length === 1
            ? Number(campaignMemberships[0].campaign_id)
            : null;

        let agent;

        // Agents can only record their own interactions.
        if (role === 'AGENT') {
            agent = await Agent.findOne({
                where: {
                    user_id: userId,
                    tenant_id: tenantId,
                    is_active: true
                },
                transaction
            });

            if (!agent) {
                await transaction.rollback();

                return res.status(403).json({
                    success: false,
                    message: 'No active agent profile found for this user'
                });
            }

            if (
                Number(account.assigned_agent_id) !==
                Number(agent.agent_id)
            ) {
                await transaction.rollback();

                return res.status(403).json({
                    success: false,
                    message: 'You are not the assigned agent for this account'
                });
            }
        } else {
            const selectedAgentId = Number(agent_id);

            if (
                !Number.isInteger(selectedAgentId) ||
                selectedAgentId <= 0
            ) {
                await transaction.rollback();

                return res.status(400).json({
                    success: false,
                    message: 'A valid agent_id is required'
                });
            }

            agent = await Agent.findOne({
                where: {
                    agent_id: selectedAgentId,
                    tenant_id: tenantId,
                    is_active: true
                },
                transaction
            });

            if (!agent) {
                await transaction.rollback();

                return res.status(404).json({
                    success: false,
                    message: 'Agent not found or inactive'
                });
            }
        }

        // Check membership in the responsible team.
        if (!account.team_id) {
            await transaction.rollback();

            return res.status(400).json({
                success: false,
                message: 'Account has no responsible team'
            });
        }

        const membership = await TeamMember.findOne({
            where: {
                agent_id: agent.agent_id,
                team_id: account.team_id
            },
            transaction
        });

        if (!membership) {
            await transaction.rollback();

            return res.status(role === 'AGENT' ? 403 : 400).json({
                success: false,
                message:
                    'The agent does not belong to the account’s responsible team'
            });
        }

        // Verify portfolio-team eligibility.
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

            return res.status(403).json({
                success: false,
                message:
                    'The responsible team is not assigned to this portfolio'
            });
        }

        // Prevent changing the status of a fully paid account.
        const currentBalance = Number(
            account.current_balance || 0
        );

        if (
            currentBalance <= 0 &&
            outcome === 'PROMISED_TO_PAY'
        ) {
            await transaction.rollback();

            return res.status(400).json({
                success: false,
                message:
                    'Cannot record a promise to pay for an account with no outstanding balance'
            });
        }

        if (
            outcome === 'PROMISED_TO_PAY' &&
            promiseAmount > currentBalance
        ) {
            await transaction.rollback();

            return res.status(400).json({
                success: false,
                message:
                    'Promise amount cannot exceed the current balance'
            });
        }

        // Create interaction with historical campaign attribution.
        const interaction = await Interaction.create({
            tenant_id: tenantId,
            account_id: accountId,
            campaign_id: campaignId,
            agent_id: agent.agent_id,
            interaction_type,
            outcome,
            notes: notes || null,
            promise_amount: promiseAmount,
            promise_date: promiseDate,
            next_action_date: nextActionDate
        }, {
            transaction
        });

        // Determine the new account collection status.
        let newCollectionStatus = null;

        switch (outcome) {
            case 'PROMISED_TO_PAY':
                newCollectionStatus = 'PROMISED_TO_PAY';
                break;

            case 'REFUSED_TO_PAY':
                newCollectionStatus = 'REFUSED_TO_PAY';
                break;

            case 'UNREACHABLE':
                newCollectionStatus = 'UNREACHABLE';
                break;

            case 'DISPUTE':
                newCollectionStatus = 'DISPUTE';
                break;

            case 'CALL_BACK_LATER':
            case 'NO_ANSWER':
                newCollectionStatus = 'FOLLOW_UP_REQUIRED';
                break;

            default:
                break;
        }

        // A paid account must remain PAID.
        if (currentBalance <= 0) {
            newCollectionStatus = null;
        }

        if (newCollectionStatus) {
            await account.update({
                collection_status: newCollectionStatus,
                next_action_date: nextActionDate
            }, {
                transaction
            });
        }

        await transaction.commit();

        // Fetch the completed interaction after commit.
        const createdInteraction = await Interaction.findByPk(
            interaction.interaction_id,
            {
                include: [
                    {
                        model: Account,
                        as: 'account'
                    },
                    {
                        model: Agent,
                        as: 'agent'
                    },
                    {
                        model: Campaign,
                        as: 'campaign'
                    }
                ]
            }
        );

        return res.status(201).json({
            success: true,
            message: 'Interaction recorded successfully',
            data: createdInteraction
        });

    } catch (error) {
        if (transaction && !transaction.finished) {
            await transaction.rollback();
        }

        console.error('Create interaction error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to record interaction',
            error: error.message
        });
    }
};

// =====================================================
// GET ALL INTERACTIONS
// =====================================================

const getAllInteractions = async (req, res) => {
    try {
        const tenantId = req.user.tenantId;

        const interactions = await Interaction.findAll({
            where: {
                tenant_id: tenantId
            },
            include: [
                {
                    model: Account,
                    as: 'account'
                },
                {
                    model: Agent,
                    as: 'agent'
                },
                {
                    model: Campaign,
                    as: 'campaign'
                }
            ],
            order: [['createdAt', 'DESC']]
        });

        return res.status(200).json({
            success: true,
            data: interactions
        });

    } catch (error) {
        console.error('Get interactions error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch interactions',
            error: error.message
        });
    }
};

// =====================================================
// GET INTERACTIONS FOR AN ACCOUNT
// =====================================================

const getInteractionsByAccount = async (req, res) => {
    try {
        const tenantId = req.user.tenantId;
        const { account_id } = req.params;

        const account = await Account.findOne({
            where: {
                account_id,
                tenant_id: tenantId
            }
        });

        if (!account) {
            return res.status(404).json({
                success: false,
                message: 'Account not found'
            });
        }

        const interactions = await Interaction.findAll({
            where: {
                tenant_id: tenantId,
                account_id
            },
            include: [
                {
                    model: Agent,
                    as: 'agent'
                },
                {
                    model: Campaign,
                    as: 'campaign'
                }
            ],
            order: [['createdAt', 'DESC']]
        });

        return res.status(200).json({
            success: true,
            data: interactions
        });

    } catch (error) {
        console.error('Get account interactions error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch account interactions',
            error: error.message
        });
    }
};

// =====================================================
// GET INTERACTION BY ID
// =====================================================

const getInteractionById = async (req, res) => {
    try {
        const tenantId = req.user.tenantId;
        const { interaction_id } = req.params;

        const interaction = await Interaction.findOne({
            where: {
                interaction_id,
                tenant_id: tenantId
            },
            include: [
                {
                    model: Account,
                    as: 'account'
                },
                {
                    model: Agent,
                    as: 'agent'
                },
                {
                    model: Campaign,
                    as: 'campaign'
                }
            ]
        });

        if (!interaction) {
            return res.status(404).json({
                success: false,
                message: 'Interaction not found'
            });
        }

        return res.status(200).json({
            success: true,
            data: interaction
        });

    } catch (error) {
        console.error('Get interaction error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch interaction',
            error: error.message
        });
    }
};

module.exports = {
    createInteraction,
    getAllInteractions,
    getInteractionsByAccount,
    getInteractionById
};
