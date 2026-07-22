import React, { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { createOrder, verifyOrderPayment } from '../services/api'
import { Trash2, ShoppingBag, MapPin, Tag, QrCode, ClipboardCheck } from 'lucide-react'

function Cart() {
  const [cart, setCart] = useState([])
  const [deliveryType, setDeliveryType] = useState('Dine-In') // 'Dine-In' or 'Delivery'
  const [tableNumber, setTableNumber] = useState('')
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [couponCode, setCouponCode] = useState('')
  const [appliedCode, setAppliedCode] = useState('')
  const [discountPercent, setDiscountPercent] = useState(0)

  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  // UPI QR payment modal states
  const [showQRModal, setShowQRModal] = useState(false)
  const [upiQRImage, setUpiQRImage] = useState('')
  const [upiId, setUpiId] = useState('')
  const [finalPayableAmount, setFinalPayableAmount] = useState(0)
  const [activeOrderId, setActiveOrderId] = useState('')
  const [utrReference, setUtrReference] = useState('')

  const navigate = useNavigate()
  const currentUser = JSON.parse(localStorage.getItem('ashana_user') || '{}')

  // Load cart on mount
  useEffect(() => {
    const items = JSON.parse(localStorage.getItem('ashana_cart') || '[]')
    setCart(items)
  }, [])

  // Sync cart helper
  const updateCartItems = (newCart) => {
    setCart(newCart)
    localStorage.setItem('ashana_cart', JSON.stringify(newCart))
    window.dispatchEvent(new Event('cartUpdated'))
  }

  const handleIncrement = (id) => {
    const updated = cart.map(item => item.id === id ? { ...item, quantity: item.quantity + 1 } : item)
    updateCartItems(updated)
  }

  const handleDecrement = (id) => {
    const updated = cart.map(item => {
      if (item.id === id) {
        return item.quantity > 1 ? { ...item, quantity: item.quantity - 1 } : null
      }
      return item
    }).filter(Boolean)
    updateCartItems(updated)
  }

  const handleRemove = (id) => {
    const updated = cart.filter(item => item.id !== id)
    updateCartItems(updated)
  }

  // Calculate totals
  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0)
  const discountAmount = Math.round(subtotal * (discountPercent / 100))
  const totalAmount = subtotal - discountAmount

  // Apply Coupon code
  const handleApplyCoupon = () => {
    setErrorMsg('')
    setSuccessMsg('')
    const code = couponCode.trim().toUpperCase()

    if (!code) {
      setErrorMsg('Please enter a coupon code')
      return
    }

    // Client side preview: support birthday/referral and generic codes
    if (code.startsWith('BIRTHDAY') || code.startsWith('REFERRAL') || code === 'WELCOME15') {
      setDiscountPercent(15)
      setAppliedCode(code)
      setSuccessMsg('Coupon applied successfully! 15% discount deducted.')
    } else if (code === 'WELCOME50') {
      setDiscountPercent(10)
      setAppliedCode(code)
      setSuccessMsg('Coupon applied successfully! ₹50 value coupon approved.')
    } else {
      setErrorMsg('Invalid or expired coupon code')
    }
  }

  const handleCheckout = async () => {
    setErrorMsg('')
    setSuccessMsg('')

    if (!currentUser.email) {
      navigate('/login?redirect=cart')
      return
    }

    if (deliveryType === 'Dine-In' && !tableNumber) {
      setErrorMsg('Please specify your table number for Dine-In orders')
      return
    }

    if (deliveryType === 'Delivery' && !deliveryAddress.trim()) {
      setErrorMsg('Please specify your delivery address')
      return
    }

    setLoading(true)
    try {
      const res = await createOrder({
        items: cart,
        couponCode: appliedCode || undefined,
        deliveryType,
        tableNumber: deliveryType === 'Dine-In' ? Number(tableNumber) : undefined,
        deliveryAddress: deliveryType === 'Delivery' ? deliveryAddress : undefined
      })

      if (res.success) {
        if (res.paymentMethod === 'Razorpay') {
          // Trigger Razorpay Checkout
          const options = {
            key: res.razorpayKeyId,
            amount: res.finalAmount * 100,
            currency: 'INR',
            name: 'Ashana Kitchen',
            description: `Checkout Order ${res.order.orderId}`,
            order_id: res.razorpayOrderId,
            handler: async (paymentRes) => {
              try {
                const verifyRes = await verifyOrderPayment({
                  orderId: res.order.orderId,
                  razorpay_order_id: paymentRes.razorpay_order_id,
                  razorpay_payment_id: paymentRes.razorpay_payment_id,
                  razorpay_signature: paymentRes.razorpay_signature
                })
                if (verifyRes.success) {
                  // Clear cart
                  updateCartItems([])
                  navigate(`/order-tracking/${res.order._id}`)
                }
              } catch (e) {
                setErrorMsg(e.message || 'Razorpay payment verification failed')
              }
            },
            prefill: {
              name: currentUser.name,
              email: currentUser.email,
              contact: currentUser.phone
            },
            theme: { color: '#cf6e4b' }
          };
          const rzp = new window.Razorpay(options);
          rzp.open();
        } else {
          // Static UPI QR Flow
          setUpiQRImage(res.qrCode)
          setUpiId(res.upiId)
          setFinalPayableAmount(res.finalAmount)
          setActiveOrderId(res.order.orderId)
          setShowQRModal(true)
        }
      }
    } catch (err) {
      setErrorMsg(err.message || 'Error processing checkout')
    } finally {
      setLoading(false)
    }
  }

  const handleUTRPaymentSubmit = async (e) => {
    e.preventDefault();
    const cleanUtr = utrReference.trim();
    if (!/^\d{12}$/.test(cleanUtr)) {
      setErrorMsg('Please enter a valid 12-digit transaction UTR number (digits only).')
      return
    }

    setLoading(true)
    setErrorMsg('')
    try {
      const res = await verifyOrderPayment({
        orderId: activeOrderId,
        utr: utrReference.trim()
      })
      if (res.success) {
        updateCartItems([])
        setShowQRModal(false)
        navigate('/dashboard') // Redirect user to dashboard order logs
      }
    } catch (err) {
      setErrorMsg(err.message || 'UTR verification failed. Check again.')
    } finally {
      setLoading(false)
    }
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-5 text-stone-900 dark:text-stone-100 min-h-[60vh] flex flex-col justify-center">
        <div className="h-20 w-20 bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400 rounded-full flex items-center justify-center mx-auto shadow-md">
          <ShoppingBag className="h-10 w-10 animate-bounce" />
        </div>
        <div>
          <h2 className="font-serif text-2xl font-bold">Your Cart is Empty</h2>
          <p className="text-sm text-stone-500 dark:text-stone-400 mt-2">Add delicious items to your plate from our restaurant menu.</p>
        </div>
        <Link
          to="/menu"
          className="px-6 py-3 bg-brand-500 hover:bg-brand-600 text-white font-bold rounded-xl text-sm transition-all shadow-md w-max mx-auto cursor-pointer"
        >
          Browse Full Menu
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-10 text-stone-900 dark:text-stone-100 min-h-screen">
      <h1 className="font-serif text-3xl font-extrabold tracking-wide mb-8">Shopping Cart Checkout</h1>

      {errorMsg && (
        <div className="mb-6 p-4 bg-rose-50 dark:bg-rose-955/40 border border-rose-250 text-rose-805 dark:text-rose-300 rounded-2xl text-xs flex gap-2">
          <span>{errorMsg}</span>
        </div>
      )}
      {successMsg && (
        <div className="mb-6 p-4 bg-emerald-50 dark:bg-emerald-955/40 border border-emerald-250 text-emerald-805 dark:text-emerald-300 rounded-2xl text-xs">
          {successMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Cart Item list */}
        <div className="lg:col-span-7 space-y-4">
          {cart.map((item) => (
            <div 
              key={item.id} 
              className="bg-white dark:bg-stone-900 border border-stone-200/50 dark:border-stone-850 p-4 rounded-2xl shadow-sm flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4">
                <img 
                  src={`/${item.image}`} 
                  alt={item.name} 
                  className="h-16 w-16 object-cover rounded-xl bg-stone-100 dark:bg-stone-800"
                  onError={(e) => {
                    e.target.src = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=150&auto=format&fit=crop&q=80'
                  }}
                />
                <div>
                  <h4 className="font-bold text-sm text-stone-850 dark:text-stone-100">{item.name}</h4>
                  <p className="text-xs text-brand-600 dark:text-brand-400 font-extrabold mt-1">₹{item.price}</p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                {/* Quantity adjuster */}
                <div className="flex items-center bg-stone-100 dark:bg-stone-800 rounded-xl px-2.5 py-1">
                  <button 
                    onClick={() => handleDecrement(item.id)}
                    className="text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-white font-bold px-1.5 cursor-pointer"
                  >
                    -
                  </button>
                  <span className="text-xs font-bold text-stone-900 dark:text-white px-2.5">{item.quantity}</span>
                  <button 
                    onClick={() => handleIncrement(item.id)}
                    className="text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-white font-bold px-1.5 cursor-pointer"
                  >
                    +
                  </button>
                </div>

                {/* Remove button */}
                <button 
                  onClick={() => handleRemove(item.id)}
                  className="text-stone-400 hover:text-rose-600 transition cursor-pointer"
                  title="Remove item"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Checkout configurations */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Checkout Info Panel */}
          <div className="bg-white dark:bg-stone-900 border border-stone-200/50 dark:border-stone-800 p-6 rounded-3xl shadow-sm space-y-6">
            
            {/* Delivery Preference */}
            <div className="space-y-3">
              <label className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 block">
                Serving Preference
              </label>
              <div className="flex p-1 bg-stone-100 dark:bg-stone-950 rounded-xl">
                {['Dine-In', 'Delivery'].map(type => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setDeliveryType(type)}
                    className={`flex-1 py-2.5 rounded-lg text-xs font-bold tracking-wide uppercase transition cursor-pointer ${
                      deliveryType === type 
                        ? 'bg-white dark:bg-stone-850 text-stone-900 dark:text-white shadow-sm'
                        : 'text-stone-500 hover:text-stone-900 dark:text-stone-400'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            {/* Input Conditionals */}
            {deliveryType === 'Dine-In' ? (
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 block">
                  Table Number
                </label>
                <input
                  type="number"
                  placeholder="Enter your allocated table (e.g. 5)"
                  value={tableNumber}
                  onChange={(e) => setTableNumber(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-stone-50 dark:bg-stone-850 dark:text-white border border-stone-200 dark:border-stone-750 text-sm outline-none focus:border-brand-500"
                />
              </div>
            ) : (
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  Delivery Location Address
                </label>
                <textarea
                  rows="3"
                  placeholder="Enter your complete home address..."
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-stone-50 dark:bg-stone-850 dark:text-white border border-stone-200 dark:border-stone-750 text-sm outline-none focus:border-brand-500 resize-none"
                />
              </div>
            )}

            {/* Coupon codes panel */}
            <div className="space-y-1.5 pt-2 border-t border-stone-100 dark:border-stone-800">
              <label className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 flex items-center gap-1">
                <Tag className="h-3.5 w-3.5" />
                Apply Coupon Code
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="WELCOME15 or REF-XXXXXX"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  className="flex-grow px-4 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-850 dark:text-white border border-stone-200 dark:border-stone-750 text-sm outline-none uppercase font-semibold"
                />
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="px-4 bg-brand-500 hover:bg-brand-600 text-white rounded-xl text-xs font-bold cursor-pointer"
                >
                  Apply
                </button>
              </div>
              {appliedCode && (
                <p className="text-[10px] text-emerald-650 dark:text-emerald-400 font-extrabold uppercase">
                  Active code applied: {appliedCode} (-{discountPercent}%)
                </p>
              )}
            </div>

            {/* Totals table summary */}
            <div className="border-t border-stone-100 dark:border-stone-800 pt-4 space-y-2 text-sm text-stone-600 dark:text-stone-400">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span className="font-semibold text-stone-900 dark:text-white">₹{subtotal}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Discount:</span>
                  <span className="font-extrabold">-₹{discountAmount}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-extrabold text-stone-900 dark:text-white pt-2 border-t border-stone-150 dark:border-stone-850">
                <span>Total Amount:</span>
                <span className="text-brand-600 dark:text-brand-450 text-lg">₹{totalAmount}</span>
              </div>
            </div>

            <button
              onClick={handleCheckout}
              disabled={loading}
              className="w-full py-4 bg-brand-500 hover:bg-brand-600 text-white rounded-2xl text-sm font-bold shadow-md shadow-brand-500/20 transition cursor-pointer"
            >
              {loading ? (
                <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin mx-auto"></div>
              ) : (
                <span>Pay & Place Order</span>
              )}
            </button>

          </div>

        </div>

      </div>

      {/* UPI QR static overlay lightbox */}
      {showQRModal && (
        <div className="fixed inset-0 bg-stone-950/80 z-55 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-stone-900 rounded-3xl p-6 sm:p-8 border border-stone-200/50 dark:border-stone-805 max-w-sm w-full text-center space-y-5 shadow-2xl relative animate-scale-in">
            <button 
              onClick={() => setShowQRModal(false)}
              className="absolute top-4 right-4 text-stone-400 hover:text-stone-700 dark:hover:text-white cursor-pointer text-xs font-bold"
            >
              ✕ Cancel
            </button>
            <div className="space-y-1">
              <h3 className="font-serif text-lg font-bold flex items-center justify-center gap-1.5">
                <QrCode className="h-5 w-5 text-brand-500" />
                Scan UPI QR Code
              </h3>
              <p className="text-[10px] uppercase font-bold text-stone-400 tracking-wider">Order Reference: {activeOrderId}</p>
            </div>
            
            <div className="bg-stone-50 border border-stone-150 p-3 rounded-2xl w-max mx-auto shadow-inner bg-white">
              <img 
                src={upiQRImage} 
                alt="UPI Payment QR"
                className="w-48 h-48 object-contain rounded-xl bg-white"
              />
            </div>

            <div className="text-xs space-y-1 text-stone-605 dark:text-stone-400">
              <p>Payable: <span className="font-extrabold text-brand-600 dark:text-brand-450">₹{finalPayableAmount}</span></p>
              <p>UPI ID: <span className="font-mono font-semibold">{upiId}</span></p>
            </div>
            
            {/* UTR reference entry form */}
            <form onSubmit={handleUTRPaymentSubmit} className="space-y-3 pt-3 border-t dark:border-stone-800">
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 flex items-center justify-center gap-1">
                  <ClipboardCheck className="h-4 w-4" />
                  Transaction UTR (12-Digit)
                </label>
                <input
                  type="text"
                  maxLength={12}
                  placeholder="Enter 12-digit transaction UTR"
                  value={utrReference}
                  onChange={(e) => setUtrReference(e.target.value.replace(/\D/g, ''))}
                  className="w-full text-center tracking-widest font-mono font-bold py-2.5 rounded-xl bg-stone-50 dark:bg-stone-850 dark:text-white border border-stone-200 dark:border-stone-750 outline-none text-sm"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading || utrReference.length !== 12}
                className="w-full py-3 bg-stone-900 hover:bg-stone-800 dark:bg-stone-950 dark:hover:bg-stone-850 text-white text-xs font-bold rounded-xl transition cursor-pointer disabled:bg-stone-300 dark:disabled:bg-stone-800"
              >
                {loading ? (
                  <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin mx-auto"></div>
                ) : (
                  <span>Submit Payment Verification</span>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  )
}

export default Cart
