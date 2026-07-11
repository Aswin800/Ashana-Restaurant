const { FoodItem } = require('../models/index');
const axios = require('axios');

// Predefined knowledge answers
const openingHours = "Ashana Restaurant is open daily from 11:00 AM to 11:00 PM. We serve fresh, authentic delicacies for lunch and dinner.";
const spiceLevels = "We customize our spice levels for almost all dishes: \n- **Mild**: Rich flavors with negligible heat.\n- **Medium**: A balanced, pleasant warmth.\n- **Spicy**: Authentic Southern heat (perfect for Chettinad curry lovers!).";
const orderingGuide = "Ordering is simple! \n1. Browse our menu and click 'Add to Cart' on your favorite items.\n2. Tap the Cart icon in the navigation bar to see your item breakdown.\n3. Apply any active coupons (like your Birthday or Referral discount) and choose between 'Dine-In' or 'Delivery'.\n4. Submit payment to track your order in real-time!";

const handleChatQuery = async (req, res) => {
  const { message } = req.body;
  if (!message || message.trim() === '') {
    return res.status(400).json({ success: false, message: 'Message is required' });
  }

  const query = message.toLowerCase().trim();

  // If Gemini API Key is available, use it for conversational answers
  if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim() !== '') {
    try {
      const allDishes = await FoodItem.find({ availability: true });
      const dishContext = allDishes.map(d => `${d.name} (${d.category}, ${d.type}) - ₹${d.price}: ${d.description}. Ingredients: ${d.ingredients ? d.ingredients.join(', ') : 'N/A'}`).join('\n');

      const systemPrompt = `You are "Ashana", a warm and helpful AI chatbot for Ashana Restaurant.
Here is the restaurant menu and pricing information:
${dishContext}
Opening hours: ${openingHours}
Spice levels: ${spiceLevels}
How to order: ${orderingGuide}

Answer customer inquiries professionally, warmly, and enthusiastically. Recommend specific dishes from the menu above. Suggest combos or best-sellers. If the customer asks about ingredients or pricing, check the list above. Keep replies concise and formatted in markdown.`;

      const response = await axios.post(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`, {
        contents: [
          { role: 'user', parts: [{ text: `${systemPrompt}\n\nCustomer: ${message}` }] }
        ]
      });

      if (response.data && response.data.candidates && response.data.candidates[0].content) {
        const text = response.data.candidates[0].content.parts[0].text;
        return res.status(200).json({ success: true, response: text });
      }
    } catch (err) {
      console.warn("Gemini API call failed, falling back to local chat engine:", err.message);
    }
  }

  // Fallback: Custom keyword-matching AI engine
  try {
    const dishes = await FoodItem.find({ availability: true });
    let reply = "";

    // 1. Check opening hours
    if (query.includes('hour') || query.includes('time') || query.includes('open') || query.includes('close')) {
      reply = `${openingHours}\n\nCan I help you recommend a dish for your next visit?`;
    }
    // 2. Check spice levels
    else if (query.includes('spice') || query.includes('spicy') || query.includes('hot') || query.includes('chettinad')) {
      reply = `${spiceLevels}\n\nWhich spice level do you prefer?`;
    }
    // 3. Check ordering guide
    else if (query.includes('order') || query.includes('buy') || query.includes('checkout') || query.includes('cart') || query.includes('how to')) {
      reply = orderingGuide;
    }
    // 4. Recommend dishes or best sellers
    else if (query.includes('recommend') || query.includes('suggest') || query.includes('best') || query.includes('special') || query.includes('popular') || query.includes('combo')) {
      const mainDishes = dishes.filter(d => d.category !== 'Drinks' && d.category !== 'Dessert');
      const randomDishes = mainDishes.sort(() => 0.5 - Math.random()).slice(0, 3);
      
      reply = `Here are some of our **best-selling specialties** at Ashana:\n\n` +
        randomDishes.map(d => `- **${d.name}** (₹${d.price}): ${d.description} *(Category: ${d.category})*`).join('\n') +
        `\n\nWould you like me to suggest some combos or sweets/desserts to go with these?`;
    }
    // 5. Query category specific
    else if (query.includes('veg') || query.includes('chicken') || query.includes('sweet') || query.includes('dessert') || query.includes('drink') || query.includes('beverage') || query.includes('breakfast') || query.includes('lunch') || query.includes('dinner')) {
      let filtered = [];
      let catName = "";

      if (query.includes('veg')) {
        filtered = dishes.filter(d => d.type && d.type.toLowerCase() === 'veg');
        catName = "Vegetarian";
      } else if (query.includes('chicken')) {
        filtered = dishes.filter(d => d.name.toLowerCase().includes('chicken'));
        catName = "Chicken";
      } else if (query.includes('sweet') || query.includes('dessert')) {
        filtered = dishes.filter(d => d.category.toLowerCase().includes('sweet') || d.category.toLowerCase().includes('dessert'));
        catName = "Sweets & Desserts";
      } else if (query.includes('drink') || query.includes('beverage')) {
        filtered = dishes.filter(d => d.category.toLowerCase().includes('drink') || d.category.toLowerCase().includes('beverage'));
        catName = "Drinks & Beverages";
      } else if (query.includes('breakfast')) {
        filtered = dishes.filter(d => d.category.toLowerCase().includes('breakfast'));
        catName = "Breakfast";
      } else if (query.includes('lunch') || query.includes('dinner')) {
        filtered = dishes.filter(d => d.category.toLowerCase().includes('lunch') || d.category.toLowerCase().includes('dinner'));
        catName = "Lunch/Dinner";
      }

      if (filtered.length > 0) {
        const list = filtered.slice(0, 4);
        reply = `Here are some popular **${catName}** items on our menu:\n\n` +
          list.map(d => `- **${d.name}** (₹${d.price}): ${d.description}`).join('\n');
      } else {
        reply = `I couldn't find any specific matches for that category, but we have a wide range of authentic South Indian dishes. Feel free to search our Menu page!`;
      }
    }
    // 6. Specific dish search
    else {
      // Find matches in item names
      const match = dishes.find(d => query.includes(d.name.toLowerCase()) || d.name.toLowerCase().includes(query));
      if (match) {
        reply = `**${match.name}** is on our menu for **₹${match.price}**.\n\n` +
          `*Description*: ${match.description}\n` +
          `*Ingredients*: ${match.ingredients ? match.ingredients.join(', ') : 'Fresh local spices'}\n` +
          `*Dietary Info*: ${match.type ? match.type.toUpperCase() : 'Veg'}\n\n` +
          `Would you like to add it to your order? Just look it up on the menu page!`;
      } else {
        reply = `Hello! I'm **Ashana**, your restaurant assistant. I can help recommend dishes, check prices, explain ingredients or spice levels, and guide you through ordering.\n\nTry asking me: \n- *"What are your opening hours?"*\n- *"Show me your best-selling chicken dishes"* \n- *"Explain the spice levels"*`;
      }
    }

    res.status(200).json({ success: true, response: reply });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server chatbot error' });
  }
};

module.exports = { handleChatQuery };
