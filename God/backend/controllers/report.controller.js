'use strict';

const { Op, fn, col } = require('sequelize');
const {
    Account,
    Payment,
    Interaction,
    Agent,
    Portfolio,
    Tenant,
    Campaign,
    User,
    Team,
} = require('../modules');


// =====================================================
// DASHBOARD SUMMARY
// =====================================================

const getDashboardSummary = async (req, res) => {
    try {

        const tenantId = req.user.tenantId;

        // ---------------------------------------------
        // Account statistics
        // ---------------------------------------------

        const totalAccounts = await Account.count({
            where: {
                tenant_id: tenantId
            }
        });

        const assignedAccounts = await Account.count({
            where: {
                tenant_id: tenantId,
                assigned_agent_id: {
                    [Op.ne]: null
                }
            }
        });

        const unassignedAccounts = totalAccounts - assignedAccounts;


        // ---------------------------------------------
        // Debt statistics
        // ---------------------------------------------

        const accounts = await Account.findAll({
            where: {
                tenant_id: tenantId
            },
            attributes: [
                'debt_amount',
                'total_paid',
                'current_balance'
            ],
            raw: true
        });

        let totalDebt = 0;
        let totalRecovered = 0;
        let totalOutstanding = 0;

        for (const account of accounts) {

            totalDebt += Number(account.debt_amount || 0);
            totalRecovered += Number(account.total_paid || 0);
            totalOutstanding += Number(account.current_balance || 0);

        }


        // ---------------------------------------------
        // Collection status statistics
        // ---------------------------------------------

        const promisedToPay = await Account.count({
            where: {
                tenant_id: tenantId,
                collection_status: 'PROMISED_TO_PAY'
            }
        });

        const followUpRequired = await Account.count({
            where: {
                tenant_id: tenantId,
                collection_status: 'FOLLOW_UP_REQUIRED'
            }
        });

        const unreachable = await Account.count({
            where: {
                tenant_id: tenantId,
                collection_status: 'UNREACHABLE'
            }
        });

        const refusedToPay = await Account.count({
            where: {
                tenant_id: tenantId,
                collection_status: 'REFUSED_TO_PAY'
            }
        });

        const disputes = await Account.count({
            where: {
                tenant_id: tenantId,
                collection_status: 'DISPUTE'
            }
        });

        const paidAccounts = await Account.count({
            where: {
                tenant_id: tenantId,
                collection_status: 'PAID'
            }
        });


        // ---------------------------------------------
        // Interaction statistics
        // ---------------------------------------------

        const totalInteractions = await Interaction.count({
            where: {
                tenant_id: tenantId
            }
        });


        // Interactions today
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);

        const endOfDay = new Date();
        endOfDay.setHours(23, 59, 59, 999);

        const interactionsToday = await Interaction.count({
            where: {
                tenant_id: tenantId,
                createdAt: {
                    [Op.between]: [startOfDay, endOfDay]
                }
            }
        });


        // ---------------------------------------------
        // Payment statistics
        // ---------------------------------------------
const totalPayments = await Payment.count({
    where: {
        tenant_id: tenantId,
        status: 'RECORDED'
    }
});

const paymentsToday = await Payment.count({
    where: {
        tenant_id: tenantId,
        status: 'RECORDED',
        createdAt: {
            [Op.between]: [startOfDay, endOfDay]
        }
    }
});

const totalPaymentAmount = await Payment.sum('amount', {
    where: {
        tenant_id: tenantId,
        status: 'RECORDED'
    }
});

const todayPaymentAmount = await Payment.sum('amount', {
    where: {
        tenant_id: tenantId,
        status: 'RECORDED',
        createdAt: {
            [Op.between]: [startOfDay, endOfDay]
        }
    }
});


        // ---------------------------------------------
        // Active agents
        // ---------------------------------------------

        const activeAgents = await Agent.count({
            where: {
                tenant_id: tenantId,
                is_active: true
            }
        });


        // ---------------------------------------------
        // Dashboard response
        // ---------------------------------------------

        return res.status(200).json({
            success: true,
            data: {

                accounts: {
                    total: totalAccounts,
                    assigned: assignedAccounts,
                    unassigned: unassignedAccounts
                },

                debt: {
                    total: totalDebt.toFixed(2),
                    recovered: totalRecovered.toFixed(2),
                    outstanding: totalOutstanding.toFixed(2)
                },

                collection: {
                    promised_to_pay: promisedToPay,
                    follow_up_required: followUpRequired,
                    unreachable: unreachable,
                    refused_to_pay: refusedToPay,
                    disputes: disputes,
                    paid: paidAccounts
                },

                interactions: {
                    total: totalInteractions,
                    today: interactionsToday
                },

                payments: {
                    total_transactions: totalPayments,
                    total_amount: Number(totalPaymentAmount || 0).toFixed(2),
                    today_transactions: paymentsToday,
                    today_amount: Number(todayPaymentAmount || 0).toFixed(2)
                },

                agents: {
                    active: activeAgents
                }

            }
        });

    } catch (error) {

        console.error('Dashboard summary error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to generate dashboard summary',
            error: error.message
        });
    }
};

