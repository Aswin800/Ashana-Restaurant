const fs = require('fs');
const path = require('path');
const { FoodItem, AuditLog } = require('../models/index');
const { getIsConnectedToMongo } = require('../config/db');

// Seeding helper to load initial items from Ashana_Dataset.json
const seedMenuIfNeeded = async () => {
  const count = await FoodItem.countDocuments();
  const missingIngredients = await FoodItem.findOne({ ingredients: { $exists: false } });

  if (count === 0 || missingIngredients) {
    console.log('Seeding/Re-seeding initial dishes from static JSON dataset...');
    try {
      if (missingIngredients) {
        console.log('Detected dishes without ingredients list. Re-seeding database...');
        await FoodItem.deleteMany({});
      }
      const filePath = path.join(__dirname, '../../data/Ashana_Dataset.json');
      if (fs.existsSync(filePath)) {
        const fileContent = fs.readFileSync(filePath, 'utf8');
        const rawItems = JSON.parse(fileContent);
        for (const item of rawItems) {
          await FoodItem.create({
            name: item.name,
            description: item.description,
            category: item.category,
            type: item.type,
            price: item.price,
            image: item.image,
            ingredients: item.ingredients || [],
            availability: true
          });
        }
        console.log(`Seeded ${rawItems.length} dishes successfully.`);
      } else {
        console.warn(`Dataset file not found at ${filePath}. Skipping seed.`);
      }
    } catch (e) {
      console.error('Error seeding dishes:', e.message);
    }
  }
};

// @desc    Get all menu items
// @route   GET /api/menu
// @access  Public
const getMenu = async (req, res) => {
  try {
    if (!getIsConnectedToMongo()) {
      console.warn('MongoDB is not connected. Serving menu from static JSON dataset.');
      const filePath = path.join(__dirname, '../data/fooditems.json');
      if (fs.existsSync(filePath)) {
        const fileContent = fs.readFileSync(filePath, 'utf8');
        const menu = JSON.parse(fileContent);
        return res.status(200).json({
          success: true,
          count: menu.length,
          menu
        });
      }
    }
    await seedMenuIfNeeded();
    const menu = await FoodItem.find();
    res.status(200).json({
      success: true,
      count: menu.length,
      menu
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error loading menu' });
  }
};

// @desc    Create a food item
// @route   POST /api/menu
// @access  Private/Admin
const createFoodItem = async (req, res) => {
  const { name, description, category, type, price, image, availability, ingredients } = req.body;

  if (!name || !description || !category || !type || price === undefined) {
    return res.status(400).json({ success: false, message: 'Please provide name, description, category, type, and price' });
  }

  try {
    const dish = await FoodItem.create({
      name,
      description,
      category,
      type,
      price: parseFloat(price),
      image: image || 'Images/placeholder.png',
      ingredients: Array.isArray(ingredients) ? ingredients : [],
      availability: availability === undefined ? true : availability
    });

    // Log admin action
    await AuditLog.create({
      admin: req.user._id,
      action: 'ADD_FOOD_ITEM',
      details: `Added new dish "${name}" to category "${category}" priced at ₹${price}`
    });

    res.status(201).json({
      success: true,
      dish
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server error creating food item' });
  }
};

// @desc    Update a food item
// @route   PUT /api/menu/:id
// @access  Private/Admin
const updateFoodItem = async (req, res) => {
  const { name, description, category, type, price, image, availability, ingredients } = req.body;
  const foodId = req.params.id;

  try {
    const originalDish = await FoodItem.findById(foodId);
    if (!originalDish) {
      return res.status(404).json({ success: false, message: 'Food item not found' });
    }

    const updates = {};
    if (name) updates.name = name;
    if (description) updates.description = description;
    if (category) updates.category = category;
    if (type) updates.type = type;
    if (price !== undefined) updates.price = parseFloat(price);
    if (image) updates.image = image;
    if (availability !== undefined) updates.availability = availability;
    if (ingredients !== undefined) updates.ingredients = Array.isArray(ingredients) ? ingredients : [];

    const dish = await FoodItem.findByIdAndUpdate(foodId, { $set: updates }, { new: true });

    // Log admin action
    await AuditLog.create({
      admin: req.user._id,
      action: 'UPDATE_FOOD_ITEM',
      details: `Updated details for dish "${dish.name}" (ID: ${foodId})`
    });

    res.status(200).json({
      success: true,
      dish
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server error updating food item' });
  }
};

// @desc    Delete a food item
// @route   DELETE /api/menu/:id
// @access  Private/Admin
const deleteFoodItem = async (req, res) => {
  const foodId = req.params.id;

  try {
    const dish = await FoodItem.findById(foodId);
    if (!dish) {
      return res.status(404).json({ success: false, message: 'Food item not found' });
    }

    await FoodItem.findByIdAndDelete(foodId);

    // Log admin action
    await AuditLog.create({
      admin: req.user._id,
      action: 'DELETE_FOOD_ITEM',
      details: `Deleted dish "${dish.name}" (ID: ${foodId}) from menu`
    });

    res.status(200).json({
      success: true,
      message: 'Food item deleted successfully'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server error deleting food item' });
  }
};

module.exports = {
  getMenu,
  createFoodItem,
  updateFoodItem,
  deleteFoodItem
};
