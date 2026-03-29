import nodemailer from 'nodemailer';

const transporter =
  process.env.SMTP_USER && process.env.SMTP_PASS
    ? nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: Number(process.env.SMTP_PORT || 587),
        secure: false,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      })
    : null;

export async function sendOtpEmail(to, otp) {
  if (!transporter) {
    console.info('[email disabled] OTP to', to, ':', otp);
    return;
  }
  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to,
    subject: 'PawVerse - Mã OTP',
    text: `Mã OTP của bạn: ${otp}`,
  });
}

export async function sendEmailVerificationOtp(to, otp) {
  return sendOtpEmail(to, otp);
}

export async function sendBookingConfirmation(to, hoTen, serviceType, pkg, dateStr, location) {
  if (!transporter) return;
  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to,
    subject: 'Xác nhận đặt dịch vụ PawVerse',
    text: `Xin chào ${hoTen},\nDịch vụ: ${serviceType}\nGói: ${pkg}\nThời gian: ${dateStr}\nĐịa điểm: ${location}`,
  });
}

export async function sendOrderConfirmation(to, orderCode, amountStr) {
  if (!transporter) return;
  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to,
    subject: `Xác nhận đơn hàng ${orderCode}`,
    text: `Đơn hàng ${orderCode} đã được tạo. Tổng: ${amountStr}`,
  });
}
