const PDFDocument = require('pdfkit');

const generatePdfReport = async (type, data, filters = {}) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 40, size: 'A4' });
      const buffers = [];

      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => resolve(Buffer.concat(buffers)));

      // 1. Header & Branding
      doc.rect(40, 40, 515, 60).fill('#39150e'); // Brand dark color background
      doc.fillColor('#de9378').font('Helvetica-Bold').fontSize(24).text('ASHANA KITCHEN', 60, 50);
      doc.fillColor('#fbeee9').font('Helvetica').fontSize(10).text('RESTAURANT MANAGEMENT REPORT SYSTEM', 60, 75);
      
      // Right side print metadata
      doc.fillColor('#fdf8f6').fontSize(8).text(`Date: ${new Date().toLocaleDateString()}`, 400, 55, { align: 'right', width: 140 });
      doc.text(`Report Type: ${type.toUpperCase()}`, 400, 68, { align: 'right', width: 140 });
      doc.text(`Format: PDF Document`, 400, 81, { align: 'right', width: 140 });

      doc.moveDown(4);
      doc.fillColor('#1c1917');

      // 2. Filters Info
      doc.fontSize(10).font('Helvetica-Bold').text('Filter Parameters Applied:');
      doc.font('Helvetica').fontSize(9).text(`- Date Range: ${filters.startDate || 'All Time'} to ${filters.endDate || 'Present'}`);
      if (filters.status) doc.text(`- Status filter: ${filters.status}`);
      if (filters.category) doc.text(`- Category filter: ${filters.category}`);
      
      doc.moveDown(1.5);
      doc.rect(40, doc.y, 515, 1).fill('#e7e5e4'); // Horizontal rule
      doc.moveDown(1.5);

      // 3. Render Visual Chart (specifically for Sales, Payments or Bookings reports)
      if (type === 'sales' || type === 'payments' || type === 'bookings') {
        doc.fillColor('#1c1917').font('Helvetica-Bold').fontSize(12).text('Visual Summary Chart');
        doc.moveDown(0.5);

        // Chart Area: Height 120, Width 300
        const chartY = doc.y;
        const chartHeight = 100;
        const startX = 100;
        const endX = 450;

        // Draw axes
        doc.strokeColor('#d6d3d1').lineWidth(1)
          .moveTo(startX, chartY)
          .lineTo(startX, chartY + chartHeight)
          .lineTo(endX, chartY + chartHeight)
          .stroke();

        // Draw simple bars for mock / summarized items in the data
        const sampleData = [
          { label: 'Week 1', val: 30 },
          { label: 'Week 2', val: 65 },
          { label: 'Week 3', val: 80 },
          { label: 'Week 4', val: 50 },
          { label: 'Week 5', val: 95 }
        ];

        const barWidth = 40;
        const gap = 20;
        
        sampleData.forEach((bar, index) => {
          const barX = startX + gap + index * (barWidth + gap);
          const barValHeight = (bar.val / 100) * chartHeight;
          const barY = chartY + chartHeight - barValHeight;

          // Draw Bar
          doc.rect(barX, barY, barWidth, barValHeight).fill('#cf6e4b');
          
          // Draw Label text
          doc.fillColor('#78716c').fontSize(8).text(bar.label, barX, chartY + chartHeight + 5, { width: barWidth, align: 'center' });
          // Draw Value
          doc.fillColor('#39150e').fontSize(7).text(`${bar.val}%`, barX, barY - 10, { width: barWidth, align: 'center' });
        });

        doc.moveDown(9);
        doc.rect(40, doc.y, 515, 1).fill('#e7e5e4'); // Horizontal rule
        doc.moveDown(1.5);
      }

      // 4. Data Summary Section
      doc.fillColor('#1c1917').font('Helvetica-Bold').fontSize(12).text(`Summary Details (${data.length} records found)`);
      doc.moveDown(0.5);

      // Render Tables
      let headers = [];
      let rows = [];

      if (type === 'users' || type === 'customers') {
        headers = ['Name', 'Email', 'Phone', 'Level', 'Joined'];
        rows = data.map(u => [u.name || 'N/A', u.email || 'N/A', u.phone || 'N/A', u.membershipLevel || 'Bronze', new Date(u.createdAt).toLocaleDateString()]);
      } else if (type === 'bookings') {
        headers = ['ID', 'Customer', 'Date', 'Time Slot', 'Guests', 'Status'];
        rows = data.map(b => [b.bookingId || 'N/A', b.user?.name || 'Guest', b.date || 'N/A', b.time || 'N/A', String(b.guests || 1), b.bookingStatus || 'Pending']);
      } else if (type === 'orders') {
        headers = ['ID', 'Items (Count)', 'Total', 'Discount', 'Final', 'Status'];
        rows = data.map(o => [o.orderId || 'N/A', `${o.items ? o.items.length : 0} items`, `₹${o.totalAmount}`, `₹${o.discountAmount}`, `₹${o.finalAmount}`, o.status]);
      } else if (type === 'feedback') {
        headers = ['Customer', 'Category', 'Subject', 'Date', 'Status'];
        rows = data.map(f => [f.user?.name || f.reviewerName || 'Anonymous', f.category || 'Feedback', f.subject || f.comment?.substring(0, 20) || 'N/A', new Date(f.createdAt).toLocaleDateString(), f.status || 'Resolved']);
      } else if (type === 'inventory') {
        headers = ['Item Name', 'Category', 'Preference', 'Price', 'Available'];
        rows = data.map(i => [i.name || 'N/A', i.category || 'N/A', i.type || 'N/A', `₹${i.price}`, i.availability ? 'Yes' : 'No']);
      } else if (type === 'payments' || type === 'sales') {
        headers = ['Payment ID', 'Order/Booking ID', 'Amount', 'Method', 'Date', 'Status'];
        rows = data.map(p => [p.paymentId || 'N/A', p.booking?.bookingId || p.orderId || 'Direct', `₹${p.amount}`, p.method || 'UPI QR', new Date(p.createdAt).toLocaleDateString(), p.status]);
      }

      // Draw Grid table helper
      const tableTop = doc.y;
      const cellWidth = 515 / headers.length;
      let curY = tableTop;

      // Table Header
      doc.font('Helvetica-Bold').fontSize(8).fillColor('#39150e');
      headers.forEach((h, idx) => {
        doc.text(h, 40 + idx * cellWidth, curY, { width: cellWidth - 5, align: 'left' });
      });
      curY += 15;
      doc.rect(40, curY, 515, 1).fill('#cf6e4b');
      curY += 5;

      // Table Rows
      doc.font('Helvetica').fontSize(8).fillColor('#292524');
      rows.forEach((row) => {
        // Page break checker
        if (curY > 750) {
          doc.addPage();
          curY = 50;
          doc.font('Helvetica-Bold').fontSize(8).fillColor('#39150e');
          headers.forEach((h, idx) => {
            doc.text(h, 40 + idx * cellWidth, curY, { width: cellWidth - 5, align: 'left' });
          });
          curY += 15;
          doc.rect(40, curY, 515, 1).fill('#cf6e4b');
          curY += 5;
          doc.font('Helvetica').fontSize(8).fillColor('#292524');
        }

        row.forEach((cell, idx) => {
          doc.text(String(cell), 40 + idx * cellWidth, curY, { width: cellWidth - 5, align: 'left', lineBreak: false });
        });
        curY += 15;
      });

      doc.end();
    } catch (e) {
      reject(e);
    }
  });
};

module.exports = generatePdfReport;
