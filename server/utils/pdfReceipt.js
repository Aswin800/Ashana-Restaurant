const PDFDocument = require('pdfkit');

const generatePdfReceipt = (booking, user, table) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50 });
      const buffers = [];
      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => {
        const pdfData = Buffer.concat(buffers);
        resolve(pdfData);
      });

      // Styling parameters
      doc.fillColor('#cf6e4b').fontSize(26).text('ASHANA KITCHEN', { align: 'center', bold: true });
      doc.fillColor('#78716c').fontSize(10).text('TABLE RESERVATION RECEIPT', { align: 'center', tracking: 2 });
      doc.moveDown(1.5);

      // Draw horizontal line separator
      doc.strokeColor('#cf6e4b').lineWidth(2).moveTo(50, doc.y).lineTo(562, doc.y).stroke();
      doc.moveDown(2);

      doc.fillColor('#292524').fontSize(14).text(`BOOKING REFERENCE: ${booking.bookingId}`, { align: 'center', bold: true });
      doc.moveDown(2);

      // Receipt details
      doc.fontSize(11).fillColor('#57534e');
      
      const leftColX = 120;
      const rightColX = 300;
      let currentY = doc.y;

      const drawRow = (label, val) => {
        doc.font('Helvetica-Bold').text(label, leftColX, currentY);
        doc.font('Helvetica').text(val, rightColX, currentY);
        currentY += 25;
      };

      drawRow('Customer Name:', user.name);
      drawRow('Phone Number:', user.phone);
      drawRow('Reserved Date:', new Date(booking.date).toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }));
      drawRow('Time Slot:', booking.time);
      drawRow('Table Number:', table ? `#${table.tableNumber}` : 'Auto-Allocated');
      drawRow('Party Size:', `${booking.guests} ${booking.guests === 1 ? 'Person' : 'People'}`);
      drawRow('Deposit Amount:', `Rs. ${booking.advanceAmount}.00 (PAID)`);
      drawRow('Payment Status:', 'Confirmed & Verified');

      currentY += 20;

      // Draw dashed horizontal line separator
      doc.strokeColor('#e7e5e4').lineWidth(1).moveTo(50, currentY).lineTo(562, currentY).stroke();
      currentY += 20;

      // Footer contact info
      doc.fontSize(9).fillColor('#a8a29e');
      doc.font('Helvetica-Oblique').text('Present the booking QR Code attached in the email upon arrival.', 50, currentY, { align: 'center' });
      currentY += 15;
      doc.font('Helvetica').text('123 Culinary Boulevard, Foodie Street, Chennai - 600001', 50, currentY, { align: 'center' });
      currentY += 12;
      doc.text('Phone: +91 90801 51296 | Email: ashanarestaurant09@gmail.com', 50, currentY, { align: 'center' });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};

module.exports = generatePdfReceipt;
