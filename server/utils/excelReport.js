const XLSX = require('xlsx');

const generateExcelReport = async (type, data, filters = {}) => {
  let rows = [];

  if (type === 'users' || type === 'customers') {
    rows = data.map(u => ({
      'Name': u.name || 'N/A',
      'Email': u.email || 'N/A',
      'Phone': u.phone || 'N/A',
      'Membership Level': u.membershipLevel || 'Bronze',
      'Total Spent (INR)': u.totalSpent || 0,
      'Joined Date': new Date(u.createdAt).toLocaleDateString()
    }));
  } else if (type === 'bookings') {
    rows = data.map(b => ({
      'Booking ID': b.bookingId || 'N/A',
      'Customer Name': b.user?.name || 'Guest',
      'Phone': b.user?.phone || 'N/A',
      'Email': b.user?.email || 'N/A',
      'Date': b.date || 'N/A',
      'Time Slot': b.time || 'N/A',
      'Guests Count': b.guests || 1,
      'Occasion': b.occasion || 'N/A',
      'Booking Status': b.bookingStatus || 'Pending',
      'Payment Status': b.paymentStatus || 'Pending'
    }));
  } else if (type === 'orders') {
    rows = data.map(o => ({
      'Order ID': o.orderId || 'N/A',
      'Customer Name': o.user?.name || 'Customer',
      'Items Count': o.items ? o.items.length : 0,
      'Total Amount (INR)': o.totalAmount || 0,
      'Discount Applied (INR)': o.discountAmount || 0,
      'Final Paid (INR)': o.finalAmount || 0,
      'Order Status': o.status || 'Received',
      'Payment Status': o.paymentStatus || 'Pending',
      'Payment Method': o.paymentMethod || 'UPI_QR',
      'Created Date': new Date(o.createdAt).toLocaleString()
    }));
  } else if (type === 'feedback') {
    rows = data.map(f => ({
      'Customer Name': f.user?.name || f.reviewerName || 'Anonymous',
      'Email': f.user?.email || 'N/A',
      'Category': f.category || 'Feedback',
      'Subject': f.subject || 'N/A',
      'Comment Details': f.comment || f.description || 'N/A',
      'Rating Stars': f.rating || 'N/A',
      'Created Date': new Date(f.createdAt).toLocaleDateString(),
      'Ticket Status': f.status || 'Resolved'
    }));
  } else if (type === 'inventory') {
    rows = data.map(i => ({
      'Dish Name': i.name || 'N/A',
      'Category': i.category || 'N/A',
      'Preference (Veg/Non-Veg)': i.type || 'N/A',
      'Price (INR)': i.price || 0,
      'Is Available': i.availability ? 'Yes' : 'No'
    }));
  } else if (type === 'payments' || type === 'sales') {
    rows = data.map(p => ({
      'Payment ID': p.paymentId || 'N/A',
      'Order/Booking ID': p.booking?.bookingId || p.orderId || 'N/A',
      'Amount Paid (INR)': p.amount || 0,
      'Method': p.method || 'UPI QR',
      'Status': p.status || 'Pending',
      'UTR Reference': p.signature || 'N/A',
      'Transaction Date': new Date(p.createdAt).toLocaleString()
    }));
  }

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Report');

  const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
  return buffer;
};

module.exports = generateExcelReport;
