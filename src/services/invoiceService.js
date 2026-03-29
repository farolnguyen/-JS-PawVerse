import PDFDocument from 'pdfkit';

export function generateInvoice(orderDTO) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      const chunks = [];
      doc.on('data', (c) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      doc.fontSize(18).text('HÓA ĐƠN BÁN HÀNG', { align: 'center' });
      doc.moveDown();
      doc.fontSize(12);
      doc.text(`Mã đơn: ${orderDTO.orderNumber || orderDTO.orderId}`);
      doc.text(`Khách hàng: ${orderDTO.customerName}`);
      doc.text(`Email: ${orderDTO.customerEmail}`);
      doc.text(`Điện thoại: ${orderDTO.customerPhone}`);
      doc.moveDown();
      doc.text(`Trạng thái: ${orderDTO.orderStatus}`);
      doc.text(`Tổng tiền: ${orderDTO.totalAmount}`);
      doc.text(`Giảm giá: ${orderDTO.discountAmount}`);
      doc.text(`Phí ship: ${orderDTO.shippingFee}`);
      doc.text(`Thanh toán: ${orderDTO.finalAmount}`);
      doc.moveDown();
      doc.text('Chi tiết:');
      (orderDTO.items || []).forEach((it) => {
        doc.text(`- ${it.productName} x ${it.quantity}: ${it.total}`);
      });
      doc.end();
    } catch (e) {
      reject(e);
    }
  });
}
