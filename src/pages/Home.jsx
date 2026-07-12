import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Clock, Compass, Heart, Award, ChevronRight, ArrowRight, Utensils, Star } from 'lucide-react'
import { getDishes } from '../services/api'
import DishCard from '../components/DishCard'

function Home() {
  const [featuredDishes, setFeaturedDishes] = useState([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    const token = localStorage.getItem('ashana_token')
    const userStr = localStorage.getItem('ashana_user')
    if (token && userStr) {
      try {
        const user = JSON.parse(userStr)
        if (user.role === 'admin') {
          navigate('/admin', { replace: true })
          return
        } else {
          navigate('/dashboard', { replace: true })
          return
        }
      } catch (e) {
        console.error(e)
      }
    }
  }, [navigate])

  useEffect(() => {
    async function loadFeatured() {
      try {
        const allDishes = await getDishes()
        
        // Specific signature dishes requested by the user
        const targetNames = ['masala dosa', 'mutton biryani', 'elaneer payasam']
        const picked = []
        
        targetNames.forEach(name => {
          const found = allDishes.find(d => d.name.toLowerCase() === name || d.name.toLowerCase().includes(name))
          if (found && !picked.some(p => p._id === found._id)) {
            picked.push(found)
          }
        })
        
        // Fallback if target names not found
        if (picked.length > 0) {
          setFeaturedDishes(picked.slice(0, 3))
        } else {
          const categoriesToPick = ['breakfast', 'lunch', 'dinner', 'drinks', 'sweet', 'dessert']
          const fallbackPicked = []
          categoriesToPick.forEach(cat => {
            const matching = allDishes.filter(d => d.category.toLowerCase() === cat)
            if (matching.length > 0) {
              const item = matching[Math.floor(matching.length / 2)]
              fallbackPicked.push(item)
            }
          })
          setFeaturedDishes(fallbackPicked.slice(0, 3))
        }
      } catch (err) {
        console.error("Failed to load featured dishes:", err)
      } finally {
        setLoading(false)
      }
    }
    loadFeatured()
  }, [])

  const menuCategories = [
    {
      name: 'Breakfast',
      description: 'South Indian classics to kickstart your day.',
      link: '/breakfast',
      image: 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=600&auto=format&fit=crop&q=80',
    },
    {
      name: 'Lunch',
      description: 'Royal meals and biryanis served with warmth.',
      link: '/lunch',
      image: 'https://images.unsplash.com/photo-1633945274405-b6c8069047b0?w=600&auto=format&fit=crop&q=80',
    },
    {
      name: 'Dinner',
      description: 'Exquisite flatbreads, rich curries, and stews.',
      link: '/dinner',
      image: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=600&auto=format&fit=crop&q=80',
    },
    {
      name: 'Drinks & Sweets',
      description: 'Traditional payasams, lassis, and hot filter coffee.',
      link: '/sweets-desserts',
      image: 'https://images.unsplash.com/photo-1587314168485-3236d6710814?w=600&auto=format&fit=crop&q=80',
    },
  ]

  const features = [
    {
      icon: <Award className="h-6 w-6 text-brand-500" />,
      title: 'Award-Winning Chefs',
      desc: 'Our kitchen is helmed by masters of traditional culinary arts.'
    },
    {
      icon: <Compass className="h-6 w-6 text-brand-500" />,
      title: 'Authentic Spices',
      desc: 'Spices imported directly from regional estates in South India.'
    },
    {
      icon: <Clock className="h-6 w-6 text-brand-500" />,
      title: 'Timeless Recipes',
      desc: 'Preserving decades-old heirloom recipes with a modern twist.'
    }
  ]

  const testimonials = [
    {
      name: 'Aravind Krishnan',
      role: 'Food Critique',
      text: 'The South Indian Meals at Ashana are a nostalgic journey back home. The Sambar is perfectly spiced, and the service is absolutely royal!',
      stars: 5
    },
    {
      name: 'Sarah Jenkins',
      role: 'Travel Blogger',
      text: 'Stumbled upon Ashana during my visit to Chennai. The Elaneer Payasam is a masterclass in dessert making. I went back three days in a row!',
      stars: 5
    }
  ]

  return (
    <div className="space-y-20 pb-16 overflow-hidden">
      
      {/* 1. Hero Section */}
      <section className="relative min-h-[90vh] flex items-center justify-center bg-stone-950 text-white overflow-hidden pt-8">
        {/* Background Image Parallax */}
        <div className="absolute inset-0 z-0">
          <img 
            src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1600&auto=format&fit=crop&q=80" 
            alt="Ashana Dining Area"
            className="w-full h-full object-cover opacity-25 scale-102"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-900/60 to-stone-950"></div>
        </div>

        {/* Content */}
        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center flex flex-col items-center space-y-6">
          <span className="text-brand-400 font-bold uppercase tracking-[0.3em] text-xs sm:text-sm bg-brand-950/40 border border-brand-900/30 px-5 py-2 rounded-full backdrop-blur-md animate-fade-in-down">
            Heritage & culinary excellence
          </span>
          
          <h1 className="font-serif text-5xl sm:text-7xl lg:text-8xl font-black tracking-wide leading-tight max-w-4xl text-white drop-shadow-md animate-fade-in-up">
            Where Every Dish <br />
            <span className="text-gradient">Tells a Story</span>
          </h1>
          
          <p className="text-stone-300 text-base sm:text-xl font-light max-w-2xl leading-relaxed animate-fade-in-up">
            Discover a symphony of authentic flavors and contemporary presentations at Ashana Restaurant, where we celebrate South Indian culinary heritage.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 pt-4 animate-fade-in-up w-full sm:w-auto">
            <Link 
              to="/lunch" 
              className="px-8 py-4 bg-brand-500 hover:bg-brand-600 text-white font-bold rounded-xl shadow-lg shadow-brand-500/20 hover:shadow-xl transition-all text-sm tracking-wide text-center"
            >
              Explore Our Menu
            </Link>
            <Link 
              to="/reserve" 
              className="px-8 py-4 bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold rounded-xl backdrop-blur-sm transition-all text-sm tracking-wide text-center"
            >
              Book a Table
            </Link>
          </div>
        </div>
      </section>

      {/* 2. Restaurant Categories Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center max-w-xl mx-auto">
          <h2 className="font-serif text-3xl sm:text-4xl font-extrabold tracking-wide text-stone-900">
            Journey Through Our Menu
          </h2>
          <p className="text-stone-500 text-sm mt-3 leading-relaxed">
            From the crisp dosas of the morning to the elaborate curries of the night, discover our wide range of traditional meals.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {menuCategories.map((cat, idx) => (
            <Link 
              key={idx} 
              to={cat.link}
              className="group bg-white rounded-3xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 border border-stone-200/60 flex flex-col h-full"
            >
              <div className="relative pt-[70%] overflow-hidden bg-stone-100">
                <img 
                  src={cat.image} 
                  alt={cat.name}
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-550 ease-out"
                />
                <div className="absolute inset-0 bg-stone-950/20 group-hover:bg-stone-950/10 transition-colors duration-300"></div>
              </div>
              <div className="p-6 flex flex-col justify-between flex-grow">
                <div>
                  <h3 className="font-serif text-xl font-bold text-stone-950 group-hover:text-brand-600 transition-colors">
                    {cat.name}
                  </h3>
                  <p className="text-stone-500 text-xs mt-2 leading-relaxed">
                    {cat.description}
                  </p>
                </div>
                <div className="flex items-center gap-1 text-xs font-bold text-brand-600 uppercase mt-4 group-hover:gap-2 transition-all">
                  <span>View Items</span>
                  <ArrowRight className="h-3 w-3" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. About / Heritage Section */}
      <section className="bg-stone-100 py-20 border-y border-stone-200/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Text content */}
          <div className="lg:col-span-6 space-y-6">
            <span className="text-brand-600 font-extrabold uppercase tracking-widest text-xs">
              Our Culinary Heritage
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-wide text-stone-950 leading-tight">
              A Legacy of Taste and Hospitality
            </h2>
            <p className="text-stone-600 text-sm leading-relaxed">
              Founded in the heart of Chennai, Ashana Restaurant is dedicated to celebrating the rich tapestry of South Indian gastronomy. We believe that dining is an art form, which is why we blend centuries-old cooking techniques with contemporary plating.
            </p>
            <p className="text-stone-600 text-sm leading-relaxed">
              Every dish is made from scratch daily, utilizing hand-ground spice blends and sourcing fresh, local produce. Whether you are enjoying a quick filter coffee or a deluxe meals platter, we strive to make your dining experience memorable.
            </p>
            
            <div className="grid grid-cols-3 gap-6 pt-4 border-t border-stone-200">
              <div>
                <span className="text-3xl font-extrabold text-brand-600 font-serif block">70+</span>
                <span className="text-xs text-stone-500 font-bold uppercase tracking-wider mt-1 block">Menu Dishes</span>
              </div>
              <div>
                <span className="text-3xl font-extrabold text-brand-600 font-serif block">100%</span>
                <span className="text-xs text-stone-500 font-bold uppercase tracking-wider mt-1 block">Fresh Spices</span>
              </div>
              <div>
                <span className="text-3xl font-extrabold text-brand-600 font-serif block">10+</span>
                <span className="text-xs text-stone-500 font-bold uppercase tracking-wider mt-1 block">Years of Love</span>
              </div>
            </div>
          </div>

          {/* Image grid */}
          <div className="lg:col-span-6 grid grid-cols-2 gap-4">
            <div className="space-y-4">
              <div className="rounded-3xl overflow-hidden shadow-md hover:shadow-2xl hover:-translate-y-1 transition-all duration-500 ease-out group cursor-pointer aspect-square w-full">
                <img 
                  src="https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&auto=format&fit=crop&q=80" 
                  alt="Signature Veg Dish" 
                  className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-700 ease-out"
                />
              </div>
              <div className="rounded-3xl overflow-hidden shadow-md hover:shadow-2xl hover:-translate-y-1 transition-all duration-500 ease-out group cursor-pointer h-60 w-full">
                <img 
                  src="https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=400&auto=format&fit=crop&q=80" 
                  alt="Grill Preparation" 
                  className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-700 ease-out"
                />
              </div>
            </div>
            <div className="space-y-4 pt-8">
              <div className="rounded-3xl overflow-hidden shadow-md hover:shadow-2xl hover:-translate-y-1 transition-all duration-500 ease-out group cursor-pointer h-60 w-full">
                <img 
                  src="https://images.unsplash.com/photo-1552566626-52f8b828add9?w=400&auto=format&fit=crop&q=80" 
                  alt="Fine Dining Layout" 
                  className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-700 ease-out"
                />
              </div>
              <div className="rounded-3xl overflow-hidden shadow-md hover:shadow-2xl hover:-translate-y-1 transition-all duration-500 ease-out group cursor-pointer aspect-square w-full">
                <img 
                  src="https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?w=400&auto=format&fit=crop&q=80" 
                  alt="Indian Street Food" 
                  className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-700 ease-out"
                />
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* 4. Handpicked Specials Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-xl">
            <span className="text-brand-650 font-bold uppercase tracking-wider text-xs">
              Weekly Highlights
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-extrabold tracking-wide text-stone-900 mt-2">
              Chef's Signature Dishes
            </h2>
            <p className="text-stone-500 text-sm mt-2 leading-relaxed">
              Dynamically loaded delicacies representing our culinary style. Click on any card for full ingredients.
            </p>
          </div>
          <Link 
            to="/breakfast" 
            className="flex items-center gap-1.5 text-sm font-bold text-brand-600 hover:text-brand-700 transition-colors uppercase shrink-0"
          >
            <span>See Full Menu</span>
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[1, 2, 3].map((num) => (
              <div key={num} className="bg-white rounded-2xl h-80 animate-pulse border border-stone-100"></div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {featuredDishes.map((dish) => (
              <div key={dish._id || dish.id} className="h-full">
                <DishCard dish={dish} />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 5. Key Highlights Features */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-10 border-t border-stone-200/50 pt-16">
        {features.map((feat, idx) => (
          <div key={idx} className="flex gap-4 p-4 rounded-2xl hover:bg-stone-100/50 transition-colors duration-300">
            <div className="p-3 bg-brand-50 border border-brand-200 rounded-xl h-max shadow-sm">
              {feat.icon}
            </div>
            <div className="space-y-1">
              <h4 className="font-serif text-lg font-bold text-stone-900">{feat.title}</h4>
              <p className="text-stone-500 text-xs leading-relaxed">{feat.desc}</p>
            </div>
          </div>
        ))}
      </section>

      {/* 6. Testimonial Section */}
      <section className="bg-stone-900 text-stone-100 py-16">
        <div className="max-w-4xl mx-auto px-4 text-center space-y-8">
          <div className="flex justify-center text-gold-400 gap-1.5">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star key={s} className="h-5 w-5 fill-current" />
            ))}
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-extrabold text-white">
            What Our Patrons Say About Us
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left mt-8">
            {testimonials.map((t, idx) => (
              <div key={idx} className="bg-stone-850 p-6 rounded-3xl border border-stone-800 space-y-4">
                <p className="text-sm text-stone-300 italic leading-relaxed">
                  "{t.text}"
                </p>
                <div>
                  <h4 className="font-serif font-bold text-white text-sm">{t.name}</h4>
                  <span className="text-[10px] text-brand-400 font-bold uppercase tracking-wider block mt-0.5">
                    {t.role}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

    </div>
  )
}

export default Home
