const CompanyProfile = require('../models/companyProfile.model');
// Get the company profile
exports.get = async (req, res) => {
    try {
        const profile = await CompanyProfile.findById('main_profile');
        if (!profile) return res.status(404).json({ message: 'Company profile not found.' });
        res.status(200).json(profile);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
// Create or Update the company profile
exports.update = async (req, res) => {
    try {
        const profile = await CompanyProfile.findByIdAndUpdate('main_profile', req.body, { new: true, upsert: true });
        res.status(200).json(profile);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};
