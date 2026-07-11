import React from 'react'
import { Link } from 'react-router-dom'
import { ShieldCheck, ArrowLeft, Lock, Eye, FileText, CheckCircle } from 'lucide-react'

function PrivacyPolicy() {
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
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl font-extrabold text-stone-900 dark:text-white">
              Privacy Policy
            </h1>
            <p className="text-xs text-stone-400 uppercase tracking-widest font-semibold">
              Last Updated: July 11, 2026
            </p>
          </div>
        </div>

        {/* Policy details card */}
        <div className="bg-white dark:bg-stone-900 border border-stone-150 dark:border-stone-850 p-8 sm:p-10 rounded-3xl shadow-xl space-y-8 text-left leading-relaxed">
          
          <div className="space-y-3">
            <h2 className="font-serif text-xl font-bold text-stone-900 dark:text-white flex items-center gap-2">
              <Eye className="h-5 w-5 text-amber-500 shrink-0" />
              1. Information We Collect
            </h2>
            <p className="text-stone-600 dark:text-stone-300 text-sm sm:text-base">
              At Ashana Restaurant, we collect information that you voluntarily provide to us when reserving a table, registering an account, or placing an order. This includes:
            </p>
            <ul className="list-disc list-inside text-stone-500 dark:text-stone-400 text-sm space-y-1.5 pl-2">
              <li>Personal identifiers (such as your name, email address, phone number, and physical address).</li>
              <li>Reservation details (such as date, time, number of guests, and special dining requests).</li>
              <li>Transaction information (records of dishes ordered and payments processed).</li>
              <li>Account details (encrypted passwords and profile preferences).</li>
            </ul>
          </div>

          <div className="space-y-3">
            <h2 className="font-serif text-xl font-bold text-stone-900 dark:text-white flex items-center gap-2">
              <Lock className="h-5 w-5 text-amber-500 shrink-0" />
              2. How We Protect Your Data
            </h2>
            <p className="text-stone-600 dark:text-stone-300 text-sm sm:text-base">
              We employ strict industry-standard security measures, including SSL/TLS encryption for all data transmissions. Your password is encrypted using robust hashing algorithms (bcrypt) before being stored in our database. We do not sell, rent, or distribute your personal details to third parties.
            </p>
          </div>

          <div className="space-y-3">
            <h2 className="font-serif text-xl font-bold text-stone-900 dark:text-white flex items-center gap-2">
              <FileText className="h-5 w-5 text-amber-500 shrink-0" />
              3. Cookies and Analytics
            </h2>
            <p className="text-stone-600 dark:text-stone-300 text-sm sm:text-base">
              Our website uses cookies to improve your user experience, remember your login state, and cache menu selections. You can choose to disable cookies in your browser settings, though some interactive elements of the site may function with limitations.
            </p>
          </div>

          <div className="space-y-3">
            <h2 className="font-serif text-xl font-bold text-stone-900 dark:text-white flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-amber-500 shrink-0" />
              4. Your Choices & Consent
            </h2>
            <p className="text-stone-600 dark:text-stone-300 text-sm sm:text-base">
              By using our service, you consent to our privacy terms. You have the right at any time to request access to the data we hold on you, modify your details, or request full account deletion by contacting us at our customer desk.
            </p>
          </div>

          <div className="pt-6 border-t border-stone-100 dark:border-stone-850">
            <p className="text-xs text-stone-400">
              For any privacy-related queries, please write to us at <span className="text-amber-600 dark:text-amber-500 font-semibold">ashanarestaurant09@gmail.com</span>.
            </p>
          </div>

        </div>

      </div>
    </div>
  )
}

export default PrivacyPolicy
