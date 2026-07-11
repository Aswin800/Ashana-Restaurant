import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { createReport } from '../services/api'
import { MapPin, Phone, Mail, Clock, Send, CheckCircle, ShieldAlert, AlertTriangle } from 'lucide-react'

function Contact() {
  const { register, handleSubmit, reset, formState: { errors } } = useForm()
  const [loading, setLoading] = useState(false)
  const [successMsg, setSuccessMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const [isLoggedIn, setIsLoggedIn] = useState(false)

  useEffect(() => {
    const token = localStorage.getItem('ashana_token')
    setIsLoggedIn(!!token)
  }, [])

  const onSubmit = async (data) => {
    setLoading(true)
    setErrorMsg('')
    setSuccessMsg('')
    try {
      const res = await createReport({
        category: data.category,
        subject: data.subject,
        description: data.description
      })
      if (res.success) {
        setSuccessMsg('Your message has been sent to the restaurant management! We will get back to you shortly.')
        reset()
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to send message. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12 animate-fade-in">
      
      {/* Header */}
      <div className="text-center max-w-xl mx-auto space-y-2">
        <div className="h-10 w-10 bg-brand-50 text-brand-600 rounded-xl flex items-center justify-center mx-auto shadow-inner">
          <MapPin className="h-5 w-5" />
        </div>
        <h1 className="font-serif text-4xl sm:text-5xl font-black text-stone-900 tracking-wide">
          Contact Us
        </h1>
        <p className="text-xs text-stone-400 font-bold uppercase tracking-[0.2em]">
          Visit us, call us, or send us a message
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Col: Contact info & Hours */}
        <div className="lg:col-span-5 space-y-8">
          
          {/* Details */}
          <div className="bg-white border border-stone-200/50 p-6 rounded-3xl shadow-sm space-y-6">
            <h2 className="font-serif text-xl font-bold text-stone-900">Reach Us</h2>
            
            <div className="space-y-4">
              <div className="flex gap-4 items-start">
                <div className="h-9 w-9 bg-brand-50 text-brand-600 rounded-xl flex items-center justify-center shrink-0 border border-brand-100">
                  <MapPin className="h-4.5 w-4.5" />
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-stone-400 tracking-wider">Address</span>
                  <p className="text-xs text-stone-700 font-semibold leading-relaxed mt-0.5">
                    123 Culinary Boulevard, Foodie Street, Chennai - 600001
                  </p>
                </div>
              </div>

              <div className="flex gap-4 items-start">
                <div className="h-9 w-9 bg-brand-50 text-brand-600 rounded-xl flex items-center justify-center shrink-0 border border-brand-100">
                  <Phone className="h-4.5 w-4.5" />
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-stone-400 tracking-wider">Phone</span>
                  <p className="text-xs text-stone-700 font-semibold mt-0.5">
                    +91 90801 51296
                  </p>
                </div>
              </div>

              <div className="flex gap-4 items-start">
                <div className="h-9 w-9 bg-brand-50 text-brand-600 rounded-xl flex items-center justify-center shrink-0 border border-brand-100">
                  <Mail className="h-4.5 w-4.5" />
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-stone-400 tracking-wider">Email</span>
                  <p className="text-xs text-stone-700 font-semibold mt-0.5">
                    ashanarestaurant09@gmail.com
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Operational Hours */}
          <div className="bg-white border border-stone-200/50 p-6 rounded-3xl shadow-sm space-y-4">
            <h2 className="font-serif text-xl font-bold text-stone-900 flex items-center gap-2">
              <Clock className="h-5 w-5 text-brand-600" />
              Opening Hours
            </h2>
            
            <div className="divide-y divide-stone-100 text-xs text-stone-600 space-y-2">
              <div className="flex justify-between pt-2">
                <span className="font-bold text-stone-700">Monday - Friday</span>
                <span>7:00 AM - 10:00 PM</span>
              </div>
              <div className="flex justify-between pt-3">
                <span className="font-bold text-stone-700">Saturday</span>
                <span>7:00 AM - 11:00 PM</span>
              </div>
              <div className="flex justify-between pt-3">
                <span className="font-bold text-stone-700">Sunday</span>
                <span>7:00 AM - 10:00 PM</span>
              </div>
            </div>
          </div>

        </div>

        {/* Right Col: Google Maps & Message Form */}
        <div className="lg:col-span-7 space-y-8">
          
          {/* Maps Iframe */}
          <div className="bg-white border border-stone-200/50 p-4 rounded-3xl shadow-sm overflow-hidden h-72">
            <iframe 
              title="Ashana Kitchen Location Map"
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3886.6366050588636!2d80.2444588!3d13.064567!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a526615b3c5ff8d%3A0xe5cd6b8bcfbc2016!2sSpencer%20Plaza!5e0!3m2!1sen!2sin!4v1700000000000!5m2!1sen!2sin" 
              className="w-full h-full border-0 rounded-2xl"
              allowFullScreen="" 
              loading="lazy" 
              referrerPolicy="no-referrer-when-downgrade"
            ></iframe>
          </div>

          {/* Form */}
          <div className="bg-white border border-stone-200/50 p-6 sm:p-8 rounded-3xl shadow-sm space-y-6">
            <div>
              <h2 className="font-serif text-xl font-bold text-stone-900">Send Message</h2>
              <p className="text-xs text-stone-400 mt-1 uppercase font-bold tracking-wider">Leave a suggestion, feedback, or grievance ticket</p>
            </div>

            {successMsg && (
              <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs flex gap-2">
                <CheckCircle className="h-5 w-5 text-emerald-600 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            {errorMsg && (
              <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-xs flex gap-2">
                <ShieldAlert className="h-5 w-5 text-rose-600 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {isLoggedIn ? (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase tracking-wider text-stone-500">Category</label>
                    <select
                      {...register('category')}
                      className="w-full px-4 py-3 rounded-xl bg-stone-50 border border-stone-200 focus:border-brand-500 text-sm outline-none font-semibold text-stone-700"
                    >
                      <option value="Suggestion">Suggestion</option>
                      <option value="Feedback">Feedback</option>
                      <option value="Complaint">Complaint</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase tracking-wider text-stone-500">Subject</label>
                    <input
                      type="text"
                      placeholder="E.g., Catering inquiry, service issue..."
                      required
                      {...register('subject', { required: 'Subject is required' })}
                      className="w-full px-4 py-3 rounded-xl bg-stone-50 border border-stone-200 focus:border-brand-500 text-sm outline-none transition"
                    />
                    {errors.subject && <span className="text-[10px] text-rose-600 block mt-0.5">{errors.subject.message}</span>}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-stone-500">Details</label>
                  <textarea
                    rows="3"
                    placeholder="Enter your ticket message detail..."
                    required
                    {...register('description', { required: 'Message description is required' })}
                    className="w-full px-4 py-3 rounded-xl bg-stone-50 border border-stone-200 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-sm outline-none transition resize-none"
                  />
                  {errors.description && <span className="text-[10px] text-rose-600 block mt-0.5">{errors.description.message}</span>}
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-3 bg-stone-900 hover:bg-stone-850 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition cursor-pointer flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      <span>Submit Ticket</span>
                    </>
                  )}
                </button>
              </form>
            ) : (
              <div className="bg-amber-50/50 border border-amber-250/60 p-5 rounded-2xl flex flex-col items-center text-center gap-3">
                <AlertTriangle className="h-8 w-8 text-amber-600" />
                <div>
                  <h4 className="font-bold text-amber-900 text-sm">Grievance Submission Guard</h4>
                  <p className="text-amber-750 text-xs mt-1">Please sign in to register contact tickets, suggestions, or complaints.</p>
                </div>
                <Link 
                  to="/login?redirect=contact" 
                  className="px-5 py-2.5 bg-stone-900 hover:bg-stone-850 text-white text-xs font-bold rounded-xl transition shadow"
                >
                  Sign In to message
                </Link>
              </div>
            )}
          </div>

        </div>

      </div>

    </div>
  )
}

export default Contact
