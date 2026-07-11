import React, { useState, useEffect } from 'react'
import { getActiveOrders, updateOrderStatus, approveOrderPayment } from '../services/api'
import io from 'socket.io-client'
import { ChefHat, Flame, Award, HeartHandshake, CheckCircle2, CircleDollarSign } from 'lucide-react'

// Initialize Socket connection
const getSocketUrl = () => {
  const { protocol, hostname, port } = window.location;
  if (port) {
    return `${protocol}//${hostname}:5000`;
  }
  return `${protocol}//${hostname}`;
};
const socket = io(getSocketUrl())

function KitchenDashboard() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  useEffect(() => {
    fetchActiveKitchenOrders()

    // Listen for live updates
    socket.on('newKitchenOrder', (newOrder) => {
      setOrders(prev => [newOrder, ...prev])
    })

    socket.on('kitchenOrderUpdate', (updated) => {
      setOrders(prev => {
        // If status is set to Completed, remove it from dashboard immediately
        if (updated.status === 'Completed') {
          return prev.filter(o => o._id !== updated._id)
        }
        return prev.map(o => o._id === updated._id ? updated : o)
      })
    })

    return () => {
      socket.off('newKitchenOrder')
      socket.off('kitchenOrderUpdate')
    }
  }, [])

  const fetchActiveKitchenOrders = async () => {
    setLoading(true)
    setErrorMsg('')
    try {
      const res = await getActiveOrders()
      if (res.success) {
        setOrders(res.orders)
      }
    } catch (e) {
      setErrorMsg(e.message || 'Error loading kitchen orders')
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateStatus = async (id, status, prepTime) => {
    setErrorMsg('')
    setSuccessMsg('')
    try {
      const res = await updateOrderStatus(id, { status, estimatedPrepTime: prepTime })
      if (res.success) {
        setSuccessMsg(`Order successfully marked as ${status}!`)
      }
    } catch (err) {
      setErrorMsg(err.message || 'Error changing order status')
    }
  }

  const handleApprovePayment = async (id) => {
    if (!window.confirm('Verify that this static UPI payment transaction was credited to restaurant bank account?')) return
    setErrorMsg('')
    setSuccessMsg('')
    try {
      const res = await approveOrderPayment(id)
      if (res.success) {
        setSuccessMsg('UPI payment successfully confirmed!')
        fetchActiveKitchenOrders()
      }
    } catch (err) {
      setErrorMsg(err.message || 'Error approving payment UTR')
    }
  }

  if (loading) {
    return (
      <div className="max-w-md mx-auto py-16 text-center space-y-4 text-stone-900 dark:text-stone-100 min-h-[60vh] flex flex-col justify-center">
        <div className="h-8 w-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
        <span className="text-xs text-stone-400 uppercase tracking-widest font-bold">Connecting kitchen websocket...</span>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-10 text-stone-900 dark:text-stone-100 min-h-screen">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 bg-white dark:bg-stone-900 border border-stone-200/50 dark:border-stone-800 p-6 rounded-3xl shadow-sm">
        <div>
          <h1 className="font-serif text-3xl font-extrabold flex items-center gap-2">
            <ChefHat className="h-8 w-8 text-brand-550" />
            Kitchen Prep Room
          </h1>
          <p className="text-xs text-stone-400 font-bold uppercase tracking-wider mt-1">Real-time orders queue tracking</p>
        </div>
        
        <div className="text-xs font-bold text-stone-500 dark:text-stone-400">
          Queue Size: <span className="text-brand-500 font-extrabold text-sm">{orders.length} orders</span>
        </div>
      </div>

      {successMsg && (
        <div className="mb-6 p-4 bg-emerald-50 dark:bg-emerald-955/40 border border-emerald-250 text-emerald-805 dark:text-emerald-300 rounded-2xl text-xs">
          {successMsg}
        </div>
      )}
      {errorMsg && (
        <div className="mb-6 p-4 bg-rose-50 dark:bg-rose-955/40 border border-rose-250 text-rose-805 dark:text-rose-300 rounded-2xl text-xs flex gap-2">
          <span>{errorMsg}</span>
        </div>
      )}

      {orders.length === 0 ? (
        <div className="bg-white dark:bg-stone-900 rounded-3xl p-16 border border-stone-200/50 dark:border-stone-800 text-center space-y-4 shadow-sm max-w-md mx-auto my-10">
          <CheckCircle2 className="h-16 w-16 text-emerald-500 mx-auto" />
          <h3 className="font-serif text-xl font-bold">All Orders Served</h3>
          <p className="text-stone-450 text-sm">There are no pending orders in the kitchen. Enjoy the break!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {orders.map((o) => (
            <div 
              key={o._id} 
              className="bg-white dark:bg-stone-900 border border-stone-200/50 dark:border-stone-850 p-5 rounded-2xl shadow-sm flex flex-col justify-between space-y-4 animate-scale-in"
            >
              <div className="space-y-2">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] uppercase font-bold tracking-wider text-stone-400">ID: {o.orderId}</span>
                    <h4 className="font-serif font-extrabold text-sm text-stone-800 dark:text-white">
                      {o.deliveryType} {o.deliveryType === 'Dine-In' ? `(Table ${o.tableNumber})` : ''}
                    </h4>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    o.paymentStatus === 'Paid' ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300' : 'bg-amber-50 text-amber-800 dark:bg-amber-950/40'
                  }`}>
                    {o.paymentStatus}
                  </span>
                </div>

                {/* Items details list */}
                <div className="bg-stone-50 dark:bg-stone-850 p-3 rounded-xl border dark:border-stone-800 space-y-1.5">
                  {o.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between text-xs font-semibold">
                      <span className="text-stone-605 dark:text-stone-400">
                        {item.name} <span className="font-extrabold text-stone-900 dark:text-white ml-0.5">x{item.quantity}</span>
                      </span>
                    </div>
                  ))}
                </div>

                {/* UPI QR Payment Approval action */}
                {o.paymentStatus === 'Pending' && o.utr && (
                  <div className="bg-amber-50 dark:bg-amber-955/30 border border-amber-250 p-3 rounded-xl space-y-2 flex flex-col">
                    <p className="text-[10px] text-amber-850 dark:text-amber-300 font-bold uppercase tracking-wider">UPI UTR approval required</p>
                    <span className="text-xs font-mono font-bold">UTR: {o.utr}</span>
                    <button
                      onClick={() => handleApprovePayment(o._id)}
                      className="w-full py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-[10px] font-bold transition flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <CircleDollarSign className="h-3.5 w-3.5" />
                      <span>Confirm Received</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Status control buttons */}
              <div className="pt-3 border-t dark:border-stone-800 flex gap-2">
                {o.status === 'Received' && (
                  <button
                    onClick={() => handleUpdateStatus(o._id, 'Preparing', 25)}
                    className="flex-grow py-2 bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-1 cursor-pointer shadow-sm"
                  >
                    <Flame className="h-3.5 w-3.5" />
                    <span>Start Cooking</span>
                  </button>
                )}
                {o.status === 'Preparing' && (
                  <button
                    onClick={() => handleUpdateStatus(o._id, 'Served', 0)}
                    className="flex-grow py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-1 cursor-pointer shadow-sm"
                  >
                    <Award className="h-3.5 w-3.5" />
                    <span>Mark Served</span>
                  </button>
                )}
                {o.status === 'Served' && (
                  <button
                    onClick={() => handleUpdateStatus(o._id, 'Completed', 0)}
                    className="flex-grow py-2 bg-stone-900 hover:bg-stone-850 dark:bg-stone-955 dark:hover:bg-stone-800 text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-1 cursor-pointer shadow-sm"
                  >
                    <HeartHandshake className="h-3.5 w-3.5" />
                    <span>Complete Order</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

    </div>
  )
}

export default KitchenDashboard
