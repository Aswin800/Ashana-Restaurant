const express = require('express');
const router = express.Router();
const { getMenu, createFoodItem, updateFoodItem, deleteFoodItem } = require('../controllers/menuController');
const { protect, admin } = require('../middleware/auth');

router.route('/')
  .get(getMenu)
  .post(protect, admin, createFoodItem);

router.route('/:id')
  .put(protect, admin, updateFoodItem)
  .delete(protect, admin, deleteFoodItem);

module.exports = router;
