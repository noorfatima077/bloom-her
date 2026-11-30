const express = require('express');
const { getOrders, createOrder, updateOrderStatus } = require('../controllers/orderController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect); // every order route requires login

router.route('/').get(getOrders).post(createOrder);
router.patch('/:id/status', updateOrderStatus);

module.exports = router;