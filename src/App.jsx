import React, { useEffect, lazy, Suspense } from 'react'
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import Footer from './components/Footer.jsx'
import AIChatbot from './components/AIChatbot.jsx'
import { ProtectedRoute, AdminRoute } from './components/ProtectedRoute.jsx'

// Lazy load Pages for better production performance
const Home = lazy(() => import('./pages/Home.jsx'))
const FullMenu = lazy(() => import('./pages/FullMenu.jsx'))
const Breakfast = lazy(() => import('./pages/Breakfast.jsx'))
const Lunch = lazy(() => import('./pages/Lunch.jsx'))
const Dinner = lazy(() => import('./pages/Dinner.jsx'))
const Drinks = lazy(() => import('./pages/Drinks.jsx'))
const SweetsDesserts = lazy(() => import('./pages/SweetsDesserts.jsx'))
const Login = lazy(() => import('./pages/Login.jsx'))
const Register = lazy(() => import('./pages/Register.jsx'))
const Booking = lazy(() => import('./pages/Booking.jsx'))
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'))
const Admin = lazy(() => import('./pages/Admin.jsx'))
const NotFound = lazy(() => import('./pages/NotFound.jsx'))
const ForgotPassword = lazy(() => import('./pages/ForgotPassword.jsx'))
const ResetPassword = lazy(() => import('./pages/ResetPassword.jsx'))
const Gallery = lazy(() => import('./pages/Gallery.jsx'))
const Reviews = lazy(() => import('./pages/Reviews.jsx'))
const Contact = lazy(() => import('./pages/Contact.jsx'))
const Cart = lazy(() => import('./pages/Cart.jsx'))
const OrderTracking = lazy(() => import('./pages/OrderTracking.jsx'))
const KitchenDashboard = lazy(() => import('./pages/KitchenDashboard.jsx'))
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy.jsx'))
const TermsOfService = lazy(() => import('./pages/TermsOfService.jsx'))

// Scroll to top helper on route change
function ScrollToTop() {
  const { pathname } = useLocation()
  
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  
  return null
}

function App() {
  return (
    <Router>
      <ScrollToTop />
      <div className="flex flex-col min-h-screen bg-stone-50 selection:bg-brand-500 selection:text-white">
        {/* Navigation bar */}
        <Navbar />
        
        {/* Floating Chef AI Chatbot */}
        <AIChatbot />
        
        {/* Main content viewport */}
        <main className="flex-grow pt-20">
          <Suspense fallback={
            <div className="min-h-[60vh] flex items-center justify-center">
              <div className="h-10 w-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          }>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/menu" element={<FullMenu />} />
              <Route path="/breakfast" element={<Breakfast />} />
              <Route path="/lunch" element={<Lunch />} />
              <Route path="/dinner" element={<Dinner />} />
              <Route path="/drinks" element={<Drinks />} />
              <Route path="/sweets-desserts" element={<SweetsDesserts />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/privacy" element={<PrivacyPolicy />} />
              <Route path="/terms" element={<TermsOfService />} />
              <Route path="/gallery" element={<Gallery />} />
              <Route path="/reviews" element={<Reviews />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/reserve" element={<Booking />} />
              <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
              <Route path="/admin" element={<AdminRoute><Admin /></AdminRoute>} />
              <Route path="/cart" element={<Cart />} />
              <Route path="/order-tracking/:id" element={<OrderTracking />} />
              <Route path="/kitchen-dashboard" element={<ProtectedRoute><KitchenDashboard /></ProtectedRoute>} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </main>
        
        {/* Application Footer */}
        <Footer />
      </div>
    </Router>
  )
}

export default App
