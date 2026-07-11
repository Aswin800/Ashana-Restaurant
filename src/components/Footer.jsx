import React from 'react'
import { Link } from 'react-router-dom'
import { MapPin, Phone, Mail, Clock, ShieldCheck, Utensils } from 'lucide-react'

function Footer() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="bg-stone-950 text-stone-300 pt-16 pb-8 border-t border-stone-850">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 pb-12 border-b border-stone-800">
          
          {/* Column 1: Branding & Intro */}
          <div className="flex flex-col space-y-4">
            <Link to="/" className="flex items-center gap-3 group w-max">
              <img 
                src="/logo.jpg" 
                alt="Ashana Restaurant Logo" 
                className="h-12 w-12 rounded-full object-cover border border-brand-500/30 group-hover:scale-105 transition-transform duration-300 shadow-sm"
              />
              <div className="flex flex-col">
                <span className="font-serif text-2xl font-bold tracking-wide text-white">
                  Ashana
                </span>
                <span className="text-[10px] tracking-[0.25em] uppercase font-bold text-brand-400 -mt-1">
                  Restaurant
                </span>
              </div>
            </Link>
            <p className="text-sm text-stone-400 leading-relaxed pt-2">
              Indulge in an exquisite dining experience where tradition meets innovation. We craft our recipes using handpicked ingredients to offer you authentic and unforgettable Indian delicacies.
            </p>
          </div>

          {/* Column 2: Quick Links */}
          <div>
            <h4 className="font-serif text-lg font-bold text-white mb-6 relative after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-8 after:h-0.5 after:bg-brand-500 pb-2">
              Explore Menu
            </h4>
            <ul className="space-y-3 text-sm">
              <li>
                <Link to="/breakfast" className="hover:text-brand-400 transition-colors duration-250 flex items-center gap-2">
                  <span>Breakfast Delights</span>
                </Link>
              </li>
              <li>
                <Link to="/lunch" className="hover:text-brand-400 transition-colors duration-250 flex items-center gap-2">
                  <span>Royal Lunch Meals</span>
                </Link>
              </li>
              <li>
                <Link to="/dinner" className="hover:text-brand-400 transition-colors duration-250 flex items-center gap-2">
                  <span>Gourmet Dinner Plates</span>
                </Link>
              </li>
              <li>
                <Link to="/drinks" className="hover:text-brand-400 transition-colors duration-250 flex items-center gap-2">
                  <span>Refreshments & Beverages</span>
                </Link>
              </li>
              <li>
                <Link to="/sweets-desserts" className="hover:text-brand-400 transition-colors duration-250 flex items-center gap-2">
                  <span>Sweets & Desserts</span>
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Contact Information */}
          <div>
            <h4 className="font-serif text-lg font-bold text-white mb-6 relative after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-8 after:h-0.5 after:bg-brand-500 pb-2">
              Contact Us
            </h4>
            <ul className="space-y-4 text-sm">
              <li className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-brand-500 shrink-0 mt-0.5" />
                <span className="text-stone-400 leading-relaxed">
                  123 Culinary Boulevard, Foodie Street, Chennai - 600001
                </span>
              </li>
               <li className="flex items-center gap-3">
                <Phone className="h-5 w-5 text-brand-500 shrink-0" />
                <a href="tel:+919080151296" className="text-stone-400 hover:text-brand-400 transition-colors duration-250">
                  +91 90801 51296
                </a>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="h-5 w-5 text-brand-500 shrink-0" />
                <a href="mailto:ashanarestaurant09@gmail.com" className="text-stone-400 hover:text-brand-400 transition-colors duration-250">
                  ashanarestaurant09@gmail.com
                </a>
              </li>
            </ul>
          </div>

          {/* Column 4: Hours */}
          <div>
            <h4 className="font-serif text-lg font-bold text-white mb-6 relative after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-8 after:h-0.5 after:bg-brand-500 pb-2">
              Opening Hours
            </h4>
            <ul className="space-y-4 text-sm text-stone-400">
              <li className="flex gap-3">
                <Clock className="h-5 w-5 text-brand-500 shrink-0 mt-0.5" />
                <div className="flex flex-col">
                  <span className="font-semibold text-stone-200">Breakfast</span>
                  <span>7:00 AM - 11:00 AM</span>
                </div>
              </li>
              <li className="flex gap-3">
                <Clock className="h-5 w-5 text-brand-500 shrink-0 mt-0.5" />
                <div className="flex flex-col">
                  <span className="font-semibold text-stone-200">Lunch</span>
                  <span>12:00 PM - 3:30 PM</span>
                </div>
              </li>
              <li className="flex gap-3">
                <Clock className="h-5 w-5 text-brand-500 shrink-0 mt-0.5" />
                <div className="flex flex-col">
                  <span className="font-semibold text-stone-200">Dinner</span>
                  <span>6:30 PM - 10:30 PM</span>
                </div>
              </li>
            </ul>
          </div>

        </div>
        
        {/* Bottom Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between pt-8 text-xs text-stone-500 gap-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-brand-500" />
            <span>© {currentYear} Ashana Restaurant. All Rights Reserved.</span>
          </div>
          <div className="flex space-x-6">
            <Link to="/privacy" className="hover:text-stone-400 cursor-pointer">Privacy Policy</Link>
            <Link to="/terms" className="hover:text-stone-400 cursor-pointer">Terms of Service</Link>
            <span className="hover:text-stone-400 cursor-pointer font-medium text-brand-400">MongoDB Ready Setup</span>
          </div>
        </div>
      </div>
    </footer>
  )
}

export default Footer