//get agent performance report
const getAgentPerformance = async (req, res) => {
    try {
        const tenantId = req.user.tenantId;

        const agents = await Agent.findAll({
            where: {
                tenant_id: tenantId,
                is_active: true
            },
            attributes: [
                'agent_id',
                'first_name',
                'last_name',
                'extension_number',
                'status'
            ],
            raw: true
        });

        const performance = [];

        for (const agent of agents) {

            const accounts = await Account.findAll({
                where: {
                    tenant_id: tenantId,
                    assigned_agent_id: agent.agent_id
                },
                attributes: [
                    'account_id',
                    'debt_amount',
                    'total_paid',
                    'current_balance',
                    'collection_status'
                ],
                raw: true
            });

            let totalDebt = 0;
            let totalRecovered = 0;
            let totalOutstanding = 0;

            for (const account of accounts) {
                totalDebt += Number(account.debt_amount || 0);
                totalRecovered += Number(account.total_paid || 0);
                totalOutstanding += Number(account.current_balance || 0);
            }

            const interactionWhere = { tenant_id: tenantId, agent_id: agent.agent_id };
            if (req.query.start_date || req.query.end_date) {
                interactionWhere.createdAt = {};
                if (req.query.start_date) interactionWhere.createdAt[Op.gte] = new Date(`${req.query.start_date}T00:00:00`);
                if (req.query.end_date) interactionWhere.createdAt[Op.lte] = new Date(`${req.query.end_date}T23:59:59.999`);
            }
            const interactions = await Interaction.count({ where: interactionWhere });

            const promisedToPay = accounts.filter(
                account => account.collection_status === 'PROMISED_TO_PAY'
            ).length;

            const paidAccounts = accounts.filter(
                account => account.collection_status === 'PAID'
            ).length;

            performance.push({
                agent: {
                    agent_id: agent.agent_id,
                    name: `${agent.first_name} ${agent.last_name}`,
                    extension_number: agent.extension_number,
                    status: agent.status
                },
                accounts: {
                    assigned: accounts.length,
                    promised_to_pay: promisedToPay,
                    paid: paidAccounts
                },
                debt: {
                    total: totalDebt.toFixed(2),
                    recovered: totalRecovered.toFixed(2),
                    outstanding: totalOutstanding.toFixed(2)
                },
                interactions: {
                    total: interactions
                }
            });
        }

        return res.status(200).json({
            success: true,
            data: performance
        });

    } catch (error) {
        console.error('Agent performance error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to generate agent performance report',
            error: error.message
        });
    }
};

