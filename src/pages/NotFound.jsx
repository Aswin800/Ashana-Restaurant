import React from 'react'
import { Link } from 'react-router-dom'
import { UtensilsCrossed, Home } from 'lucide-react'

function NotFound() {
  return (
    <div className="min-h-[75vh] flex items-center justify-center bg-stone-50 px-4 sm:px-6 lg:px-8 py-20">
      <div className="max-w-md w-full text-center space-y-6 bg-white p-10 rounded-3xl shadow-lg border border-stone-200/50 animate-scale-in">
        
        {/* Animated Icon */}
        <div className="h-20 w-20 bg-brand-50 text-brand-600 rounded-full flex items-center justify-center mx-auto shadow-inner animate-pulse">
          <UtensilsCrossed className="h-10 w-10 transform rotate-12" />
        </div>
        
        <div className="space-y-2">
          <h1 className="font-serif text-4xl font-extrabold text-stone-900 tracking-wide">
            404
          </h1>
          <h2 className="font-serif text-xl font-bold text-stone-850">
            Table Not Found
          </h2>
          <p className="text-sm text-stone-500 leading-relaxed max-w-xs mx-auto">
            We searched our kitchen, cellars, and recipe vaults, but couldn't find the page you are looking for.
          </p>
        </div>

        <div className="pt-4">
          <Link 
            to="/" 
            className="inline-flex items-center gap-2 px-6 py-3 bg-brand-500 hover:bg-brand-600 text-white font-bold rounded-xl shadow-md shadow-brand-500/20 hover:shadow-lg transition-all text-sm tracking-wide"
          >
            <Home className="h-4 w-4" />
            <span>Return to Main Dining Room</span>
          </Link>
        </div>

      </div>
    </div>
  )
}

export default NotFound
