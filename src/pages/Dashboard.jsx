import React, { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { 
  getMyBookings, 
  cancelBooking, 
  getMyReports, 
  createReport, 
  updateProfile, 
  logout,
  getMyOrders,
  getMyReferrals,
  getMyDevices,
  toggle2FA
} from '../services/api'
import { 
  Calendar, 
  Clock, 
  Users, 
  User, 
  ShieldAlert, 
  Sparkles, 
  Plus, 
  MessageSquare, 
  Send, 
  CheckCircle, 
  Clock3, 
  Trash2, 
  Key, 
  Download,
  ShoppingBag,
  Gift,
  Laptop,
  Copy,
  ChevronRight,
  UserCheck,
  CalendarDays,
  Smartphone,
  MapPin,
  QrCode
} from 'lucide-react'

function Dashboard() {
  const [activeTab, setActiveTab] = useState('reservations')
  const [bookings, setBookings] = useState([])
  const [reports, setReports] = useState([])
  const [orders, setOrders] = useState([])
  const [referrals, setReferrals] = useState([])
  const [devices, setDevices] = useState([])

  const [loadingBookings, setLoadingBookings] = useState(true)
  const [loadingReports, setLoadingReports] = useState(true)
  const [loadingOrders, setLoadingOrders] = useState(true)
  const [loadingReferrals, setLoadingReferrals] = useState(true)
  const [loadingDevices, setLoadingDevices] = useState(true)

  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [activeQrCode, setActiveQrCode] = useState(null)
  const [copied, setCopied] = useState(false)

  const { register: registerProfile, handleSubmit: handleProfileSubmit, reset: resetProfile, formState: { errors: profileErrors } } = useForm()
  const { register: registerComplaint, handleSubmit: handleComplaintSubmit, reset: resetComplaint, formState: { errors: complaintErrors } } = useForm()

  const [profileLoading, setProfileLoading] = useState(false)
  const [complaintLoading, setComplaintLoading] = useState(false)
  const [complaintImage, setComplaintImage] = useState('')

  const navigate = useNavigate()
  const currentUser = JSON.parse(localStorage.getItem('ashana_user') || '{}')
  const [twoFactorActive, setTwoFactorActive] = useState(currentUser.twoFactorEnabled || false)

  useEffect(() => {
    const token = localStorage.getItem('ashana_token')
    if (!token) {
      navigate('/login')
    } else {
      fetchBookings()
      fetchReports()
      fetchOrders()
      fetchReferrals()
      fetchDevices()
      // Pre-fill profile
      resetProfile({
        name: currentUser.name,
        phone: currentUser.phone,
      })
    }
  }, [navigate])

  const fetchBookings = async () => {
    setLoadingBookings(true)
    try {
      const res = await getMyBookings()
      if (res.success) setBookings(res.bookings)
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingBookings(false)
    }
  }

  const fetchReports = async () => {
    setLoadingReports(true)
    try {
      const res = await getMyReports()
      if (res.success) setReports(res.reports)
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingReports(false)
    }
  }

  const fetchOrders = async () => {
    setLoadingOrders(true)
    try {
      const res = await getMyOrders()
      if (res.success) setOrders(res.orders)
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingOrders(false)
    }
  }

  const fetchReferrals = async () => {
    setLoadingReferrals(true)
    try {
      const res = await getMyReferrals()
      if (res.success) setReferrals(res.referrals)
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingReferrals(false)
    }
  }

  const fetchDevices = async () => {
    setLoadingDevices(true)
    try {
      const res = await getMyDevices()
      if (res.success) setDevices(res.devices)
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingDevices(false)
    }
  }

  // Handle 2FA Switch Toggle
  const handleToggle2FA = async () => {
    const nextState = !twoFactorActive
    try {
      const res = await toggle2FA(nextState)
      if (res.success) {
        setTwoFactorActive(nextState)
        setSuccessMsg(res.message)
        // Update cached user
        const updated = { ...currentUser, twoFactorEnabled: nextState }
        localStorage.setItem('ashana_user', JSON.stringify(updated))
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to toggle 2FA')
    }
  }

  // Copy Referral Code
  const copyReferralCode = () => {
    const shareLink = `${window.location.origin}/register?ref=${currentUser.referralCode || ''}`
    navigator.clipboard.writeText(shareLink)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  // Check if Birthday Month
  const isBirthdayMonth = () => {
    if (!currentUser.dob) return false
    const dobMonth = new Date(currentUser.dob).getMonth()
    const currentMonth = new Date().getMonth()
    return dobMonth === currentMonth
  }

  // Membership thresholds calculations
  const totalSpent = currentUser.totalSpent || 0
  const currentLevel = currentUser.membershipLevel || 'Bronze'
  let nextLevel = 'Silver'
  let targetSpend = 1000
  let progressPercentage = 0

  if (currentLevel === 'Bronze') {
    nextLevel = 'Silver'
    targetSpend = 1000
    progressPercentage = Math.min((totalSpent / targetSpend) * 100, 100)
  } else if (currentLevel === 'Silver') {
    nextLevel = 'Gold'
    targetSpend = 5000
    progressPercentage = Math.min(((totalSpent - 1000) / (5000 - 1000)) * 100, 100)
  } else if (currentLevel === 'Gold') {
    nextLevel = 'Platinum'
    targetSpend = 10000
    progressPercentage = Math.min(((totalSpent - 5000) / (10000 - 5000)) * 100, 100)
  } else {
    nextLevel = 'Max Tier Reached'
    targetSpend = totalSpent
    progressPercentage = 100
  }

  // Cancel Booking
  const handleCancelBooking = async (bookingId) => {
    if (!window.confirm('Are you sure you want to cancel this reservation? The deposit will be refunded.')) return
    setErrorMsg('')
    setSuccessMsg('')
    try {
      const res = await cancelBooking(bookingId)
      if (res.success) {
        setSuccessMsg('Reservation cancelled successfully.')
        fetchBookings()
      }
    } catch (err) {
      setErrorMsg(err.message || 'Unable to cancel booking.')
    }
  }

  // Profile update
  const onProfileSubmit = async (data) => {
    setProfileLoading(true)
    setErrorMsg('')
    setSuccessMsg('')
    try {
      const res = await updateProfile({
        name: data.name,
        phone: data.phone,
        password: data.password || undefined,
      })
      if (res.success) {
        setSuccessMsg('Profile updated successfully!')
        localStorage.setItem('ashana_user', JSON.stringify(res.user))
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update profile.')
    } finally {
      setProfileLoading(false)
    }
  }

  // Image Upload for Ticket
  const handleImageChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      const reader = new FileReader()
      reader.onloadend = () => {
        setComplaintImage(reader.result)
      }
      reader.readAsDataURL(file)
    }
  }

  // Complaint Submit
  const onComplaintSubmit = async (data) => {
    setComplaintLoading(true)
    setErrorMsg('')
    setSuccessMsg('')
    try {
      const res = await createReport({
        subject: data.subject,
        category: data.category,
        description: data.description,
        image: complaintImage || undefined,
      })
      if (res.success) {
        setSuccessMsg('Ticket submitted successfully!')
        resetComplaint()
        setComplaintImage('')
        fetchReports()
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to submit ticket.')
    } finally {
      setComplaintLoading(false)
    }
  }

  const printReceipt = (booking) => {
    const dateStr = new Date(booking.date).toLocaleDateString()
    const receiptWindow = window.open('', '_blank', 'width=600,height=800')
    receiptWindow.document.write(`
      <html>
        <head>
          <title>Receipt [${booking.bookingId}]</title>
          <style>
            body { font-family: 'Helvetica', sans-serif; padding: 40px; color: #1c1917; background-color: #fafaf9; }
            .container { max-width: 500px; margin: 0 auto; border: 1px solid #e7e5e4; padding: 30px; background: white; border-radius: 12px; }
            .header { text-align: center; border-bottom: 2px solid #cf6e4b; padding-bottom: 15px; margin-bottom: 25px; }
            .header h1 { margin: 0; font-size: 24px; color: #cf6e4b; font-weight: bold; }
            .receipt-id { text-align: center; font-size: 14px; font-weight: bold; margin-bottom: 20px; }
            .details td { padding: 8px 0; font-size: 13px; }
            .qr-container { text-align: center; margin: 20px 0; }
            .qr-container img { width: 150px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>ASHANA KITCHEN</h1>
              <p>Table Reservation Receipt</p>
            </div>
            <div class="receipt-id">BOOKING ID: ${booking.bookingId}</div>
            <table style="width:100%">
              <tr><td>Customer:</td><td>${currentUser.name}</td></tr>
              <tr><td>Phone:</td><td>${currentUser.phone}</td></tr>
              <tr><td>Date:</td><td>${dateStr}</td></tr>
              <tr><td>Time Slot:</td><td>${booking.time}</td></tr>
              <tr><td>Guests:</td><td>${booking.guests}</td></tr>
              <tr><td>Deposit:</td><td>₹${booking.advanceAmount} (PAID)</td></tr>
            </table>
            <div class="qr-container">
              <img src="${booking.qrCode}">
            </div>
          </div>
          <script>window.onload = function() { window.print(); }</script>
        </body>
      </html>
    `)
    receiptWindow.document.close()
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'Received': return 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300'
      case 'Preparing': return 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300'
      case 'Served': return 'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300'
      case 'Completed': return 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300'
      default: return 'bg-stone-50 text-stone-600 border-stone-200 dark:bg-stone-850 dark:text-stone-300'
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-10 text-stone-900 dark:text-stone-100 min-h-screen">
      
      {/* 1. Birthday Banner */}
      {isBirthdayMonth() && (
        <div className="mb-6 p-6 rounded-3xl bg-gradient-to-r from-pink-500 via-rose-500 to-amber-500 text-white shadow-lg animate-pulse-slow flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-center sm:text-left">
            <h3 className="font-serif text-xl sm:text-2xl font-bold tracking-wide">🎉 Happy Birthday Month! 🎂</h3>
            <p className="text-xs text-white/90">Enjoy a special 15% discount coupon sent to your email. Check your coupon bank during checkout!</p>
          </div>
          <Link 
            to="/menu"
            className="px-5 py-2.5 bg-white text-rose-600 hover:bg-stone-50 rounded-xl text-xs font-bold transition shadow-md shrink-0"
          >
            Order Birthday Feast
          </Link>
        </div>
      )}

      {/* Overview Header Card */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8 bg-white dark:bg-stone-900 border border-stone-200/50 dark:border-stone-800 p-6 sm:p-8 rounded-3xl shadow-sm">
        <div className="space-y-1">
          <h1 className="font-serif text-3xl font-extrabold tracking-wide">Hello, {currentUser.name}</h1>
          <p className="text-xs text-stone-400 font-bold uppercase tracking-wider">Guest Loyalty Dashboard</p>
        </div>

        {/* Membership Levels Progress Bar */}
        <div className="w-full md:max-w-md bg-stone-50 dark:bg-stone-950 border border-stone-150 dark:border-stone-850 p-4 rounded-2xl space-y-2">
          <div className="flex justify-between items-center text-xs">
            <span className="flex items-center gap-1 font-bold text-stone-700 dark:text-stone-300">
              Tier Level: <span className="text-brand-500 font-extrabold uppercase">{currentLevel}</span>
            </span>
            <span className="text-stone-400 font-bold">₹{totalSpent} Spent</span>
          </div>

          <div className="relative w-full h-3 bg-stone-200 dark:bg-stone-800 rounded-full overflow-hidden">
            <div 
              style={{ width: `${progressPercentage}%` }}
              className="absolute left-0 top-0 h-full bg-gradient-to-r from-brand-400 to-brand-600 rounded-full transition-all duration-500"
            />
          </div>

          {currentLevel !== 'Platinum' && (
            <div className="text-[10px] text-stone-450 dark:text-stone-500 font-medium">
              Spend <span className="font-bold text-stone-700 dark:text-stone-300">₹{targetSpend - totalSpent}</span> more to unlock <span className="font-bold uppercase text-brand-605">{nextLevel}</span> Tier Perks.
            </div>
          )}
        </div>

        <button
          onClick={logout}
          className="px-5 py-2.5 bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 dark:text-stone-250 text-stone-700 text-xs font-bold rounded-xl transition border border-stone-250/40 cursor-pointer"
        >
          Logout Session
        </button>
      </div>

      {/* System Status Notifications */}
      {successMsg && (
        <div className="mb-6 p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-250 text-emerald-800 dark:text-emerald-300 rounded-2xl text-xs">
          {successMsg}
        </div>
      )}
      {errorMsg && (
        <div className="mb-6 p-4 bg-rose-50 dark:bg-rose-950/40 border border-rose-250 text-rose-800 dark:text-rose-350 rounded-2xl text-xs flex gap-2">
          <ShieldAlert className="h-5 w-5 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Tabs Container Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* Navigation Sidebar Panel */}
        <div className="lg:col-span-1 space-y-2">
          {[
            { id: 'reservations', label: 'My Bookings', icon: Calendar },
            { id: 'orders', label: 'My Food Orders', icon: ShoppingBag },
            { id: 'referrals', label: 'Loyalty & Referrals', icon: Gift },
            { id: 'complaints', label: 'Support Tickets', icon: MessageSquare },
            { id: 'security', label: 'Privacy & Logins', icon: Laptop },
            { id: 'profile', label: 'Profile Settings', icon: User }
          ].map((tab) => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id)
                  setErrorMsg('')
                  setSuccessMsg('')
                }}
                className={`w-full text-left px-5 py-3.5 rounded-2xl font-bold text-xs uppercase tracking-wider transition flex items-center gap-3 cursor-pointer ${
                  activeTab === tab.id 
                    ? 'bg-brand-500 text-white shadow-md shadow-brand-500/10' 
                    : 'bg-white dark:bg-stone-900 border border-stone-200/50 dark:border-stone-850 hover:bg-stone-50 dark:hover:bg-stone-800 text-stone-605 dark:text-stone-300'
                }`}
              >
                <Icon className="h-4.5 w-4.5" />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>

        {/* Tab Display Panel Area */}
        <div className="lg:col-span-3">
          
          {/* TAB 1: BOOKINGS LIST */}
          {activeTab === 'reservations' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200/50 dark:border-stone-800 shadow-sm">
                <div>
                  <h2 className="font-serif text-xl font-bold">Reservations Log</h2>
                  <p className="text-[10px] text-stone-400 uppercase font-bold tracking-wider mt-0.5">Dining seating history</p>
                </div>
                <button
                  onClick={() => navigate('/reserve')}
                  className="px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>Reserve Table</span>
                </button>
              </div>

              {loadingBookings ? (
                <div className="bg-white dark:bg-stone-900 rounded-3xl p-12 border border-stone-200/50 dark:border-stone-800 shadow-sm text-center">
                  <div className="h-8 w-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                  <span className="text-xs text-stone-400 uppercase font-bold tracking-widest">Loading bookings...</span>
                </div>
              ) : bookings.length === 0 ? (
                <div className="bg-white dark:bg-stone-900 rounded-3xl p-12 border border-stone-200/50 dark:border-stone-800 shadow-sm text-center space-y-4">
                  <Calendar className="h-12 w-12 text-stone-300 mx-auto" />
                  <div>
                    <h3 className="font-bold text-stone-800 dark:text-stone-200">No Reservations Found</h3>
                    <p className="text-stone-400 text-sm mt-1">Book a premium table to experience South Indian dining.</p>
                  </div>
                  <button
                    onClick={() => navigate('/reserve')}
                    className="px-5 py-2.5 bg-stone-900 hover:bg-stone-850 text-white text-xs font-bold rounded-xl transition cursor-pointer"
                  >
                    Reserve Now
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {bookings.map((b) => (
                    <div key={b._id} className="bg-white dark:bg-stone-900 border border-stone-200/50 dark:border-stone-850 rounded-2xl p-5 shadow-sm space-y-4 flex flex-col justify-between">
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="text-[10px] uppercase font-bold tracking-wider text-stone-400">ID: {b.bookingId}</span>
                          <h4 className="font-serif font-bold text-stone-805 dark:text-stone-200 text-base mt-0.5">Table {b.table?.tableNumber || 'Auto'}</h4>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-[10px] font-bold ${
                          b.bookingStatus === 'Confirmed' ? 'bg-emerald-50 text-emerald-805 dark:bg-emerald-950/40 dark:text-emerald-300' :
                          b.bookingStatus === 'Pending' ? 'bg-amber-50 text-amber-805 dark:bg-amber-950/40 dark:text-amber-300' :
                          'bg-stone-50 text-stone-500 dark:bg-stone-800 dark:text-stone-400'
                        }`}>
                          {b.bookingStatus}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs text-stone-550 dark:text-stone-400">
                        <span className="flex items-center gap-1.5">
                          <Calendar className="h-4 w-4 text-stone-400" />
                          {new Date(b.date).toLocaleDateString()}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Clock className="h-4 w-4 text-stone-400" />
                          {b.time}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Users className="h-4 w-4 text-stone-400" />
                          {b.guests} Guests
                        </span>
                        <span className="flex items-center gap-1.5 uppercase font-bold text-[9px] tracking-wider">
                          <Sparkles className="h-4 w-4 text-stone-400" />
                          {b.occasion}
                        </span>
                      </div>

                      <div className="pt-3 border-t border-stone-100 dark:border-stone-800 flex gap-2">
                        {b.bookingStatus === 'Confirmed' && b.qrCode && (
                          <>
                            <button
                              onClick={() => printReceipt(b)}
                              className="flex-1 py-2 bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-750 text-stone-700 dark:text-stone-300 font-bold text-xs rounded-xl transition flex items-center justify-center gap-1 cursor-pointer border dark:border-stone-700"
                            >
                              <Download className="h-3.5 w-3.5" />
                              <span>Receipt</span>
                            </button>
                            <button
                              onClick={() => setActiveQrCode(b)}
                              className="flex-1 py-2 bg-stone-900 hover:bg-stone-850 dark:bg-stone-950 dark:hover:bg-stone-850 text-white font-bold text-xs rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <QrCode className="h-3.5 w-3.5 text-brand-400" />
                              <span>QR Code</span>
                            </button>
                          </>
                        )}
                        {b.bookingStatus === 'Confirmed' && (
                          <button
                            onClick={() => handleCancelBooking(b._id)}
                            className="flex-1 py-2 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-350 dark:hover:bg-rose-900/20 text-rose-700 font-bold text-xs rounded-xl transition cursor-pointer border dark:border-rose-900/30"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: FOOD ORDERS */}
          {activeTab === 'orders' && (
            <div className="space-y-6">
              <div className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200/50 dark:border-stone-800 shadow-sm">
                <h2 className="font-serif text-xl font-bold">Food Orders History</h2>
                <p className="text-[10px] text-stone-400 uppercase font-bold tracking-wider mt-0.5">Track real-time cooking progress and invoices</p>
              </div>

              {loadingOrders ? (
                <div className="bg-white dark:bg-stone-900 rounded-3xl p-12 border border-stone-200/50 dark:border-stone-800 shadow-sm text-center">
                  <div className="h-8 w-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                  <span className="text-xs text-stone-400 uppercase font-bold tracking-widest">Loading orders...</span>
                </div>
              ) : orders.length === 0 ? (
                <div className="bg-white dark:bg-stone-900 rounded-3xl p-12 border border-stone-200/50 dark:border-stone-800 shadow-sm text-center space-y-4">
                  <ShoppingBag className="h-12 w-12 text-stone-300 mx-auto" />
                  <div>
                    <h3 className="font-bold text-stone-800 dark:text-stone-200">No Food Orders</h3>
                    <p className="text-stone-450 text-sm mt-1">Browse our menu and add your favorite dishes to cart.</p>
                  </div>
                  <button
                    onClick={() => navigate('/menu')}
                    className="px-5 py-2.5 bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold rounded-xl transition cursor-pointer"
                  >
                    Go to Menu
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.map((order) => (
                    <div key={order._id} className="bg-white dark:bg-stone-900 border border-stone-200/50 dark:border-stone-850 p-5 rounded-2xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-stone-800 dark:text-stone-105 text-sm">{order.orderId}</span>
                          <span className={`px-2 py-0.5 text-[9px] uppercase font-bold rounded border ${getStatusColor(order.status)}`}>
                            {order.status}
                          </span>
                          <span className="text-[10px] text-stone-400 font-bold">{new Date(order.createdAt).toLocaleDateString()}</span>
                        </div>

                        {/* Items breakdown list */}
                        <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed font-semibold">
                          {order.items.map(i => `${i.name} (x${i.quantity})`).join(', ')}
                        </p>

                        <div className="text-xs text-stone-450 dark:text-stone-500 flex items-center gap-3">
                          <span>Total paid: <span className="font-bold text-stone-800 dark:text-stone-200">₹{order.finalAmount}</span></span>
                          <span>•</span>
                          <span>Method: <span className="font-medium text-stone-700 dark:text-stone-300">{order.paymentMethod}</span></span>
                          <span>•</span>
                          <span>Delivery: <span className="font-semibold text-stone-700 dark:text-stone-300">{order.deliveryType}</span></span>
                        </div>
                      </div>

                      <div className="shrink-0 flex items-center gap-2">
                        {order.status !== 'Completed' && (
                          <Link
                            to={`/order-tracking/${order._id}`}
                            className="px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center gap-1"
                          >
                            <span>Live Track</span>
                            <ChevronRight className="h-3.5 w-3.5" />
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: REFERRALS LOGS */}
          {activeTab === 'referrals' && (
            <div className="space-y-6">
              
              {/* Sharing Code widget */}
              <div className="bg-gradient-to-br from-brand-800 to-stone-900 p-6 sm:p-8 rounded-3xl text-white space-y-4 shadow-md relative overflow-hidden">
                <div className="absolute right-0 bottom-0 opacity-10 pointer-events-none transform translate-y-4">
                  <Gift className="h-44 w-44" />
                </div>

                <div className="max-w-md space-y-2">
                  <h3 className="font-serif text-xl sm:text-2xl font-bold tracking-wide">Invite Friends, Earn Rewards! 🎁</h3>
                  <p className="text-xs text-stone-300 leading-relaxed">
                    Share your unique link. When they register, they get ₹50 off coupon immediately. When they complete their first paid meal order or seat booking, you receive ₹100 reward coupon!
                  </p>
                </div>

                <div className="pt-2 flex flex-col sm:flex-row items-center gap-4">
                  <div className="w-full sm:w-auto flex items-center gap-2 bg-white/10 backdrop-blur-md px-4 py-3 rounded-2xl border border-white/10 justify-between">
                    <span className="font-mono font-extrabold text-sm tracking-widest">{currentUser.referralCode || 'REF-GENERATE'}</span>
                    <button
                      onClick={copyReferralCode}
                      className="text-white hover:text-brand-300 transition shrink-0 cursor-pointer ml-3"
                      title="Copy Shareable link to clipboard"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                  </div>
                  
                  {copied && (
                    <span className="text-xs text-brand-300 font-extrabold animate-bounce">Link Copied! ✓</span>
                  )}
                </div>
              </div>

              {/* Referrals history list */}
              <div className="space-y-4">
                <h3 className="font-serif text-lg font-bold">Referral Friends Log</h3>

                {loadingReferrals ? (
                  <div className="bg-white dark:bg-stone-900 rounded-3xl p-10 border border-stone-200/50 dark:border-stone-800 shadow-sm text-center">
                    <div className="h-6 w-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                    <span className="text-xs text-stone-400 uppercase tracking-widest font-bold">Loading list...</span>
                  </div>
                ) : referrals.length === 0 ? (
                  <div className="bg-white dark:bg-stone-900 rounded-3xl p-10 border border-stone-200/50 dark:border-stone-850 shadow-sm text-center text-stone-400 text-xs font-bold uppercase tracking-wider">
                    You haven't referred any friends yet. Start sharing today!
                  </div>
                ) : (
                  <div className="bg-white dark:bg-stone-900 border border-stone-200/50 dark:border-stone-850 rounded-2xl overflow-hidden shadow-sm">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="bg-stone-50 dark:bg-stone-950 text-stone-500 uppercase tracking-wider font-bold border-b dark:border-stone-800">
                          <th className="p-4">Friend Registered</th>
                          <th className="p-4">Referral Status</th>
                          <th className="p-4">Date Linked</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                        {referrals.map((ref) => (
                          <tr key={ref._id}>
                            <td className="p-4 font-bold flex items-center gap-2">
                              <UserCheck className="h-4 w-4 text-stone-400 shrink-0" />
                              <span>{ref.referee?.name || 'Anonymous Club Guest'}</span>
                            </td>
                            <td className="p-4">
                              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                ref.status === 'rewarded' 
                                  ? 'bg-emerald-50 text-emerald-805 dark:bg-emerald-950/40 dark:text-emerald-300' 
                                  : 'bg-amber-50 text-amber-805 dark:bg-amber-950/40 dark:text-amber-300 animate-pulse'
                              }`}>
                                {ref.status === 'rewarded' ? 'Reward Claimed' : 'Pending First Paid Order'}
                              </span>
                            </td>
                            <td className="p-4 text-stone-400 font-bold flex items-center gap-1">
                              <CalendarDays className="h-3.5 w-3.5 text-stone-400 shrink-0" />
                              <span>{new Date(ref.createdAt).toLocaleDateString()}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: COMPLAINTS & GRIEVANCES */}
          {activeTab === 'complaints' && (
            <div className="space-y-6">
              
              {/* Submission Form */}
              <form 
                onSubmit={handleComplaintSubmit(onComplaintSubmit)}
                className="bg-white dark:bg-stone-900 p-6 sm:p-8 rounded-3xl border border-stone-200/50 dark:border-stone-800 shadow-sm space-y-4"
              >
                <div>
                  <h2 className="font-serif text-xl font-bold">Feedback & Grievance Tickets</h2>
                  <p className="text-[10px] text-stone-400 uppercase font-bold tracking-wider mt-0.5">Submit complaints, feedbacks, or dining suggestions</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Category */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">Category</label>
                    <select
                      {...registerComplaint('category', { required: 'Please select a category' })}
                      className="w-full px-4 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-850 dark:text-white border border-stone-200 dark:border-stone-750 text-sm outline-none"
                    >
                      {['Complaint', 'Feedback', 'Suggestion'].map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>

                  {/* Subject */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">Subject Summary</label>
                    <input
                      type="text"
                      placeholder="Summary of complaint/feedback"
                      {...registerComplaint('subject', { required: 'Subject summary is required' })}
                      className="w-full px-4 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-850 dark:text-white border border-stone-200 dark:border-stone-750 text-sm outline-none"
                    />
                    {complaintErrors.subject && (
                      <span className="text-[10px] text-rose-600 font-semibold block">{complaintErrors.subject.message}</span>
                    )}
                  </div>

                  {/* Description */}
                  <div className="space-y-1 md:col-span-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">Details</label>
                    <textarea
                      rows="3"
                      placeholder="Please elaborate on your concern..."
                      {...registerComplaint('description', { required: 'Description details are required' })}
                      className="w-full px-4 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-850 dark:text-white border border-stone-200 dark:border-stone-750 text-sm outline-none resize-none"
                    />
                    {complaintErrors.description && (
                      <span className="text-[10px] text-rose-600 font-semibold block">{complaintErrors.description.message}</span>
                    )}
                  </div>

                  {/* Image Attachment */}
                  <div className="space-y-1 md:col-span-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">Attach Image Photo (Optional)</label>
                    <div className="flex items-center gap-3">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageChange}
                        className="text-xs text-stone-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-stone-100 dark:file:bg-stone-800 dark:file:text-stone-200 file:text-stone-700 hover:file:bg-stone-200 cursor-pointer"
                      />
                      {complaintImage && (
                        <img src={complaintImage} alt="Preview" className="h-10 w-10 object-cover rounded-lg border dark:border-stone-800" />
                      )}
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={complaintLoading}
                    className="px-6 py-2.5 bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold rounded-xl shadow-md transition flex items-center gap-1.5 cursor-pointer"
                  >
                    {complaintLoading ? (
                      <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <>
                        <Send className="h-3.5 w-3.5" />
                        <span>Submit Ticket</span>
                      </>
                    )}
                  </button>
                </div>
              </form>

              {/* Tickets History List */}
              <div className="space-y-4">
                <h3 className="font-serif text-lg font-bold">Grievance Ticket Logs</h3>

                {loadingReports ? (
                  <div className="bg-white dark:bg-stone-900 rounded-3xl p-10 border border-stone-200/50 dark:border-stone-800 shadow-sm text-center">
                    <div className="h-6 w-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                    <span className="text-xs text-stone-400 uppercase tracking-widest font-bold">Loading tickets...</span>
                  </div>
                ) : reports.length === 0 ? (
                  <div className="bg-white dark:bg-stone-900 rounded-3xl p-8 border border-stone-200/50 dark:border-stone-850 shadow-sm text-center text-stone-450 text-xs uppercase font-bold tracking-wider">
                    No submitted tickets or complaints.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {reports.map(r => (
                      <div key={r._id} className="bg-white dark:bg-stone-900 border border-stone-200/50 dark:border-stone-850 p-5 rounded-2xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 animate-fade-in">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                              r.category === 'Complaint' ? 'bg-rose-50 text-rose-700 border-rose-100' :
                              r.category === 'Feedback' ? 'bg-blue-50 text-blue-700 border-blue-100' : 'bg-emerald-50 text-emerald-700 border-emerald-100'
                            }`}>
                              {r.category}
                            </span>
                            <span className="text-[10px] text-stone-405 font-bold">{new Date(r.createdAt).toLocaleDateString()}</span>
                          </div>
                          <h4 className="font-bold text-stone-805 dark:text-stone-200 text-sm">{r.subject}</h4>
                          <p className="text-xs text-stone-500 dark:text-stone-450 leading-relaxed max-w-xl">{r.description}</p>
                        </div>

                        {/* Ticket Badge status */}
                        <div className="flex items-center gap-2 border-t dark:border-stone-800 md:border-t-0 pt-2 md:pt-0 shrink-0">
                          <span className={`px-3 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 ${
                            r.status === 'Resolved' ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300' :
                            r.status === 'In Progress' ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300' :
                            'bg-stone-50 text-stone-600 dark:bg-stone-800 dark:text-stone-400'
                          }`}>
                            {r.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: PRIVACY & SECURITY DEVICES */}
          {activeTab === 'security' && (
            <div className="space-y-6">
              
              {/* 2FA Toggle switch */}
              <div className="bg-white dark:bg-stone-900 border border-stone-200/50 dark:border-stone-800 p-6 sm:p-8 rounded-3xl shadow-sm space-y-4">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-serif text-lg font-bold">Two-Factor Authentication (2FA)</h3>
                    <p className="text-xs text-stone-500 dark:text-stone-450 mt-1">Protect your account settings. When enabled, logging in triggers a verification OTP to your email.</p>
                  </div>
                  
                  <button
                    onClick={handleToggle2FA}
                    className={`px-4 py-2 text-xs font-bold rounded-xl transition cursor-pointer shrink-0 border ${
                      twoFactorActive 
                        ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300' 
                        : 'bg-emerald-50 text-emerald-705 border-emerald-250 dark:bg-emerald-950/40 dark:text-emerald-300'
                    }`}
                  >
                    {twoFactorActive ? 'Disable 2FA' : 'Enable 2FA'}
                  </button>
                </div>
              </div>

              {/* Login devices history list */}
              <div className="space-y-4">
                <h3 className="font-serif text-lg font-bold">Login Devices History</h3>
                
                {loadingDevices ? (
                  <div className="bg-white dark:bg-stone-900 rounded-3xl p-10 border border-stone-200/50 dark:border-stone-800 shadow-sm text-center">
                    <div className="h-6 w-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                    <span className="text-xs text-stone-400 uppercase tracking-widest font-bold">Loading logs...</span>
                  </div>
                ) : devices.length === 0 ? (
                  <div className="bg-white dark:bg-stone-900 rounded-3xl p-10 border border-stone-200/50 dark:border-stone-850 shadow-sm text-center text-stone-400 text-xs font-bold uppercase tracking-wider">
                    No registered device logs found.
                  </div>
                ) : (
                  <div className="bg-white dark:bg-stone-900 border border-stone-200/50 dark:border-stone-850 rounded-2xl overflow-hidden shadow-sm">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="bg-stone-50 dark:bg-stone-950 text-stone-500 uppercase tracking-wider font-bold border-b dark:border-stone-800">
                          <th className="p-4">Device Details</th>
                          <th className="p-4">IP Location</th>
                          <th className="p-4">Last Login Time</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                        {devices.map((dev) => (
                          <tr key={dev._id}>
                            <td className="p-4 font-bold flex items-center gap-2">
                              <Smartphone className="h-4 w-4 text-stone-400 shrink-0" />
                              <span>{dev.deviceType || 'Chrome browser window'}</span>
                            </td>
                            <td className="p-4 font-bold">
                              <span className="flex items-center gap-1">
                                <MapPin className="h-3.5 w-3.5 text-stone-400 shrink-0" />
                                <span>{dev.ipAddress || '127.0.0.1'}</span>
                              </span>
                            </td>
                            <td className="p-4 text-stone-405 font-bold">
                              {new Date(dev.loginTime).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 6: PROFILE SETTINGS */}
          {activeTab === 'profile' && (
            <form 
              onSubmit={handleProfileSubmit(onProfileSubmit)}
              className="bg-white dark:bg-stone-900 p-6 sm:p-8 rounded-3xl border border-stone-200/50 dark:border-stone-800 shadow-sm space-y-6"
            >
              <div>
                <h2 className="font-serif text-xl font-bold">Profile Details Settings</h2>
                <p className="text-[10px] text-stone-400 uppercase font-bold tracking-wider mt-0.5">Manage details and passwords</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Full name */}
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">Full Name</label>
                  <input
                    type="text"
                    {...registerProfile('name', { required: 'Name is required' })}
                    className="w-full px-4 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-850 dark:text-white border border-stone-200 dark:border-stone-750 text-sm outline-none"
                  />
                  {profileErrors.name && (
                    <span className="text-[10px] text-rose-600 font-semibold block">{profileErrors.name.message}</span>
                  )}
                </div>

                {/* Phone */}
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">Phone number</label>
                  <input
                    type="text"
                    {...registerProfile('phone', { required: 'Phone is required' })}
                    className="w-full px-4 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-850 dark:text-white border border-stone-200 dark:border-stone-750 text-sm outline-none"
                  />
                  {profileErrors.phone && (
                    <span className="text-[10px] text-rose-600 font-semibold block">{profileErrors.phone.message}</span>
                  )}
                </div>

                {/* Email (Readonly) */}
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">Email (Readonly)</label>
                  <input
                    type="email"
                    value={currentUser.email}
                    disabled
                    className="w-full px-4 py-2.5 rounded-xl bg-stone-100 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-stone-400 text-sm outline-none cursor-not-allowed"
                  />
                </div>

                {/* Password Change */}
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 flex items-center gap-1">
                    <Key className="h-3.5 w-3.5 text-stone-400" />
                    New Password (Optional)
                  </label>
                  <input
                    type="password"
                    placeholder="Leave empty to keep unchanged"
                    {...registerProfile('password', { 
                      minLength: { value: 6, message: 'Password must be at least 6 characters long' }
                    })}
                    className="w-full px-4 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-850 dark:text-white border border-stone-200 dark:border-stone-750 text-sm outline-none"
                  />
                  {profileErrors.password && (
                    <span className="text-[10px] text-rose-600 font-semibold block">{profileErrors.password.message}</span>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-stone-100 dark:border-stone-800 flex justify-end">
                <button
                  type="submit"
                  disabled={profileLoading}
                  className="px-6 py-2.5 bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold rounded-xl shadow-md transition flex items-center gap-1.5 cursor-pointer"
                >
                  {profileLoading ? (
                    <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <span>Save Settings</span>
                  )}
                </button>
              </div>
            </form>
          )}

        </div>

      </div>

      {/* Lightbox for QR Checkin code */}
      {activeQrCode && (
        <div className="fixed inset-0 bg-stone-950/80 z-55 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-stone-900 rounded-3xl p-6 sm:p-8 border border-stone-200/50 dark:border-stone-800 max-w-sm w-full text-center space-y-5 shadow-2xl relative animate-scale-in">
            <button 
              onClick={() => setActiveQrCode(null)}
              className="absolute top-4 right-4 text-stone-400 hover:text-stone-750 dark:hover:text-white cursor-pointer text-xs font-bold"
            >
              ✕ Close
            </button>
            <div className="space-y-1">
              <h3 className="font-serif text-lg font-bold">Your Seating QR Code</h3>
              <p className="text-[10px] uppercase font-bold text-stone-400 tracking-wider">Booking ID: {activeQrCode.bookingId}</p>
            </div>
            
            <div className="bg-stone-50 border border-stone-150 p-3 rounded-2xl w-max mx-auto shadow-inner bg-white">
              <img 
                src={activeQrCode.qrCode} 
                alt="Booking Entrance QR"
                className="w-44 h-44 object-contain rounded-xl bg-white"
              />
            </div>
            
            <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-relaxed max-w-xs mx-auto">
              Please present this code at the restaurant reception gate to scan and check-in for your table allocation.
            </p>
          </div>
        </div>
      )}

    </div>
  )
}

export default Dashboard