//get collection performance report
const getCollectionPerformance = async (req, res) => {
    try {
        const tenantId = req.user.tenantId;

        const { start_date, end_date } = req.query;

        // ---------------------------------------------
        // Account statistics
        // ---------------------------------------------

        const accountWhere = {
            tenant_id: tenantId
        };

        if (start_date && end_date) {
            accountWhere.createdAt = {
                [Op.between]: [
                    new Date(`${start_date}T00:00:00`),
                    new Date(`${end_date}T23:59:59`)
                ]
            };
        }

        const accounts = await Account.findAll({
            where: accountWhere,
            attributes: [
                'account_id',
                'debt_amount',
                'current_balance',
                'collection_status'
            ],
            raw: true
        });

        let totalDebt = 0;
        let totalOutstanding = 0;
        let accountsPaid = 0;
        let accountsPromised = 0;

        for (const account of accounts) {
            totalDebt += Number(account.debt_amount || 0);
            totalOutstanding += Number(account.current_balance || 0);

            if (account.collection_status === 'PAID') {
                accountsPaid++;
            }

            if (account.collection_status === 'PROMISED_TO_PAY') {
                accountsPromised++;
            }
        }

        // ---------------------------------------------
        // Payment statistics
        // ---------------------------------------------

        const paymentWhere = {
            tenant_id: tenantId
        };

        if (start_date && end_date) {
            paymentWhere.createdAt = {
                [Op.between]: [
                    new Date(`${start_date}T00:00:00`),
                    new Date(`${end_date}T23:59:59`)
                ]
            };
        }

        const paymentTransactions = await Payment.count({
            where: paymentWhere
        });

        const recoveredDuringPeriod = await Payment.sum('amount', {
            where: paymentWhere
        });

        const totalRecovered = Number(recoveredDuringPeriod || 0);

        // ---------------------------------------------
        // Recovery rate
        // ---------------------------------------------

        const recoveryRate = totalDebt > 0
            ? (totalRecovered / totalDebt) * 100
            : 0;

        // ---------------------------------------------
        // Interaction statistics
        // ---------------------------------------------

        const interactionWhere = {
            tenant_id: tenantId
        };

        if (start_date && end_date) {
            interactionWhere.createdAt = {
                [Op.between]: [
                    new Date(`${start_date}T00:00:00`),
                    new Date(`${end_date}T23:59:59`)
                ]
            };
        }

        const interactions = await Interaction.count({
            where: interactionWhere
        });

        // ---------------------------------------------
        // Response
        // ---------------------------------------------

        return res.status(200).json({
            success: true,
            data: {
                total_debt: totalDebt.toFixed(2),
                total_recovered: totalRecovered.toFixed(2),
                outstanding: totalOutstanding.toFixed(2),
                recovery_rate: recoveryRate.toFixed(2),
                payment_transactions: paymentTransactions,
                accounts_paid: accountsPaid,
                accounts_promised: accountsPromised,
                interactions
            }
        });

    } catch (error) {
        console.error('Collection performance error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to generate collection performance report',
            error: error.message
        });
    }
};

// Get payment report
const getPaymentReport = async (req, res) => {
    try {
        const tenantId = req.user.tenantId;

        const { start_date, end_date } = req.query;

        const paymentWhere = {
            tenant_id: tenantId
        };

        // Optional date filtering
        if (start_date && end_date) {
            paymentWhere.createdAt = {
                [Op.between]: [
                    new Date(`${start_date}T00:00:00`),
                    new Date(`${end_date}T23:59:59`)
                ]
            };
        }

        // ---------------------------------------------
        // Payment statistics
        // ---------------------------------------------

        const totalTransactions = await Payment.count({
            where: paymentWhere
        });

        const totalCollected = await Payment.sum('amount', {
            where: paymentWhere
        });

        // ---------------------------------------------
        // Payment method breakdown
        // ---------------------------------------------

        const payments = await Payment.findAll({
            where: paymentWhere,
            attributes: [
                'amount',
                'payment_method'
            ],
            raw: true
        });

        const byMethod = {};

        for (const payment of payments) {
            const method = payment.payment_method;

            if (!byMethod[method]) {
                byMethod[method] = 0;
            }

            byMethod[method] += Number(payment.amount || 0);
        }

        // Format amounts
        Object.keys(byMethod).forEach(method => {
            byMethod[method] = byMethod[method].toFixed(2);
        });

        return res.status(200).json({
            success: true,
            data: {
                total_transactions: totalTransactions,
                total_collected: Number(totalCollected || 0).toFixed(2),
                by_method: byMethod
            }
        });

    } catch (error) {
        console.error('Payment report error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to generate payment report',
            error: error.message
        });
    }
};

