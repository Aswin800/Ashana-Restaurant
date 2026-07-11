import React, { useState, useEffect } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { resetPassword } from '../services/api'
import { KeyRound, Lock, Eye, EyeOff, CheckCircle, AlertCircle, ArrowLeft } from 'lucide-react'

function ResetPassword() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')
  const { register, handleSubmit, watch, formState: { errors } } = useForm()
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const navigate = useNavigate()

  useEffect(() => {
    if (!token) {
      setErrorMessage('Invalid URL. Reset token is missing.')
    }
  }, [token])

  const onSubmit = async (data) => {
    setLoading(true)
    setErrorMessage('')
    try {
      const res = await resetPassword(token, data.password)
      if (res.success) {
        setSuccess(true)
        setTimeout(() => {
          navigate('/login')
        }, 3000)
      }
    } catch (err) {
      setErrorMessage(err.message || 'Verification failed. Token might be expired.')
    } finally {
      setLoading(false)
    }
  }

  const password = watch('password')

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12 bg-stone-50">
      <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-stone-200/50 shadow-xl space-y-6 animate-scale-in">
        
        <div className="text-center space-y-2">
          <div className="h-12 w-12 bg-brand-50 text-brand-600 rounded-2xl flex items-center justify-center mx-auto shadow-inner border border-brand-100">
            <KeyRound className="h-6 w-6" />
          </div>
          <h2 className="font-serif text-3xl font-extrabold text-stone-900">Set New Password</h2>
          <p className="text-xs text-stone-400 font-bold uppercase tracking-wider">Establish credentials securely</p>
        </div>

        {success && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs flex gap-2 animate-fade-in">
            <CheckCircle className="h-5 w-5 text-emerald-600 shrink-0" />
            <div>
              <p className="font-bold">Password reset successfully!</p>
              <p className="mt-0.5 text-emerald-600">Redirecting you to Login page shortly...</p>
            </div>
          </div>
        )}

        {errorMessage && (
          <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-xs flex gap-2 animate-fade-in">
            <AlertCircle className="h-5 w-5 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {!success && token && (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* New Password */}
            <div className="space-y-1.5 relative">
              <label htmlFor="password" className="text-xs font-bold uppercase tracking-wider text-stone-500 flex items-center gap-1.5">
                <Lock className="h-4 w-4 text-stone-400" />
                New Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  {...register('password', { 
                    required: 'Password is required', 
                    minLength: { value: 6, message: 'Password must be at least 6 characters long' } 
                  })}
                  className="w-full pl-4 pr-10 py-3 rounded-xl bg-stone-50 border border-stone-200 focus:border-brand-500 text-sm outline-none transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && <span className="text-[10px] text-rose-600 block mt-0.5">{errors.password.message}</span>}
            </div>

            {/* Confirm Password */}
            <div className="space-y-1.5">
              <label htmlFor="confirmPassword" className="text-xs font-bold uppercase tracking-wider text-stone-500 flex items-center gap-1.5">
                <Lock className="h-4 w-4 text-stone-400" />
                Confirm New Password
              </label>
              <input
                id="confirmPassword"
                type="password"
                placeholder="••••••••"
                {...register('confirmPassword', { 
                  required: 'Please confirm password', 
                  validate: (value) => value === password || 'Passwords do not match'
                })}
                className="w-full px-4 py-3 rounded-xl bg-stone-50 border border-stone-200 focus:border-brand-500 text-sm outline-none transition"
              />
              {errors.confirmPassword && <span className="text-[10px] text-rose-600 block mt-0.5">{errors.confirmPassword.message}</span>}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-stone-900 hover:bg-stone-850 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition cursor-pointer flex items-center justify-center gap-1"
            >
              {loading ? (
                <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                'Save Changes'
              )}
            </button>
          </form>
        )}

        <div className="text-center pt-2 border-t border-stone-100">
          <Link to="/login" className="inline-flex items-center gap-1 text-xs font-bold text-brand-650 hover:underline">
            <ArrowLeft className="h-3 w-3" />
            <span>Go to Login</span>
          </Link>
        </div>

      </div>
    </div>
  )
}

export default ResetPassword
