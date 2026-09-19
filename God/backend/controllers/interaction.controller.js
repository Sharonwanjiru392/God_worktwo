'use strict';

const { Interaction, Account, Agent } = require('../modules');


// =====================================================
// CREATE INTERACTION
// =====================================================

const createInteraction = async (req, res) => {
    try {
        const tenantId = req.user.tenantId;
        const userId = req.user.userId;
        const role = req.user.role;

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


        // ---------------------------------------------
        // Validate required fields
        // ---------------------------------------------

        if (!account_id || !interaction_type || !outcome) {
            return res.status(400).json({
                success: false,
                message: 'account_id, interaction_type and outcome are required'
            });
        }


        // ---------------------------------------------
        // Check account belongs to tenant
        // ---------------------------------------------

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


        // ---------------------------------------------
        // Determine agent
        // ---------------------------------------------

        let agent;


        // AGENT users can only record interactions
        // as themselves
        if (role === 'AGENT') {

            agent = await Agent.findOne({
                where: {
                    user_id: userId,
                    tenant_id: tenantId,
                    is_active: true
                }
            });

            if (!agent) {
                return res.status(403).json({
                    success: false,
                    message: 'No active agent profile found for this user'
                });
            }

            // Agent must be assigned to the account
            if (account.assigned_agent_id !== agent.agent_id) {
                return res.status(403).json({
                    success: false,
                    message: 'You are not assigned to this account'
                });
            }

        } else {

            // TENANT_ADMIN / MANAGER must provide agent_id

            if (!agent_id) {
                return res.status(400).json({
                    success: false,
                    message: 'agent_id is required'
                });
            }

            agent = await Agent.findOne({
                where: {
                    agent_id,
                    tenant_id: tenantId,
                    is_active: true
                }
            });

            if (!agent) {
                return res.status(404).json({
                    success: false,
                    message: 'Agent not found or inactive'
                });
            }
        }


        // ---------------------------------------------
        // Validate promise information
        // ---------------------------------------------

        if (outcome === 'PROMISED_TO_PAY') {

            if (!promise_amount || Number(promise_amount) <= 0) {
                return res.status(400).json({
                    success: false,
                    message: 'promise_amount is required and must be greater than 0'
                });
            }

            if (!promise_date) {
                return res.status(400).json({
                    success: false,
                    message: 'promise_date is required for PROMISED_TO_PAY'
                });
            }
        }


        // ---------------------------------------------
        // Create interaction
        // ---------------------------------------------

        const interaction = await Interaction.create({
            tenant_id: tenantId,
            account_id,
            agent_id: agent.agent_id,
            interaction_type,
            outcome,
            notes: notes || null,
            promise_amount: promise_amount || null,
            promise_date: promise_date || null,
            next_action_date: next_action_date || null
        });

        // ---------------------------------------------
// Update account collection status
// ---------------------------------------------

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


// ---------------------------------------------
// Update account
// ---------------------------------------------

if (newCollectionStatus) {

    await account.update({
        collection_status: newCollectionStatus,
        next_action_date: next_action_date || null
    });

}

        // ---------------------------------------------
        // Return interaction
        // ---------------------------------------------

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
                }
            ],
            order: [
                ['createdAt', 'DESC']
            ]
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


        // Make sure account belongs to tenant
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
                }
            ],
            order: [
                ['createdAt', 'DESC']
            ]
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