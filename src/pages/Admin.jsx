import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import {
  getAdminStats,
  getAdminCharts,
  getAdminTables,
  createAdminTable,
  updateAdminTable,
  deleteAdminTable,
  getAllReports,
  updateReportStatus,
  getAdminAuditLogs,
  createFoodItem,
  updateFoodItem,
  deleteFoodItem,
  getDishes,
  cancelBooking,
  verifyBookingQR,
  getAdminPayments,
  approveAdminPayment,
  rejectAdminPayment,
  getSystemSettings,
  updateSystemSettings,
  getLockedUsers,
  unlockUser,
  exportReportUrl
} from '../services/api'
import { 
  BarChart, Users, DollarSign, MessageSquare, Plus, Edit, Trash2, ShieldAlert,
  Calendar, CheckCircle, Clock, UtensilsCrossed, ClipboardList, ScanLine, Search,
  Settings, Lock, Download
} from 'lucide-react'

function Admin() {
  const [activeTab, setActiveTab] = useState('overview')
  const navigate = useNavigate()

  // Data states
  const [stats, setStats] = useState({
    totalReservations: 0,
    todaysReservations: 0,
    totalRevenue: 0,
    pendingReports: 0,
    activeCustomers: 0
  })
  
  const [charts, setCharts] = useState({
    monthlyRevenue: [],
    popularSlots: [],
    dailyBookings: []
  })

  const [tables, setTables] = useState([])
  const [reports, setReports] = useState([])
  const [auditLogs, setAuditLogs] = useState([])
  const [menuItems, setMenuItems] = useState([])
  const [bookings, setBookings] = useState([])
  const [payments, setPayments] = useState([])

  // Loading/feedback states
  const [loading, setLoading] = useState(true)
  const [successMsg, setSuccessMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  // Form states & hooks
  const { register: registerTable, handleSubmit: handleTableSubmit, reset: resetTableForm } = useForm()
  const { register: registerFood, handleSubmit: handleFoodSubmit, reset: resetFoodForm } = useForm()
  const [showTableModal, setShowTableModal] = useState(false)
  const [showFoodModal, setShowFoodModal] = useState(false)
  const [editingFood, setEditingFood] = useState(null)

  // QR / Check-In Scanner Simulation state
  const [scanBookingId, setScanBookingId] = useState('')
  const [scanResult, setScanResult] = useState(null)
  const [scanLoading, setScanLoading] = useState(false)

  // Extensions States
  const [systemSettings, setSystemSettings] = useState({
    birthdayDiscount: 15,
    birthdayCouponExpiry: 30,
    referralReferrerReward: 100,
    referralRefereeReward: 50,
    membershipSilverThreshold: 1000,
    membershipGoldThreshold: 5000,
    membershipPlatinumThreshold: 10000,
    failedLoginLimit: 5,
    lockoutDurationMinutes: 15
  })
  const [lockedUsers, setLockedUsers] = useState([])
  const [loadingSettings, setLoadingSettings] = useState(false)
  const [loadingLockouts, setLoadingLockouts] = useState(false)

  // Exports states
  const [expFormat, setExpFormat] = useState('pdf')
  const [expType, setExpType] = useState('sales')
  const [expStart, setExpStart] = useState('')
  const [expEnd, setExpEnd] = useState('')
  const [expStatus, setExpStatus] = useState('')
  const [expCategory, setExpCategory] = useState('')

  useEffect(() => {
    if (activeTab === 'settings') {
      fetchSettings()
    } else if (activeTab === 'lockouts') {
      fetchLockedUsers()
    }
  }, [activeTab])

  const fetchSettings = async () => {
    setLoadingSettings(true)
    try {
      const res = await getSystemSettings()
      if (res.success) {
        setSystemSettings(prev => ({ ...prev, ...res.settings }))
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoadingSettings(false)
    }
  }

  const fetchLockedUsers = async () => {
    setLoadingLockouts(true)
    try {
      const res = await getLockedUsers()
      if (res.success) {
        setLockedUsers(res.lockedUsers)
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoadingLockouts(false)
    }
  }

  const handleUpdateSettings = async (e) => {
    e.preventDefault()
    setSuccessMsg('')
    setErrorMsg('')
    try {
      const res = await updateSystemSettings(systemSettings)
      if (res.success) {
        setSuccessMsg(res.message || 'System configurations saved!')
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update system settings')
    }
  }

  const handleUnlockUser = async (id) => {
    if (!window.confirm('Are you sure you want to unlock this user account?')) return
    setSuccessMsg('')
    setErrorMsg('')
    try {
      const res = await unlockUser(id)
      if (res.success) {
        setSuccessMsg(res.message || 'User account successfully unlocked!')
        fetchLockedUsers()
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to unlock user account')
    }
  }

  const handleDownloadReport = () => {
    const filters = {};
    if (expStart) filters.startDate = expStart;
    if (expEnd) filters.endDate = expEnd;
    if (expStatus) filters.status = expStatus;
    if (expCategory) filters.category = expCategory;

    const downloadUrl = exportReportUrl(expFormat, expType, filters);
    window.open(downloadUrl, '_blank');
  }

  // Check Admin Role
  useEffect(() => {
    const userStr = localStorage.getItem('ashana_user')
    const token = localStorage.getItem('ashana_token')
    if (!token || !userStr) {
      navigate('/login')
      return
    }
    const user = JSON.parse(userStr)
    if (user.role !== 'admin') {
      navigate('/dashboard')
    } else {
      fetchAdminData()
    }
  }, [navigate])

  const fetchAdminData = async () => {
    setLoading(true)
    try {
      const statsRes = await getAdminStats()
      const chartsRes = await getAdminCharts()
      const tablesRes = await getAdminTables()
      const reportsRes = await getAllReports()
      const auditRes = await getAdminAuditLogs()
      const menuRes = await getDishes()
      const paymentsRes = await getAdminPayments()

      if (statsRes.success) setStats(statsRes.stats)
      if (chartsRes.success) setCharts(chartsRes.charts)
      if (tablesRes.success) setTables(tablesRes.tables)
      if (reportsRes.success) setReports(reportsRes.reports)
      if (auditRes.success) setAuditLogs(auditRes.logs)
      if (menuRes) setMenuItems(menuRes)
      if (paymentsRes.success) setPayments(paymentsRes.payments)
    } catch (err) {
      setErrorMsg(err.message || 'Error compiling administrative stats')
    } finally {
      setLoading(false)
    }
  }

  // Manage Seating Table Actions
  const onAddTable = async (data) => {
    try {
      const res = await createAdminTable({
        tableNumber: parseInt(data.tableNumber),
        capacity: parseInt(data.capacity),
        status: data.status,
      })
      if (res.success) {
        setSuccessMsg('Dining table layout added successfully!')
        setShowTableModal(false)
        resetTableForm()
        fetchAdminData()
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to create table')
    }
  }

  const handleUpdateTableStatus = async (id, status) => {
    try {
      const res = await updateAdminTable(id, { status })
      if (res.success) {
        setSuccessMsg('Table layout status updated!')
        fetchAdminData()
      }
    } catch (err) {
      setErrorMsg(err.message || 'Error updating table layout status')
    }
  }

  const handleDeleteTable = async (id) => {
    if (!window.confirm('Delete this seating table configuration?')) return
    try {
      const res = await deleteAdminTable(id)
      if (res.success) {
        setSuccessMsg('Table layout deleted successfully.')
        fetchAdminData()
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to remove table layout.')
    }
  }

  // Manage Food Menu Actions
  const onSaveFood = async (data) => {
    try {
      let res
      const payload = {
        name: data.name,
        description: data.description,
        category: data.category,
        price: parseFloat(data.price),
        image: data.image,
        availability: data.availability === 'true',
      }

      if (editingFood) {
        res = await updateFoodItem(editingFood._id, payload)
      } else {
        res = await createFoodItem(payload)
      }

      if (res.success) {
        setSuccessMsg(editingFood ? 'Food item updated successfully!' : 'Food item created successfully!')
        setShowFoodModal(false)
        setEditingFood(null)
        resetFoodForm()
        fetchAdminData()
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to preserve food item.')
    }
  }

  const handleDeleteFood = async (id) => {
    if (!window.confirm('Are you sure you want to delete this food item from the menu?')) return
    try {
      const res = await deleteFoodItem(id)
      if (res.success) {
        setSuccessMsg('Food item successfully deleted.')
        fetchAdminData()
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to delete menu item.')
    }
  }

  // Resolve Ticket Grievances
  const handleResolveTicket = async (id, status) => {
    try {
      const res = await updateReportStatus(id, status)
      if (res.success) {
        setSuccessMsg(`Ticket status set to: ${status}`);
        fetchAdminData()
      }
    } catch (err) {
      setErrorMsg(err.message || 'Error updating ticket status.')
    }
  }

  // Entrance Check-In QR Verification
  const handleCheckInSimulator = async (e) => {
    e.preventDefault()
    if (!scanBookingId) return
    setScanLoading(true)
    setScanResult(null)
    setErrorMsg('')
    
    try {
      const res = await verifyBookingQR(scanBookingId)
      if (res.success) {
        setScanResult({
          success: true,
          bookingId: res.booking.bookingId,
          customerName: res.booking.customerName,
          tableNumber: res.booking.tableNumber,
          guests: res.booking.guests,
          message: `Check-in verified successfully! Status: ${res.verificationStatus}`
        })
        fetchAdminData()
      } else {
        setScanResult({
          success: false,
          message: res.message || 'Invalid scanning details. Booking verification failed.'
        })
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed checking in guest ID.')
    } finally {
      setScanLoading(false)
    }
  }

  const handleApprovePayment = async (bookingId) => {
    if (!window.confirm(`Are you sure you want to approve payment for Booking ${bookingId}?`)) return
    setErrorMsg('')
    setSuccessMsg('')
    try {
      const res = await approveAdminPayment(bookingId)
      if (res.success) {
        setSuccessMsg(res.message || 'Payment approved and reservation confirmed.')
        fetchAdminData()
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to approve payment.')
    }
  }

  const handleRejectPayment = async (bookingId) => {
    if (!window.confirm(`Are you sure you want to reject payment for Booking ${bookingId}?`)) return
    setErrorMsg('')
    setSuccessMsg('')
    try {
      const res = await rejectAdminPayment(bookingId)
      if (res.success) {
        setSuccessMsg(res.message || 'Payment rejected.')
        fetchAdminData()
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to reject payment.')
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      
      {/* Header Panel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 bg-stone-900 border border-stone-850 p-6 rounded-3xl shadow-md text-white">
        <div>
          <h1 className="font-serif text-3xl font-extrabold text-brand-400">Ashana Control Centre</h1>
          <p className="text-xs text-stone-400 font-bold uppercase tracking-wider mt-1">Restaurant Management Suite</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => {
              localStorage.removeItem('ashana_token')
              localStorage.removeItem('ashana_user')
              navigate('/')
            }}
            className="px-4 py-2 bg-stone-800 hover:bg-stone-700 text-stone-300 text-xs font-bold rounded-xl transition cursor-pointer border border-stone-700"
          >
            Exit Terminal
          </button>
        </div>
      </div>

      {/* Action Notifications */}
      {successMsg && (
        <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs flex justify-between items-center animate-fade-in">
          <span>{successMsg}</span>
          <button onClick={() => setSuccessMsg('')} className="font-bold hover:underline">Dismiss</button>
        </div>
      )}
      {errorMsg && (
        <div className="mb-6 p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-xs flex gap-2 animate-fade-in">
          <ShieldAlert className="h-5 w-5 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Tabs list */}
      <div className="flex flex-wrap items-center gap-2 mb-8 bg-stone-100 p-2 rounded-2xl border border-stone-200/50">
        {[
          { id: 'overview', name: 'Overview', icon: BarChart },
          { id: 'payments', name: 'Payments Audit', icon: DollarSign },
          { id: 'tables', name: 'Tables Planner', icon: UtensilsCrossed },
          { id: 'menu', name: 'Menu Curation', icon: ClipboardList },
          { id: 'reports', name: 'Grievance Tickets', icon: MessageSquare },
          { id: 'scanner', name: 'Check-In QR Scanner', icon: ScanLine },
          { id: 'settings', name: 'Configurations', icon: Settings },
          { id: 'lockouts', name: 'Security Locks', icon: Lock },
          { id: 'exports', name: 'Report Exports', icon: Download },
          { id: 'audit', name: 'Audit Logs', icon: Users },
        ].map(tab => {
          const Icon = tab.icon
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 rounded-xl font-bold text-xs transition flex items-center gap-2 cursor-pointer ${
                activeTab === tab.id ? 'bg-stone-900 text-white shadow-sm' : 'hover:bg-stone-200 text-stone-600'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.name}</span>
            </button>
          )
        })}
      </div>

      {/* Loading Spinner */}
      {loading ? (
        <div className="bg-white rounded-3xl p-16 border border-stone-200/50 shadow-sm text-center">
          <div className="h-10 w-10 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <span className="text-xs text-stone-400 font-bold uppercase tracking-widest">Compiling live data...</span>
        </div>
      ) : (
        <div className="space-y-8 animate-fade-in">
          
          {/* TAB 1: OVERVIEW & ANALYTICS CHARTS */}
          {activeTab === 'overview' && (
            <div className="space-y-8">
              
              {/* Core metrics cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                  { name: 'Total Revenue', value: `₹${stats.totalRevenue}`, icon: DollarSign, color: 'bg-emerald-50 text-emerald-600 border-emerald-100' },
                  { name: 'Total Reservations', value: stats.totalReservations, icon: Calendar, color: 'bg-brand-50 text-brand-600 border-brand-100' },
                  { name: 'Active Customers', value: stats.activeCustomers, icon: Users, color: 'bg-indigo-50 text-indigo-600 border-indigo-100' },
                  { name: 'Pending Tickets', value: stats.pendingReports, icon: MessageSquare, color: 'bg-rose-50 text-rose-600 border-rose-100' },
                ].map((card, idx) => {
                  const Icon = card.icon
                  return (
                    <div key={idx} className="bg-white border border-stone-200/50 rounded-2xl p-5 shadow-sm flex items-center justify-between">
                      <div className="space-y-1">
                        <span className="text-[10px] uppercase font-bold text-stone-400 tracking-wider">{card.name}</span>
                        <p className="text-2xl font-extrabold text-stone-850">{card.value}</p>
                      </div>
                      <div className={`h-11 w-11 rounded-xl flex items-center justify-center border ${card.color}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Extra Support & Alert metrics cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                  { name: 'Complaint Count', value: stats.complaintCount || 0, icon: ShieldAlert, color: 'bg-rose-50 text-rose-600 border-rose-100' },
                  { name: 'Feedback Count', value: stats.feedbackCount || 0, icon: MessageSquare, color: 'bg-blue-50 text-blue-600 border-blue-100' },
                  { name: 'Suggestion Count', value: stats.suggestionCount || 0, icon: UtensilsCrossed, color: 'bg-emerald-50 text-emerald-600 border-emerald-100' },
                  { name: 'Unread Alerts', value: stats.unreadNotifications || 0, icon: CheckCircle, color: 'bg-amber-50 text-amber-600 border-amber-105' },
                ].map((card, idx) => {
                  const Icon = card.icon
                  return (
                    <div key={idx} className="bg-white border border-stone-200/50 rounded-2xl p-5 shadow-sm flex items-center justify-between">
                      <div className="space-y-1">
                        <span className="text-[10px] uppercase font-bold text-stone-400 tracking-wider">{card.name}</span>
                        <p className="text-2xl font-extrabold text-stone-850">{card.value}</p>
                      </div>
                      <div className={`h-11 w-11 rounded-xl flex items-center justify-center border ${card.color}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Analytics Custom SVG Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                
                {/* Chart A: Monthly Revenue Bar Chart */}
                <div className="bg-white border border-stone-200/50 p-6 rounded-3xl shadow-sm space-y-4">
                  <div>
                    <h3 className="font-serif font-bold text-lg text-stone-900">Revenue Analytics</h3>
                    <p className="text-[10px] uppercase font-bold tracking-wider text-stone-400">Monthly aggregate deposit gains (INR)</p>
                  </div>
                  
                  {/* SVG Bar Chart */}
                  <div className="relative pt-6">
                    <svg viewBox="0 0 400 200" className="w-full h-48">
                      {/* Grid lines */}
                      <line x1="40" y1="20" x2="380" y2="20" stroke="#f5f5f4" strokeWidth="1" />
                      <line x1="40" y1="70" x2="380" y2="70" stroke="#f5f5f4" strokeWidth="1" />
                      <line x1="40" y1="120" x2="380" y2="120" stroke="#f5f5f4" strokeWidth="1" />
                      <line x1="40" y1="170" x2="380" y2="170" stroke="#e7e5e4" strokeWidth="1.5" />
                      
                      {/* Bars */}
                      {charts.monthlyRevenue.slice(0, 6).map((data, idx) => {
                        const barWidth = 32
                        const gap = 20
                        const x = 55 + idx * (barWidth + gap)
                        
                        // Map values (max 2000 INR for scaling mock)
                        const maxVal = Math.max(...charts.monthlyRevenue.map(d => d.value), 200)
                        const barHeight = (data.value / maxVal) * 140
                        const y = 170 - barHeight

                        return (
                          <g key={idx} className="group">
                            <rect
                              x={x}
                              y={y}
                              width={barWidth}
                              height={barHeight}
                              rx="6"
                              fill="#cf6e4b"
                              className="hover:fill-brand-600 transition duration-350 cursor-pointer"
                            />
                            {/* Value Label */}
                            <text
                              x={x + barWidth/2}
                              y={y - 6}
                              textAnchor="middle"
                              className="text-[9px] font-bold fill-stone-700 opacity-0 group-hover:opacity-100 transition duration-200"
                            >
                              ₹{data.value}
                            </text>
                            {/* X-axis Label */}
                            <text
                              x={x + barWidth/2}
                              y="186"
                              textAnchor="middle"
                              className="text-[10px] font-bold fill-stone-400"
                            >
                              {data.name}
                            </text>
                          </g>
                        )
                      })}
                    </svg>
                  </div>
                </div>

                {/* Chart B: Daily Bookings Line Graph */}
                <div className="bg-white border border-stone-200/50 p-6 rounded-3xl shadow-sm space-y-4">
                  <div>
                    <h3 className="font-serif font-bold text-lg text-stone-900">Reservations Volume</h3>
                    <p className="text-[10px] uppercase font-bold tracking-wider text-stone-400">Total verified covers past 7 days</p>
                  </div>

                  {/* SVG Line Graph */}
                  <div className="relative pt-6">
                    <svg viewBox="0 0 400 200" className="w-full h-48">
                      {/* Gradients */}
                      <defs>
                        <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#cf6e4b" stopOpacity="0.25" />
                          <stop offset="100%" stopColor="#cf6e4b" stopOpacity="0.0" />
                        </linearGradient>
                      </defs>

                      {/* Y grid lines */}
                      <line x1="40" y1="30" x2="380" y2="30" stroke="#f5f5f4" strokeWidth="1" />
                      <line x1="40" y1="100" x2="380" y2="100" stroke="#f5f5f4" strokeWidth="1" />
                      <line x1="40" y1="170" x2="380" y2="170" stroke="#e7e5e4" strokeWidth="1.5" />

                      {/* Map points */}
                      {(() => {
                        const points = charts.dailyBookings.map((data, idx) => {
                          const x = 50 + idx * 50
                          const maxVal = Math.max(...charts.dailyBookings.map(d => d.value), 4)
                          const y = 170 - (data.value / maxVal) * 120
                          return { x, y, val: data.value, label: data.name }
                        })

                        const pathD = points.reduce((acc, p, idx) => {
                          return acc + `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y} `
                        }, '')

                        const areaD = pathD + `L ${points[points.length - 1].x} 170 L ${points[0].x} 170 Z`

                        return (
                          <>
                            {/* Area Fill */}
                            {points.length > 0 && <path d={areaD} fill="url(#areaGradient)" />}
                            
                            {/* Line */}
                            {points.length > 0 && (
                              <path
                                d={pathD}
                                fill="none"
                                stroke="#cf6e4b"
                                strokeWidth="3"
                                strokeLinecap="round"
                              />
                            )}

                            {/* Dots and Labels */}
                            {points.map((p, idx) => (
                              <g key={idx} className="group">
                                <circle
                                  cx={p.x}
                                  cy={p.y}
                                  r="4"
                                  fill="white"
                                  stroke="#cf6e4b"
                                  strokeWidth="2.5"
                                  className="hover:r-6 cursor-pointer transition"
                                />
                                <text
                                  x={p.x}
                                  y={p.y - 8}
                                  textAnchor="middle"
                                  className="text-[9px] font-extrabold fill-stone-700 opacity-0 group-hover:opacity-100 transition duration-150"
                                >
                                  {p.val}
                                </text>
                                <text
                                  x={p.x}
                                  y="186"
                                  textAnchor="middle"
                                  className="text-[9px] font-bold fill-stone-400"
                                >
                                  {p.label}
                                </text>
                              </g>
                            ))}
                          </>
                        )
                      })()}
                    </svg>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* TAB: PAYMENTS AUDIT */}
          {activeTab === 'payments' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-serif text-xl font-bold text-stone-900">Payments Audit & Verification</h2>
                <p className="text-[10px] text-stone-400 uppercase font-bold tracking-wider mt-0.5">Verify static UPI transfers and audit order transactions</p>
              </div>

              <div className="bg-white border border-stone-200/50 rounded-2xl overflow-hidden shadow-sm">
                <div className="overflow-x-auto font-medium">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-stone-50 border-b border-stone-200 font-bold uppercase tracking-wider text-stone-500 text-[10px]">
                        <th className="py-4 px-5">Date</th>
                        <th className="py-4 px-5">Booking ID</th>
                        <th className="py-4 px-5">Customer</th>
                        <th className="py-4 px-5">Amount</th>
                        <th className="py-4 px-5">Method</th>
                        <th className="py-4 px-5">UTR / Txn ID</th>
                        <th className="py-4 px-5">Status</th>
                        <th className="py-4 px-5 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 text-stone-700">
                      {payments.map(p => (
                        <tr key={p._id} className="hover:bg-stone-50/50">
                          <td className="py-4 px-5 text-stone-400 font-bold">{new Date(p.createdAt).toLocaleDateString()}</td>
                          <td className="py-4 px-5 font-bold text-stone-850">{p.booking?.bookingId || 'N/A'}</td>
                          <td className="py-4 px-5">
                            <span className="font-bold block text-stone-850">{p.user?.name || 'Guest'}</span>
                            <span className="text-[10px] text-stone-450 block">{p.user?.email || 'N/A'}</span>
                          </td>
                          <td className="py-4 px-5 font-extrabold text-stone-850">₹{p.amount}</td>
                          <td className="py-4 px-5 text-stone-550">{p.method || 'UPI QR'}</td>
                          <td className="py-4 px-5 font-mono text-[10px] font-bold text-brand-650">{p.signature || 'N/A'}</td>
                          <td className="py-4 px-5">
                            <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold ${
                              p.status === 'Paid' ? 'bg-emerald-50 text-emerald-800 border border-emerald-100' :
                              p.status === 'Failed' ? 'bg-rose-50 text-rose-800 border border-rose-105' :
                              'bg-amber-50 text-amber-800 border border-amber-250/60 animate-pulse'
                            }`}>
                              {p.status}
                            </span>
                          </td>
                          <td className="py-4 px-5 text-center space-x-2 shrink-0">
                            {p.status === 'Pending' && (
                              <>
                                <button
                                  onClick={() => handleApprovePayment(p.booking?.bookingId)}
                                  className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg transition text-[10px] cursor-pointer"
                                >
                                  Approve
                                </button>
                                <button
                                  onClick={() => handleRejectPayment(p.booking?.bookingId)}
                                  className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg transition text-[10px] cursor-pointer"
                                >
                                  Reject
                                </button>
                              </>
                            )}
                            {p.status !== 'Pending' && (
                              <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wider">Audited</span>
                            )}
                          </td>
                        </tr>
                      ))}

                      {payments.length === 0 && (
                        <tr>
                          <td colSpan="8" className="py-8 text-center font-bold text-stone-450 uppercase tracking-widest bg-white">
                            No payment transactions audited yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: TABLES PLANNER */}
          {activeTab === 'tables' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center bg-white p-5 border border-stone-200/50 rounded-2xl shadow-sm">
                <div>
                  <h2 className="font-serif text-xl font-bold text-stone-900">Tables Seating Layout</h2>
                  <p className="text-[10px] text-stone-400 uppercase font-bold tracking-wider mt-0.5">Toggle live dining statuses and seating sizes</p>
                </div>
                <button
                  onClick={() => setShowTableModal(true)}
                  className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Table</span>
                </button>
              </div>

              {/* Add Table modal */}
              {showTableModal && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                  <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full border shadow-xl space-y-4">
                    <h3 className="font-serif font-bold text-lg text-stone-900">New Table Configuration</h3>
                    
                    <form onSubmit={handleTableSubmit(onAddTable)} className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-stone-500 uppercase tracking-wide">Table Number</label>
                          <input
                            type="number"
                            required
                            {...registerTable('tableNumber')}
                            className="w-full px-4 py-2 bg-stone-50 border rounded-xl text-sm outline-none"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-stone-500 uppercase tracking-wide">Seating Capacity</label>
                          <input
                            type="number"
                            required
                            {...registerTable('capacity')}
                            className="w-full px-4 py-2 bg-stone-50 border rounded-xl text-sm outline-none"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-stone-500 uppercase tracking-wide">Status</label>
                        <select
                          {...registerTable('status')}
                          className="w-full px-4 py-2.5 bg-stone-50 border rounded-xl text-sm outline-none"
                        >
                          {['Available', 'Reserved', 'Occupied', 'Maintenance'].map(s => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </div>

                      <div className="pt-4 border-t flex justify-end gap-3">
                        <button
                          type="button"
                          onClick={() => setShowTableModal(false)}
                          className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-semibold rounded-lg transition"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-5 py-2 bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold rounded-lg shadow transition"
                        >
                          Create Table
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {/* Grid Tables Display */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6">
                {tables.map(table => (
                  <div key={table._id} className="bg-white border border-stone-250/50 rounded-2xl p-4 shadow-sm text-center space-y-3 relative flex flex-col justify-between hover:border-stone-400 transition">
                    <div>
                      <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wider">Table</span>
                      <h4 className="font-serif text-2xl font-extrabold text-stone-850 mt-0.5">{table.tableNumber}</h4>
                      <p className="text-xs text-stone-500 mt-1 font-medium">{table.capacity} Seater</p>
                    </div>

                    {/* Status Select dropdown */}
                    <div className="space-y-2">
                      <select
                        value={table.status}
                        onChange={(e) => handleUpdateTableStatus(table._id, e.target.value)}
                        className={`w-full text-center px-1 py-1.5 rounded-lg text-[10px] font-extrabold outline-none ${
                          table.status === 'Available' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' :
                          table.status === 'Reserved' ? 'bg-blue-50 text-blue-800 border border-blue-200' :
                          table.status === 'Occupied' ? 'bg-amber-50 text-amber-800 border border-amber-200' :
                          'bg-stone-100 text-stone-600 border border-stone-300'
                        }`}
                      >
                        {['Available', 'Reserved', 'Occupied', 'Maintenance'].map(s => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>

                      <button
                        onClick={() => handleDeleteTable(table._id)}
                        className="text-[9px] font-bold text-rose-600 hover:underline block mx-auto pt-1 cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: MENU CURATION */}
          {activeTab === 'menu' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center bg-white p-5 border border-stone-200/50 rounded-2xl shadow-sm">
                <div>
                  <h2 className="font-serif text-xl font-bold text-stone-900">Food Menu Curator</h2>
                  <p className="text-[10px] text-stone-400 uppercase font-bold tracking-wider mt-0.5">Manage details and availability of dishes</p>
                </div>
                <button
                  onClick={() => {
                    setEditingFood(null)
                    setShowFoodModal(true)
                    resetFoodForm({
                      name: '',
                      description: '',
                      category: 'Breakfast',
                      price: '',
                      image: '',
                      availability: 'true',
                    })
                  }}
                  className="px-4 py-2 bg-stone-900 hover:bg-stone-850 text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create Item</span>
                </button>
              </div>

              {/* Food Modals Form */}
              {showFoodModal && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                  <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full border shadow-xl space-y-4">
                    <h3 className="font-serif font-bold text-lg text-stone-900">
                      {editingFood ? `Modify: ${editingFood.name}` : 'New Menu Food Item'}
                    </h3>

                    <form onSubmit={handleFoodSubmit(onSaveFood)} className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-stone-500 uppercase tracking-wide">Food Name</label>
                          <input
                            type="text"
                            required
                            placeholder="Butter Dosa"
                            {...registerFood('name')}
                            className="w-full px-4 py-2 bg-stone-50 border rounded-xl text-sm outline-none"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-stone-500 uppercase tracking-wide">Price (₹)</label>
                          <input
                            type="number"
                            required
                            placeholder="120"
                            {...registerFood('price')}
                            className="w-full px-4 py-2 bg-stone-50 border rounded-xl text-sm outline-none"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-stone-500 uppercase tracking-wide">Category</label>
                          <select
                            {...registerFood('category')}
                            className="w-full px-4 py-2.5 bg-stone-50 border rounded-xl text-sm outline-none"
                          >
                            {['Breakfast', 'Lunch', 'Dinner', 'Drinks', 'Sweets & Desserts', 'Sweet', 'Dessert'].map(c => (
                              <option key={c} value={c}>{c}</option>
                            ))}
                          </select>
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-stone-500 uppercase tracking-wide">Is Available</label>
                          <select
                            {...registerFood('availability')}
                            className="w-full px-4 py-2.5 bg-stone-50 border rounded-xl text-sm outline-none"
                          >
                            <option value="true">In Stock</option>
                            <option value="false">Out of Stock</option>
                          </select>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-stone-500 uppercase tracking-wide">Image Path/URL</label>
                        <input
                          type="text"
                          required
                          placeholder="Images/breakfast/dosa.png"
                          {...registerFood('image')}
                          className="w-full px-4 py-2 bg-stone-50 border rounded-xl text-sm outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-stone-500 uppercase tracking-wide">Description</label>
                        <textarea
                          required
                          rows="3"
                          placeholder="Crispy crepe served with spicy chutney..."
                          {...registerFood('description')}
                          className="w-full px-4 py-2 bg-stone-50 border rounded-xl text-sm outline-none resize-none"
                        />
                      </div>

                      <div className="pt-4 border-t flex justify-end gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setShowFoodModal(false)
                            setEditingFood(null)
                          }}
                          className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-770 text-xs font-semibold rounded-lg transition"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-5 py-2 bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold rounded-lg shadow transition"
                        >
                          Save Item
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {/* Menu items data list table */}
              <div className="bg-white border border-stone-200/50 rounded-2xl overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-stone-50 border-b border-stone-200 font-bold uppercase tracking-wider text-stone-500 text-[10px]">
                        <th className="py-4 px-5">Dish</th>
                        <th className="py-4 px-5">Category</th>
                        <th className="py-4 px-5">Price</th>
                        <th className="py-4 px-5">Availability</th>
                        <th className="py-4 px-5 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 text-stone-700">
                      {menuItems.map(item => (
                        <tr key={item._id} className="hover:bg-stone-50/50">
                          <td className="py-4 px-5 flex items-center gap-3">
                            <img src={`/${item.image}`} alt={item.name} className="h-10 w-10 object-cover rounded-lg border bg-stone-900 shrink-0" onError={(e)=>{e.target.src='https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=100'}} />
                            <div>
                              <span className="font-bold text-stone-850 block">{item.name}</span>
                              <span className="text-[10px] text-stone-400 block truncate max-w-xs">{item.description}</span>
                            </div>
                          </td>
                          <td className="py-4 px-5 font-bold uppercase text-[10px] text-stone-400">{item.category}</td>
                          <td className="py-4 px-5 font-extrabold text-stone-800">₹{item.price}</td>
                          <td className="py-4 px-5">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              item.availability ? 'bg-emerald-50 text-emerald-800 border border-emerald-100' : 'bg-rose-50 text-rose-800 border border-rose-100'
                            }`}>
                              {item.availability ? 'In Stock' : 'Out of Stock'}
                            </span>
                          </td>
                          <td className="py-4 px-5 text-center space-x-3 shrink-0">
                            <button
                              onClick={() => {
                                setEditingFood(item)
                                setShowFoodModal(true)
                                resetFoodForm({
                                  name: item.name,
                                  description: item.description,
                                  category: item.category,
                                  price: item.price.toString(),
                                  image: item.image,
                                  availability: item.availability.toString(),
                                })
                              }}
                              className="text-brand-650 hover:underline font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Edit className="h-3.5 w-3.5" />
                              Edit
                            </button>
                            <button
                              onClick={() => handleDeleteFood(item._id)}
                              className="text-rose-600 hover:underline font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: COMPLAINTS & GRIEVANCE RESOLUTION */}
          {activeTab === 'reports' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-serif text-xl font-bold text-stone-900">Grievance Resolving Portal</h2>
                <p className="text-[10px] text-stone-400 uppercase font-bold tracking-wider mt-0.5">Filter feedback lists and close user tickets</p>
              </div>

              <div className="space-y-4">
                {reports.map(r => (
                  <div key={r._id} className="bg-white border border-stone-250/50 p-6 rounded-2xl shadow-sm flex flex-col md:flex-row justify-between gap-6 hover:border-stone-400 transition">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                          r.category === 'Complaint' ? 'bg-rose-50 text-rose-700 border border-rose-100' :
                          r.category === 'Feedback' ? 'bg-blue-50 text-blue-700 border border-blue-100' : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                        }`}>
                          {r.category}
                        </span>
                        <span className="text-[10px] text-stone-400 font-bold">Ticket Date: {new Date(r.createdAt).toLocaleDateString()}</span>
                      </div>
                      
                      <h4 className="font-serif text-base font-extrabold text-stone-850">{r.subject}</h4>
                      <p className="text-xs text-stone-500 leading-relaxed max-w-2xl">{r.description}</p>
                      
                      {/* Submitter details */}
                      <div className="text-[10px] bg-stone-50 border p-3 rounded-xl max-w-sm space-y-0.5 text-stone-500">
                        <span className="font-bold text-stone-700 block">Submitted By:</span>
                        <span>Name: {r.user?.name} | Phone: {r.user?.phone}</span>
                        <span className="block">Email: {r.user?.email}</span>
                      </div>

                      {r.image && (
                        <a href={r.image} target="_blank" rel="noreferrer" className="text-[10px] font-bold text-brand-650 hover:underline block">
                          Inspect Attached Image photo
                        </a>
                      )}
                    </div>

                    {/* Status editor selectors */}
                    <div className="flex flex-col gap-2 shrink-0 md:items-end justify-center">
                      <span className="text-[9px] uppercase font-bold text-stone-400 tracking-wider">Modify status</span>
                      <select
                        value={r.status}
                        onChange={(e) => handleResolveTicket(r._id, e.target.value)}
                        className={`text-center px-3 py-1.5 rounded-xl text-xs font-bold outline-none border ${
                          r.status === 'Resolved' ? 'bg-emerald-50 text-emerald-800 border-emerald-250' :
                          r.status === 'In Progress' ? 'bg-amber-50 text-amber-800 border-amber-250 animate-pulse' :
                          'bg-stone-50 text-stone-550 border-stone-250'
                        }`}
                      >
                        {['Pending', 'In Progress', 'Resolved'].map(st => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}

                {reports.length === 0 && (
                  <div className="bg-white rounded-3xl p-12 border border-stone-200/50 shadow-sm text-center text-stone-400 text-xs font-bold uppercase tracking-wider">
                    All clear. No tickets submitted.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: CHECK-IN QR SIMULATOR */}
          {activeTab === 'scanner' && (
            <div className="space-y-6 max-w-xl mx-auto bg-white p-6 sm:p-10 border border-stone-200/50 rounded-3xl shadow-sm">
              <div className="text-center">
                <div className="h-12 w-12 bg-stone-900 text-white rounded-2xl flex items-center justify-center mx-auto mb-3">
                  <ScanLine className="h-6 w-6" />
                </div>
                <h2 className="font-serif text-xl font-bold text-stone-950">Entrance Check-In QR Simulator</h2>
                <p className="text-[10px] text-stone-450 uppercase font-bold tracking-wider mt-1">Verify guests at the restaurant door</p>
              </div>

              <form onSubmit={handleCheckInSimulator} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-500 uppercase tracking-wide">Enter Booking ID Code</label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                    <input
                      type="text"
                      placeholder="E.g., ASH-A9B8C7"
                      value={scanBookingId}
                      onChange={(e) => setScanBookingId(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 bg-stone-50 border rounded-xl text-sm font-mono outline-none uppercase"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={scanLoading}
                  className="w-full py-3 bg-stone-900 hover:bg-stone-800 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition cursor-pointer flex items-center justify-center gap-1"
                >
                  {scanLoading ? 'Locating Record...' : 'Scan / Verify Receipt'}
                </button>
              </form>

              {/* Simulation Result display */}
              {scanResult && (
                <div className={`p-5 rounded-2xl border text-xs leading-relaxed ${
                  scanResult.success ? 'bg-emerald-50 border-emerald-250 text-emerald-800' : 'bg-rose-50 border-rose-250 text-rose-855'
                }`}>
                  {scanResult.success ? (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 font-bold text-sm text-emerald-700">
                        <CheckCircle className="h-4.5 w-4.5 shrink-0" />
                        <span>Check-In Verified!</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-stone-600 font-medium">
                        <span>Guest Reference:</span>
                        <span className="font-bold text-stone-850">{scanResult.bookingId}</span>
                        <span>Seated Party:</span>
                        <span className="font-bold text-stone-850">{scanResult.guests} guests</span>
                        <span>Assigned Table:</span>
                        <span className="font-bold text-stone-850">Table {scanResult.tableNumber}</span>
                      </div>
                      <p className="pt-2 border-t text-[11px] font-bold uppercase tracking-wider text-emerald-700">{scanResult.message}</p>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="h-5 w-5 text-rose-600 shrink-0" />
                      <span>{scanResult.message}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 6: AUDIT LOGS */}
          {activeTab === 'audit' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-serif text-xl font-bold text-stone-900">Administrative Audit History</h2>
                <p className="text-[10px] text-stone-400 uppercase font-bold tracking-wider mt-0.5">Logs of dashboard additions, changes, and table release actions</p>
              </div>

              <div className="bg-white border border-stone-250/50 rounded-2xl overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-stone-50 border-b border-stone-200 font-bold uppercase tracking-wider text-stone-500 text-[10px]">
                        <th className="py-4 px-5">Timestamp</th>
                        <th className="py-4 px-5">Administrator</th>
                        <th className="py-4 px-5">Action Type</th>
                        <th className="py-4 px-5">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 text-stone-600 font-medium">
                      {auditLogs.map(log => (
                        <tr key={log._id} className="hover:bg-stone-50/40">
                          <td className="py-4 px-5 font-bold text-stone-400">{new Date(log.createdAt).toLocaleString()}</td>
                          <td className="py-4 px-5 text-stone-850">
                            <span className="font-bold block">{log.admin?.name || 'Restaurant Admin'}</span>
                            <span className="text-[10px] text-stone-400 block">{log.admin?.email}</span>
                          </td>
                          <td className="py-4 px-5">
                            <span className="px-2.5 py-0.5 bg-stone-100 text-stone-700 font-bold rounded text-[9px] border">
                              {log.action}
                            </span>
                          </td>
                          <td className="py-4 px-5 leading-relaxed text-stone-600 italic">"{log.details}"</td>
                        </tr>
                      ))}

                      {auditLogs.length === 0 && (
                        <tr>
                          <td colSpan="4" className="py-8 text-center font-bold text-stone-450 uppercase tracking-widest bg-white">
                            No logs filed.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 7: SYSTEM CONFIGURATIONS */}
          {activeTab === 'settings' && (
            <form onSubmit={handleUpdateSettings} className="bg-white p-6 sm:p-8 rounded-3xl border border-stone-200/50 shadow-sm space-y-6">
              <div>
                <h2 className="font-serif text-xl font-bold text-stone-900">System Parameter Settings</h2>
                <p className="text-[10px] text-stone-400 uppercase font-bold tracking-wider mt-0.5">Custom configurations for rewards, thresholds, and lockouts</p>
              </div>

              {loadingSettings ? (
                <div className="h-8 w-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Silver Membership Threshold */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-500 uppercase">Silver Threshold Spend (INR)</label>
                    <input
                      type="number"
                      value={systemSettings.membershipSilverThreshold}
                      onChange={(e) => setSystemSettings({ ...systemSettings, membershipSilverThreshold: Number(e.target.value) })}
                      className="w-full px-4 py-2.5 bg-stone-50 border rounded-xl text-sm"
                      required
                    />
                  </div>

                  {/* Gold Membership Threshold */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-500 uppercase">Gold Threshold Spend (INR)</label>
                    <input
                      type="number"
                      value={systemSettings.membershipGoldThreshold}
                      onChange={(e) => setSystemSettings({ ...systemSettings, membershipGoldThreshold: Number(e.target.value) })}
                      className="w-full px-4 py-2.5 bg-stone-50 border rounded-xl text-sm"
                      required
                    />
                  </div>

                  {/* Platinum Membership Threshold */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-500 uppercase">Platinum Threshold Spend (INR)</label>
                    <input
                      type="number"
                      value={systemSettings.membershipPlatinumThreshold}
                      onChange={(e) => setSystemSettings({ ...systemSettings, membershipPlatinumThreshold: Number(e.target.value) })}
                      className="w-full px-4 py-2.5 bg-stone-50 border rounded-xl text-sm"
                      required
                    />
                  </div>

                  {/* Birthday Coupon Discount */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-500 uppercase">Birthday Coupon Discount (%)</label>
                    <input
                      type="number"
                      value={systemSettings.birthdayDiscount}
                      onChange={(e) => setSystemSettings({ ...systemSettings, birthdayDiscount: Number(e.target.value) })}
                      className="w-full px-4 py-2.5 bg-stone-50 border rounded-xl text-sm"
                      required
                    />
                  </div>

                  {/* Referral Referrer Reward */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-500 uppercase">Referrer Payout Amount (INR)</label>
                    <input
                      type="number"
                      value={systemSettings.referralReferrerReward}
                      onChange={(e) => setSystemSettings({ ...systemSettings, referralReferrerReward: Number(e.target.value) })}
                      className="w-full px-4 py-2.5 bg-stone-50 border rounded-xl text-sm"
                      required
                    />
                  </div>

                  {/* Referral Referee Reward */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-500 uppercase">Referee Payout Amount (INR)</label>
                    <input
                      type="number"
                      value={systemSettings.referralRefereeReward}
                      onChange={(e) => setSystemSettings({ ...systemSettings, referralRefereeReward: Number(e.target.value) })}
                      className="w-full px-4 py-2.5 bg-stone-50 border rounded-xl text-sm"
                      required
                    />
                  </div>

                  {/* Failed Attempt limits */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-500 uppercase">Failed Login Locks Limit</label>
                    <input
                      type="number"
                      value={systemSettings.failedLoginLimit}
                      onChange={(e) => setSystemSettings({ ...systemSettings, failedLoginLimit: Number(e.target.value) })}
                      className="w-full px-4 py-2.5 bg-stone-50 border rounded-xl text-sm"
                      required
                    />
                  </div>

                  {/* Lockout duration */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-500 uppercase">Lockout Duration (Minutes)</label>
                    <input
                      type="number"
                      value={systemSettings.lockoutDurationMinutes}
                      onChange={(e) => setSystemSettings({ ...systemSettings, lockoutDurationMinutes: Number(e.target.value) })}
                      className="w-full px-4 py-2.5 bg-stone-50 border rounded-xl text-sm"
                      required
                    />
                  </div>
                </div>
              )}

              <div className="pt-4 border-t flex justify-end">
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-brand-500 hover:bg-brand-600 text-white rounded-xl text-xs font-bold shadow-md cursor-pointer"
                >
                  Save Configurations
                </button>
              </div>
            </form>
          )}

          {/* TAB 8: SECURITY LOCKOUTS */}
          {activeTab === 'lockouts' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-serif text-xl font-bold text-stone-900">Security Locked User Accounts</h2>
                <p className="text-[10px] text-stone-400 uppercase font-bold tracking-wider mt-0.5">List of users currently locked out due to excessive failed password logins</p>
              </div>

              {loadingLockouts ? (
                <div className="h-8 w-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
              ) : lockedUsers.length === 0 ? (
                <div className="bg-white rounded-3xl p-12 border border-stone-200/50 shadow-sm text-center text-stone-400 text-xs font-bold uppercase tracking-wider">
                  No accounts are currently locked.
                </div>
              ) : (
                <div className="bg-white border border-stone-250/50 rounded-2xl overflow-hidden shadow-sm">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-stone-50 border-b border-stone-200 font-bold uppercase tracking-wider text-stone-500 text-[10px]">
                        <th className="py-4 px-5">Customer Name</th>
                        <th className="py-4 px-5">Email ID</th>
                        <th className="py-4 px-5">Lock Until</th>
                        <th className="py-4 px-5">Lock Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 text-stone-600 font-medium">
                      {lockedUsers.map(user => (
                        <tr key={user._id}>
                          <td className="py-4 px-5 font-bold">{user.name}</td>
                          <td className="py-4 px-5">{user.email}</td>
                          <td className="py-4 px-5 text-rose-600">{new Date(user.lockUntil).toLocaleString()}</td>
                          <td className="py-4 px-5">
                            <button
                              onClick={() => handleUnlockUser(user._id)}
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold transition cursor-pointer"
                            >
                              Unlock Account
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 9: DATABASE EXPORTS */}
          {activeTab === 'exports' && (
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-stone-200/50 shadow-sm space-y-6">
              <div>
                <h2 className="font-serif text-xl font-bold text-stone-900">Database Report Downloader</h2>
                <p className="text-[10px] text-stone-400 uppercase font-bold tracking-wider mt-0.5">Filter and download PDF / Excel sheets of restaurant operations</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Format selection */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-500 uppercase">File Format</label>
                  <select
                    value={expFormat}
                    onChange={(e) => setExpFormat(e.target.value)}
                    className="w-full px-4 py-2.5 bg-stone-50 border rounded-xl text-sm"
                  >
                    <option value="pdf">PDF Document (with Charts)</option>
                    <option value="xlsx">Excel Spreadsheet</option>
                  </select>
                </div>

                {/* Category Type */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-500 uppercase">Category Data</label>
                  <select
                    value={expType}
                    onChange={(e) => setExpType(e.target.value)}
                    className="w-full px-4 py-2.5 bg-stone-50 border rounded-xl text-sm"
                  >
                    <option value="sales">Sales & Revenue Reports</option>
                    <option value="bookings">Table Seating Reservations</option>
                    <option value="orders">Food Checkout Orders</option>
                    <option value="customers">Loyalty Club Customers</option>
                    <option value="feedback">Feedback & Complaints tickets</option>
                    <option value="inventory">Menu Item Inventory</option>
                  </select>
                </div>

                {/* Date range filters */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-500 uppercase">Start Date (Optional)</label>
                  <input
                    type="date"
                    value={expStart}
                    onChange={(e) => setExpStart(e.target.value)}
                    className="w-full px-4 py-2.5 bg-stone-50 border rounded-xl text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-500 uppercase">End Date (Optional)</label>
                  <input
                    type="date"
                    value={expEnd}
                    onChange={(e) => setExpEnd(e.target.value)}
                    className="w-full px-4 py-2.5 bg-stone-50 border rounded-xl text-sm"
                  />
                </div>

                {/* Filter constraints */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-500 uppercase">Status Constraint (Optional)</label>
                  <input
                    type="text"
                    placeholder="E.g. Confirmed, Completed, Paid"
                    value={expStatus}
                    onChange={(e) => setExpStatus(e.target.value)}
                    className="w-full px-4 py-2.5 bg-stone-50 border rounded-xl text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-500 uppercase">Item Category Constraint (Optional)</label>
                  <input
                    type="text"
                    placeholder="E.g. Breakfast, Sweets, Complaint"
                    value={expCategory}
                    onChange={(e) => setExpCategory(e.target.value)}
                    className="w-full px-4 py-2.5 bg-stone-50 border rounded-xl text-sm"
                  />
                </div>
              </div>

              <div className="pt-4 border-t flex justify-end">
                <button
                  onClick={handleDownloadReport}
                  className="px-6 py-3 bg-brand-500 hover:bg-brand-600 text-white rounded-xl text-xs font-bold shadow-md cursor-pointer flex items-center gap-1.5"
                >
                  <Download className="h-4 w-4" />
                  <span>Download Report</span>
                </button>
              </div>
            </div>
          )}

        </div>
      )}

    </div>
  )
}

export default Admin