const getRecentPayments = async (req, res) => {
    try {

        const tenantId = req.user.tenantId;

        const payments = await Payment.findAll({
            where: {
                tenant_id: tenantId
            },

            attributes: [
                'payment_id',
                'account_id',
                'amount',
                'payment_date',
                'payment_method',
                'transaction_reference',
                'status',
                'reversed_at'
            ],

            order: [
                ['payment_date', 'DESC']
            ],

            limit: 5,

            raw: true
        });

        const results = [];

        for (const payment of payments) {

            const account = await Account.findOne({
                where: {
                    account_id: payment.account_id,
                    tenant_id: tenantId
                },

                attributes: [
                    'account_id',
                    'account_number',
                    'client_id'
                ],

                raw: true
            });

            results.push({
                payment_id: payment.payment_id,
                account_id: payment.account_id,
                account_number: account?.account_number || 'N/A',
                client_id: account?.client_id || null,
                amount: payment.amount,
                payment_date: payment.payment_date,
                payment_method: payment.payment_method,
                transaction_reference: payment.transaction_reference,
                status: payment.status,
                reversed_at: payment.reversed_at
            });
        }

        return res.status(200).json({
            success: true,
            data: results
        });

    } catch (error) {

        console.error(
            'Recent payments error:',
            error
        );

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch recent payments',
            error: error.message
        });
    }
};
// Get monthly collection performance
const getMonthlyCollectionPerformance = async (req, res) => {
    try {
        const tenantId = req.user.tenantId;

        const currentYear = new Date().getFullYear();

        const startOfYear = new Date(currentYear, 0, 1);
        const endOfYear = new Date(currentYear, 11, 31, 23, 59, 59, 999);

const payments = await Payment.findAll({
    where: {
        tenant_id: tenantId,
        status: 'RECORDED',
        payment_date: {
            [Op.between]: [startOfYear, endOfYear]
        }
    },
    attributes: [
        'amount',
        'payment_date'
    ],
    raw: true
});

        const months = [
            'Jan',
            'Feb',
            'Mar',
            'Apr',
            'May',
            'Jun',
            'Jul',
            'Aug',
            'Sep',
            'Oct',
            'Nov',
            'Dec'
        ];

        const monthlyCollections = months.map((month, index) => {

            const total = payments
                .filter(payment => {
                    const paymentDate = new Date(payment.payment_date);

                    return paymentDate.getMonth() === index;
                })
                .reduce((sum, payment) => {
                    return sum + Number(payment.amount || 0);
                }, 0);

            return {
                month,
                collections: total.toFixed(2)
            };
        });

        return res.status(200).json({
            success: true,
            data: monthlyCollections
        });

    } catch (error) {

        console.error('Monthly collection performance error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to generate monthly collection performance',
            error: error.message
        });
    }
};
// Get portfolio performance report
const getPortfolioPerformance = async (req, res) => {
    try {
        const tenantId = req.user.tenantId;

        const portfolios = await Portfolio.findAll({
            where: {
                tenant_id: tenantId
            },
            attributes: [
                'portfolio_id',
                'portfolio_name'
            ],
            raw: true
        });

        const performance = [];

        for (const portfolio of portfolios) {

            const accounts = await Account.findAll({
                where: {
                    tenant_id: tenantId,
                    portfolio_id: portfolio.portfolio_id
                },
                attributes: [
                    'account_id',
                    'debt_amount',
                    'total_paid',
                    'current_balance',
                    'collection_status'
                ],
                raw: true
            });

            let totalDebt = 0;
            let totalRecovered = 0;
            let totalOutstanding = 0;

            let accountsPaid = 0;
            let accountsPromised = 0;

            for (const account of accounts) {
                totalDebt += Number(account.debt_amount || 0);
                totalRecovered += Number(account.total_paid || 0);
                totalOutstanding += Number(account.current_balance || 0);

                if (account.collection_status === 'PAID') {
                    accountsPaid++;
                }

                if (account.collection_status === 'PROMISED_TO_PAY') {
                    accountsPromised++;
                }
            }

            const recoveryRate = totalDebt > 0
                ? (totalRecovered / totalDebt) * 100
                : 0;

            performance.push({
                portfolio: {
                    portfolio_id: portfolio.portfolio_id,
                    name: portfolio.portfolio_name
                },
                accounts: {
                    total: accounts.length,
                    paid: accountsPaid,
                    promised_to_pay: accountsPromised
                },
                debt: {
                    total: totalDebt.toFixed(2),
                    recovered: totalRecovered.toFixed(2),
                    outstanding: totalOutstanding.toFixed(2),
                    recovery_rate: recoveryRate.toFixed(2)
                }
            });
        }

        return res.status(200).json({
            success: true,
            data: performance
        });

    } catch (error) {
        console.error('Portfolio performance error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to generate portfolio performance report',
            error: error.message
        });
    }
};

