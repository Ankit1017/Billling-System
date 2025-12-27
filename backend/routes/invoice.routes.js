const express = require('express');
const router = express.Router();
const controller = require('../controllers/invoice.controller');
router.post('/', controller.create);
router.get('/', controller.findAll);
router.get('/:id', controller.findOne);
router.get('/:id/download', controller.download);
router.put('/:id', controller.update);
module.exports = router;
