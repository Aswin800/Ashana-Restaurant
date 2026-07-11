import React from 'react'
import { Link } from 'react-router-dom'
import { FileText, ArrowLeft, Clock, Calendar, CheckSquare, Shield } from 'lucide-react'

function TermsOfService() {
  return (
    <div className="w-full bg-stone-50 dark:bg-stone-950 text-stone-800 dark:text-stone-150 min-h-screen py-12 px-6 sm:px-12 transition-colors duration-300">
      <div className="max-w-4xl mx-auto space-y-8 mt-8">
        
        {/* Back navigation */}
        <Link 
          to="/" 
          className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-500 hover:text-amber-700 dark:hover:text-amber-400 transition"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>

        {/* Header card with glassmorphism */}
        <div className="bg-white dark:bg-stone-900 border border-stone-150 dark:border-stone-850 p-8 rounded-3xl shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full blur-2xl"></div>
          <div className="relative z-10 space-y-4">
            <div className="h-12 w-12 bg-amber-500/10 text-amber-500 rounded-full flex items-center justify-center">
              <FileText className="h-6 w-6" />
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl font-extrabold text-stone-900 dark:text-white">
              Terms of Service
            </h1>
            <p className="text-xs text-stone-400 uppercase tracking-widest font-semibold">
              Last Updated: July 11, 2026
            </p>
          </div>
        </div>

        {/* Terms details card */}
        <div className="bg-white dark:bg-stone-900 border border-stone-150 dark:border-stone-850 p-8 sm:p-10 rounded-3xl shadow-xl space-y-8 text-left leading-relaxed">
          
          <div className="space-y-3">
            <h2 className="font-serif text-xl font-bold text-stone-900 dark:text-white flex items-center gap-2">
              <Clock className="h-5 w-5 text-amber-500 shrink-0" />
              1. Reservation Booking Rules
            </h2>
            <p className="text-stone-600 dark:text-stone-300 text-sm sm:text-base">
              Table reservations at Ashana are subject to confirmation based on table availability. We request all guests to arrive within 15 minutes of their confirmed booking slot. If a party is late without notification, the table may be assigned to waiting guests.
            </p>
          </div>

          <div className="space-y-3">
            <h2 className="font-serif text-xl font-bold text-stone-900 dark:text-white flex items-center gap-2">
              <Calendar className="h-5 w-5 text-amber-500 shrink-0" />
              2. Cancellation & Modification Policies
            </h2>
            <p className="text-stone-600 dark:text-stone-300 text-sm sm:text-base">
              Guests can cancel or modify their table bookings free of charge up to 2 hours prior to the reserved slot. For bulk/party reservations, cancellation requests must be made at least 24 hours in advance to prevent table holding conflicts.
            </p>
          </div>

          <div className="space-y-3">
            <h2 className="font-serif text-xl font-bold text-stone-900 dark:text-white flex items-center gap-2">
              <CheckSquare className="h-5 w-5 text-amber-500 shrink-0" />
              3. Online Food Ordering & Payments
            </h2>
            <p className="text-stone-600 dark:text-stone-300 text-sm sm:text-base">
              When placing dine-in, takeaway, or delivery orders through our web app:
            </p>
            <ul className="list-disc list-inside text-stone-500 dark:text-stone-400 text-sm space-y-1.5 pl-2">
              <li>Prices listed are in Indian Rupees (INR) and are inclusive of standard local taxes unless specified.</li>
              <li>Online payments must be processed using verified gateways (such as UPI QR or Razorpay).</li>
              <li>Order cancellations and refunds are subject to review by our kitchen staff depending on order prep progress.</li>
            </ul>
          </div>

          <div className="space-y-3">
            <h2 className="font-serif text-xl font-bold text-stone-900 dark:text-white flex items-center gap-2">
              <Shield className="h-5 w-5 text-amber-500 shrink-0" />
              4. Chef AI Chatbot Usage
            </h2>
            <p className="text-stone-600 dark:text-stone-300 text-sm sm:text-base">
              Our interactive Chef AI assistant provides customized menu recommendations, allergen guidelines, and recipe explanations. The AI's responses are informational and should be cross-verified with service staff regarding specific severe food allergies.
            </p>
          </div>

          <div className="pt-6 border-t border-stone-100 dark:border-stone-850">
            <p className="text-xs text-stone-400">
              For any licensing or support questions, please contact our restaurant team at <span className="text-amber-600 dark:text-amber-500 font-semibold">ashanarestaurant09@gmail.com</span>.
            </p>
          </div>

        </div>

      </div>
    </div>
  )
}

export default TermsOfService