// Get campaign performance report
const getCampaignPerformance = async (req, res) => {
    try {

        const tenantId = req.user.tenantId;


        // ---------------------------------------------
        // GET CAMPAIGNS
        // ---------------------------------------------

        const campaignWhere = { tenant_id: tenantId };
        if (req.query.start_date) campaignWhere[Op.or] = [{ end_date: null }, { end_date: { [Op.gte]: new Date(`${req.query.start_date}T00:00:00`) } }];
        if (req.query.end_date) campaignWhere.start_date = { [Op.lte]: new Date(`${req.query.end_date}T23:59:59.999`) };
        const campaigns = await Campaign.findAll({
            where: campaignWhere,
            attributes: [
                'campaign_id',
                'campaign_name',
                'status',
                'start_date',
                'end_date'
            ],
            raw: true
        });


        const performance = [];


        // ---------------------------------------------
        // CALCULATE PERFORMANCE
        // ---------------------------------------------

        for (const campaign of campaigns) {

            const accounts = await Account.findAll({
                where: {
                    tenant_id: tenantId,
                    campaign_id: campaign.campaign_id
                },
                attributes: [
                    'account_id',
                    'debt_amount',
                    'total_paid',
                    'current_balance',
                    'collection_status'
                ],
                raw: true
            });


            let totalDebt = 0;
            let totalRecovered = 0;
            let totalOutstanding = 0;

            let accountsPaid = 0;
            let accountsPromised = 0;


            for (const account of accounts) {

                totalDebt +=
                    Number(account.debt_amount || 0);

                totalRecovered +=
                    Number(account.total_paid || 0);

                totalOutstanding +=
                    Number(account.current_balance || 0);


                if (
                    account.collection_status === 'PAID'
                ) {
                    accountsPaid++;
                }


                if (
                    account.collection_status ===
                    'PROMISED_TO_PAY'
                ) {
                    accountsPromised++;
                }

            }


            // -----------------------------------------
            // RECOVERY RATE
            // -----------------------------------------

            const recoveryRate =
                totalDebt > 0
                    ? (totalRecovered / totalDebt) * 100
                    : 0;


            // -----------------------------------------
            // BUILD CAMPAIGN RESULT
            // -----------------------------------------

            performance.push({

                campaign: {

                    campaign_id:
                        campaign.campaign_id,

                    name:
                        campaign.campaign_name,

                    status:
                        campaign.status,

                    start_date:
                        campaign.start_date,

                    end_date:
                        campaign.end_date

                },

                accounts: {

                    total:
                        accounts.length,

                    paid:
                        accountsPaid,

                    promised_to_pay:
                        accountsPromised

                },

                debt: {

                    total:
                        totalDebt.toFixed(2),

                    recovered:
                        totalRecovered.toFixed(2),

                    outstanding:
                        totalOutstanding.toFixed(2),

                    recovery_rate:
                        recoveryRate.toFixed(2)

                }

            });

        }


        // ---------------------------------------------
        // RESPONSE
        // ---------------------------------------------

        return res.status(200).json({

            success: true,

            data: performance

        });


    } catch (error) {

        console.error(
            'Campaign performance error:',
            error
        );


        return res.status(500).json({

            success: false,

            message:
                'Failed to generate campaign performance report',

            error:
                error.message

        });

    }
};

