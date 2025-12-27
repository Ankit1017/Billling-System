const express = require('express');
const router = express.Router();
const controller = require('../controllers/customer.controller');
router.post('/', controller.create);
router.get('/', controller.findAll);
router.get('/search', controller.search);
router.put('/:id', controller.update);   // All-fields replacement (PUT)
router.patch('/:id', controller.update); // Partial update (PATCH)
module.exports = router;
