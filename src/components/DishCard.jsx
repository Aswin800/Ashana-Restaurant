import React, { useState } from 'react'
import { Info, X, Leaf, Flame, Sparkles } from 'lucide-react'

function DishCard({ dish }) {
  const [showModal, setShowModal] = useState(false)
  const [added, setAdded] = useState(false)

  const isVeg = dish.type ? dish.type.toLowerCase() === 'veg' : true;
  
  // Audited clean images in the project
  const cleanImages = [
    'images/breakfast/masala-dosa.png',
    'images/dessert/elaneer-payasam.png',
    'images/drinks/filter-coffee.png',
    'images/drinks/fresh-lime-soda.png',
    'images/drinks/mango-juice.png',
    'images/lunch/chicken-biryani.png',
    'images/lunch/mini-meals.png',
    'images/sweets/gulab-jamun.png'
  ];
  const isCleanImage = dish.image ? cleanImages.includes(dish.image.toLowerCase()) : false;
  const imagePositionClass = isCleanImage ? 'object-center' : 'object-bottom';

  const handleAddToCart = (e) => {
    if (e) e.stopPropagation();
    const cart = JSON.parse(localStorage.getItem('ashana_cart') || '[]');
    const id = dish._id || dish.id;
    const existing = cart.find(item => item.id === id);

    if (existing) {
      existing.quantity += 1;
    } else {
      cart.push({
        id: id,
        name: dish.name,
        price: dish.price,
        image: dish.image,
        quantity: 1
      });
    }

    localStorage.setItem('ashana_cart', JSON.stringify(cart));
    window.dispatchEvent(new Event('cartUpdated'));

    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  };

  return (
    <>
      {/* Dish Card */}
      <div 
        onClick={() => setShowModal(true)}
        className="group bg-white dark:bg-stone-900 rounded-2xl overflow-hidden shadow-md hover:shadow-xl hover:-translate-y-1 transition-all duration-350 cursor-pointer border border-stone-150 dark:border-stone-800 flex flex-col h-full animate-fade-in"
      >
        {/* Image Container */}
        <div className="relative pt-[68%] overflow-hidden bg-stone-950 shrink-0">
          <img 
            src={`/${dish.image}`} 
            alt={dish.name}
            className={`absolute inset-0 w-full h-full object-cover ${imagePositionClass} group-hover:scale-105 transition-transform duration-500 ease-out`}
            loading="lazy"
            onError={(e) => {
              e.target.src = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop&q=80';
            }}
          />
          
          {/* Card Badges */}
          <div className="absolute top-3 left-3 right-3 flex justify-between items-center pointer-events-none">
            {/* Veg / Non-Veg Indicator */}
            <span className={`flex items-center gap-1 text-[11px] font-bold tracking-wide uppercase px-2.5 py-1 rounded-full shadow-md backdrop-blur-md text-white ${
              isVeg 
                ? 'bg-emerald-600/90 border border-emerald-500/20' 
                : 'bg-rose-700/90 border border-rose-600/20'
            }`}>
              {isVeg ? (
                <>
                  <Leaf className="h-3 w-3 shrink-0" />
                  <span>Veg</span>
                </>
              ) : (
                <>
                  <Flame className="h-3 w-3 shrink-0" />
                  <span>Non-Veg</span>
                </>
              )}
            </span>

            {/* Price Badge */}
            <span className="bg-stone-900/90 border border-stone-700/30 text-brand-400 font-extrabold text-sm px-3 py-1 rounded-full shadow-md backdrop-blur-md">
              ₹{dish.price}
            </span>
          </div>
          
          {/* Subtle Hover Action Overlay */}
          <div className="absolute inset-0 bg-stone-900/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
            <span className="bg-white/95 text-stone-900 text-xs font-bold uppercase tracking-wider px-4 py-2 rounded-full shadow-lg transform translate-y-4 group-hover:translate-y-0 transition-transform duration-350 flex items-center gap-1.5">
              <Info className="h-3.5 w-3.5" />
              Quick View
            </span>
          </div>
        </div>

        {/* Content Details */}
        <div className="p-5 flex flex-col justify-between flex-grow">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[10px] uppercase font-bold tracking-widest text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-950/40 px-2 py-0.5 rounded">
                {dish.category}
              </span>
            </div>
            
            <h3 className="font-serif text-lg font-bold text-stone-900 dark:text-stone-100 line-clamp-1 group-hover:text-brand-600 transition-colors duration-200">
              {dish.name}
            </h3>
            
            <p className="text-xs text-stone-500 dark:text-stone-400 line-clamp-2 mt-2 leading-relaxed">
              {dish.description}
            </p>
          </div>

          {/* Bottom section showing ingredients & quick add button */}
          <div className="border-t border-stone-100 dark:border-stone-800 mt-4 pt-3 flex items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1">
              {dish.ingredients && dish.ingredients.slice(0, 2).map((ing, idx) => (
                <span 
                  key={idx} 
                  className="text-[9px] text-stone-550 dark:text-stone-405 bg-stone-100 dark:bg-stone-800 px-2 py-0.5 rounded-md"
                >
                  {ing}
                </span>
              ))}
            </div>

            <button
              onClick={handleAddToCart}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all duration-300 ${
                added 
                  ? 'bg-emerald-600 text-white font-extrabold shadow-sm' 
                  : 'bg-brand-500 hover:bg-brand-600 text-white font-bold shadow-sm'
              }`}
            >
              {added ? 'Added ✓' : '+ Add'}
            </button>
          </div>
        </div>
      </div>

      {/* Dish Detailed Modal Overlay */}
      {showModal && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 backdrop-blur-sm p-4 animate-fade-in"
          onClick={() => setShowModal(false)}
        >
          <div 
            className="bg-white dark:bg-stone-900 rounded-3xl overflow-hidden shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col relative animate-scale-in border dark:border-stone-800"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button 
              onClick={() => setShowModal(false)}
              className="absolute top-4 right-4 z-10 p-2 rounded-full bg-white/90 dark:bg-stone-800/90 shadow-md text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white hover:bg-white dark:hover:bg-stone-700 transition-colors focus:outline-none"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Modal Body Container (Scrollable) */}
            <div className="overflow-y-auto">
              {/* Cover Image */}
              <div className="relative h-64 sm:h-80 bg-stone-100 dark:bg-stone-950">
                <img 
                  src={`/${dish.image}`} 
                  alt={dish.name}
                  className={`w-full h-full object-cover ${imagePositionClass}`}
                  onError={(e) => {
                    e.target.src = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&auto=format&fit=crop&q=80';
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent"></div>
                <div className="absolute bottom-6 left-6 right-6 text-white">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs uppercase font-extrabold tracking-widest text-brand-400">
                      {dish.category}
                    </span>
                    <span className="text-stone-300">•</span>
                    <span className="text-xs font-semibold">{dish.id}</span>
                  </div>
                  <h2 className="font-serif text-2xl sm:text-3xl font-extrabold tracking-wide">
                    {dish.name}
                  </h2>
                </div>
              </div>

              {/* Specs & Description */}
              <div className="p-6 sm:p-8">
                {/* Meta details row */}
                <div className="flex flex-wrap items-center gap-4 mb-6">
                  <span className="text-2xl font-extrabold text-brand-600 dark:text-brand-400">
                    ₹{dish.price}
                  </span>
                  
                  <div className="h-5 w-px bg-stone-200 dark:bg-stone-800"></div>

                  <span className={`flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full text-white ${
                    isVeg ? 'bg-emerald-600' : 'bg-rose-700'
                  }`}>
                    {isVeg ? (
                      <>
                        <Leaf className="h-3.5 w-3.5" />
                        <span>Vegetarian</span>
                      </>
                    ) : (
                      <>
                        <Flame className="h-3.5 w-3.5" />
                        <span>Non-Vegetarian</span>
                      </>
                    )}
                  </span>
                </div>

                {/* Description */}
                <div className="mb-6">
                  <h4 className="font-serif text-base font-bold text-stone-900 dark:text-stone-100 border-b border-stone-100 dark:border-stone-800 pb-2 mb-3">
                    About this Dish
                  </h4>
                  <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed font-sans">
                    {dish.description}
                  </p>
                </div>

                {/* Ingredients List */}
                {dish.ingredients && dish.ingredients.length > 0 && (
                  <div>
                    <h4 className="font-serif text-base font-bold text-stone-900 dark:text-stone-100 border-b border-stone-100 dark:border-stone-800 pb-2 mb-3 flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-gold-500" />
                      Ingredients used
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {dish.ingredients.map((ing, idx) => (
                        <span 
                          key={idx} 
                          className="text-xs text-stone-700 dark:text-stone-200 bg-gold-50 dark:bg-stone-805 border border-gold-200 dark:border-stone-750 px-3.5 py-1.5 rounded-full font-medium"
                        >
                          {ing}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
            
            {/* Modal Actions Footer */}
            <div className="p-4 bg-stone-50 dark:bg-stone-850 border-t border-stone-100 dark:border-stone-800 flex justify-end">
              <button 
                onClick={handleAddToCart}
                className={`px-6 py-2.5 font-semibold rounded-xl text-sm transition-colors shadow-md mr-3 ${
                  added ? 'bg-emerald-600 text-white' : 'bg-brand-500 hover:bg-brand-600 text-white'
                }`}
              >
                {added ? 'Added! ✓' : 'Add to Cart'}
              </button>
              <button 
                onClick={() => setShowModal(false)}
                className="px-6 py-2.5 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-sm font-semibold transition-colors shadow-md border dark:border-stone-700"
              >
                Close View
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default DishCard
