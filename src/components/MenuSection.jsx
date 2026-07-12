import React, { useState, useEffect, useMemo } from 'react'
import { Search, Filter, ArrowUpDown, RotateCcw, Utensils, CheckCircle } from 'lucide-react'
import { getFilteredDishes } from '../services/api'
import DishCard from './DishCard'

function MenuSection({ pageCategory, title, subtitle, bannerImage }) {
  const [dishes, setDishes] = useState([])
  const [loading, setLoading] = useState(true)
  
  // Filtering & Sorting State
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedType, setSelectedType] = useState('All') // 'All', 'Veg', 'Non-Veg'
  const [sortBy, setSortBy] = useState('recommended') // 'recommended', 'price-low', 'price-high', 'name-asc'
  const [priceRange, setPriceRange] = useState(300) // Default max price slider limit

  // Voice Search Listening State
  const [isListening, setIsListening] = useState(false);

  // Load dishes
  useEffect(() => {
    async function fetchData() {
      setLoading(true)
      try {
        const allDishes = await getFilteredDishes({ category: pageCategory })
        setDishes(allDishes)
      } catch (err) {
        console.error("Error loading dishes:", err)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [pageCategory])

  // Get max price from dishes to dynamically configure the slider
  const maxAvailablePrice = useMemo(() => {
    if (dishes.length === 0) return 300
    const prices = dishes.map(d => typeof d.price === 'number' ? d.price : 0)
    return Math.max(...prices, 100)
  }, [dishes])

  // Adjust price range slider when dishes change
  useEffect(() => {
    setPriceRange(maxAvailablePrice)
  }, [maxAvailablePrice])

  // Client-side filtering & sorting for real-time reactive feedback
  const filteredDishes = useMemo(() => {
    let result = [...dishes]

    // 1. Filter by Name / Ingredients / Description
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim()
      result = result.filter(d => 
        d.name.toLowerCase().includes(q) || 
        d.description.toLowerCase().includes(q) ||
        (d.ingredients && d.ingredients.some(ing => ing.toLowerCase().includes(q)))
      )
    }

    // 2. Filter by Veg / Non-Veg
    if (selectedType !== 'All') {
      result = result.filter(d => d.type && d.type.toLowerCase() === selectedType.toLowerCase())
    }

    // 3. Filter by Price slider
    result = result.filter(d => d.price <= priceRange)

    // 4. Sorting
    if (sortBy === 'price-low') {
      result.sort((a, b) => a.price - b.price)
    } else if (sortBy === 'price-high') {
      result.sort((a, b) => b.price - a.price)
    } else if (sortBy === 'name-asc') {
      result.sort((a, b) => a.name.localeCompare(b.name))
    }

    return result
  }, [dishes, searchQuery, selectedType, priceRange, sortBy])

  // Voice Search Activation
  const toggleVoiceSearch = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Voice search is not supported in this browser. Please try Google Chrome.");
      return;
    }

    if (isListening) {
      setIsListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.onerror = (e) => {
      console.error("Speech Recognition Error:", e.error);
      setIsListening(false);
    };

    recognition.onresult = (event) => {
      const text = event.results[0][0].transcript;
      processVoiceCommand(text);
    };

    recognition.start();
  };

  const processVoiceCommand = (command) => {
    const clean = command.toLowerCase().trim();
    console.log("Voice input recognized:", clean);

    if (clean.startsWith('show ')) {
      setSearchQuery(clean.replace('show ', ''));
    } else if (clean.startsWith('search ')) {
      setSearchQuery(clean.replace('search ', ''));
    } else if (clean.includes('chicken dishes') || clean.includes('chicken')) {
      setSelectedType('Non-Veg');
      setSearchQuery('chicken');
    } else if (clean.includes('veg meals') || clean.includes('veg') || clean.includes('vegetarian')) {
      setSelectedType('Veg');
      setSearchQuery('');
    } else {
      setSearchQuery(clean);
    }
  };

  // Reset all filters helper
  const handleResetFilters = () => {
    setSearchQuery('')
    setSelectedType('All')
    setPriceRange(maxAvailablePrice)
    setSortBy('recommended')
  }

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-stone-950 text-stone-900 dark:text-stone-100">
      
      {/* Category Banner Hero */}
      <div className="relative bg-stone-900 text-white h-72 sm:h-96 flex items-center justify-center overflow-hidden">
        {/* Banner Image Backdrop */}
        <div className="absolute inset-0 z-0">
          <img 
            src={bannerImage || 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1600&auto=format&fit=crop&q=80'} 
            alt={title}
            className="w-full h-full object-cover opacity-35 scale-102 filter blur-[2px]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-stone-950/70 via-stone-900/60 to-stone-50 dark:to-stone-950"></div>
        </div>

        {/* Banner Info Content */}
        <div className="relative z-10 text-center px-4 max-w-3xl animate-fade-in-up mt-8">
          <span className="text-brand-400 font-bold uppercase tracking-[0.25em] text-xs sm:text-sm bg-brand-950/40 border border-brand-900/30 px-4 py-1.5 rounded-full backdrop-blur-md">
            Ashana Culinary Experience
          </span>
          <h1 className="font-serif text-4xl sm:text-6xl font-extrabold tracking-wide mt-4 text-white">
            {title}
          </h1>
          <p className="text-stone-300 text-sm sm:text-base mt-4 font-light max-w-2xl mx-auto leading-relaxed">
            {subtitle}
          </p>
        </div>
      </div>

      {/* Main Section Controls & Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        
        {/* Search, Filter, Sort Controls Panel */}
        <div className="bg-white dark:bg-stone-900 rounded-3xl shadow-md border border-stone-200/60 dark:border-stone-800 p-6 sm:p-8 -mt-20 relative z-20 mb-10 transition-all duration-300">
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
            
            {/* 1. Search Box */}
            <div className="lg:col-span-4 space-y-2">
              <label htmlFor="search" className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                Search Dishes
              </label>
              <div className="relative flex items-center">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                <input
                  id="search"
                  type="text"
                  placeholder="Search by dish name or ingredient..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-12 py-3 rounded-xl bg-stone-50 hover:bg-stone-100/50 focus:bg-white border border-stone-200 dark:bg-stone-850 dark:border-stone-750 dark:text-white focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-sm outline-none transition-all duration-200"
                />
                
                {/* Microphone Voice Search Button */}
                <button
                  type="button"
                  onClick={toggleVoiceSearch}
                  className={`absolute right-2 p-2 rounded-xl transition ${
                    isListening 
                      ? 'bg-rose-600 text-white animate-pulse' 
                      : 'text-stone-500 hover:bg-stone-200 dark:text-stone-300 dark:hover:bg-stone-800 hover:text-stone-805 cursor-pointer'
                  }`}
                  title="Search with Voice"
                >
                  <svg className="h-4.5 w-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                  </svg>
                </button>
              </div>
            </div>

            {/* 2. Food Preference Pills */}
            <div className="lg:col-span-3 space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 block">
                Food Preference
              </label>
              <div className="flex p-1 bg-stone-100 dark:bg-stone-950 rounded-xl">
                {['All', 'Veg', 'Non-Veg'].map((type) => (
                  <button
                    key={type}
                    onClick={() => setSelectedType(type)}
                    className={`flex-1 py-2 rounded-lg text-xs font-bold tracking-wide uppercase transition-all duration-200 cursor-pointer ${
                      selectedType === type
                        ? 'bg-white dark:bg-stone-800 text-stone-900 dark:text-white shadow-sm'
                        : 'text-stone-500 hover:text-stone-900 dark:text-stone-400'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            {/* 3. Price Slider */}
            <div className="lg:col-span-3 space-y-2">
              <div className="flex justify-between items-center">
                <label htmlFor="price" className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                  Max Budget
                </label>
                <span className="text-xs font-bold text-brand-600 dark:text-brand-400">₹{priceRange}</span>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-xs text-stone-400 font-bold">₹0</span>
                <input
                  id="price"
                  type="range"
                  min="0"
                  max={maxAvailablePrice}
                  value={priceRange}
                  onChange={(e) => setPriceRange(Number(e.target.value))}
                  className="w-full h-1.5 bg-stone-200 dark:bg-stone-770 rounded-lg appearance-none cursor-pointer accent-brand-500"
                />
                <span className="text-xs text-stone-400 font-bold">₹{maxAvailablePrice}</span>
              </div>
            </div>

            {/* 4. Sorting Selector */}
            <div className="lg:col-span-2 space-y-2">
              <label htmlFor="sort" className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                Sort By
              </label>
              <div className="relative">
                <ArrowUpDown className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-stone-400 pointer-events-none" />
                <select
                  id="sort"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="w-full pl-9 pr-3 py-3 rounded-xl bg-stone-50 dark:bg-stone-850 dark:text-white border border-stone-200 dark:border-stone-750 text-xs font-semibold outline-none appearance-none cursor-pointer transition-colors"
                >
                  <option value="recommended">Recommended</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                  <option value="name-asc">Alphabetical</option>
                </select>
              </div>
            </div>

          </div>

          {/* Active Filters Summary */}
          {(searchQuery || selectedType !== 'All' || sortBy !== 'recommended' || priceRange < maxAvailablePrice) && (
            <div className="flex flex-wrap items-center justify-between gap-4 mt-6 pt-5 border-t border-stone-100 dark:border-stone-800 animate-fade-in">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-stone-500 dark:text-stone-400 font-semibold">Active filters:</span>
                {searchQuery && (
                  <span className="text-xs bg-brand-50 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-900/35 text-brand-700 dark:text-brand-400 px-2.5 py-1 rounded-full flex items-center gap-1.5">
                    Query: "{searchQuery}"
                  </span>
                )}
                {selectedType !== 'All' && (
                  <span className="text-xs bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/35 text-emerald-700 dark:text-emerald-400 px-2.5 py-1 rounded-full flex items-center gap-1.5">
                    Preference: {selectedType}
                  </span>
                )}
                {priceRange < maxAvailablePrice && (
                  <span className="text-xs bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/35 text-amber-700 dark:text-amber-400 px-2.5 py-1 rounded-full flex items-center gap-1.5">
                    Budget: ≤ ₹{priceRange}
                  </span>
                )}
                {sortBy !== 'recommended' && (
                  <span className="text-xs bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-750 dark:text-stone-300 px-2.5 py-1 rounded-full flex items-center gap-1.5">
                    Sort: {sortBy}
                  </span>
                )}
              </div>
              <button
                onClick={handleResetFilters}
                className="flex items-center gap-1.5 text-xs text-stone-500 hover:text-brand-600 transition-colors font-bold uppercase tracking-wider cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Clear Filters
              </button>
            </div>
          )}

        </div>

        {/* Dish Count Display */}
        <div className="flex justify-between items-center mb-6">
          <p className="text-sm text-stone-500 dark:text-stone-450 font-medium">
            We found <span className="font-bold text-stone-900 dark:text-stone-100">{filteredDishes.length}</span> {filteredDishes.length === 1 ? 'dish' : 'dishes'} matches.
          </p>
          <div className="h-0.5 flex-grow mx-4 bg-stone-200/50 dark:bg-stone-800 hidden sm:block"></div>
          <span className="text-xs text-stone-400 font-bold uppercase tracking-widest">
            Category: {pageCategory}
          </span>
        </div>

        {/* Grid / Content State */}
        {loading ? (
          /* Skeleton Loading State */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {[1, 2, 3, 4, 5, 6].map((num) => (
              <div key={num} className="bg-white dark:bg-stone-900 rounded-2xl overflow-hidden shadow-sm border border-stone-100 dark:border-stone-800 h-96 animate-pulse">
                <div className="bg-stone-200 dark:bg-stone-800 h-52 w-full"></div>
                <div className="p-5 space-y-4">
                  <div className="h-4 bg-stone-200 dark:bg-stone-800 rounded w-1/4"></div>
                  <div className="h-6 bg-stone-200 dark:bg-stone-800 rounded w-3/4"></div>
                  <div className="space-y-2">
                    <div className="h-3 bg-stone-200 dark:bg-stone-800 rounded w-full"></div>
                    <div className="h-3 bg-stone-200 dark:bg-stone-800 rounded w-5/6"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : filteredDishes.length > 0 ? (
          /* Grid of Dishes */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredDishes.map((dish) => (
              <div key={dish.id || dish._id} className="h-full">
                <DishCard dish={dish} />
              </div>
            ))}
          </div>
        ) : (
          /* Empty State */
          <div className="bg-white dark:bg-stone-900 rounded-3xl border border-stone-200/60 dark:border-stone-800 p-12 text-center max-w-md mx-auto my-12 shadow-sm animate-scale-in">
            <div className="h-16 w-16 bg-brand-50 dark:bg-brand-950/30 text-brand-600 rounded-full flex items-center justify-center mx-auto mb-5">
              <Utensils className="h-8 w-8" />
            </div>
            <h3 className="font-serif text-xl font-bold text-stone-900 dark:text-stone-100 mb-2">No Delicacies Found</h3>
            <p className="text-sm text-stone-500 dark:text-stone-400 leading-relaxed mb-6">
              We couldn't find any dishes in this section matching your filter criteria. Try adjusting your keywords, price range, or preference.
            </p>
            <button
              onClick={handleResetFilters}
              className="px-6 py-2.5 bg-brand-500 hover:bg-brand-600 text-white font-semibold rounded-xl text-sm transition-colors shadow-md shadow-brand-500/20"
            >
              Reset All Filters
            </button>
          </div>
        )}

      </div>
      
    </div>
  )
}

export default MenuSection
