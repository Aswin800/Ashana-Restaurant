import React, { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getMyOrders } from '../services/api'
import io from 'socket.io-client'
import { Clock, CheckCircle, ShieldAlert, ChefHat, CookingPot, Compass, HeartHandshake } from 'lucide-react'

// Initialize Socket.io Client
const getSocketUrl = () => {
  const { protocol, hostname, port } = window.location;
  if (port) {
    return `${protocol}//${hostname}:5000`;
  }
  return `${protocol}//${hostname}`;
};
const socket = io(getSocketUrl())

function OrderTracking() {
  const { id } = useParams()
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')
  const [timeLeft, setTimeLeft] = useState(0)

  useEffect(() => {
    fetchOrderDetails()

    // Join Socket tracking room for specific order
    socket.emit('joinOrderRoom', id)

    // Listen for live updates
    socket.on('orderStatusUpdate', (updatedOrder) => {
      if (updatedOrder._id === id) {
        setOrder(updatedOrder)
        if (updatedOrder.estimatedPrepTime) {
          setTimeLeft(updatedOrder.estimatedPrepTime)
        }
      }
    })

    return () => {
      socket.off('orderStatusUpdate')
    }
  }, [id])

  // Count down timer ticks
  useEffect(() => {
    let interval = null;
    if (timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1)
      }, 60000) // decrement every minute
    }
    return () => {
      if (interval) clearInterval(interval)
    }
  }, [timeLeft])

  const fetchOrderDetails = async () => {
    setLoading(true)
    setErrorMsg('')
    try {
      const res = await getMyOrders()
      if (res.success) {
        const found = res.orders.find(o => o._id === id)
        if (found) {
          setOrder(found)
          setTimeLeft(found.estimatedPrepTime || 30)
        } else {
          setErrorMsg('Order details not found')
        }
      }
    } catch (e) {
      setErrorMsg(e.message || 'Error loading order tracking details')
    } finally {
      setLoading(false)
    }
  }

  // Get active step index based on status
  const getStepIndex = (status) => {
    switch (status) {
      case 'Received': return 0
      case 'Preparing': return 1
      case 'Served':
      case 'Out_for_Delivery':
        return 2
      case 'Completed': return 3
      default: return 0
    }
  }

  if (loading) {
    return (
      <div className="max-w-md mx-auto py-16 text-center space-y-4 text-stone-900 dark:text-stone-100 min-h-[60vh] flex flex-col justify-center">
        <div className="h-8 w-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
        <span className="text-xs text-stone-400 uppercase tracking-widest font-bold">Connecting tracking socket...</span>
      </div>
    )
  }

  if (errorMsg || !order) {
    return (
      <div className="max-w-md mx-auto py-16 text-center space-y-4 text-stone-900 dark:text-stone-100 min-h-[60vh] flex flex-col justify-center">
        <div className="h-14 w-14 bg-rose-50 dark:bg-rose-950/40 text-rose-600 rounded-full flex items-center justify-center mx-auto border dark:border-rose-900/30 shadow-sm">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h3 className="font-serif text-lg font-bold">Tracking Error</h3>
        <p className="text-sm text-stone-500 dark:text-stone-405">{errorMsg || 'Unable to locate order reference log.'}</p>
        <Link to="/dashboard" className="px-5 py-2.5 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold w-max mx-auto shadow transition cursor-pointer">
          Back to Dashboard
        </Link>
      </div>
    )
  }

  const currentStep = getStepIndex(order.status)
  const steps = [
    { title: 'Received', desc: 'Order sent to chef', icon: ChefHat },
    { title: 'Preparing', desc: 'Cooking in kitchen', icon: CookingPot },
    { title: order.deliveryType === 'Dine-In' ? 'Served' : 'Out for Delivery', desc: 'Ready for table/courier', icon: Compass },
    { title: 'Completed', desc: 'Bon Appetit!', icon: HeartHandshake }
  ]

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 text-stone-900 dark:text-stone-100 min-h-screen">
      
      {/* Tracking Header */}
      <div className="bg-white dark:bg-stone-900 border border-stone-200/50 dark:border-stone-800 p-6 sm:p-8 rounded-3xl shadow-sm text-center space-y-4 mb-8">
        <span className="text-[10px] uppercase font-bold tracking-widest text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-950/40 px-3 py-1 rounded-full">
          Live Order Tracker
        </span>
        <h1 className="font-serif text-2xl sm:text-3xl font-extrabold text-stone-950 dark:text-white">Order Reference: {order.orderId}</h1>
        
        <div className="flex justify-center items-center gap-6 text-xs pt-2 text-stone-500 dark:text-stone-400">
          <div className="flex items-center gap-1.5 font-bold">
            <Clock className="h-4 w-4 text-brand-500" />
            <span>Prep Countdown: {timeLeft > 0 ? `${timeLeft} Mins` : 'Cooking Finished!'}</span>
          </div>
          <span>•</span>
          <div>
            <span>Payment Status: </span>
            <span className={`font-extrabold ${order.paymentStatus === 'Paid' ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-500'}`}>
              {order.paymentStatus}
            </span>
          </div>
        </div>
      </div>

      {/* Steps Visual Timelines */}
      <div className="bg-white dark:bg-stone-900 border border-stone-200/50 dark:border-stone-800 p-6 sm:p-8 rounded-3xl shadow-sm mb-8 space-y-8">
        <h3 className="font-serif text-lg font-bold text-center sm:text-left">Preparation Milestones</h3>

        <div className="relative flex flex-col md:flex-row justify-between items-start md:items-center gap-8 md:gap-4">
          
          {/* Connector Line (Desktop) */}
          <div className="absolute top-1/2 left-[10%] right-[10%] h-0.5 bg-stone-200 dark:bg-stone-800 -translate-y-1/2 hidden md:block z-0" />
          {/* Active Connector Overlay */}
          <div 
            style={{ width: `${(currentStep / (steps.length - 1)) * 80}%`, left: '10%' }}
            className="absolute top-1/2 h-0.5 bg-brand-500 -translate-y-1/2 hidden md:block z-0 transition-all duration-500"
          />

          {steps.map((step, idx) => {
            const StepIcon = step.icon
            const isCompleted = idx <= currentStep
            const isActive = idx === currentStep

            return (
              <div 
                key={idx} 
                className="relative z-10 flex md:flex-col items-center gap-4 md:gap-2 text-left md:text-center flex-1"
              >
                {/* Circle badge */}
                <div className={`h-11 w-11 rounded-full flex items-center justify-center border-2 shadow transition-all duration-300 ${
                  isActive ? 'bg-brand-500 border-brand-500 text-white scale-110 animate-pulse' :
                  isCompleted ? 'bg-white dark:bg-stone-950 border-brand-500 text-brand-500' :
                  'bg-stone-100 dark:bg-stone-805 border-stone-200 dark:border-stone-750 text-stone-400'
                }`}>
                  {isCompleted && !isActive ? (
                    <CheckCircle className="h-5 w-5" />
                  ) : (
                    <StepIcon className="h-5 w-5" />
                  )}
                </div>

                <div>
                  <h4 className={`font-bold text-sm leading-tight ${isCompleted ? 'text-stone-850 dark:text-white' : 'text-stone-400'}`}>
                    {step.title}
                  </h4>
                  <p className="text-[10px] text-stone-450 dark:text-stone-500 mt-0.5 max-w-[130px]">
                    {step.desc}
                  </p>
                </div>
              </div>
            )
          })}

        </div>

      </div>

      {/* Summary Invoice table */}
      <div className="bg-white dark:bg-stone-900 border border-stone-200/50 dark:border-stone-800 p-6 sm:p-8 rounded-3xl shadow-sm space-y-4">
        <h3 className="font-serif text-lg font-bold">Ordered Dishes</h3>
        
        <div className="divide-y divide-stone-100 dark:divide-stone-800">
          {order.items.map((item, idx) => (
            <div key={idx} className="py-3 flex justify-between text-xs font-semibold">
              <span className="text-stone-605 dark:text-stone-400">
                {item.name} <span className="font-bold text-stone-900 dark:text-white ml-1">x{item.quantity}</span>
              </span>
              <span className="font-bold text-stone-850 dark:text-white">₹{item.price * item.quantity}</span>
            </div>
          ))}
          
          <div className="pt-4 flex justify-between font-extrabold text-sm text-stone-900 dark:text-white">
            <span>Total Payable Amount</span>
            <span className="text-brand-600 dark:text-brand-450 text-base">₹{order.finalAmount}</span>
          </div>
        </div>

        <div className="pt-4 border-t border-stone-100 dark:border-stone-800 flex justify-center text-xs">
          <Link to="/dashboard" className="text-brand-600 dark:text-brand-400 font-bold hover:underline">
            Go back to Dashboard Orders History
          </Link>
        </div>
      </div>

    </div>
  )
}

export default OrderTracking