// Get PTP overview report
const getPTPOverview = async (req, res) => {
try {


    const tenantId = req.user.tenantId;

    // ---------------------------------------------
    // DATE RANGE
    // ---------------------------------------------

    const now = new Date();

    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);

    const endOfToday = new Date(now);
    endOfToday.setHours(23, 59, 59, 999);


    // ---------------------------------------------
    // TOTAL PTPs
    // ---------------------------------------------

    const totalPTPs = await Interaction.count({
        where: {
            tenant_id: tenantId,
            outcome: 'PROMISED_TO_PAY',
            promise_date: {
                [Op.not]: null
            }
        }
    });


    // ---------------------------------------------
    // DUE TODAY
    // ---------------------------------------------

    const dueToday = await Interaction.count({
        where: {
            tenant_id: tenantId,
            outcome: 'PROMISED_TO_PAY',
            promise_date: {
                [Op.between]: [
                    startOfToday,
                    endOfToday
                ]
            }
        }
    });


    // ---------------------------------------------
    // OVERDUE
    // ---------------------------------------------

    const overdue = await Interaction.count({
        where: {
            tenant_id: tenantId,
            outcome: 'PROMISED_TO_PAY',
            promise_date: {
                [Op.lt]: startOfToday
            }
        }
    });


    // ---------------------------------------------
    // UPCOMING
    // ---------------------------------------------

    const upcoming = await Interaction.count({
        where: {
            tenant_id: tenantId,
            outcome: 'PROMISED_TO_PAY',
            promise_date: {
                [Op.gt]: endOfToday
            }
        }
    });


    // ---------------------------------------------
    // PROMISED AMOUNT
    // ---------------------------------------------

    const promisedAmountResult =
        await Interaction.sum('promise_amount', {
            where: {
                tenant_id: tenantId,
                outcome: 'PROMISED_TO_PAY',
                promise_date: {
                    [Op.not]: null
                }
            }
        });


    const promisedAmount =
        Number(promisedAmountResult || 0);


    // ---------------------------------------------
    // PERCENTAGES
    // ---------------------------------------------

    const overduePercentage =
        totalPTPs > 0
            ? (overdue / totalPTPs) * 100
            : 0;

    const upcomingPercentage =
        totalPTPs > 0
            ? (upcoming / totalPTPs) * 100
            : 0;

    const dueTodayPercentage =
        totalPTPs > 0
            ? (dueToday / totalPTPs) * 100
            : 0;


    // ---------------------------------------------
    // RESPONSE
    // ---------------------------------------------

    return res.status(200).json({

        success: true,

        data: {

            total_ptps: totalPTPs,

            due_today: dueToday,

            overdue: overdue,

            upcoming: upcoming,

            promised_amount:
                promisedAmount.toFixed(2),

            percentages: {

                due_today:
                    dueTodayPercentage.toFixed(2),

                overdue:
                    overduePercentage.toFixed(2),

                upcoming:
                    upcomingPercentage.toFixed(2)

            }

        }

    });


} catch (error) {

    console.error(
        'PTP overview error:',
        error
    );


    return res.status(500).json({

        success: false,

        message:
            'Failed to generate PTP overview report',

        error:
            error.message

    });

}


};
// Get alerts
const getAlerts = async (req, res) => {
    try {

        const tenantId = req.user.tenantId;

        const now = new Date();

        const startOfToday = new Date(now);
        startOfToday.setHours(0, 0, 0, 0);

        const endOfToday = new Date(now);
        endOfToday.setHours(23, 59, 59, 999);

        // PTPs due today
        const ptpsDueToday = await Interaction.count({
            where: {
                tenant_id: tenantId,
                outcome: 'PROMISED_TO_PAY',
                promise_date: {
                    [Op.between]: [
                        startOfToday,
                        endOfToday
                    ]
                }
            }
        });

        // Overdue PTPs
        const overduePTPs = await Interaction.count({
            where: {
                tenant_id: tenantId,
                outcome: 'PROMISED_TO_PAY',
                promise_date: {
                    [Op.lt]: startOfToday
                }
            }
        });

        // Offline agents
        const offlineAgents = await Agent.count({
            where: {
                tenant_id: tenantId,
                status: 'OFFLINE'
            }
        });

        return res.status(200).json({
            success: true,
            data: {
                ptps_due_today: ptpsDueToday,
                overdue_ptps: overduePTPs,
                offline_agents: offlineAgents
            }
        });

    } catch (error) {

        console.error(
            'Alerts error:',
            error
        );

        return res.status(500).json({
            success: false,
            message: 'Failed to generate alerts',
            error: error.message
        });
    }
};
// Get debt aging report
const getDebtAging = async (req, res) => {
    try {
        const tenantId = req.user.tenantId;

        const accounts = await Account.findAll({
            where: {
                tenant_id: tenantId
            },
            attributes: [
                'account_id',
                'current_balance',
                'debt_start_date'
            ],
            raw: true
        });

        const aging = {
            '0-30': {
                amount: 0,
                accounts: 0
            },
            '31-60': {
                amount: 0,
                accounts: 0
            },
            '61-90': {
                amount: 0,
                accounts: 0
            },
            '90+': {
                amount: 0,
                accounts: 0
            }
        };

        const today = new Date();

        for (const account of accounts) {

            if (!account.debt_start_date) {
                continue;
            }

            const debtStartDate =
                new Date(account.debt_start_date);

            const differenceInMilliseconds =
                today.getTime() -
                debtStartDate.getTime();

            const ageInDays = Math.floor(
                differenceInMilliseconds /
                (1000 * 60 * 60 * 24)
            );

            const balance =
                Number(account.current_balance || 0);

            if (ageInDays <= 30) {
                aging['0-30'].amount += balance;
                aging['0-30'].accounts++;
            } else if (ageInDays <= 60) {
                aging['31-60'].amount += balance;
                aging['31-60'].accounts++;
            } else if (ageInDays <= 90) {
                aging['61-90'].amount += balance;
                aging['61-90'].accounts++;
            } else {
                aging['90+'].amount += balance;
                aging['90+'].accounts++;
            }
        }

        return res.status(200).json({
            success: true,
            data: [
                {
                    age: '0-30',
                    amount: aging['0-30'].amount.toFixed(2),
                    accounts: aging['0-30'].accounts
                },
                {
                    age: '31-60',
                    amount: aging['31-60'].amount.toFixed(2),
                    accounts: aging['31-60'].accounts
                },
                {
                    age: '61-90',
                    amount: aging['61-90'].amount.toFixed(2),
                    accounts: aging['61-90'].accounts
                },
                {
                    age: '90+',
                    amount: aging['90+'].amount.toFixed(2),
                    accounts: aging['90+'].accounts
                }
            ]
        });

    } catch (error) {
        console.error('Debt aging error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to generate debt aging report',
            error: error.message
        });
    }
};

