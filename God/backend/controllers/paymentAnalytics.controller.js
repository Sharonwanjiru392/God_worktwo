
'use strict';

const { Op, fn, col, literal } = require('sequelize');

const {
    sequelize,
    Payment,
    Account,
    Team,
    Agent,
    Campaign,
    Portfolio,
    Client
} = require('../modules');

// ==========================================
// CONSTANTS
// ==========================================

const PAYMENT_METHODS = [
    'MPESA',
    'BANK',
    'CASH',
    'CARD',
    'OTHER'
];

const METHOD_LABELS = {
    MPESA: 'M-Pesa',
    BANK: 'Bank Transfer',
    CASH: 'Cash',
    CARD: 'Card',
    OTHER: 'Other'
};

const ID_FILTERS = [
    'team_id',
    'agent_id',
    'campaign_id',
    'portfolio_id',
    'client_id'
];

// ==========================================
// HELPERS
// ==========================================

const sendError = (res, status, message) => {
    return res.status(status).json({
        success: false,
        message
    });
};

const money = (value) => {
    return Number(Number(value || 0).toFixed(2));
};

const validDate = (value) => {
    if (
        typeof value !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {
        return false;
    }

    const date = new Date(`${value}T00:00:00Z`);

    return (
        !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value
    );
};

const getNairobiToday = () => {
    const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Africa/Nairobi',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).formatToParts(new Date());

    const get = (type) =>
        parts.find(part => part.type === type)?.value;

    return `${get('year')}-${get('month')}-${get('day')}`;
};

const nextDate = (value) => {
    const date = new Date(`${value}T00:00:00Z`);

    date.setUTCDate(date.getUTCDate() + 1);

    return date.toISOString().slice(0, 10);
};

// ==========================================
// GET PAYMENT ANALYTICS
// ==========================================

const getPaymentAnalytics = async (req, res) => {
    try {
        const tenantId = req.user?.tenantId;

        if (!tenantId) {
            return sendError(
                res,
                400,
                'Tenant information is missing'
            );
        }

        // Only authorized financial reporting roles.
        const allowedRoles = [
            'TENANT_ADMIN',
            'MANAGER',
            'FINANCE_OFFICER'
        ];

        if (!allowedRoles.includes(req.user?.role)) {
            return sendError(
                res,
                403,
                'You are not authorized to view payment analytics'
            );
        }

        // ======================================
        // DATE FILTERS
        // ======================================

        const today = getNairobiToday();

        const startDate =
            req.query.start_date ??
            `${today.slice(0, 7)}-01`;

        const endDate =
            req.query.end_date ?? today;

        if (!validDate(startDate) || !validDate(endDate)) {
            return sendError(
                res,
                400,
                'Dates must use YYYY-MM-DD format'
            );
        }

        if (startDate > endDate) {
            return sendError(
                res,
                400,
                'Start date cannot be after end date'
            );
        }

        const rangeDays =
            (
                new Date(`${endDate}T00:00:00Z`) -
                new Date(`${startDate}T00:00:00Z`)
            ) / 86400000 + 1;

        if (rangeDays > 366) {
            return sendError(
                res,
                400,
                'Date range cannot exceed 366 days'
            );
        }

        // payment_date represents the recorded payment
        // business date, not the creation timestamp.
        const dateExpression = fn(
            'DATE',
            col('Payment.payment_date')
        );

        const where = {
            tenant_id: tenantId,

            [Op.and]: [
                sequelize.where(dateExpression, {
                    [Op.between]: [startDate, endDate]
                })
            ]
        };

        const accountWhere = {
            tenant_id: tenantId
        };

        const filters = {};

        // ======================================
        // ADVANCED FILTERS
        // ======================================

        for (const field of ID_FILTERS) {
            const value = req.query[field];

            if (value === undefined || value === '') {
                continue;
            }

            if (
                typeof value !== 'string' ||
                !/^\d+$/.test(value)
            ) {
                return sendError(
                    res,
                    400,
                    `Invalid ${field}`
                );
            }

            const id = Number(value);

            if (!Number.isSafeInteger(id) || id <= 0) {
                return sendError(
                    res,
                    400,
                    `Invalid ${field}`
                );
            }

            filters[field] = id;

            if (
                field === 'portfolio_id' ||
                field === 'client_id'
            ) {
                accountWhere[field] = id;
            } else {
                where[field] = id;
            }
        }

        if (req.query.payment_method !== undefined &&
            req.query.payment_method !== '') {

            if (typeof req.query.payment_method !== 'string') {
                return sendError(
                    res,
                    400,
                    'Invalid payment method'
                );
            }

            const method =
                req.query.payment_method.toUpperCase();

            if (!PAYMENT_METHODS.includes(method)) {
                return sendError(
                    res,
                    400,
                    'Invalid payment method'
                );
            }

            where.payment_method = method;
            filters.payment_method = method;
        }

        const accountFilterActive =
            filters.portfolio_id !== undefined ||
            filters.client_id !== undefined;

        // ======================================
        // COMMON QUERY OPTIONS
        // ======================================

        const baseOptions = () => ({
            where,

            include: [
                {
                    model: Account,
                    as: 'account',
                    attributes: [],
                    where: accountWhere,
                    required: accountFilterActive
                }
            ],

            raw: true,
            subQuery: false
        });

        const totalAmountExpression = fn(
            'COALESCE',
            fn('SUM', col('Payment.amount')),
            0
        );

        const transactionCountExpression = fn(
            'COUNT',
            col('Payment.payment_id')
        );

        const aggregateAttributes = () => [
            [
                totalAmountExpression,
                'total_collected'
            ],
            [
                transactionCountExpression,
                'total_transactions'
            ]
        ];

        // ======================================
        // GROUPED ANALYTICS HELPER
        // ======================================

        const groupPayments = async (
            expression,
            alias,
            transaction
        ) => {
            return Payment.findAll({
                ...baseOptions(),

                attributes: [
                    [expression, alias],
                    ...aggregateAttributes()
                ],

                group: [expression],
                transaction
            });
        };

        // ======================================
        // RESOLVE GROUP NAMES
        // ======================================

        const resolveNames = async ({
            rows,
            model,
            idField,
            nameFields,
            fallback,
            nullLabel,
            transaction
        }) => {
            const ids = [
                ...new Set(
                    rows
                        .map(row => row[idField])
                        .filter(id => id != null)
                )
            ];

            const records = ids.length
                ? await model.findAll({
                    where: {
                        tenant_id: tenantId,

                        [idField]: {
                            [Op.in]: ids
                        }
                    },

                    attributes: [
                        idField,
                        ...nameFields
                    ],

                    raw: true,
                    transaction
                })
                : [];

            const lookup = new Map(
                records.map(record => [
                    String(record[idField]),

                    nameFields
                        .map(field => record[field])
                        .filter(Boolean)
                        .join(' ')
                ])
            );

            return rows.map(row => {
                const id = row[idField];

                return {
                    [idField]: id,

                    name: id == null
                        ? nullLabel
                        : lookup.get(String(id)) ||
                          `${fallback} #${id}`,

                    total_collected: money(
                        row.total_collected
                    ),

                    total_transactions: Number(
                        row.total_transactions || 0
                    )
                };
            }).sort(
                (a, b) =>
                    b.total_collected - a.total_collected
            );
        };

        // ======================================
        // CONSISTENT ANALYTICS SNAPSHOT
        // ======================================

        const analytics = await sequelize.transaction(
            {
                isolationLevel: 'REPEATABLE READ'
            },
            async (transaction) => {

                // ==============================
                // SUMMARY
                // ==============================

                const summaryRow = await Payment.findOne({
                    ...baseOptions(),

                    attributes: [
                        ...aggregateAttributes(),

                        [
                            fn(
                                'COALESCE',
                                fn(
                                    'AVG',
                                    col('Payment.amount')
                                ),
                                0
                            ),
                            'average_payment'
                        ],

                        [
                            literal(
                                'COUNT(DISTINCT `Payment`.`account_id`)'
                            ),
                            'unique_paying_accounts'
                        ]
                    ],

                    transaction
                });

                const summary = {
                    total_collected: money(
                        summaryRow?.total_collected
                    ),

                    total_transactions: Number(
                        summaryRow?.total_transactions || 0
                    ),

                    average_payment: money(
                        summaryRow?.average_payment
                    ),

                    unique_paying_accounts: Number(
                        summaryRow?.unique_paying_accounts || 0
                    )
                };

                // ==============================
                // DAILY COLLECTION TRENDS
                // ==============================

                const dailyRows = await groupPayments(
                    dateExpression,
                    'date',
                    transaction
                );

                const dailyLookup = new Map(
                    dailyRows.map(row => [
                        String(row.date).slice(0, 10),
                        row
                    ])
                );

                const dailyCollections = [];

                // Include dates with no payments.
                for (
                    let date = startDate;
                    date <= endDate;
                    date = nextDate(date)
                ) {
                    const row = dailyLookup.get(date);

                    dailyCollections.push({
                        date,

                        total_collected: money(
                            row?.total_collected
                        ),

                        total_transactions: Number(
                            row?.total_transactions || 0
                        )
                    });
                }

                // ==============================
                // MONTHLY COLLECTION TRENDS
                // ==============================

                const monthExpression = fn(
                    'DATE_FORMAT',
                    col('Payment.payment_date'),
                    '%Y-%m'
                );

                const monthlyRows = await groupPayments(
                    monthExpression,
                    'month',
                    transaction
                );

                const monthlyLookup = new Map(
                    monthlyRows.map(row => [
                        row.month,
                        row
                    ])
                );

                const months = [
                    ...new Set(
                        dailyCollections.map(
                            row => row.date.slice(0, 7)
                        )
                    )
                ];

                const monthlyCollections = months.map(
                    month => ({
                        month,

                        total_collected: money(
                            monthlyLookup.get(month)
                                ?.total_collected
                        ),

                        total_transactions: Number(
                            monthlyLookup.get(month)
                                ?.total_transactions || 0
                        )
                    })
                );

                // ==============================
                // PAYMENT METHODS
                // ==============================

                const methodRows = await groupPayments(
                    col('Payment.payment_method'),
                    'payment_method',
                    transaction
                );

                const methodLookup = new Map(
                    methodRows.map(row => [
                        row.payment_method,
                        row
                    ])
                );

                const paymentMethods = PAYMENT_METHODS.map(
                    method => {
                        const row = methodLookup.get(method);

                        const collected = money(
                            row?.total_collected
                        );

                        const transactions = Number(
                            row?.total_transactions || 0
                        );

                        return {
                            payment_method: method,

                            name: METHOD_LABELS[method],

                            total_collected: collected,

                            total_transactions: transactions,

                            amount_percentage:
                                summary.total_collected > 0
                                    ? money(
                                        collected /
                                        summary.total_collected *
                                        100
                                    )
                                    : 0,

                            transaction_percentage:
                                summary.total_transactions > 0
                                    ? money(
                                        transactions /
                                        summary.total_transactions *
                                        100
                                    )
                                    : 0
                        };
                    }
                );

                // ==============================
                // TEAM PERFORMANCE
                // ==============================

                const teamRows = await groupPayments(
                    col('Payment.team_id'),
                    'team_id',
                    transaction
                );

                const teamPerformance = await resolveNames({
                    rows: teamRows,
                    model: Team,
                    idField: 'team_id',
                    nameFields: ['team_name'],
                    fallback: 'Team',
                    nullLabel: 'Unassigned Team',
                    transaction
                });

                // ==============================
                // AGENT PERFORMANCE
                // ==============================

                const agentRows = await groupPayments(
                    col('Payment.agent_id'),
                    'agent_id',
                    transaction
                );

                const agentPerformance = await resolveNames({
                    rows: agentRows,
                    model: Agent,
                    idField: 'agent_id',

                    nameFields: [
                        'first_name',
                        'last_name'
                    ],

                    fallback: 'Agent',
                    nullLabel: 'Unassigned Agent',
                    transaction
                });

                // ==============================
                // CAMPAIGN PERFORMANCE
                // ==============================

                const campaignRows = await groupPayments(
                    col('Payment.campaign_id'),
                    'campaign_id',
                    transaction
                );

                const campaignPerformance =
                    await resolveNames({
                        rows: campaignRows,
                        model: Campaign,
                        idField: 'campaign_id',
                        nameFields: ['campaign_name'],
                        fallback: 'Campaign',
                        nullLabel: 'No Campaign',
                        transaction
                    });

                // ==============================
                // PORTFOLIO PERFORMANCE
                // ==============================

                const portfolioRows = await groupPayments(
                    col('account.portfolio_id'),
                    'portfolio_id',
                    transaction
                );

                const portfolioPerformance =
                    await resolveNames({
                        rows: portfolioRows,
                        model: Portfolio,
                        idField: 'portfolio_id',
                        nameFields: ['portfolio_name'],
                        fallback: 'Portfolio',
                        nullLabel: 'Unknown Portfolio',
                        transaction
                    });

                // ==============================
                // CLIENT PERFORMANCE
                // ==============================

                const clientRows = await groupPayments(
                    col('account.client_id'),
                    'client_id',
                    transaction
                );

                const clientPerformance =
                    await resolveNames({
                        rows: clientRows,
                        model: Client,
                        idField: 'client_id',
                        nameFields: ['client_name'],
                        fallback: 'Client',
                        nullLabel: 'Unknown Client',
                        transaction
                    });

                // ==============================
                // ANALYTICS RESPONSE
                // ==============================

                return {
                    filters: {
                        start_date: startDate,
                        end_date: endDate,
                        ...filters
                    },

                    currency: 'KES',

                    timezone: 'Africa/Nairobi',

                    summary,

                    daily_collections: dailyCollections,

                    monthly_collections: monthlyCollections,

                    payment_methods: paymentMethods,

                    team_performance: teamPerformance,

                    agent_performance: agentPerformance,

                    campaign_performance: campaignPerformance,

                    portfolio_performance: portfolioPerformance,

                    client_performance: clientPerformance,

                    attribution: {
                        team: 'PAYMENT_SNAPSHOT',
                        agent: 'PAYMENT_SNAPSHOT',
                        campaign: 'PAYMENT_SNAPSHOT',
                        portfolio: 'CURRENT_ACCOUNT',
                        client: 'CURRENT_ACCOUNT'
                    }
                };
            }
        );

        return res.status(200).json({
            success: true,
            data: analytics
        });

    } catch (error) {
        console.error(
            'Get payment analytics error:',
            error
        );

        return sendError(
            res,
            500,
            'Unable to retrieve payment analytics'
        );
    }
};

module.exports = {
    getPaymentAnalytics
};
