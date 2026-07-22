import React, { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate, Link } from 'react-router-dom'
import { register as registerApi } from '../services/api'
import { UserPlus, User, Mail, Lock, Phone, ShieldAlert, Gift } from 'lucide-react'

function Register() {
  const { register, handleSubmit, formState: { errors } } = useForm()
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const navigate = useNavigate()

  // Redirect if already logged in
  useEffect(() => {
    const token = localStorage.getItem('ashana_token')
    const userStr = localStorage.getItem('ashana_user')
    if (token && userStr) {
      try {
        const user = JSON.parse(userStr)
        if (user.role === 'admin') {
          navigate('/admin', { replace: true })
        } else {
          navigate('/dashboard', { replace: true })
        }
      } catch (e) {
        console.error(e)
      }
    }
  }, [navigate])

  const onSubmit = async (data) => {
    setLoading(true)
    setErrorMsg('')
    setSuccessMsg('')
    try {
      const res = await registerApi({
        name: data.name,
        email: data.email,
        password: data.password,
        phone: data.phone,
        dob: data.dob || undefined,
        referredByCode: data.referredByCode || undefined
      })
      if (res.success) {
        setSuccessMsg(res.message || 'Registration successful! Redirecting to login...')
        setTimeout(() => {
          navigate('/login')
        }, 3000)
      }
    } catch (err) {
      setErrorMsg(err.message || 'Registration failed. Email may already be in use.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[85vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-stone-50 dark:bg-stone-950 text-stone-900 dark:text-stone-100">
      <div className="max-w-md w-full space-y-8 bg-white dark:bg-stone-900 p-8 sm:p-10 rounded-3xl shadow-xl border border-stone-200/50 dark:border-stone-800 animate-scale-in">
        
        {/* Header Title */}
        <div className="text-center">
          <div className="h-14 w-14 bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm border border-brand-100 dark:border-brand-900/35">
            <UserPlus className="h-7 w-7" />
          </div>
          <h2 className="font-serif text-3xl font-extrabold text-stone-900 dark:text-stone-100 tracking-wide">
            Create Account
          </h2>
          <p className="text-xs text-stone-400 mt-2 font-medium uppercase tracking-widest">
            Join the Ashana Culinary Club
          </p>
        </div>

        {/* Success Alert */}
        {successMsg && (
          <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/35 text-emerald-800 dark:text-emerald-350 p-4 rounded-xl text-xs leading-relaxed">
            <span>{successMsg}</span>
          </div>
        )}

        {/* Error Alert */}
        {errorMsg && (
          <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/35 text-rose-800 dark:text-rose-350 p-4 rounded-xl text-xs leading-relaxed flex items-start gap-2.5">
            <ShieldAlert className="h-5 w-5 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Form */}
        <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
          {/* Full Name */}
          <div className="space-y-1">
            <label className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-450">
              Full Name
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-450" />
              <input
                type="text"
                placeholder="John Doe"
                {...register('name', { required: 'Full name is required' })}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-850 dark:text-white border border-stone-200 dark:border-stone-750 text-sm outline-none transition"
              />
            </div>
            {errors.name && (
              <span className="text-[11px] font-semibold text-rose-600 block">{errors.name.message}</span>
            )}
          </div>

          {/* Email Address */}
          <div className="space-y-1">
            <label className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-450">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-450" />
              <input
                type="email"
                placeholder="john@example.com"
                {...register('email', { 
                  required: 'Email address is required',
                  pattern: { value: /^\S+@\S+$/i, message: 'Invalid email address format' }
                })}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-850 dark:text-white border border-stone-200 dark:border-stone-750 text-sm outline-none transition"
              />
            </div>
            {errors.email && (
              <span className="text-[11px] font-semibold text-rose-600 block">{errors.email.message}</span>
            )}
          </div>

          {/* Phone Number */}
          <div className="space-y-1">
            <label className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-450">
              Phone Number
            </label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-450" />
              <input
                type="tel"
                placeholder="+919876543210"
                {...register('phone', { 
                  required: 'Phone number is required',
                  pattern: { value: /^\+?[0-9]{10,14}$/, message: 'Invalid phone format (must be 10-14 digits)' }
                })}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-850 dark:text-white border border-stone-200 dark:border-stone-750 text-sm outline-none transition"
              />
            </div>
            {errors.phone && (
              <span className="text-[11px] font-semibold text-rose-600 block">{errors.phone.message}</span>
            )}
          </div>

          {/* Password */}
          <div className="space-y-1">
            <label className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-450">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-450" />
              <input
                type="password"
                placeholder="At least 6 characters"
                {...register('password', { 
                  required: 'Password is required',
                  minLength: { value: 6, message: 'Password must be at least 6 characters long' }
                })}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-850 dark:text-white border border-stone-200 dark:border-stone-750 text-sm outline-none transition"
              />
            </div>
            {errors.password && (
              <span className="text-[11px] font-semibold text-rose-600 block">{errors.password.message}</span>
            )}
          </div>

          {/* Date of Birth (Optional) */}
          <div className="space-y-1">
            <label className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-450 flex items-center gap-1">
              <span>Date of Birth</span>
              <Gift className="h-3 w-3 text-brand-500" />
              <span className="text-[10px] text-stone-400 lowercase font-medium">(Optional)</span>
            </label>
            <input
              type="date"
              {...register('dob')}
              className="w-full px-4 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-850 dark:text-white border border-stone-200 dark:border-stone-750 text-sm outline-none transition"
            />
            <p className="text-[10px] text-stone-450 dark:text-stone-500 mt-1">
              Add your birthday to receive a 15% discount coupon!
            </p>
          </div>

          {/* Referred By Code (Optional) */}
          <div className="space-y-1">
            <label className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-450 block">
              Referral Code <span className="text-[10px] text-stone-400 lowercase font-medium">(Optional)</span>
            </label>
            <input
              type="text"
              placeholder="REF-XXXXXX"
              {...register('referredByCode')}
              className="w-full px-4 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-850 dark:text-white border border-stone-200 dark:border-stone-750 text-sm outline-none transition uppercase font-semibold"
            />
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-brand-500 hover:bg-brand-600 text-white rounded-xl text-sm font-bold shadow-md shadow-brand-500/20 hover:shadow-lg transition flex items-center justify-center gap-2 cursor-pointer mt-4"
          >
            {loading ? (
              <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <span>Create Account</span>
            )}
          </button>
        </form>

        {/* Footer info links */}
        <div className="text-center text-sm text-stone-500 dark:text-stone-400 pt-3 border-t border-stone-100 dark:border-stone-800 mt-6">
          <span>Already registered? </span>
          <Link to="/login" className="text-brand-600 dark:text-brand-400 font-bold hover:underline">
            Login here
          </Link>
        </div>

      </div>
    </div>
  )
}

export default Register
