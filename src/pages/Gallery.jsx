import React, { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { 
  ZoomIn, X, ChevronLeft, ChevronRight, Sparkles, 
  Heart, Calendar, ChefHat, HeartHandshake, UtensilsCrossed, 
  Sofa, Users, ShieldCheck, Award, GlassWater, PartyPopper, Smile, Star
} from 'lucide-react'

// Static premium gallery data showcasing Ashana's ambience, interior, and hospitality
const GALLERY_ITEMS = [
  {
    title: "Restaurant Exterior",
    category: "Restaurant Exterior",
    imageUrl: "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1000&auto=format&fit=crop&q=80",
    description: "An elegant evening facade welcoming guests into a world of authentic flavors."
  },
  {
    title: "Grand Entrance",
    category: "Grand Entrance",
    imageUrl: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=1000&auto=format&fit=crop&q=80",
    description: "A warm and inviting entrance designed to make every guest feel like family."
  },
  {
    title: "Reception Area",
    category: "Reception Area",
    imageUrl: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=1000&auto=format&fit=crop&q=80",
    description: "Our hospitality team ready to greet you with a genuine smile and traditional welcome."
  },
  {
    title: "Main Dining Hall",
    category: "Main Dining Hall",
    imageUrl: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1000&auto=format&fit=crop&q=80",
    description: "Spacious, elegantly designed hall featuring soft warm lighting and comfortable seating."
  },
  {
    title: "Family Dining",
    category: "Family Dining",
    imageUrl: "https://images.unsplash.com/photo-1528605248644-14dd04022da1?w=1000&auto=format&fit=crop&q=80",
    description: "Cherished moments where families gather to celebrate tradition and sharing."
  },
  {
    title: "Private Dining Space",
    category: "Private Dining Space",
    imageUrl: "https://images.unsplash.com/photo-1544025162-d76694265947?w=1000&auto=format&fit=crop&q=80",
    description: "An exclusive room for intimate gatherings, celebrations, and business dinners."
  },
  {
    title: "Chef at Work",
    category: "Chef at Work",
    imageUrl: "https://images.unsplash.com/photo-1577219491135-ce391730fb2c?w=1000&auto=format&fit=crop&q=80",
    description: "Our culinary experts crafting each dish with precision, care, and quality ingredients."
  },
  {
    title: "Open Kitchen",
    category: "Open Kitchen",
    imageUrl: "https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=1000&auto=format&fit=crop&q=80",
    description: "Watch our traditional cooking processes unfold in a pristine, hygienic kitchen environment."
  },
  {
    title: "Friendly Staff",
    category: "Friendly Staff",
    imageUrl: "https://images.unsplash.com/photo-1600565193348-f74bd3c7ccdf?w=1000&auto=format&fit=crop&q=80",
    description: "Attentive service members dedicated to making your dining journey seamless."
  },
  {
    title: "Birthday Celebrations",
    category: "Birthday Celebrations",
    imageUrl: "https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=1000&auto=format&fit=crop&q=80",
    description: "Vibrant table settings and joyful memories made during birthday events."
  },
  {
    title: "Anniversary Events",
    category: "Anniversary Events",
    imageUrl: "https://images.unsplash.com/photo-1519671482749-fd09be7ccebf?w=1000&auto=format&fit=crop&q=80",
    description: "Intimate and classy anniversaries curated to celebrate long-lasting love."
  },
  {
    title: "Festival Decorations",
    category: "Festival Decorations",
    imageUrl: "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=1000&auto=format&fit=crop&q=80",
    description: "Capturing the festive spirit of South India with premium floral designs and lamps."
  },
  {
    title: "Evening Ambience",
    category: "Evening Ambience",
    imageUrl: "https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=1000&auto=format&fit=crop&q=80",
    description: "The cozy glow of our lighting setting the mood for a relaxed evening conversation."
  },
  {
    title: "Elegant Interior Design",
    category: "Elegant Interior Design",
    imageUrl: "https://images.unsplash.com/photo-1552566626-52f8b828add9?w=1000&auto=format&fit=crop&q=80",
    description: "Sophisticated accents blending South Indian tradition with modern aesthetics."
  }
];

// Helper Component for Animated Count-up Numbers
function StatCounter({ target, suffix = "", duration = 1500 }) {
  const [count, setCount] = useState(0);
  const elementRef = useRef(null);
  const hasAnimated = useRef(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting && !hasAnimated.current) {
          hasAnimated.current = true;
          let startTimestamp = null;
          const step = (timestamp) => {
            if (!startTimestamp) startTimestamp = timestamp;
            const progress = Math.min((timestamp - startTimestamp) / duration, 1);
            setCount(Math.floor(progress * target));
            if (progress < 1) {
              window.requestAnimationFrame(step);
            }
          };
          window.requestAnimationFrame(step);
        }
      },
      { threshold: 0.1 }
    );

    if (elementRef.current) {
      observer.observe(elementRef.current);
    }

    return () => {
      if (elementRef.current) observer.disconnect();
    };
  }, [target, duration]);

  return (
    <span ref={elementRef} className="font-serif text-4xl sm:text-5xl font-black text-amber-500">
      {count.toLocaleString()}{suffix}
    </span>
  );
}

