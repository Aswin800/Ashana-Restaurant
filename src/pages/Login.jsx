import React, { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate, Link, useLocation } from 'react-router-dom'
import { login, verify2FA, resend2FA } from '../services/api'
import { Mail, Lock, ShieldAlert, LogIn, KeyRound } from 'lucide-react'

function Login() {
  const { register, handleSubmit, formState: { errors } } = useForm()
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const navigate = useNavigate()
  const location = useLocation()

  // 2FA states
  const [require2FA, setRequire2FA] = useState(false)
  const [tempUserId, setTempUserId] = useState('')
  const [otpCode, setOtpCode] = useState('')
  const [resendTimer, setResendTimer] = useState(0)

  const queryParams = new URLSearchParams(location.search)
  const isExpired = queryParams.get('expired') === 'true'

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

  // Resend OTP cooldown timer
  useEffect(() => {
    let interval = null;
    if (resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [resendTimer]);

  const onSubmit = async (data) => {
    setLoading(true)
    setErrorMsg('')
    try {
      const res = await login({ email: data.email, password: data.password })
      if (res.success) {
        if (res.twoFactorRequired || res.require2fa) {
          setRequire2FA(true)
          setTempUserId(res.userId)
          setResendTimer(60)
        } else {
          if (res.user.role === 'admin') {
            navigate('/admin')
          } else {
            navigate('/dashboard')
          }
        }
      }
    } catch (err) {
      setErrorMsg(err.message || 'Authentication failed. Please check credentials.')
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    if (otpCode.length !== 6) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await verify2FA(tempUserId, otpCode);
      if (res.success) {
        // Successful login, token is saved by the service interceptors
        localStorage.setItem('ashana_token', res.token);
        localStorage.setItem('ashana_user', JSON.stringify(res.user));
        
        if (res.user.role === 'admin') {
          navigate('/admin');
        } else {
          navigate('/dashboard');
        }
      }
    } catch (err) {
      setErrorMsg(err.message || 'Invalid or expired OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    setErrorMsg('');
    try {
      const res = await resend2FA(tempUserId);
      if (res.success) {
        setResendTimer(60);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Error resending OTP');
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-stone-50 dark:bg-[#181512] text-stone-900 dark:text-stone-100">
      <div className="max-w-md w-full space-y-8 bg-white dark:bg-[#241F1B] p-8 sm:p-10 rounded-3xl shadow-xl border border-stone-200/50 dark:border-stone-800 animate-scale-in">
        
        {/* Title / Banner */}
        <div className="text-center">
          <div className="h-14 w-14 bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm border border-brand-100 dark:border-brand-900/35">
            {require2FA ? <KeyRound className="h-7 w-7" /> : <LogIn className="h-7 w-7" />}
          </div>
          <h2 className="font-serif text-3xl font-extrabold text-stone-900 dark:text-stone-100 tracking-wide">
            {require2FA ? 'Verify 2FA OTP' : 'Welcome Back'}
          </h2>
          <p className="text-xs text-stone-400 mt-2 font-medium uppercase tracking-widest">
            Ashana Kitchen Lounge
          </p>
        </div>

        {/* Session Expired Alert */}
        {isExpired && (
          <div className="bg-amber-50 border border-amber-200 text-amber-800 p-4 rounded-xl text-xs leading-relaxed flex items-start gap-2.5">
            <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0" />
            <span>Session expired. Please log in again to continue managing reservations.</span>
          </div>
        )}

        {/* Error Banners */}
        {errorMsg && (
          <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/35 text-rose-800 dark:text-rose-350 p-4 rounded-xl text-xs leading-relaxed flex items-start gap-2.5">
            <ShieldAlert className="h-5 w-5 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* 2FA OTP Form */}
        {require2FA ? (
          <form className="space-y-6" onSubmit={handleVerifyOTP}>
            <div className="text-stone-600 dark:text-stone-300 text-sm leading-relaxed text-center">
              An email containing a **One-Time Password (OTP)** has been sent to your registered address. Please check your inbox and spam folder.
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-[#B8B0A8] block text-center">
                Enter 6-Digit OTP Code
              </label>
              <input
                type="text"
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                placeholder="••••••"
                className="w-full text-center tracking-[0.4em] text-2xl font-mono font-extrabold py-3.5 rounded-xl border border-[#D97757] focus:border-[#D97757] focus:ring-1 focus:ring-[#D97757] outline-none transition font-medium"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading || otpCode.length !== 6}
              className="w-full py-3.5 bg-brand-500 hover:bg-brand-600 text-white rounded-xl text-sm font-bold shadow-md shadow-brand-500/20 hover:shadow-lg transition flex items-center justify-center gap-2 cursor-pointer disabled:bg-stone-300 dark:disabled:bg-stone-800 disabled:cursor-not-allowed"
            >
              {loading ? (
                <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <span>Verify & Access</span>
              )}
            </button>

            <div className="flex justify-between items-center text-xs">
              <button
                type="button"
                onClick={handleResendOTP}
                disabled={resendTimer > 0}
                className="text-brand-600 dark:text-brand-400 font-bold hover:underline disabled:text-stone-400 disabled:no-underline cursor-pointer"
              >
                {resendTimer > 0 ? `Resend OTP in ${resendTimer}s` : 'Resend OTP'}
              </button>
              
              <button
                type="button"
                onClick={() => {
                  setRequire2FA(false)
                  setErrorMsg('')
                }}
                className="text-stone-500 dark:text-stone-400 font-medium hover:underline cursor-pointer"
              >
                Back to credentials
              </button>
            </div>
          </form>
        ) : (
          /* Normal Credentials Form */
          <form className="space-y-6" onSubmit={handleSubmit(onSubmit)}>
            {/* Email Input */}
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-[#B8B0A8]">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-450" />
                <input
                  type="email"
                  placeholder="you@example.com"
                  {...register('email', { 
                    required: 'Email address is required',
                    pattern: { value: /^\S+@\S+$/i, message: 'Invalid email address format' }
                  })}
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-[#D97757] focus:border-[#D97757] focus:ring-1 focus:ring-[#D97757] text-sm outline-none transition font-medium"
                />
              </div>
              {errors.email && (
                <span className="text-[11px] font-semibold text-rose-600 block">{errors.email.message}</span>
              )}
            </div>

            {/* Password Input */}
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-[#B8B0A8]">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-450" />
                <input
                  type="password"
                  placeholder="••••••••"
                  {...register('password', { required: 'Password is required' })}
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-[#D97757] focus:border-[#D97757] focus:ring-1 focus:ring-[#D97757] text-sm outline-none transition font-medium"
                />
              </div>
              {errors.password && (
                <span className="text-[11px] font-semibold text-rose-600 block">{errors.password.message}</span>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-brand-500 hover:bg-brand-600 text-white rounded-xl text-sm font-bold shadow-md shadow-brand-500/20 hover:shadow-lg transition flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <span>Sign In</span>
              )}
            </button>
          </form>
        )}

        {/* Footer Navigation */}
        <div className="text-center text-sm text-stone-500 dark:text-stone-400 pt-2 border-t border-stone-100 dark:border-stone-800">
          <span>New guest? </span>
          <Link to="/register" className="text-brand-600 dark:text-brand-400 font-bold hover:underline">
            Create an Account
          </Link>
          <div className="mt-4 text-xs text-stone-400 dark:text-stone-500 flex flex-col gap-1 bg-stone-50 dark:bg-stone-850 p-3 rounded-xl border border-stone-100 dark:border-stone-800">
            <span className="font-semibold text-stone-600 dark:text-stone-300">Quick Test Credentials:</span>
            <span>Admin: admin@ashanakitchen.com (pass: adminpassword)</span>
          </div>
        </div>

      </div>
    </div>
  )
}

export default Login