const getRecentActivity = async (req, res) => {
    try {

        const tenantId = req.user.tenantId;

        const interactions = await Interaction.findAll({
            where: {
                tenant_id: tenantId
            },

            attributes: [
                'interaction_id',
                'account_id',
                'agent_id',
                'interaction_type',
                'outcome',
                'createdAt'
            ],

            order: [
                ['createdAt', 'DESC']
            ],

            limit: 10,

            raw: true
        });

        const paymentWhere = { tenant_id: tenantId };
        if (req.query.start_date || req.query.end_date) {
            paymentWhere.payment_date = {};
            if (req.query.start_date) paymentWhere.payment_date[Op.gte] = new Date(`${req.query.start_date}T00:00:00`);
            if (req.query.end_date) paymentWhere.payment_date[Op.lte] = new Date(`${req.query.end_date}T23:59:59.999`);
        }
        const payments = await Payment.findAll({
            where: paymentWhere,

            attributes: [
                'payment_id',
                'account_id',
                'recorded_by',
                'amount',
                'payment_date',
                'status',
                'reversed_at'
            ],

            order: [
                ['payment_date', 'DESC']
            ],

            limit: 10,

            raw: true
        });

        const activities = [];

        // Interaction activities
        for (const interaction of interactions) {

            const agent = await Agent.findOne({
                where: {
                    agent_id: interaction.agent_id,
                    tenant_id: tenantId
                },

                attributes: [
                    'agent_id',
                    'first_name',
                    'last_name'
                ],

                raw: true
            });

            const firstName = agent?.first_name || 'Unknown';
            const lastName = agent?.last_name || '';

            let activityText = 'Recorded an interaction';

            if (
                interaction.outcome === 'PROMISED_TO_PAY'
            ) {
                activityText = 'Created a PTP';
            } else if (
                interaction.outcome === 'PAID'
            ) {
                activityText = 'Recorded a payment outcome';
            } else {
                activityText =
                    `Recorded a ${interaction.interaction_type.toLowerCase()}`;
            }

            activities.push({
                id: `interaction-${interaction.interaction_id}`,
                type: 'INTERACTION',
                name: `${firstName} ${lastName}`.trim(),
                activity: activityText,
                timestamp: interaction.createdAt
            });
        }

        // Payment activities
// Payment activities
for (const payment of payments) {

    const user = payment.recorded_by
        ? await User.findOne({
            where: {
                user_id: payment.recorded_by,
                tenant_id: tenantId
            },

            attributes: [
                'user_id',
                'email',
                'role'
            ],

            raw: true
        })
        : null;

    const isReversed = payment.status === 'REVERSED';

    activities.push({
        id: `payment-${payment.payment_id}`,
        type: 'PAYMENT',
        payment_id: payment.payment_id,
        account_id: payment.account_id,
        name: user?.email || 'Unknown user',
        role: user?.role || null,
        activity: isReversed
            ? 'Recorded a payment (later reversed)'
            : 'Recorded a payment',
        amount: payment.amount,
        status: payment.status,
        reversed_at: payment.reversed_at,
        timestamp: payment.payment_date
    });
}

        // Sort newest activity first
        activities.sort(
            (a, b) =>
                new Date(b.timestamp) -
                new Date(a.timestamp)
        );

        // Return latest 5 activities
        const recentActivities =
            activities.slice(0, 5);

        return res.status(200).json({
            success: true,
            data: recentActivities
        });

    } catch (error) {

        console.error(
            'Recent activity error:',
            error
        );

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch recent activity',
            error: error.message
        });
    }
};
// Get current month target vs actual collection
const getTargetVsActual = async (req, res) => {
    try {
        const tenantId = req.user.tenantId;

        // Get tenant target
        const tenant = await Tenant.findByPk(tenantId);

        if (!tenant) {
            return res.status(404).json({
                success: false,
                message: 'Tenant not found'
            });
        }

        const target = Number(
            tenant.monthly_collection_target || 0
        );

        // Current month date range
        const now = new Date();

        const startOfMonth = new Date(
            now.getFullYear(),
            now.getMonth(),
            1
        );

        const startOfNextMonth = new Date(
            now.getFullYear(),
            now.getMonth() + 1,
            1
        );

        // Get payments made this month
const actual = await Payment.sum('amount', {
    where: {
        tenant_id: tenantId,
        status: 'RECORDED',
        payment_date: {
            [Op.gte]: startOfMonth,
            [Op.lt]: startOfNextMonth
        }
    }
});

        const actualCollected = Number(actual || 0);

        // Calculate remaining amount
        const remaining = Math.max(
            target - actualCollected,
            0
        );

        // Calculate achievement percentage
        const achievement =
            target > 0
                ? (actualCollected / target) * 100
                : 0;

        return res.status(200).json({
            success: true,
            data: {
                month: now.toLocaleString('en-US', {
                    month: 'long'
                }),
                target: target.toFixed(2),
                actual: actualCollected.toFixed(2),
                remaining: remaining.toFixed(2),
                achievement: achievement.toFixed(2)
            }
        });

    } catch (error) {

        console.error('Target vs actual error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to generate target vs actual report',
            error: error.message
        });
    }
};