function Gallery() {
  const [scrollY, setScrollY] = useState(0)
  const [lightboxIndex, setLightboxIndex] = useState(null)
  const [activeTab, setActiveTab] = useState('All')

  // Touch swipe states for lightbox
  const [touchStart, setTouchStart] = useState(0)
  const [touchEnd, setTouchEnd] = useState(0)

  useEffect(() => {
    const handleScroll = () => {
      setScrollY(window.scrollY)
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // Lightbox navigation
  const handlePrev = (e) => {
    if (e) e.stopPropagation();
    setLightboxIndex(prev => (prev === 0 ? filteredItems.length - 1 : prev - 1));
  }

  const handleNext = (e) => {
    if (e) e.stopPropagation();
    setLightboxIndex(prev => (prev === filteredItems.length - 1 ? 0 : prev + 1));
  }

  // Keyboard controls for lightbox
  useEffect(() => {
    if (lightboxIndex === null) return;
    const handleKeyDown = (e) => {
      if (e.key === 'ArrowLeft') handlePrev();
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'Escape') setLightboxIndex(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxIndex]);

  // Swipe gesture support
  const handleTouchStart = (e) => setTouchStart(e.targetTouches[0].clientX);
  const handleTouchMove = (e) => setTouchEnd(e.targetTouches[0].clientX);
  const handleTouchEnd = () => {
    if (touchStart - touchEnd > 75) handleNext();
    if (touchStart - touchEnd < -75) handlePrev();
  };

  // Group items for categories tabs
  const tabCategories = ['All', 'Ambiance & Spaces', 'Celebrations', 'Kitchen & Service'];
  
  const filteredItems = GALLERY_ITEMS.filter(item => {
    if (activeTab === 'All') return true;
    if (activeTab === 'Ambiance & Spaces') {
      return [
        'Restaurant Exterior', 'Grand Entrance', 'Reception Area', 
        'Main Dining Hall', 'Private Dining Space', 'Evening Ambience', 
        'Elegant Interior Design'
      ].includes(item.category);
    }
    if (activeTab === 'Celebrations') {
      return ['Family Dining', 'Birthday Celebrations', 'Anniversary Events', 'Festival Decorations'].includes(item.category);
    }
    if (activeTab === 'Kitchen & Service') {
      return ['Chef at Work', 'Open Kitchen', 'Friendly Staff'].includes(item.category);
    }
    return true;
  });

  return (
    <div className="w-full bg-stone-50 dark:bg-stone-950 text-stone-800 dark:text-stone-150 min-h-screen selection:bg-amber-500 selection:text-white transition-colors duration-300">
      
      {/* 1. Hero Section */}
      <div className="relative bg-stone-900 text-white h-[650px] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img 
            src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1600&auto=format&fit=crop&q=80" 
            alt="Experience Ashana"
            className="w-full h-full object-cover transition-transform duration-100 ease-out"
            style={{
              transform: `scale(${1 + scrollY * 0.0004}) translateY(${scrollY * 0.12}px)`
            }}
          />
          <div className="absolute inset-0 bg-stone-950/65 z-10"></div>
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-stone-950/20 to-stone-50 dark:to-stone-950 z-10"></div>
        </div>

        <div className="relative z-20 text-center px-6 max-w-4xl animate-fade-in-up mt-12 space-y-6">
          <span className="inline-flex items-center gap-2 text-amber-500 font-bold uppercase tracking-[0.3em] text-xs sm:text-sm bg-amber-500/10 border border-amber-500/35 px-5 py-2 rounded-full backdrop-blur-md">
            <Sparkles className="h-4 w-4 text-amber-500 animate-pulse" />
            Ashana Experience
          </span>
          <h1 className="font-serif text-5xl sm:text-7xl font-bold tracking-wide mt-2 text-white">
            Experience Ashana
          </h1>
          <p className="text-stone-200 text-base sm:text-xl font-light max-w-3xl mx-auto leading-relaxed">
            Every corner tells a story of warmth, hospitality, tradition, and unforgettable dining experiences.
          </p>
          <div className="pt-8">
            <div className="animate-bounce inline-block">
              <div className="w-1 h-12 rounded-full bg-gradient-to-b from-amber-500 to-transparent mx-auto"></div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Our Story Section */}
      <section className="max-w-7xl mx-auto px-6 md:px-12 py-20 md:py-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          
          {/* Left Column: Image Frame with premium borders */}
          <div className="lg:col-span-6 relative group">
            <div className="absolute -inset-2 bg-gradient-to-r from-amber-500/20 to-amber-600/10 rounded-3xl blur-xl opacity-75 group-hover:opacity-100 transition duration-500"></div>
            <div className="relative rounded-3xl overflow-hidden border-2 border-amber-500/30 shadow-2xl bg-stone-900 aspect-[4/3] sm:aspect-video lg:aspect-[4/3]">
              <img 
                src="https://images.unsplash.com/photo-1544025162-d76694265947?w=1000&auto=format&fit=crop&q=80" 
                alt="Ashana Dining Space"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent"></div>
            </div>
            {/* Overlay detail accent */}
            <div className="absolute -bottom-6 -right-6 hidden sm:flex items-center gap-3 bg-white dark:bg-stone-900 border border-stone-150 dark:border-stone-850 p-4 rounded-2xl shadow-xl z-20">
              <div className="h-10 w-10 bg-amber-500/10 text-amber-500 rounded-full flex items-center justify-center">
                <HeartHandshake className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[10px] text-stone-400 font-bold uppercase tracking-wider">Hospitality First</p>
                <p className="text-xs font-bold font-serif dark:text-white">Heartfelt Service</p>
              </div>
            </div>
          </div>

          {/* Right Column: Story Text */}
          <div className="lg:col-span-6 space-y-6 text-left">
            <div className="space-y-2">
              <span className="text-xs font-bold text-amber-600 dark:text-amber-500 uppercase tracking-widest block">Welcome to Our Table</span>
              <h2 className="font-serif text-3xl sm:text-4xl font-extrabold text-stone-900 dark:text-white">Our Story</h2>
            </div>
            <p className="font-serif text-lg text-amber-650 dark:text-amber-500 italic font-medium leading-relaxed">
              Every memorable meal begins with a simple idea: bringing people together.
            </p>
            <div className="space-y-4 text-stone-600 dark:text-stone-300 text-sm sm:text-base leading-relaxed">
              <p>
                Ashana Restaurant was created with a passion for authentic South Indian cuisine and heartfelt hospitality. 
                Inspired by timeless recipes and genuine service, we have built a place where families, friends, and guests can relax, 
                celebrate, and enjoy authentic flavors in a welcoming atmosphere.
              </p>
              <p>
                Every dish is prepared with fresh ingredients, traditional cooking techniques, and attention to quality, 
                ensuring every visit becomes a memorable experience.
              </p>
              <p>
                At Ashana, we believe great food creates lasting memories, and every guest becomes part of our extended family.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Restaurant Journey Timeline */}
      <section className="bg-stone-100/60 dark:bg-stone-900/35 border-y border-stone-200/50 dark:border-stone-850/50 py-20 md:py-28">
        <div className="max-w-4xl mx-auto px-6 text-center space-y-16">
          <div className="space-y-3">
            <span className="text-xs font-bold text-amber-600 dark:text-amber-500 uppercase tracking-widest block">Building The Dream</span>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold dark:text-white">Our Journey</h2>
            <div className="w-16 h-1 bg-amber-500/80 mx-auto mt-4 rounded-full"></div>
          </div>

          {/* Vertical Timeline */}
          <div className="relative border-l-2 border-stone-300/60 dark:border-stone-750/70 ml-4 md:ml-0 md:left-1/2 md:-translate-x-1/2 text-left space-y-12 py-4">
            
            {/* Timeline Item 1: Dream */}
            <div className="relative pl-8 md:pl-0 md:grid md:grid-cols-2 md:gap-16 items-center">
              <div className="absolute -left-[11px] md:left-1/2 md:-translate-x-1/2 top-1.5 h-5 w-5 rounded-full bg-stone-50 dark:bg-stone-950 border-[3px] border-amber-500 flex items-center justify-center shadow-md z-10"></div>
              <div className="md:text-right md:pr-4">
                <div className="inline-flex items-center gap-2 text-amber-600 dark:text-amber-500 font-serif font-bold text-lg">
                  <Sparkles className="h-4.5 w-4.5 shrink-0" />
                  <h3>Dream</h3>
                </div>
                <p className="text-stone-600 dark:text-stone-350 text-sm mt-1 leading-relaxed max-w-sm md:ml-auto">
                  A vision to create a restaurant where authentic flavors meet heartfelt hospitality.
                </p>
              </div>
              <div className="hidden md:block"></div>
            </div>

            {/* Timeline Item 2: Build */}
            <div className="relative pl-8 md:pl-0 md:grid md:grid-cols-2 md:gap-16 items-center">
              <div className="absolute -left-[11px] md:left-1/2 md:-translate-x-1/2 top-1.5 h-5 w-5 rounded-full bg-stone-50 dark:bg-stone-950 border-[3px] border-amber-500 flex items-center justify-center shadow-md z-10"></div>
              <div className="hidden md:block"></div>
              <div className="md:pl-4">
                <div className="inline-flex items-center gap-2 text-amber-600 dark:text-amber-500 font-serif font-bold text-lg">
                  <Sofa className="h-4.5 w-4.5 shrink-0" />
                  <h3>Build</h3>
                </div>
                <p className="text-stone-600 dark:text-stone-350 text-sm mt-1 leading-relaxed max-w-sm">
                  Designed a modern dining space inspired by South Indian culture and comfort.
                </p>
              </div>
            </div>

            {/* Timeline Item 3: Kitchen */}
            <div className="relative pl-8 md:pl-0 md:grid md:grid-cols-2 md:gap-16 items-center">
              <div className="absolute -left-[11px] md:left-1/2 md:-translate-x-1/2 top-1.5 h-5 w-5 rounded-full bg-stone-50 dark:bg-stone-950 border-[3px] border-amber-500 flex items-center justify-center shadow-md z-10"></div>
              <div className="md:text-right md:pr-4">
                <div className="inline-flex items-center gap-2 text-amber-600 dark:text-amber-500 font-serif font-bold text-lg">
                  <ChefHat className="h-4.5 w-4.5 shrink-0" />
                  <h3>Kitchen</h3>
                </div>
                <p className="text-stone-600 dark:text-stone-350 text-sm mt-1 leading-relaxed max-w-sm md:ml-auto">
                  Built a professional kitchen focused on freshness, hygiene, and consistency.
                </p>
              </div>
              <div className="hidden md:block"></div>
            </div>

            {/* Timeline Item 4: Today */}
            <div className="relative pl-8 md:pl-0 md:grid md:grid-cols-2 md:gap-16 items-center">
              <div className="absolute -left-[11px] md:left-1/2 md:-translate-x-1/2 top-1.5 h-5 w-5 rounded-full bg-stone-50 dark:bg-stone-950 border-[3px] border-amber-500 flex items-center justify-center shadow-md z-10"></div>
              <div className="hidden md:block"></div>
              <div className="md:pl-4">
                <div className="inline-flex items-center gap-2 text-amber-600 dark:text-amber-500 font-serif font-bold text-lg">
                  <Heart className="h-4.5 w-4.5 shrink-0" />
                  <h3>Today</h3>
                </div>
                <p className="text-stone-600 dark:text-stone-350 text-sm mt-1 leading-relaxed max-w-sm">
                  Serving guests with passion while creating memorable dining experiences every day.
                </p>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* 4. Gallery Showcase Section */}
      <section className="max-w-7xl mx-auto px-6 md:px-12 py-20 md:py-28 space-y-12">
        <div className="text-center space-y-3">
          <span className="text-xs font-bold text-amber-600 dark:text-amber-500 uppercase tracking-widest block">Visual Showcase</span>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold dark:text-white">Explore Ashana's Spaces</h2>
          <p className="text-stone-500 dark:text-stone-400 text-sm sm:text-base max-w-2xl mx-auto">
            Take a visual tour of our beautifully designed dining halls, reception spaces, chef preparations, and festive celebrations.
          </p>
        </div>

        {/* Categories Tab Selectors */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-4">
          {tabCategories.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-5 py-2.5 rounded-full text-xs font-bold transition-all duration-300 border cursor-pointer ${
                activeTab === tab
                  ? 'bg-amber-500 text-white border-amber-500 shadow-lg shadow-amber-500/25 hover:bg-amber-600'
                  : 'bg-white dark:bg-stone-900 text-stone-600 dark:text-stone-400 border-stone-250 dark:border-stone-800 hover:bg-stone-50 dark:hover:bg-stone-850 hover:border-stone-300'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Gallery Image Grid */}
        <div 
          className="grid gap-6 min-h-[400px] pt-4"
          style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))' }}
        >
          {filteredItems.map((item, idx) => (
            <div 
              key={item.title}
              onClick={() => setLightboxIndex(idx)}
              className="group bg-white dark:bg-stone-900 rounded-2xl overflow-hidden border border-stone-150 dark:border-stone-850/80 flex flex-col cursor-pointer transition-all duration-500 hover:-translate-y-1.5 hover:shadow-[0_12px_24px_rgba(212,175,55,0.08)] hover:border-amber-500/35 relative"
            >
              {/* Image box with gold border glow on hover */}
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-stone-200 dark:bg-stone-850">
                <img 
                  src={item.imageUrl} 
                  alt={item.title}
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover transition-all duration-700 blur-0 opacity-100 scale-100 group-hover:scale-105 group-hover:brightness-105"
                  onError={(e) => {
                    e.target.src = 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600'
                  }}
                />
                
                {/* Golden Overlay Frame Border on Hover */}
                <div className="absolute inset-0 border-[0px] group-hover:border-4 border-amber-500/60 transition-all duration-300 rounded-2xl pointer-events-none z-10 m-2"></div>

                {/* Soft title and hover zoom overlay */}
                <div className="absolute inset-0 bg-stone-950/45 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-5 text-left z-20">
                  <div className="transform translate-y-3 group-hover:translate-y-0 transition-transform duration-350 space-y-1">
                    <span className="text-[10px] text-amber-400 font-bold uppercase tracking-widest">{item.category}</span>
                    <h3 className="font-serif text-lg font-bold text-white leading-tight">{item.title}</h3>
                    <p className="text-[11px] text-stone-300 font-light leading-relaxed truncate">{item.description}</p>
                  </div>
                </div>
              </div>

              {/* Bottom display title for accessibility */}
              <div className="p-4 flex items-center justify-between border-t border-stone-100 dark:border-stone-850">
                <div>
                  <h4 className="font-serif text-sm font-semibold text-stone-800 dark:text-stone-200 group-hover:text-amber-600 transition-colors">
                    {item.title}
                  </h4>
                  <span className="text-[9px] text-stone-400 font-bold uppercase tracking-wider block mt-0.5">
                    {item.category}
                  </span>
                </div>
                <ZoomIn className="h-4 w-4 text-stone-400 group-hover:text-amber-500 transition-colors" />
              </div>

            </div>
          ))}
        </div>
      </section>

      {/* 5. Why Guests Love Ashana */}
      <section className="bg-stone-100/60 dark:bg-stone-900/35 border-y border-stone-200/50 dark:border-stone-850/50 py-20 md:py-28">
        <div className="max-w-7xl mx-auto px-6 md:px-12 space-y-16">
          <div className="text-center space-y-3">
            <span className="text-xs font-bold text-amber-600 dark:text-amber-500 uppercase tracking-widest block">A Guest-First Dining Philosophy</span>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold dark:text-white">Why Guests Love Ashana</h2>
            <p className="text-stone-500 dark:text-stone-400 text-sm max-w-xl mx-auto">
              We focus on the small details that make every dining journey comfortable, pleasant, and premium.
            </p>
          </div>

          {/* Feature Cards Grid (Glassmorphism & Gold Theme) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            
            {/* Card 1: Warm Hospitality */}
            <div className="bg-white dark:bg-stone-900 border border-stone-150 dark:border-stone-800 p-6 rounded-2xl flex flex-col space-y-4 hover:shadow-lg transition duration-300">
              <div className="h-10 w-10 bg-amber-500/10 text-amber-500 rounded-full flex items-center justify-center">
                <HeartHandshake className="h-5 w-5" />
              </div>
              <h3 className="font-serif text-base font-bold dark:text-white">Warm Hospitality</h3>
              <p className="text-stone-500 dark:text-stone-400 text-xs sm:text-sm leading-relaxed">
                From our traditional welcome to our attentive hosts, service comes straight from the heart.
              </p>
            </div>

            {/* Card 2: Elegant Dining Experience */}
            <div className="bg-white dark:bg-stone-900 border border-stone-150 dark:border-stone-800 p-6 rounded-2xl flex flex-col space-y-4 hover:shadow-lg transition duration-300">
              <div className="h-10 w-10 bg-amber-500/10 text-amber-500 rounded-full flex items-center justify-center">
                <UtensilsCrossed className="h-5 w-5" />
              </div>
              <h3 className="font-serif text-base font-bold dark:text-white">Elegant Dining</h3>
              <p className="text-stone-500 dark:text-stone-400 text-xs sm:text-sm leading-relaxed">
                Fine chinaware, brass accents, and custom arrangements to elevate your dining mood.
              </p>
            </div>

            {/* Card 3: Modern & Comfortable Interiors */}
            <div className="bg-white dark:bg-stone-900 border border-stone-150 dark:border-stone-800 p-6 rounded-2xl flex flex-col space-y-4 hover:shadow-lg transition duration-300">
              <div className="h-10 w-10 bg-amber-500/10 text-amber-500 rounded-full flex items-center justify-center">
                <Sofa className="h-5 w-5" />
              </div>
              <h3 className="font-serif text-base font-bold dark:text-white">Modern Interiors</h3>
              <p className="text-stone-500 dark:text-stone-400 text-xs sm:text-sm leading-relaxed">
                Comfortable premium sofas and lighting setups blending modern luxury with cultural warmth.
              </p>
            </div>

            {/* Card 4: Family Friendly Atmosphere */}
            <div className="bg-white dark:bg-stone-900 border border-stone-150 dark:border-stone-800 p-6 rounded-2xl flex flex-col space-y-4 hover:shadow-lg transition duration-300">
              <div className="h-10 w-10 bg-amber-500/10 text-amber-500 rounded-full flex items-center justify-center">
                <Users className="h-5 w-5" />
              </div>
              <h3 className="font-serif text-base font-bold dark:text-white">Family Friendly</h3>
              <p className="text-stone-500 dark:text-stone-400 text-xs sm:text-sm leading-relaxed">
                Spacious seating layouts designed for children, elders, and large family get-togethers.
              </p>
            </div>

            {/* Card 5: Clean & Hygienic Environment */}
            <div className="bg-white dark:bg-stone-900 border border-stone-150 dark:border-stone-800 p-6 rounded-2xl flex flex-col space-y-4 hover:shadow-lg transition duration-300">
              <div className="h-10 w-10 bg-amber-500/10 text-amber-500 rounded-full flex items-center justify-center">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h3 className="font-serif text-base font-bold dark:text-white">Clean & Hygienic</h3>
              <p className="text-stone-500 dark:text-stone-400 text-xs sm:text-sm leading-relaxed">
                Pristine dining spaces, tables, and open kitchens adhering to deep hygiene checks.
              </p>
            </div>

            {/* Card 6: Perfect for Celebrations */}
            <div className="bg-white dark:bg-stone-900 border border-stone-150 dark:border-stone-800 p-6 rounded-2xl flex flex-col space-y-4 hover:shadow-lg transition duration-300">
              <div className="h-10 w-10 bg-amber-500/10 text-amber-500 rounded-full flex items-center justify-center">
                <PartyPopper className="h-5 w-5" />
              </div>
              <h3 className="font-serif text-base font-bold dark:text-white">Perfect for Celebrations</h3>
              <p className="text-stone-500 dark:text-stone-400 text-xs sm:text-sm leading-relaxed">
                Dedicated event spaces, decors, and customized seating options for private milestones.
              </p>
            </div>

            {/* Card 7: Relaxing Ambience */}
            <div className="bg-white dark:bg-stone-900 border border-stone-150 dark:border-stone-800 p-6 rounded-2xl flex flex-col space-y-4 hover:shadow-lg transition duration-300">
              <div className="h-10 w-10 bg-amber-500/10 text-amber-500 rounded-full flex items-center justify-center">
                <GlassWater className="h-5 w-5" />
              </div>
              <h3 className="font-serif text-base font-bold dark:text-white">Relaxing Ambience</h3>
              <p className="text-stone-500 dark:text-stone-400 text-xs sm:text-sm leading-relaxed">
                Soft lighting, gentle acoustics, and a warm atmosphere to help you unwind completely.
              </p>
            </div>

            {/* Card 8: Quality Service */}
            <div className="bg-white dark:bg-stone-900 border border-stone-150 dark:border-stone-800 p-6 rounded-2xl flex flex-col space-y-4 hover:shadow-lg transition duration-300">
              <div className="h-10 w-10 bg-amber-500/10 text-amber-500 rounded-full flex items-center justify-center">
                <Award className="h-5 w-5" />
              </div>
              <h3 className="font-serif text-base font-bold dark:text-white">Quality Service</h3>
              <p className="text-stone-500 dark:text-stone-400 text-xs sm:text-sm leading-relaxed">
                Fast, professional, and courteous service that ensures you enjoy every minute at Ashana.
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* 6. Guest Experience Section */}
      <section className="relative bg-gradient-to-br from-stone-900 via-stone-950 to-stone-900 text-white py-24 overflow-hidden border-b border-amber-500/10">
        {/* Background ambient gold light glow effects */}
        <div className="absolute top-1/4 left-1/4 w-80 h-80 rounded-full bg-amber-500/5 blur-3xl"></div>
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full bg-amber-500/5 blur-3xl"></div>
        
        <div className="max-w-4xl mx-auto px-6 text-center space-y-8 relative z-10">
          <div className="flex items-center justify-center gap-1 text-amber-500 animate-pulse">
            <Star className="h-5 w-5 fill-current" />
            <Star className="h-6 w-6 fill-current" />
            <Star className="h-5 w-5 fill-current" />
          </div>
          <h2 className="font-serif text-4xl sm:text-5xl font-extrabold tracking-wide">
            More Than a Restaurant
          </h2>
          <p className="text-stone-300 text-base sm:text-xl font-light leading-relaxed max-w-3xl mx-auto">
            At Ashana, every visit is more than just dining. It is about celebrating life's special moments, 
            spending time with loved ones, and enjoying an atmosphere where comfort, hospitality, and authentic flavors come together.
          </p>
          <div className="pt-6">
            <span className="h-1 w-24 bg-gradient-to-r from-transparent via-amber-500 to-transparent block mx-auto"></span>
          </div>
        </div>
      </section>

      {/* 7. Statistics Section */}
      <section className="max-w-7xl mx-auto px-6 md:px-12 py-20">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 md:gap-12 text-center">
          
          <div className="space-y-2">
            <StatCounter target={10000} suffix="+" />
            <p className="text-stone-500 dark:text-stone-400 text-xs sm:text-sm font-bold uppercase tracking-wider">
              Happy Guests
            </p>
          </div>

          <div className="space-y-2">
            <StatCounter target={500} suffix="+" />
            <p className="text-stone-500 dark:text-stone-400 text-xs sm:text-sm font-bold uppercase tracking-wider">
              Family Celebrations
            </p>
          </div>

          <div className="space-y-2">
            <StatCounter target={365} />
            <p className="text-stone-500 dark:text-stone-400 text-xs sm:text-sm font-bold uppercase tracking-wider">
              Days of Hospitality
            </p>
          </div>

          <div className="space-y-2">
            <StatCounter target={100} suffix="%" />
            <p className="text-stone-500 dark:text-stone-400 text-xs sm:text-sm font-bold uppercase tracking-wider">
              Freshly Prepared Every Day
            </p>
          </div>

        </div>
      </section>

      {/* 8. Closing Banner */}
      <section className="relative bg-stone-900 text-white py-32 text-center overflow-hidden border-t-2 border-amber-500/20">
        <div className="absolute inset-0 z-0">
          <img 
            src="https://images.unsplash.com/photo-1552566626-52f8b828add9?w=1600&auto=format&fit=crop&q=80" 
            alt="Closing Banner Space"
            className="w-full h-full object-cover brightness-[0.35]"
          />
          <div className="absolute inset-0 bg-stone-950/35"></div>
        </div>

        <div className="relative z-10 max-w-4xl mx-auto px-6 space-y-8 animate-fade-in">
          <div className="space-y-3">
            <span className="text-xs font-bold text-amber-500 uppercase tracking-widest block">Reservations & Gatherings</span>
            <h2 className="font-serif text-3xl sm:text-5xl font-bold text-white">We Look Forward to Welcoming You</h2>
            <p className="text-stone-300 text-sm sm:text-lg font-light max-w-2xl mx-auto">
              Create unforgettable memories with family and friends at Ashana Restaurant.
            </p>
          </div>

          <div className="pt-6">
            <Link 
              to="/reserve"
              className="inline-flex items-center justify-center bg-amber-500 hover:bg-amber-600 active:scale-95 text-stone-950 font-bold uppercase tracking-wider text-xs sm:text-sm px-8 py-4 rounded-full shadow-lg shadow-amber-500/15 border border-amber-400/25 transition-all duration-300 hover:shadow-amber-500/25 transform hover:-translate-y-0.5"
            >
              Reserve Your Table
            </Link>
          </div>
        </div>
      </section>

      {/* Fullscreen Lightbox Overlay */}
      {lightboxIndex !== null && filteredItems[lightboxIndex] && (
        <div 
          className="fixed inset-0 bg-stone-950/95 z-[100] flex items-center justify-center p-4 backdrop-blur-md animate-fade-in"
          onClick={() => setLightboxIndex(null)}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          {/* Close button */}
          <button 
            onClick={() => setLightboxIndex(null)}
            className="absolute top-6 right-6 h-12 w-12 rounded-full bg-white/10 text-white hover:bg-white/20 flex items-center justify-center transition border border-white/10 cursor-pointer z-50"
            title="Close Lightbox (Esc)"
          >
            <X className="h-6 w-6" />
          </button>

          {/* Left Navigation Arrow */}
          <button
            onClick={handlePrev}
            className="absolute left-4 md:left-8 h-12 w-12 rounded-full bg-white/10 text-white hover:bg-white/20 flex items-center justify-center transition border border-white/10 cursor-pointer z-50"
            title="Previous (Arrow Left)"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>

          {/* Right Navigation Arrow */}
          <button
            onClick={handleNext}
            className="absolute right-4 md:right-8 h-12 w-12 rounded-full bg-white/10 text-white hover:bg-white/20 flex items-center justify-center transition border border-white/10 cursor-pointer z-50"
            title="Next (Arrow Right)"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
          
          <div className="max-w-4xl w-full flex flex-col items-center gap-4 animate-scale-in" onClick={(e) => e.stopPropagation()}>
            <img 
              src={filteredItems[lightboxIndex].imageUrl}
              alt={filteredItems[lightboxIndex].title}
              className="max-h-[75vh] max-w-full object-contain rounded-2xl shadow-2xl border border-white/5 selection:bg-transparent"
              onError={(e) => {
                e.target.src = 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1000'
              }}
            />
            <div className="text-center text-white space-y-1 selection:bg-transparent px-4">
              <h2 className="font-serif text-2xl font-bold">{filteredItems[lightboxIndex].title}</h2>
              <p className="text-stone-400 text-sm max-w-lg leading-relaxed">{filteredItems[lightboxIndex].description}</p>
              <span className="inline-block mt-2 px-3 py-1 bg-amber-500/20 text-amber-400 border border-amber-500/35 rounded-full text-[10px] font-bold uppercase tracking-wider">
                {filteredItems[lightboxIndex].category}
              </span>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}

export default Gallery
