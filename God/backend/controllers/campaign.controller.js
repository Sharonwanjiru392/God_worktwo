const { Campaign } = require('../modules');


// =========================
// CREATE CAMPAIGN
// =========================

const createCampaign = async (req, res) => {
    try {

        const tenantId = req.user.tenantId;

        const {
            campaign_name,
            description,
            status,
            start_date,
            end_date
        } = req.body;


        if (!campaign_name) {
            return res.status(400).json({
                success: false,
                message: 'Campaign name is required'
            });
        }


        const campaign = await Campaign.create({

            tenant_id: tenantId,

            campaign_name,

            description: description || null,

            status: status || 'DRAFT',

            start_date: start_date || null,

            end_date: end_date || null

        });


        return res.status(201).json({

            success: true,

            message: 'Campaign created successfully',

            data: campaign

        });

    } catch (error) {

        console.error('Create campaign error:', error);

        return res.status(500).json({

            success: false,

            message: 'Failed to create campaign',

            error: error.message

        });

    }
};


// =========================
// GET ALL CAMPAIGNS
// =========================

const getCampaigns = async (req, res) => {
    try {

        const tenantId = req.user.tenantId;


        const campaigns = await Campaign.findAll({

            where: {
                tenant_id: tenantId
            },

            order: [
                ['created_at', 'DESC']
            ]

        });


        return res.status(200).json({

            success: true,

            data: campaigns

        });

    } catch (error) {

        console.error('Get campaigns error:', error);

        return res.status(500).json({

            success: false,

            message: 'Failed to fetch campaigns',

            error: error.message

        });

    }
};


// =========================
// GET ONE CAMPAIGN
// =========================

const getCampaignById = async (req, res) => {
    try {

        const tenantId = req.user.tenantId;

        const { id } = req.params;


        const campaign = await Campaign.findOne({

            where: {

                campaign_id: id,

                tenant_id: tenantId

            }

        });


        if (!campaign) {

            return res.status(404).json({

                success: false,

                message: 'Campaign not found'

            });

        }


        return res.status(200).json({

            success: true,

            data: campaign

        });

    } catch (error) {

        console.error('Get campaign error:', error);

        return res.status(500).json({

            success: false,

            message: 'Failed to fetch campaign',

            error: error.message

        });

    }
};


// =========================
// UPDATE CAMPAIGN
// =========================

const updateCampaign = async (req, res) => {
    try {

        const tenantId = req.user.tenantId;

        const { id } = req.params;


        const campaign = await Campaign.findOne({

            where: {

                campaign_id: id,

                tenant_id: tenantId

            }

        });


        if (!campaign) {

            return res.status(404).json({

                success: false,

                message: 'Campaign not found'

            });

        }


        const {
            campaign_name,
            description,
            status,
            start_date,
            end_date
        } = req.body;


        if (campaign_name !== undefined) {
            campaign.campaign_name = campaign_name;
        }

        if (description !== undefined) {
            campaign.description = description;
        }

        if (status !== undefined) {
            campaign.status = status;
        }

        if (start_date !== undefined) {
            campaign.start_date = start_date;
        }

        if (end_date !== undefined) {
            campaign.end_date = end_date;
        }


        await campaign.save();


        return res.status(200).json({

            success: true,

            message: 'Campaign updated successfully',

            data: campaign

        });

    } catch (error) {

        console.error('Update campaign error:', error);

        return res.status(500).json({

            success: false,

            message: 'Failed to update campaign',

            error: error.message

        });

    }
};


// =========================
// DELETE CAMPAIGN
// =========================

const deleteCampaign = async (req, res) => {
    try {

        const tenantId = req.user.tenantId;

        const { id } = req.params;


        const campaign = await Campaign.findOne({

            where: {

                campaign_id: id,

                tenant_id: tenantId

            }

        });


        if (!campaign) {

            return res.status(404).json({

                success: false,

                message: 'Campaign not found'

            });

        }


        await campaign.destroy();


        return res.status(200).json({

            success: true,

            message: 'Campaign deleted successfully'

        });

    } catch (error) {

        console.error('Delete campaign error:', error);

        return res.status(500).json({

            success: false,

            message: 'Failed to delete campaign',

            error: error.message

        });

    }
};


module.exports = {

    createCampaign,

    getCampaigns,

    getCampaignById,

    updateCampaign,

    deleteCampaign

};