import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { forgotPassword } from '../services/api'
import { KeyRound, Mail, ArrowLeft, CheckCircle, AlertCircle } from 'lucide-react'

function ForgotPassword() {
  const { register, handleSubmit, formState: { errors } } = useForm()
  const [loading, setLoading] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  const onSubmit = async (data) => {
    setLoading(true)
    setSuccessMessage('')
    setErrorMessage('')
    try {
      const res = await forgotPassword(data.email)
      if (res.success) {
        setSuccessMessage(res.message || 'Reset link sent! Please check your email inbox.')
      }
    } catch (err) {
      setErrorMessage(err.message || 'Failed to submit request. Please try again.')
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12 bg-stone-50">
      <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-stone-200/50 shadow-xl space-y-6 animate-scale-in">
        
        <div className="text-center space-y-2">
          <div className="h-12 w-12 bg-brand-50 text-brand-600 rounded-2xl flex items-center justify-center mx-auto shadow-inner border border-brand-100">
            <KeyRound className="h-6 w-6" />
          </div>
          <h2 className="font-serif text-3xl font-extrabold text-stone-900">Forgot Password</h2>
          <p className="text-xs text-stone-400 font-bold uppercase tracking-wider">Recover your Ashana Kitchen account</p>
        </div>

        {successMessage && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs flex gap-2 animate-fade-in">
            <CheckCircle className="h-5 w-5 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-xs flex gap-2 animate-fade-in">
            <AlertCircle className="h-5 w-5 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {!successMessage && (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="email" className="text-xs font-bold uppercase tracking-wider text-stone-500 flex items-center gap-1.5">
                <Mail className="h-4 w-4 text-stone-400" />
                Email Address
              </label>
              <input
                id="email"
                type="email"
                placeholder="you@example.com"
                {...register('email', { 
                  required: 'Email address is required', 
                  pattern: { value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i, message: 'Invalid email address' } 
                })}
                className="w-full px-4 py-3 rounded-xl bg-stone-50 border border-stone-200 focus:border-brand-500 text-sm outline-none transition"
              />
              {errors.email && <span className="text-[10px] text-rose-600 block mt-0.5">{errors.email.message}</span>}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-stone-900 hover:bg-stone-850 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition cursor-pointer flex items-center justify-center gap-1"
            >
              {loading ? (
                <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                'Request Reset Link'
              )}
            </button>
          </form>
        )}

        <div className="text-center pt-2 border-t border-stone-100">
          <Link to="/login" className="inline-flex items-center gap-1 text-xs font-bold text-brand-650 hover:underline">
            <ArrowLeft className="h-3 w-3" />
            <span>Back to Sign In</span>
          </Link>
        </div>

      </div>
    </div>
  )
}

export default ForgotPassword
