const express = require('express');
const router = express.Router();
const { getGallery, createGalleryItem, deleteGalleryItem } = require('../controllers/galleryController');
const { protect, admin } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.route('/')
  .get(getGallery)
  .post(protect, admin, upload.single('image'), createGalleryItem);

router.route('/:id')
  .delete(protect, admin, deleteGalleryItem);

module.exports = router;
