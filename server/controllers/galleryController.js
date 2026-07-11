const { Gallery, AuditLog } = require('../models/index');

// @desc    Get all gallery items
// @route   GET /api/gallery
// @access  Public
const getGallery = async (req, res) => {
  try {
    const items = await Gallery.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: items.length, gallery: items });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error loading gallery' });
  }
};

// @desc    Create a gallery item
// @route   POST /api/gallery
// @access  Private/Admin
const createGalleryItem = async (req, res) => {
  const { title, description } = req.body;
  let imageUrl = req.body.imageUrl;

  if (req.file) {
    imageUrl = `uploads/${req.file.filename}`;
  }

  if (!title || !imageUrl) {
    return res.status(400).json({ success: false, message: 'Please provide a title and image URL/path' });
  }

  try {
    const item = await Gallery.create({
      title,
      description: description || '',
      imageUrl
    });

    await AuditLog.create({
      admin: req.user._id,
      action: 'ADD_GALLERY_ITEM',
      details: `Added new gallery photo "${title}"`
    });

    res.status(201).json({ success: true, gallery: item });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server error creating gallery item' });
  }
};

// @desc    Delete a gallery item
// @route   DELETE /api/gallery/:id
// @access  Private/Admin
const deleteGalleryItem = async (req, res) => {
  const { id } = req.params;

  try {
    const item = await Gallery.findById(id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Gallery item not found' });
    }

    await Gallery.findByIdAndDelete(id);

    await AuditLog.create({
      admin: req.user._id,
      action: 'DELETE_GALLERY_ITEM',
      details: `Deleted gallery photo "${item.title}"`
    });

    res.status(200).json({ success: true, message: 'Gallery item deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server error deleting gallery item' });
  }
};

module.exports = {
  getGallery,
  createGalleryItem,
  deleteGalleryItem
};