const getPTPDetails = async (req, res) => {
    try {
        const tenantId = req.user.tenantId;
        const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit,10) || 100));
        const where = { tenant_id: tenantId, outcome: 'PROMISED_TO_PAY', promise_date: { [Op.not]: null } };
        if (req.query.start_date) where.promise_date[Op.gte] = new Date(`${req.query.start_date}T00:00:00`);
        if (req.query.end_date) where.promise_date[Op.lte] = new Date(`${req.query.end_date}T23:59:59.999`);
        const rows = await Interaction.findAll({ where, include:[{model:Account,as:'account',attributes:['account_id','account_number','customer_name','current_balance']},{model:Agent,as:'agent',attributes:['agent_id','first_name','last_name']}], attributes:['interaction_id','promise_amount','promise_date','outcome','notes','createdAt'], order:[['promise_date','ASC']], limit });
        return res.json({success:true,data:rows});
    } catch(error) { console.error('Detailed PTP report failed:',error); return res.status(500).json({success:false,message:'Unable to generate detailed PTP report.'}); }
};

const getTeamPerformance = async (req, res) => {
    try {
        const tenantId = req.user.tenantId;
        const teams = await Team.findAll({ where:{tenant_id:tenantId}, attributes:['team_id','team_name','status'], include:[{model:Agent,as:'members',attributes:['agent_id','first_name','last_name'],through:{attributes:[]}}], order:[['team_name','ASC']] });
        const data=[];
        for(const team of teams){const members=team.members||[];const ids=members.map(x=>x.agent_id);const accounts=ids.length?await Account.findAll({where:{tenant_id:tenantId,assigned_agent_id:{[Op.in]:ids}},attributes:['debt_amount','total_paid','current_balance'],raw:true}):[];const where={tenant_id:tenantId,agent_id:ids.length?{[Op.in]:ids}:{[Op.eq]:-1}};if(req.query.start_date||req.query.end_date){where.createdAt={};if(req.query.start_date)where.createdAt[Op.gte]=new Date(`${req.query.start_date}T00:00:00`);if(req.query.end_date)where.createdAt[Op.lte]=new Date(`${req.query.end_date}T23:59:59.999`);}const interactions=await Interaction.count({where});data.push({team:{team_id:team.team_id,name:team.team_name,status:team.status},members:members.length,accounts:accounts.length,debt:{total:accounts.reduce((s,x)=>s+Number(x.debt_amount||0),0),recovered:accounts.reduce((s,x)=>s+Number(x.total_paid||0),0),outstanding:accounts.reduce((s,x)=>s+Number(x.current_balance||0),0)},interactions});}
        return res.json({success:true,data});
    } catch(error) { console.error('Team performance report failed:',error); return res.status(500).json({success:false,message:'Unable to generate team performance report.'}); }
};
module.exports = {
    getDashboardSummary,
    getAgentPerformance,
    getCollectionPerformance,
    getPaymentReport,
    getPortfolioPerformance,
    getMonthlyCollectionPerformance,
    getTargetVsActual,
    getDebtAging,
    getCampaignPerformance,
    getPTPOverview,
    getPTPDetails,
    getTeamPerformance,
    getRecentPayments,
    getAlerts,
    getRecentActivity
};
