import React, { useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import Footer from './components/Footer.jsx'

// Import Pages
import Home from './pages/Home.jsx'
import FullMenu from './pages/FullMenu.jsx'
import Breakfast from './pages/Breakfast.jsx'
import Lunch from './pages/Lunch.jsx'
import Dinner from './pages/Dinner.jsx'
import Drinks from './pages/Drinks.jsx'
import SweetsDesserts from './pages/SweetsDesserts.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'
import Booking from './pages/Booking.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Admin from './pages/Admin.jsx'
import NotFound from './pages/NotFound.jsx'
import ForgotPassword from './pages/ForgotPassword.jsx'
import ResetPassword from './pages/ResetPassword.jsx'
import Gallery from './pages/Gallery.jsx'
import Reviews from './pages/Reviews.jsx'
import Contact from './pages/Contact.jsx'
import Cart from './pages/Cart.jsx'
import OrderTracking from './pages/OrderTracking.jsx'
import KitchenDashboard from './pages/KitchenDashboard.jsx'
import AIChatbot from './components/AIChatbot.jsx'
import { ProtectedRoute, AdminRoute } from './components/ProtectedRoute.jsx'
import PrivacyPolicy from './pages/PrivacyPolicy.jsx'
import TermsOfService from './pages/TermsOfService.jsx'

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
        </main>
        
        {/* Application Footer */}
        <Footer />
      </div>
    </Router>
  )
}

export default App
