const express = require('express');
const router = express.Router();
const controller = require('../controllers/settings.controller');
router.get('/', controller.get);
router.post('/', controller.update); // Using POST to create/update
module.exports = router;
