const express = require('express');
const router = express.Router();
const controller = require('../controllers/product.controller');
router.post('/', controller.create);
router.get('/', controller.findAll);
router.get('/search', controller.search);
router.put('/:id', controller.update);
module.exports = router;
