import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { getAvailableTables, initiateBooking, verifyPayment } from '../services/api'
import { Calendar, Clock, Users, Gift, FileText, CheckCircle, CreditCard, ArrowRight, ShieldCheck, Download, AlertTriangle, HelpCircle, Heart, Sparkles } from 'lucide-react'

// Load Razorpay checkout script dynamically
const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.onload = () => resolve(true)
    script.onerror = () => resolve(false)
    document.body.appendChild(script)
  })
}

function Booking() {
  const [step, setStep] = useState(1)
  const { register, handleSubmit, watch, formState: { errors } } = useForm({
    defaultValues: {
      guests: '2',
      occasion: 'Family Dinner',
    }
  })
  
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [bookingResponse, setBookingResponse] = useState(null)
  const [confirmedBooking, setConfirmedBooking] = useState(null)

  const navigate = useNavigate()
  
  // Watch values for live previews
  const watchDate = watch('date')
  const watchTime = watch('time')
  const watchGuests = watch('guests')

  // Check user login on mount
  useEffect(() => {
    const token = localStorage.getItem('ashana_token')
    if (!token) {
      navigate('/login?redirect=reserve')
    }
  }, [navigate])

  const handleNextStep = (e) => {
    e.preventDefault()
    // Simple verification
    if (!watchDate || !watchTime || !watchGuests) {
      setErrorMessage('Please select a date, time slot, and guest size first.')
      return
    }
    setErrorMessage('')
    setStep(2)
  }

  // Handle Step 2 Submit: Call backend to hold table and get Razorpay order
  const handleInitiateReserve = async (formData) => {
    setLoading(true)
    setErrorMessage('')
    try {
      const res = await initiateBooking({
        date: formData.date,
        time: formData.time,
        guests: parseInt(formData.guests),
        occasion: formData.occasion,
        specialRequest: formData.specialRequest,
      })

      if (res.success) {
        setBookingResponse(res)
        setStep(3) // Go to payment summary step
      }
    } catch (err) {
      setErrorMessage(err.message || 'Unable to hold table. All tables might be reserved for this slot.')
    } finally {
      setLoading(false)
    }
  }

  // Handle Step 3 Payment (Razorpay trigger or UPI UTR Submission)
  const [utrNumber, setUtrNumber] = useState('')
  const [copied, setCopied] = useState(false)

  const handleUpiPaidSubmit = async () => {
    const cleanUtr = utrNumber.trim();
    if (!/^\d{12}$/.test(cleanUtr)) {
      setErrorMessage('Please enter a valid 12-digit transaction UTR number (digits only).')
      return
    }
    setLoading(true)
    setErrorMessage('')
    try {
      const res = await verifyPayment({
        bookingId: bookingResponse.booking.bookingId,
        utr: utrNumber
      })
      if (res.success) {
        setConfirmedBooking(res.booking)
        setStep(4) // Move to confirmation/pending step
      }
    } catch (err) {
      setErrorMessage(err.message || 'Error submitting payment verification request.')
    } finally {
      setLoading(false)
    }
  }

  const handlePayment = async () => {
    setLoading(true)
    setErrorMessage('')
    
    const { razorpayKeyId, razorpayOrderId, advanceAmount, booking } = bookingResponse
    
    // Check if order ID is mock or key ID is missing
    const isMock = razorpayOrderId?.startsWith('order_mock') || razorpayKeyId === 'rzp_test_mock_keys'

    if (isMock) {
      console.log("Simulating mock payment verification...");
      try {
        const verifyRes = await verifyPayment({
          bookingId: booking.bookingId,
          razorpay_order_id: razorpayOrderId,
          razorpay_payment_id: 'pay_mock_' + Math.random().toString(36).substring(2, 10).toUpperCase(),
          razorpay_signature: 'sig_mock_' + Math.random().toString(36).substring(2, 10).toUpperCase(),
        })

        if (verifyRes.success) {
          setConfirmedBooking(verifyRes.booking)
          setStep(4)
        }
      } catch (err) {
        setErrorMessage(err.message || 'Mock payment confirmation failed')
      } finally {
        setLoading(false)
      }
      return
    }

    const scriptLoaded = await loadRazorpayScript()
    if (!scriptLoaded) {
      setErrorMessage('Unable to load payment gateway script. Please verify internet access.')
      setLoading(false)
      return
    }

    const currentUser = JSON.parse(localStorage.getItem('ashana_user') || '{}')

    const options = {
      key: razorpayKeyId,
      amount: advanceAmount * 100,
      currency: 'INR',
      name: 'Ashana Kitchen',
      description: 'Reservation Advance Deposit',
      order_id: razorpayOrderId,
      handler: async function (response) {
        try {
          const verifyRes = await verifyPayment({
            bookingId: booking.bookingId,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          })

          if (verifyRes.success) {
            setConfirmedBooking(verifyRes.booking)
            setStep(4)
          }
        } catch (err) {
          setErrorMessage(err.message || 'Payment verification returned error.')
        }
      },
      prefill: {
        name: currentUser.name,
        email: currentUser.email,
        contact: currentUser.phone,
      },
      theme: {
        color: '#cf6e4b',
      },
      modal: {
        ondismiss: function () {
          setLoading(false)
        }
      }
    }

    const rzp = new window.Razorpay(options)
    rzp.open()
  }

  const copyUpiId = () => {
    if (bookingResponse?.upiId) {
      navigator.clipboard.writeText(bookingResponse.upiId)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const downloadQrCode = () => {
    if (bookingResponse?.qrCode) {
      const link = document.createElement('a')
      link.href = bookingResponse.qrCode
      link.download = `UPI_QR_${bookingResponse.booking.bookingId}.png`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    }
  }


  // PDF Receipt compiler (Opens clean printable window)
  const downloadReceipt = () => {
    if (!confirmedBooking) return

    const dateStr = new Date(confirmedBooking.date).toLocaleDateString()
    const currentUser = JSON.parse(localStorage.getItem('ashana_user') || '{}')
    
    const receiptWindow = window.open('', '_blank', 'width=600,height=800')
    receiptWindow.document.write(`
      <html>
        <head>
          <title>Ashana Kitchen - Receipt [${confirmedBooking.bookingId}]</title>
          <style>
            body { font-family: 'Georgia', serif; padding: 40px; color: #1c1917; background-color: #fafaf9; }
            .container { max-width: 500px; margin: 0 auto; border: 1px solid #e7e5e4; padding: 30px; background: white; border-radius: 12px; box-shadow: 0 4px 10px rgba(0,0,0,0.05); }
            .header { text-align: center; border-bottom: 2px solid #cf6e4b; padding-bottom: 15px; margin-bottom: 25px; }
            .header h1 { margin: 0; font-size: 24px; color: #cf6e4b; font-weight: bold; letter-spacing: 1px; }
            .header p { margin: 5px 0 0 0; font-size: 10px; text-transform: uppercase; color: #78716c; letter-spacing: 2px; }
            .receipt-id { text-align: center; font-size: 14px; font-weight: bold; color: #292524; margin-bottom: 20px; }
            .details { width: 100%; border-collapse: collapse; margin-bottom: 25px; }
            .details td { padding: 8px 0; font-size: 13px; color: #57534e; }
            .details td.label { font-weight: bold; color: #292524; width: 150px; }
            .qr-container { text-align: center; margin: 20px 0; }
            .qr-container img { width: 150px; height: 150px; border: 1px solid #e7e5e4; padding: 8px; border-radius: 8px; }
            .footer { text-align: center; font-size: 11px; color: #a8a29e; border-top: 1px solid #e7e5e4; padding-top: 15px; margin-top: 25px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>ASHANA KITCHEN</h1>
              <p>Table Reservation Receipt</p>
            </div>
            <div class="receipt-id">BOOKING ID: ${confirmedBooking.bookingId}</div>
            <table class="details">
              <tr><td class="label">Customer:</td><td>${currentUser.name}</td></tr>
              <tr><td class="label">Phone:</td><td>${currentUser.phone}</td></tr>
              <tr><td class="label">Date:</td><td>${dateStr}</td></tr>
              <tr><td class="label">Time Slot:</td><td>${confirmedBooking.time}</td></tr>
              <tr><td class="label">Occasion:</td><td>${confirmedBooking.occasion}</td></tr>
              <tr><td class="label">Party Size:</td><td>${confirmedBooking.guests} Persons</td></tr>
              <tr><td class="label">Deposit Amount:</td><td>₹${confirmedBooking.advanceAmount} (PAID)</td></tr>
              <tr><td class="label">Payment Status:</td><td>Confirmed & Secure</td></tr>
            </table>
            <div class="qr-container">
              <img src="${confirmedBooking.qrCode}" alt="Check-in QR Code">
              <div style="font-size: 9px; color: #78716c; margin-top: 6px;">Present this QR code at the entrance to verify reservation</div>
            </div>
            <div class="footer">
              123 Culinary Boulevard, Foodie Street, Chennai - 600001<br>
               Phone: +91 90801 51296 | Email: ashanarestaurant09@gmail.com
            </div>
          </div>
          <script>
            window.onload = function() { window.print(); }
          </script>
        </body>
      </html>
    `)
    receiptWindow.document.close()
  }

  // Time Slot options by meal category
  const timeSlots = [
    { label: 'Breakfast (7:00 AM - 10:00 AM)', slots: ['7:00 AM', '8:00 AM', '9:00 AM'] },
    { label: 'Lunch (12:00 PM - 3:00 PM)', slots: ['12:00 PM', '1:00 PM', '2:00 PM'] },
    { label: 'Dinner (6:30 PM - 9:30 PM)', slots: ['6:30 PM', '7:30 PM', '8:30 PM', '9:30 PM'] }
  ]

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      
      {/* Wizard Step Progress Tracker */}
      {step < 4 && (
        <div className="flex items-center justify-center gap-4 mb-10 text-stone-400 font-bold uppercase tracking-wider text-xs">
          <span className={`${step >= 1 ? 'text-brand-600' : ''}`}>1. Date & Time</span>
          <ArrowRight className="h-3.5 w-3.5 text-stone-300" />
          <span className={`${step >= 2 ? 'text-brand-600' : ''}`}>2. Seating Details</span>
          <ArrowRight className="h-3.5 w-3.5 text-stone-300" />
          <span className={`${step >= 3 ? 'text-brand-600' : ''}`}>3. Advance Deposit</span>
        </div>
      )}

      {/* Global Error Banner */}
      {errorMessage && (
        <div className="mb-8 p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-xs leading-relaxed flex gap-2.5">
          <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* STEP 1: Date and Time selection */}
      {step === 1 && (
        <div className="bg-white rounded-3xl p-6 sm:p-10 shadow-lg border border-stone-200/50 animate-scale-in space-y-6">
          <div className="border-b border-stone-100 pb-4">
            <h2 className="font-serif text-2xl sm:text-3xl font-extrabold text-stone-900">Book A Table</h2>
            <p className="text-xs text-stone-400 mt-1 uppercase font-bold tracking-wider">Select seating date & timing slot</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Calendar */}
            <div className="space-y-2">
              <label htmlFor="date" className="text-xs font-bold uppercase tracking-wider text-stone-500 flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-stone-400" />
                Select Date
              </label>
              <input
                id="date"
                type="date"
                min={new Date().toISOString().split('T')[0]} // Block past dates
                {...register('date', { required: 'Seating date is required' })}
                className="w-full px-4 py-3 rounded-xl bg-stone-50 border border-stone-200 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-sm outline-none outline-offset-0 transition"
              />
            </div>

            {/* Guests Party Size */}
            <div className="space-y-2">
              <label htmlFor="guests" className="text-xs font-bold uppercase tracking-wider text-stone-500 flex items-center gap-1.5">
                <Users className="h-4 w-4 text-stone-400" />
                Number of Guests
              </label>
              <select
                id="guests"
                {...register('guests', { required: 'Please specify party size' })}
                className="w-full px-4 py-3 rounded-xl bg-stone-50 border border-stone-200 focus:border-brand-500 text-sm outline-none"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(num => (
                  <option key={num} value={num.toString()}>{num} {num === 1 ? 'Person' : 'People'}</option>
                ))}
              </select>
            </div>

            {/* Time Slot dropdown */}
            <div className="space-y-2 md:col-span-2">
              <label htmlFor="time" className="text-xs font-bold uppercase tracking-wider text-stone-500 flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-stone-400" />
                Select Time Slot
              </label>
              <select
                id="time"
                {...register('time', { required: 'Time slot selection is required' })}
                className="w-full px-4 py-3 rounded-xl bg-stone-50 border border-stone-200 focus:border-brand-500 text-sm outline-none"
              >
                <option value="">-- Choose Time Slot --</option>
                {timeSlots.map((group, idx) => (
                  <optgroup key={idx} label={group.label}>
                    {group.slots.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-4 border-t border-stone-100 flex justify-end">
            <button
              onClick={handleNextStep}
              className="px-6 py-3 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-sm font-semibold transition flex items-center gap-2 cursor-pointer"
            >
              <span>Provide Details</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: Occasion details & Special requests */}
      {step === 2 && (
        <form 
          onSubmit={handleSubmit(handleInitiateReserve)}
          className="bg-white rounded-3xl p-6 sm:p-10 shadow-lg border border-stone-200/50 animate-scale-in space-y-6"
        >
          <div className="border-b border-stone-100 pb-4">
            <h2 className="font-serif text-2xl sm:text-3xl font-extrabold text-stone-900">Seating Details</h2>
            <p className="text-xs text-stone-400 mt-1 uppercase font-bold tracking-wider">Occasion and special culinary requirements</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Occasion Selection */}
            <div className="space-y-2">
              <label htmlFor="occasion" className="text-xs font-bold uppercase tracking-wider text-stone-500 flex items-center gap-1.5">
                <GridOccasionIcon occasion={watch('occasion')} />
                Occasion Type
              </label>
              <select
                id="occasion"
                {...register('occasion', { required: 'Occasion is required' })}
                className="w-full px-4 py-3 rounded-xl bg-stone-50 border border-stone-200 focus:border-brand-500 text-sm outline-none"
              >
                {['Birthday', 'Anniversary', 'Family Dinner', 'Business Meeting', 'Other'].map(occ => (
                  <option key={occ} value={occ}>{occ}</option>
                ))}
              </select>
            </div>

            {/* Special Request */}
            <div className="space-y-2 md:col-span-2">
              <label htmlFor="specialRequest" className="text-xs font-bold uppercase tracking-wider text-stone-500">
                Special Requests (Optional)
              </label>
              <textarea
                id="specialRequest"
                placeholder="E.g., high chair for children, window seat, allergy notes..."
                rows="3"
                {...register('specialRequest')}
                className="w-full px-4 py-3 rounded-xl bg-stone-50 border border-stone-200 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-sm outline-none transition resize-none"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-stone-100 flex justify-between items-center gap-4">
            <button
              onClick={() => setStep(1)}
              type="button"
              className="px-6 py-3 bg-stone-100 hover:bg-stone-200 text-stone-750 font-semibold rounded-xl text-sm transition cursor-pointer"
            >
              Back
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-8 py-3 bg-brand-500 hover:bg-brand-600 text-white rounded-xl text-sm font-bold shadow-md shadow-brand-500/20 hover:shadow-lg transition flex items-center gap-2 cursor-pointer"
            >
              {loading ? (
                <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <span>Request Seating</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* STEP 3: Advance Deposit Payment checkout summary */}
      {step === 3 && bookingResponse && (
        <div className="bg-white rounded-3xl p-6 sm:p-10 shadow-lg border border-stone-200/50 animate-scale-in space-y-6">
          <div className="border-b border-stone-100 pb-4 text-center">
            <div className="h-12 w-12 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-3">
              <CreditCard className="h-6 w-6" />
            </div>
            <h2 className="font-serif text-2xl font-bold text-stone-900">Secure Table Deposit</h2>
            <p className="text-xs text-stone-400 mt-1 uppercase font-bold tracking-wider">
              {bookingResponse.paymentMethod === 'UPI_QR' ? 'Scan static UPI QR code to pay' : 'A minor deposit confirms your reservation'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            <div className={`space-y-4 ${bookingResponse.paymentMethod === 'UPI_QR' ? 'md:col-span-6' : 'md:col-span-12'}`}>
              <div className="bg-stone-50 p-6 rounded-2xl border border-stone-100 divide-y divide-stone-200/60 text-sm space-y-3">
                <div className="flex justify-between pb-2 font-medium">
                  <span className="text-stone-500">Booking Reference:</span>
                  <span className="text-stone-850 font-bold">{bookingResponse.booking.bookingId}</span>
                </div>
                <div className="flex justify-between py-3 font-medium">
                  <span className="text-stone-500">Guests Size:</span>
                  <span className="text-stone-850 font-bold">{bookingResponse.booking.guests} People</span>
                </div>
                <div className="flex justify-between py-3 font-medium">
                  <span className="text-stone-500">Reserved Date/Time:</span>
                  <span className="text-stone-850 font-bold">
                    {new Date(bookingResponse.booking.date).toLocaleDateString()} at {bookingResponse.booking.time}
                  </span>
                </div>
                <div className="flex justify-between pt-3 font-bold text-base">
                  <span className="text-stone-800">Deposit Amount:</span>
                  <span className="text-brand-600">₹{bookingResponse.advanceAmount}</span>
                </div>
              </div>

              <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-[11px] leading-relaxed text-amber-800 flex items-start gap-2.5">
                <ShieldCheck className="h-5 w-5 text-amber-600 shrink-0" />
                <div>
                  <span className="font-bold">Refund Policy:</span> Cancellations are fully refundable up to 4 hours before your reservation time. Deposit is adjusted against your final food bill at the restaurant.
                </div>
              </div>
            </div>

            {bookingResponse.paymentMethod === 'UPI_QR' && (
              <div className="md:col-span-6 space-y-5 flex flex-col items-center border-t md:border-t-0 md:border-l border-stone-150 pt-6 md:pt-0 md:pl-8">
                <div className="text-center">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-stone-400">Scan & Pay (Any UPI App)</h3>
                  <p className="text-[10px] text-stone-400 mt-0.5">Google Pay, PhonePe, Paytm, BHIM</p>
                </div>

                <div className="bg-stone-50 border border-stone-200/60 p-4 rounded-2xl text-center shadow-inner relative">
                  <img 
                    src={bookingResponse.qrCode} 
                    alt="UPI Payments QR Code"
                    className="w-40 h-40 object-contain rounded-xl bg-white mx-auto shadow"
                  />
                  <div className="flex gap-2 justify-center mt-3">
                    <button 
                      onClick={copyUpiId}
                      className="px-3 py-1.5 bg-white border border-stone-200 hover:bg-stone-50 rounded-lg text-[10px] font-bold text-stone-600 transition flex items-center gap-1 cursor-pointer"
                    >
                      {copied ? 'Copied!' : 'Copy UPI ID'}
                    </button>
                    <button 
                      onClick={downloadQrCode}
                      className="px-3 py-1.5 bg-stone-900 text-white hover:bg-stone-850 rounded-lg text-[10px] font-bold transition flex items-center gap-1 cursor-pointer"
                    >
                      Download QR
                    </button>
                  </div>
                </div>

                <div className="text-center text-[10px] text-stone-500 font-medium">
                  UPI VPA: <span className="font-bold text-stone-750">{bookingResponse.upiId}</span>
                </div>

                <div className="w-full space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-stone-500 block text-center">
                    Enter Transaction UTR Ref (12 Digits)
                  </label>
                  <input
                    type="text"
                    maxLength="12"
                    placeholder="Enter 12-digit UTR ref"
                    value={utrNumber}
                    onChange={(e) => setUtrNumber(e.target.value.replace(/\D/g, ''))}
                    className="w-full text-center px-4 py-2.5 rounded-xl bg-stone-50 border border-stone-200 focus:border-brand-500 font-mono text-sm tracking-wider outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-stone-100 flex justify-between items-center gap-4">
            <button
              onClick={() => setStep(2)}
              disabled={loading}
              className="px-6 py-3 bg-stone-100 hover:bg-stone-200 text-stone-750 font-semibold rounded-xl text-sm transition cursor-pointer"
            >
              Cancel
            </button>
            {bookingResponse.paymentMethod === 'UPI_QR' ? (
              <button
                onClick={handleUpiPaidSubmit}
                disabled={loading}
                className="px-8 py-3 bg-brand-500 hover:bg-brand-600 text-white rounded-xl text-sm font-bold shadow-md shadow-brand-500/20 hover:shadow-lg transition flex items-center justify-center gap-2 cursor-pointer animate-pulse"
              >
                {loading ? (
                  <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  'I Have Paid'
                )}
              </button>
            ) : (
              <button
                onClick={handlePayment}
                disabled={loading}
                className="px-8 py-3 bg-brand-500 hover:bg-brand-600 text-white rounded-xl text-sm font-bold shadow-md shadow-brand-500/20 hover:shadow-lg transition flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading ? (
                  <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  'Pay & Confirm'
                )}
              </button>
            )}
          </div>
        </div>
      )}

      {/* STEP 4: Successful Reservation receipt or Pending payment verification message */}
      {step === 4 && confirmedBooking && (
        <div className="bg-white rounded-3xl p-6 sm:p-10 shadow-lg border border-stone-200/50 animate-scale-in text-center space-y-6 max-w-xl mx-auto">
          {confirmedBooking.bookingStatus === 'Pending' ? (
            <>
              <div className="h-16 w-16 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mx-auto shadow-inner border border-amber-100">
                <AlertTriangle className="h-10 w-10 animate-pulse text-amber-600" />
              </div>

              <div className="space-y-1">
                <h2 className="font-serif text-3xl font-extrabold text-stone-900">Verification Pending</h2>
                <p className="text-xs text-amber-650 font-bold uppercase tracking-wider">Payment Verification Pending</p>
              </div>

              <div className="bg-stone-50 border border-stone-100 p-6 rounded-2xl text-sm grid grid-cols-2 gap-4 text-left">
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-stone-400">Booking ID</span>
                  <p className="font-bold text-stone-850 mt-0.5">{confirmedBooking.bookingId}</p>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-stone-400">Submitted UTR</span>
                  <p className="font-bold text-brand-650 font-mono mt-0.5">{confirmedBooking.utr || 'N/A'}</p>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-stone-400">Reserved Date</span>
                  <p className="font-bold text-stone-850 mt-0.5">{new Date(confirmedBooking.date).toLocaleDateString()}</p>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-stone-400">Seating Time</span>
                  <p className="font-bold text-stone-850 mt-0.5">{confirmedBooking.time}</p>
                </div>
              </div>

              <p className="text-xs text-stone-500 leading-relaxed max-w-sm mx-auto">
                Your transaction details have been submitted to the restaurant administrator. Your reservation will be marked confirmed as soon as the transfer is audited. You will receive an email and SMS alert.
              </p>

              <div className="pt-4 border-t border-stone-100 flex justify-center">
                <button
                  onClick={() => navigate('/dashboard')}
                  className="w-full py-3 bg-stone-900 hover:bg-stone-800 text-white font-bold rounded-xl text-sm transition flex items-center justify-center gap-2 cursor-pointer shadow-md"
                >
                  <FileText className="h-4 w-4" />
                  <span>Go to My Dashboard</span>
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="h-16 w-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner border border-emerald-100">
                <CheckCircle className="h-10 w-10 animate-bounce" />
              </div>

              <div className="space-y-1">
                <h2 className="font-serif text-3xl font-extrabold text-stone-900">Table Reserved!</h2>
                <p className="text-xs text-stone-400 uppercase font-bold tracking-widest pt-1">Booking Confirmed</p>
              </div>

              <div className="bg-stone-50 border border-stone-100 p-6 rounded-2xl text-sm grid grid-cols-2 gap-4 text-left">
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-stone-400">Booking ID</span>
                  <p className="font-bold text-stone-800 mt-0.5">{confirmedBooking.bookingId}</p>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-stone-400">Allocated Table</span>
                  <p className="font-bold text-brand-600 mt-0.5">Table {confirmedBooking.table?.tableNumber || 'Auto-Allocated'}</p>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-stone-400">Reserved Date</span>
                  <p className="font-bold text-stone-850 mt-0.5">{new Date(confirmedBooking.date).toLocaleDateString()}</p>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-stone-400">Seating Time</span>
                  <p className="font-bold text-stone-850 mt-0.5">{confirmedBooking.time}</p>
                </div>
              </div>

              {confirmedBooking.qrCode && (
                <div className="bg-stone-50 border border-stone-100 p-5 rounded-2xl w-max mx-auto space-y-2">
                  <img 
                    src={confirmedBooking.qrCode} 
                    alt="Booking Check-In QR"
                    className="w-48 h-48 border border-stone-200/50 p-2 rounded-xl bg-white mx-auto shadow-inner"
                  />
                  <span className="text-[9px] font-bold text-stone-400 uppercase tracking-widest block">Check-In QR Code</span>
                </div>
              )}

              <p className="text-xs text-stone-500 leading-relaxed max-w-sm mx-auto">
                📬 Booking confirmation and payment invoice have been sent to your email. We've also dispatched a confirmation SMS alert.
              </p>

              <div className="pt-4 border-t border-stone-100 flex flex-col sm:flex-row gap-4">
                <button
                  onClick={downloadReceipt}
                  className="flex-1 py-3 bg-stone-100 hover:bg-stone-200 text-stone-750 font-bold rounded-xl text-sm transition flex items-center justify-center gap-2 cursor-pointer border border-stone-200/50"
                >
                  <Download className="h-4 w-4" />
                  <span>Download PDF Receipt</span>
                </button>
                <button
                  onClick={() => navigate('/dashboard')}
                  className="flex-1 py-3 bg-stone-900 hover:bg-stone-800 text-white font-bold rounded-xl text-sm transition flex items-center justify-center gap-2 cursor-pointer shadow-md"
                >
                  <FileText className="h-4 w-4" />
                  <span>Go to My Dashboard</span>
                </button>
              </div>
            </>
          )}
        </div>
      )}

    </div>
  )
}

// Sub-component to map Occasion Icon
function GridOccasionIcon({ occasion }) {
  switch (occasion) {
    case 'Birthday':
      return <Gift className="h-4 w-4 text-brand-500 shrink-0" />
    case 'Anniversary':
      return <HeartIcon className="h-4 w-4 text-brand-500 shrink-0" />
    default:
      return <Sparkles className="h-4 w-4 text-brand-500 shrink-0" />
  }
}

function HeartIcon(props) {
  return <Heart className={props.className} />
}

export default Booking
