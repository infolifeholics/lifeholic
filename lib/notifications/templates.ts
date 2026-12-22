export interface TemplateVars {
  memberName: string;
  sessionDate?: string;
  sessionTime?: string;
  oldSessionDate?: string;
  oldSessionTime?: string;
  bookingId?: string;
  bookingStatus?: string;
  orgName?: string;
  supportEmail?: string;
  supportPhone?: string;
  resetLink?: string;
  certUrl?: string;
  recLetterUrl?: string;
  actionDetails?: string;
  meetLink?: string;
  window?: string; // reminder window label e.g. "24h", "2h", "30m"
  clientEmail?: string;
  clientPhone?: string;
  paymentStatus?: string;
  actualStatus?: string;
  // Order fields
  orderNumber?: string;
  orderItems?: any[];
  orderTotal?: number;
  orderCurrency?: string;
  // Digital Product fields
  digitalProductEmailBody?: string;
  digitalProductSubject?: string;
  digitalDownloadUrl?: string;
  digitalCoverImage?: string;
  digitalPdfPath?: string;
  paymentId?: string;
  shippingAddress?: string;
  isGift?: boolean;
}

const DEFAULT_VARS = {
  orgName: 'TheLifeHolics',
  supportEmail: 'support@thelifeholics.com',
  supportPhone: process.env.NEXT_PUBLIC_CONTACT_PHONE || process.env.PUBLIC_CONTACT_NUMBER || '',
};

function getBaseHtml(title: string, bodyContent: string, vars: TemplateVars): string {
  const org = vars.orgName || DEFAULT_VARS.orgName;
  const email = vars.supportEmail || DEFAULT_VARS.supportEmail;
  const phone = vars.supportPhone || DEFAULT_VARS.supportPhone;

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    body {
      font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
      background-color: #f7f7f7;
      margin: 0;
      padding: 0;
      color: #333333;
    }
    .wrapper {
      width: 100%;
      background-color: #f7f7f7;
      padding: 20px 0;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      background-color: #ffffff;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
    }
    .header {
      background-color: #111111;
      padding: 30px;
      text-align: center;
    }
    .header h1 {
      color: #d4af37;
      margin: 0;
      font-size: 24px;
      letter-spacing: 1px;
    }
    .content {
      padding: 40px 30px;
      line-height: 1.6;
    }
    .content h2 {
      margin-top: 0;
      color: #111111;
      font-size: 20px;
    }
    .details-box {
      background-color: #f9f9f9;
      border-left: 4px solid #d4af37;
      padding: 20px;
      margin: 20px 0;
      border-radius: 4px;
    }
    .details-row {
      margin-bottom: 10px;
    }
    .details-row:last-child {
      margin-bottom: 0;
    }
    .label {
      font-weight: bold;
      color: #666666;
      width: 120px;
      display: inline-block;
    }
    .value {
      color: #111111;
    }
    .btn {
      display: inline-block;
      background-color: #d4af37;
      color: #111111 !important;
      text-decoration: none;
      padding: 12px 30px;
      font-weight: bold;
      border-radius: 30px;
      margin: 20px 0 0 0;
      text-align: center;
    }
    .footer {
      background-color: #f1f1f1;
      padding: 20px 30px;
      text-align: center;
      font-size: 12px;
      color: #666666;
      border-top: 1px solid #e5e5e5;
    }
    .footer p {
      margin: 5px 0;
    }
    .footer a {
      color: #d4af37;
      text-decoration: none;
    }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="container">
      <div class="header">
        <h1>${org}</h1>
      </div>
      <div class="content">
        ${bodyContent}
      </div>
      <div class="footer">
        <p>Questions? Contact us at <a href="mailto:${email}">${email}</a> or call <a href="tel:${phone}">${phone}</a></p>
        <p>&copy; ${new Date().getFullYear()} ${org}. All rights reserved.</p>
      </div>
    </div>
  </div>
</body>
</html>
  `.trim();
}

export const EMAIL_TEMPLATES = {
  welcome: (vars: TemplateVars) => {
    const content = `
      <h2>Welcome to ${vars.orgName || DEFAULT_VARS.orgName}, ${vars.memberName}!</h2>
      <p>Thank you for registering with us. We are dedicated to supporting your healing and transformation journey.</p>
      <p>You can now book healing sessions, enroll in workshops, and track your progress in real-time on your dashboard.</p>
      <a href="${process.env.NEXT_PUBLIC_SITE_URL || 'https://thelifeholics.com'}/account" class="btn">Go to Dashboard</a>
    `;
    return getBaseHtml('Welcome to TheLifeHolics', content, vars);
  },

  booking_confirmation: (vars: TemplateVars) => {
    const content = `
      <p>Hi ${vars.memberName},</p>
      <p>Your session booking has been received with gratitude. 🤍</p>
      <div class="details-box">
        <div style="font-weight: bold; margin-bottom: 12px; color: #111111; font-size: 15px;">Booking Details:</div>
        <div class="details-row"><span class="label">Date:</span><span class="value">${vars.sessionDate || 'N/A'}</span></div>
        <div class="details-row"><span class="label">Time:</span><span class="value">${vars.sessionTime || 'N/A'}</span></div>
        <div class="details-row"><span class="label">Slot:</span><span class="value">${vars.sessionDate || 'N/A'} at ${vars.sessionTime || 'N/A'}</span></div>
        <div class="details-row"><span class="label">Session:</span><span class="value">${vars.actionDetails || 'Session'}</span></div>
        <div class="details-row"><span class="label">Mode:</span><span class="value">Online</span></div>
        ${vars.meetLink ? `<div class="details-row"><span class="label">link:</span><span class="value"><a href="${vars.meetLink}" style="color:#d4af37; text-decoration:underline;">${vars.meetLink}</a></span></div>` : ''}
      </div>
      <p>We look forward to connecting with you.</p>
      <p style="margin-top: 25px; line-height: 1.6;">
        With Love,<br />
        <strong>The LifeHolics ✨</strong>
      </p>
    `;
    return getBaseHtml('Session Booking Received', content, vars);
  },

  booking_pending_payment: (vars: TemplateVars) => {
    const content = `
      <h2>Your Session Booking is Incomplete (Payment Pending)</h2>
      <p>Hello ${vars.memberName},</p>
      <p>Your session slot has been temporarily reserved. Please complete your payment to finalize and confirm your booking. Note that unpaid bookings are temporarily held for 15 minutes before the slot is automatically released.</p>
      <div class="details-box">
        <div class="details-row"><span class="label">Booking ID:</span><span class="value">${vars.bookingId || 'N/A'}</span></div>
        <div class="details-row"><span class="label">Session:</span><span class="value">${vars.actionDetails || 'Session'}</span></div>
        <div class="details-row"><span class="label">Date:</span><span class="value">${vars.sessionDate || 'N/A'}</span></div>
        <div class="details-row"><span class="label">Time:</span><span class="value">${vars.sessionTime || 'N/A'} (IST)</span></div>
      </div>
      <a href="${process.env.NEXT_PUBLIC_SITE_URL || 'https://thelifeholics.com'}/booking/payment?id=${vars.bookingId}" class="btn">Proceed to Payment</a>
    `;
    return getBaseHtml('Booking Payment Pending', content, vars);
  },

  booking_payment_expired: (vars: TemplateVars) => {
    const content = `
      <h2>Your Session Booking Hold Has Expired</h2>
      <p>Hello ${vars.memberName},</p>
      <p>We did not receive payment for your temporarily reserved session slot within the 15-minute hold period. As a result, the temporary hold has expired, the booking has been cancelled, and the slot has been released for other users.</p>
      <div class="details-box">
        <div class="details-row"><span class="label">Booking ID:</span><span class="value">${vars.bookingId || 'N/A'}</span></div>
        <div class="details-row"><span class="label">Session:</span><span class="value">${vars.actionDetails || 'Session'}</span></div>
        <div class="details-row"><span class="label">Date:</span><span class="value">${vars.sessionDate || 'N/A'}</span></div>
        <div class="details-row"><span class="label">Time:</span><span class="value">${vars.sessionTime || 'N/A'} (IST)</span></div>
      </div>
      <p>If you still wish to schedule this session, please make a new booking and complete the payment process.</p>
      <a href="${process.env.NEXT_PUBLIC_SITE_URL || 'https://thelifeholics.com'}/booking" class="btn">Book Another Session</a>
    `;
    return getBaseHtml('Booking Hold Expired', content, vars);
  },

  booking_cancelled: (vars: TemplateVars) => {
    const content = `
      <h2>Session Booking Cancelled</h2>
      <p>Hello ${vars.memberName},</p>
      <p>Your session booking has been cancelled. If this was not requested by you, please reach out immediately.</p>
      <div class="details-box">
        <div class="details-row"><span class="label">Booking ID:</span><span class="value">${vars.bookingId || 'N/A'}</span></div>
        <div class="details-row"><span class="label">Date:</span><span class="value">${vars.sessionDate || 'N/A'}</span></div>
        <div class="details-row"><span class="label">Time:</span><span class="value">${vars.sessionTime || 'N/A'} (IST)</span></div>
      </div>
      <p>Any payments made will be refunded or credited back to your balance according to our policy.</p>
      <a href="${process.env.NEXT_PUBLIC_SITE_URL || 'https://thelifeholics.com'}/booking" class="btn">Book Another Session</a>
    `;
    return getBaseHtml('Booking Cancelled', content, vars);
  },

  booking_reminder: (vars: TemplateVars) => {
    const windowLabel = vars.window ? `(${vars.window} before)` : '';
    const meetButton = vars.meetLink
      ? `<a href="${vars.meetLink}" class="btn" style="margin-top:8px;">Join Meeting Room</a>`
      : `<a href="${process.env.NEXT_PUBLIC_SITE_URL || 'https://thelifeholics.com'}/account" class="btn">View Dashboard</a>`;
    const content = `
      <h2>Upcoming Session Reminder ${windowLabel}</h2>
      <p>Hello ${vars.memberName},</p>
      <p>This is a reminder that you have an upcoming healing session scheduled with us:</p>
      <div class="details-box">
        <div class="details-row"><span class="label">Booking ID:</span><span class="value">${vars.bookingId || 'N/A'}</span></div>
        <div class="details-row"><span class="label">Date:</span><span class="value">${vars.sessionDate || 'N/A'}</span></div>
        <div class="details-row"><span class="label">Time:</span><span class="value">${vars.sessionTime || 'N/A'} (IST)</span></div>
        ${vars.meetLink ? `<div class="details-row"><span class="label">Meeting Link:</span><span class="value"><a href="${vars.meetLink}" style="color:#c5a880;">${vars.meetLink}</a></span></div>` : ''}
      </div>
      <p>Please be ready at least 5 minutes before your scheduled time.</p>
      ${meetButton}
    `;
    return getBaseHtml('Session Reminder', content, vars);
  },

  booking_status_changed: (vars: TemplateVars) => {
    const content = `
      <h2>Session Status Updated</h2>
      <p>Hello ${vars.memberName},</p>
      <p>The status of your session booking has been updated:</p>
      <div class="details-box">
        <div class="details-row"><span class="label">Booking ID:</span><span class="value">${vars.bookingId || 'N/A'}</span></div>
        <div class="details-row"><span class="label">Service:</span><span class="value">${vars.actionDetails || 'N/A'}</span></div>
        ${vars.oldSessionDate ? `
        <div class="details-row"><span class="label">Old Date:</span><span class="value">${vars.oldSessionDate}</span></div>
        <div class="details-row"><span class="label">Old Time:</span><span class="value">${vars.oldSessionTime} (IST)</span></div>
        ` : ''}
        <div class="details-row"><span class="label">New Date:</span><span class="value">${vars.sessionDate || 'N/A'}</span></div>
        <div class="details-row"><span class="label">New Time:</span><span class="value">${vars.sessionTime || 'N/A'} (IST)</span></div>
        <div class="details-row"><span class="label">New Status:</span><span class="value" style="text-transform: capitalize; font-weight: bold; color: #22c55e;">${vars.bookingStatus || 'N/A'}</span></div>
        ${(vars.bookingStatus === 'confirmed' || vars.bookingStatus === 'booked') && vars.meetLink ? `<div class="details-row"><span class="label">Meeting Link:</span><span class="value"><a href="${vars.meetLink}" style="color:#d4af37; text-decoration:underline;">${vars.meetLink}</a></span></div>` : ''}
      </div>
      <a href="${process.env.NEXT_PUBLIC_SITE_URL || 'https://thelifeholics.com'}/account" class="btn">View Booking Details</a>
    `;
    return getBaseHtml('Booking Status Update', content, vars);
  },

  certificate_generated: (vars: TemplateVars) => {
    const content = `
      <h2>Congratulations! Your Certificate is Ready</h2>
      <p>Hello ${vars.memberName},</p>
      <p>We are delighted to share that your program completion certificate has been generated successfully.</p>
      <p>You can download it directly from your dashboard or click the button below to view it.</p>
      <a href="${vars.certUrl || '#'}" class="btn">Download Certificate</a>
    `;
    return getBaseHtml('Certificate Ready', content, vars);
  },

  rec_letter_generated: (vars: TemplateVars) => {
    const content = `
      <h2>Your Recommendation Letter is Ready</h2>
      <p>Hello ${vars.memberName},</p>
      <p>Your official recommendation letter has been compiled and is ready for download.</p>
      <a href="${vars.recLetterUrl || '#'}" class="btn">Download Letter</a>
    `;
    return getBaseHtml('Recommendation Letter Ready', content, vars);
  },

  password_reset: (vars: TemplateVars) => {
    const content = `
      <h2>Password Reset Request</h2>
      <p>Hello ${vars.memberName},</p>
      <p>We received a request to reset the password for your account. Click the button below to secure a new password:</p>
      <a href="${vars.resetLink || '#'}" class="btn">Reset Password</a>
      <p style="margin-top: 30px; font-size: 11px; color: #999999;">If you did not request a password reset, you can safely ignore this email.</p>
    `;
    return getBaseHtml('Password Reset Request', content, vars);
  },

  admin_alert: (vars: TemplateVars) => {
    const actionLower = vars.bookingStatus?.toLowerCase() || '';
    const detailsLower = vars.actionDetails?.toLowerCase() || '';
    const isProduct = actionLower.includes('order') || actionLower.includes('product') || detailsLower.includes('order') || detailsLower.includes('product');
    const headerTitle = isProduct ? 'Product Alert' : 'Session Alert';
    const content = `
      <h2>${headerTitle}</h2>
      <p>Hello Admin,</p>
      <p>An administrative action was performed on the booking platform:</p>
      <div class="details-box">
        <div class="details-row"><span class="label">Action:</span><span class="value" style="font-weight: bold;">${vars.bookingStatus || 'Notification'}</span></div>
        <div class="details-row"><span class="label">Performed By:</span><span class="value">${vars.memberName || 'N/A'}</span></div>
        ${vars.actionDetails ? `<div class="details-row"><span class="label">Details:</span><span class="value">${vars.actionDetails}</span></div>` : ''}
        ${vars.bookingId ? `<div class="details-row"><span class="label">Target ID:</span><span class="value">${vars.bookingId}</span></div>` : ''}
        ${vars.actualStatus ? `<div class="details-row"><span class="label">Booking Status:</span><span class="value" style="text-transform: uppercase; font-weight: bold; color: ${vars.actualStatus === 'booked' || vars.actualStatus === 'confirmed' ? '#22c55e' : '#eab308'};">${vars.actualStatus}</span></div>` : ''}
        ${vars.paymentStatus ? `<div class="details-row"><span class="label">Payment Status:</span><span class="value" style="text-transform: uppercase; font-weight: bold; color: ${vars.paymentStatus === 'paid' ? '#22c55e' : '#eab308'};">${vars.paymentStatus}</span></div>` : ''}
      </div>
      ${(vars.actualStatus === 'booked' && vars.paymentStatus === 'paid') ? `<div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; padding: 12px; border-radius: 8px; margin: 15px 0; font-size: 13px; color: #166534; font-weight: 500;">
        Note: This booking is paid and automatically confirmed. No administrative action/approval is required.
      </div>` : ''}
      <a href="${process.env.NEXT_PUBLIC_SITE_URL || 'https://thelifeholics.com'}/admin" class="btn">Open Admin Portal</a>
    `;
    return getBaseHtml(headerTitle, content, vars);
  },

  promo_offer: (vars: TemplateVars) => {
    const content = `
      <h2>Special Promo Offer: ${vars.actionDetails || 'Limited Time Discount'}</h2>
      <p>Hello,</p>
      <p>We are delighted to share a new discount offer with you at <strong>${vars.orgName || 'TheLifeHolics'}</strong>!</p>
      <div class="details-box" style="text-align: center; padding: 25px;">
        <p style="font-size: 13px; margin-bottom: 5px; color: #666666; text-transform: uppercase; tracking-spacing: 1px;">Use Code At Checkout:</p>
        <div style="font-size: 26px; font-weight: bold; color: #d4af37; border: 2px dashed #d4af37; display: inline-block; padding: 8px 25px; border-radius: 8px; letter-spacing: 2px; margin: 10px 0;">
          ${vars.bookingId || 'PROMO'}
        </div>
        <p style="font-size: 15px; font-weight: bold; margin-top: 15px; color: #111111;">
          Get ${vars.bookingStatus || 'Discount'} off on your next session!
        </p>
      </div>
      <p>Use it at checkout while booking your next session or enrolling in workshops.</p>
      <a href="${process.env.NEXT_PUBLIC_SITE_URL || 'https://thelifeholics.com'}/booking" class="btn">Book Session Now</a>
    `;
    return getBaseHtml(vars.actionDetails || 'Special Promo Offer', content, vars);
  },

  community_admin_alert: (vars: TemplateVars) => {
    const content = `
      <h2>New Lifeholics Community Application</h2>
      <p>Hello Admin,</p>
      <p>A new application to join the Lifeholics Exclusive Community has been submitted.</p>
      <div class="details-box">
        <div class="details-row"><span class="label">Name:</span><span class="value">${vars.memberName || 'N/A'}</span></div>
        <div class="details-row"><span class="label">Email:</span><span class="value">${vars.clientEmail || 'N/A'}</span></div>
        <div class="details-row"><span class="label">Phone:</span><span class="value">${vars.clientPhone || 'N/A'}</span></div>
        <div class="details-row" style="margin-top: 15px;"><span class="label" style="display: block; width: 100%; margin-bottom: 5px; font-weight: bold;">Application Message:</span><div class="value" style="white-space: pre-wrap; background: #f9f9f9; padding: 10px; border-radius: 4px; border-left: 3px solid #d4af37; margin-top: 5px;">${vars.actionDetails || 'N/A'}</div></div>
        <div class="details-row" style="margin-top: 15px;"><span class="label">Status:</span><span class="value" style="font-weight: bold; color: #d4af37;">Pending</span></div>
        <div class="details-row"><span class="label">Submitted At:</span><span class="value">${vars.sessionDate || 'N/A'}</span></div>
      </div>
      <a href="${process.env.NEXT_PUBLIC_SITE_URL || 'https://thelifeholics.com'}/admin" class="btn">Open Admin Portal</a>
    `;
    return getBaseHtml('New Community Application', content, vars);
  },

  community_user_confirmation: (vars: TemplateVars) => {
    const content = `
      <h2>Thank You for Your Interest in the Lifeholics Community</h2>
      <p>Hi ${vars.memberName},</p>
      <p>Thank you for your interest in joining the Lifeholics Exclusive Community.</p>
      <p>We have successfully received your application.</p>
      <p>Our team will personally review your application and get back to you after reviewing it.</p>
      <div class="details-box">
        <div class="details-row"><span class="label">Application Status:</span><span class="value" style="font-weight: bold; color: #d4af37;">Pending</span></div>
      </div>
      <p>We look forward to connecting with you.</p>
      <p style="margin-top: 20px; font-weight: bold; color: #d4af37;">— The Lifeholics Team</p>
    `;
    return getBaseHtml('Thank You for Your Interest in the Lifeholics Community', content, vars);
  },

  order_confirmation: (vars: TemplateVars) => {
    const items = vars.orderItems || [];
    const total = vars.orderTotal || 0;
    const currency = vars.orderCurrency || 'INR';
    const isGift = Boolean(vars.isGift || items.some((item: any) => item.is_gift));

    if (vars.digitalProductEmailBody) {
      const escapedWithLinks = vars.digitalProductEmailBody
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" style="color: #b8860b; text-decoration: underline; word-break: break-all;">$1</a>');

      const content = `
        ${vars.digitalCoverImage ? `
          <div style="text-align: center; margin-bottom: 24px;">
            <img src="${vars.digitalCoverImage}" alt="THE MANIFESTATION BLUEPRINT" style="max-width: 280px; width: 100%; height: auto; border-radius: 12px; border: 1px solid #e5e7eb; box-shadow: 0 4px 14px rgba(0,0,0,0.08);" />
          </div>
        ` : ''}
        <div style="white-space: pre-line; font-size: 15px; line-height: 1.7; color: #222222; margin-bottom: 28px;">${escapedWithLinks}</div>
        ${vars.digitalDownloadUrl ? `
          <div style="background-color: #faf8f5; border: 1px solid #d4af37; border-radius: 12px; padding: 20px; text-align: center; margin: 24px 0;">
            <p style="margin: 0 0 12px 0; font-weight: bold; color: #111111; font-size: 15px;">📥 Your Complete Manifestation Guide (PDF)</p>
            <a href="${vars.digitalDownloadUrl}" class="btn" style="display: inline-block; background-color: #d4af37; color: #000000; font-weight: bold; padding: 12px 28px; border-radius: 999px; text-decoration: none;">Download PDF Guide</a>
            <p style="margin: 10px 0 0 0; font-size: 12px; color: #666666;">Order ID: ${vars.orderNumber || 'N/A'} · Secure personal download link (valid for 7 days)</p>
          </div>
        ` : ''}
        ${items.some((item: any) => item.type === 'physical') ? `
          <hr style="border: 0; border-top: 1px solid #eee; margin: 24px 0;" />
          <h3 style="color: #333; margin-bottom: 10px;">💎 Physical Crystal Order &amp; Shipping Summary (${vars.orderNumber || 'N/A'})</h3>
          <p style="font-size: 14px; color: #444;">Your energised crystals are confirmed and will be shipped to your address:</p>
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px;">
            <thead>
              <tr style="border-bottom: 2px solid #eee; font-weight: bold; color: #555;">
                <th style="text-align: left; padding: 8px;">Item</th>
                <th style="text-align: center; padding: 8px;">Qty</th>
                <th style="text-align: right; padding: 8px;">Price</th>
              </tr>
            </thead>
            <tbody>
              ${items.map((item: any) => `
                <tr style="border-bottom: 1px solid #eee;">
                  <td style="padding: 8px;">${item.title || item.name || 'Product'}</td>
                  <td style="text-align: center; padding: 8px;">${item.quantity || 1}</td>
                  <td style="text-align: right; padding: 8px;">${item.price} ${currency}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          <div style="text-align: right; font-weight: bold; font-size: 15px; color: #333;">Total Paid: ${total} ${currency}</div>
          ${vars.shippingAddress ? `<p style="margin-top: 14px; font-size: 13px; color: #444;"><strong>Shipping Address:</strong><br/>${vars.shippingAddress}</p>` : ''}
        ` : ''}
      `;
      return getBaseHtml(vars.digitalProductSubject || 'Order Confirmed', content, vars);
    }

    const content = `
      <h2 style="color: #c5a880; margin-bottom: 20px;">Lifeholics Order Confirmation</h2>
      <p>Hello ${vars.memberName || 'Customer'}, thank you for your order! Your trust is received with deep gratitude 🙏</p> 
      <p>We are processing your order <strong>${vars.orderNumber || 'N/A'}</strong>. Here are the details:</p>
      ${isGift ? `
        <div style="background-color: #0a0806; border: 1px solid #d4af37; border-radius: 8px; padding: 12px 16px; margin: 15px 0; color: #d4af37; font-weight: bold; font-size: 14px;">
          🎁 Complimentary gifting bag included with order
        </div>
      ` : ''}
      <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
      <h3 style="color: #333; margin-bottom: 10px;">Order Items</h3>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
        <thead>
          <tr style="border-bottom: 2px solid #eee; font-weight: bold; color: #555;">
            <th style="text-align: left; padding: 8px;">Item</th>
            <th style="text-align: center; padding: 8px;">Qty</th>
            <th style="text-align: right; padding: 8px;">Price</th>
          </tr>
        </thead>
        <tbody>
          ${items.map((item: any) => `
            <tr style="border-bottom: 1px solid #eee;">
              <td style="padding: 8px;">${item.title || item.name || 'Product'}${item.is_gift || isGift ? ' <span style="color: #d4af37; font-weight: bold; font-size: 11px;">[Gift 🎁]</span>' : ''}</td>
              <td style="text-align: center; padding: 8px;">${item.quantity || 1}</td>
              <td style="text-align: right; padding: 8px;">${item.price} ${currency}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
      <div style="margin-top: 15px; text-align: right; font-weight: bold; font-size: 16px; color: #333;">
        Total: ${total} ${currency}
      </div>
      ${isGift ? `<p style="margin-top: 15px; font-weight: bold; color: #d4af37;">Complimentary gifting bag included with order</p>` : ''}
      ${vars.shippingAddress ? `<p style="margin-top: 20px;"><strong>Shipping Address:</strong><br/>${vars.shippingAddress}</p>` : ''}
    `;
    return getBaseHtml('Order Confirmed', content, vars);
  },

  admin_order_alert: (vars: TemplateVars) => {
    const items = vars.orderItems || [];
    const total = vars.orderTotal || 0;
    const currency = vars.orderCurrency || 'INR';
    const isGift = Boolean(vars.isGift || items.some((item: any) => item.is_gift));
    const content = `
      <h2 style="color: #c5a880; margin-bottom: 20px;">New Product Order Placed</h2>
      <p>A new order has been placed by <strong>${vars.memberName || 'Customer'}</strong>.</p>
      <p><strong>Order ID:</strong> ${vars.orderNumber || 'N/A'}</p>
      <p><strong>Email:</strong> ${vars.clientEmail || 'N/A'}</p>
      <p><strong>Phone:</strong> ${vars.clientPhone || 'N/A'}</p>
      ${isGift ? `
        <div style="background-color: #0a0806; border: 1px solid #d4af37; border-radius: 8px; padding: 12px 16px; margin: 15px 0; color: #d4af37; font-weight: bold; font-size: 14px;">
          🎁 Complimentary gifting bag included with order
        </div>
      ` : ''}
      <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
      <h3 style="color: #333; margin-bottom: 10px;">Order Items</h3>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
        <thead>
          <tr style="border-bottom: 2px solid #eee; font-weight: bold; color: #555;">
            <th style="text-align: left; padding: 8px;">Item</th>
            <th style="text-align: center; padding: 8px;">Qty</th>
            <th style="text-align: right; padding: 8px;">Price</th>
          </tr>
        </thead>
        <tbody>
          ${items.map((item: any) => `
            <tr style="border-bottom: 1px solid #eee;">
              <td style="padding: 8px;">${item.title || item.name || 'Product'}${item.is_gift || isGift ? ' <span style="color: #d4af37; font-weight: bold; font-size: 11px;">[Gift 🎁]</span>' : ''}</td>
              <td style="text-align: center; padding: 8px;">${item.quantity || 1}</td>
              <td style="text-align: right; padding: 8px;">${item.price} ${currency}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
      <div style="margin-top: 15px; text-align: right; font-weight: bold; font-size: 16px; color: #333;">
        Total: ${total} ${currency}
      </div>
      ${isGift ? `<p style="margin-top: 15px; font-weight: bold; color: #d4af37;">Complimentary gifting bag included with order</p>` : ''}
      ${vars.shippingAddress ? `<p style="margin-top: 20px;"><strong>Shipping Address:</strong><br/>${vars.shippingAddress}</p>` : ''}
    `;
    return getBaseHtml('New Order Alert', content, vars);
  },
};

export const WHATSAPP_TEMPLATES = {
  welcome: (vars: TemplateVars) => {
    return `Hello ${vars.memberName}, welcome to ${vars.orgName || DEFAULT_VARS.orgName}! Your account registration was successful. You can manage your bookings here: ${process.env.NEXT_PUBLIC_SITE_URL}/account`;
  },
  booking_confirmation: (vars: TemplateVars) => {
    return `Your session with Lifeholics is confirmed!\n\nHi ${vars.memberName},\n\nYour ${vars.actionDetails || 'session'} has been successfully booked.\n\n📅 Date: ${vars.sessionDate}\n🕒 Time: ${vars.sessionTime}\n\n🔗 Meeting Link:\n${vars.meetLink || 'Will be shared soon'}\n\nKindly Note:\n• Please join a few minutes before your scheduled time.\n• Sessions are non-refundable.\n• If you’re unable to attend, you may reschedule at least 48 hours in advance.\n• Requests within 48 hours may not be accommodated.\n\nWe look forward to supporting you on your healing journey.\n\nTeam Lifeholics`;
  },
  booking_pending_payment: (vars: TemplateVars) => {
    return `Your session booking is incomplete (Payment Pending)!\n\nHi ${vars.memberName},\n\nYour slot for ${vars.actionDetails || 'session'} has been temporarily reserved. Please complete your payment to confirm your booking.\n\n📅 Date: ${vars.sessionDate}\n🕒 Time: ${vars.sessionTime}\n\n💳 Complete Payment:\n${process.env.NEXT_PUBLIC_SITE_URL || 'https://thelifeholics.com'}/booking/payment?id=${vars.bookingId}\n\nNote: Unpaid slots are held temporarily for 15 minutes before the reservation expires.\n\nTeam Lifeholics`;
  },
  booking_payment_expired: (vars: TemplateVars) => {
    return `Your session booking hold has expired.\n\nHi ${vars.memberName},\n\nWe did not receive payment for your temporarily reserved slot within the 15-minute hold period. The booking (ID: ${vars.bookingId}) has been cancelled and the slot released.\n\n📅 Date: ${vars.sessionDate}\n🕒 Time: ${vars.sessionTime}\n\nIf you still wish to schedule this session, please make a new booking:\n${process.env.NEXT_PUBLIC_SITE_URL || 'https://thelifeholics.com'}/booking\n\nTeam Lifeholics`;
  },
  booking_cancelled: (vars: TemplateVars) => {
    return `Hello ${vars.memberName}, your booking (ID: ${vars.bookingId}) for ${vars.sessionDate} at ${vars.sessionTime} IST has been cancelled. Contact support for assistance.`;
  },
  booking_reminder: (vars: TemplateVars) => {
    const windowLabel = vars.window ? ` (${vars.window} reminder)` : '';
    const meetPart = vars.meetLink ? ` Join your session: ${vars.meetLink}` : ` Login to your dashboard: ${process.env.NEXT_PUBLIC_SITE_URL || 'https://thelifeholics.com'}/account`;
    return `Reminder${windowLabel}: Hello ${vars.memberName}, you have an upcoming healing session (ID: ${vars.bookingId}) scheduled for ${vars.sessionDate} at ${vars.sessionTime} IST.${meetPart}`;
  },
  booking_status_changed: (vars: TemplateVars) => {
    if (vars.bookingStatus === 'confirmed' || vars.bookingStatus === 'booked') {
      return `Your session with Lifeholics is confirmed!\n\nHi ${vars.memberName},\n\nYour ${vars.actionDetails || 'session'} has been successfully booked.\n\n📅 Date: ${vars.sessionDate}\n🕒 Time: ${vars.sessionTime}\n\n🔗 Meeting Link:\n${vars.meetLink || 'Will be provided before the session'}\n\nKindly Note:\n• Please join a few minutes before your scheduled time.\n• Sessions are non-refundable.\n• If you’re unable to attend, you may reschedule at least 48 hours in advance.\n• Requests within 48 hours may not be accommodated.\n\nWe look forward to supporting you on your healing journey.\n\nTeam Lifeholics`;
    }
    const oldPart = vars.oldSessionDate ? `\n\nOld Date/Time: ${vars.oldSessionDate} at ${vars.oldSessionTime} IST\nNew Date/Time: ${vars.sessionDate} at ${vars.sessionTime} IST` : '';
    return `Hello ${vars.memberName}, the status of your booking (ID: ${vars.bookingId}) for ${vars.actionDetails || 'session'} has been updated to: *${vars.bookingStatus?.toUpperCase()}*.${oldPart}\n\nDetails: ${process.env.NEXT_PUBLIC_SITE_URL}/account`;
  },
  certificate_generated: (vars: TemplateVars) => {
    return `Congratulations ${vars.memberName}! Your program completion certificate is ready. View/Download it here: ${vars.certUrl || (process.env.NEXT_PUBLIC_SITE_URL + '/account')}`;
  },
  rec_letter_generated: (vars: TemplateVars) => {
    return `Hello ${vars.memberName}, your official recommendation letter is ready. Download it here: ${vars.recLetterUrl || (process.env.NEXT_PUBLIC_SITE_URL + '/account')}`;
  },
  password_reset: (vars: TemplateVars) => {
    return `Hello ${vars.memberName}, a password reset was requested for your account. If you did not request this, please contact support immediately.`;
  },
  admin_alert: (vars: TemplateVars) => {
    if (vars.bookingStatus === 'New Booking') {
      return `📌 New Session Booking\n\nA new session has been booked.\n\nName: ${vars.memberName}\nPhone: ${vars.clientPhone || 'N/A'}\nEmail: ${vars.clientEmail || 'N/A'}\nSession: ${vars.actionDetails || 'N/A'}\nDate: ${vars.sessionDate || 'N/A'}\nTime: ${vars.sessionTime || 'N/A'}\nMeeting Link: ${vars.meetLink || 'N/A'}\n\nPlease review the booking and prepare for the session.`;
    }
    return `[Admin Alert] Action: ${vars.bookingStatus}. User: ${vars.memberName}. Details: ${vars.actionDetails || 'None'}.`;
  },
  promo_offer: (vars: TemplateVars) => {
    return `Hello! Get ${vars.bookingStatus} off on your next session at TheLifeHolics using coupon code: ${vars.bookingId}. Book here: ${process.env.NEXT_PUBLIC_SITE_URL}/booking`;
  },
  community_admin_alert: (vars: TemplateVars) => {
    return `New Lifeholics Community Application\n\nName: ${vars.memberName}\nEmail: ${vars.clientEmail || 'N/A'}\nPhone: ${vars.clientPhone || 'N/A'}\n\nReason:\n${vars.actionDetails}\n\nStatus: Pending`;
  },
  community_user_confirmation: (vars: TemplateVars) => {
    return `Hi ${vars.memberName},\n\nThank you for applying to join the Lifeholics Exclusive Community.\n\nYour application has been successfully received and is currently under review.\n\nOur team will personally review your application and get back to you soon.\n\nStatus: Pending\n\n— The Lifeholics Team`;
  },
  order_confirmation: (vars: TemplateVars) => {
    const items = vars.orderItems || [];
    const formattedItems = items.map((item: any) =>
      `- ${item.name || item.title || 'Product'} (x${item.quantity || 1})`
    ).join('\n');
    const total = vars.orderTotal || 0;
    const currency = vars.orderCurrency || 'INR';
    const address = vars.shippingAddress || 'Digital Delivery';
    return `🛍️ Order Confirmed\n\nHi ${vars.memberName || 'Customer'},\n\nYour order has been successfully placed.\n\nOrder ID: ${vars.orderNumber}\n\nItems:\n${formattedItems}\n\nTotal Amount: ${total} ${currency}\n\nPayment Status: Paid\n\nShipping Address:\n${address}\n\nThank you for shopping with Lifeholics.`;
  },
  admin_order_alert: (vars: TemplateVars) => {
    const items = vars.orderItems || [];
    const formattedItems = items.map((item: any) =>
      `- ${item.name || item.title || 'Product'} (x${item.quantity || 1})`
    ).join('\n');
    const total = vars.orderTotal || 0;
    const currency = vars.orderCurrency || 'INR';
    const address = vars.shippingAddress || 'Digital Delivery';
    return `🛍️ New Product Order\n\nA new order has been placed.\n\nOrder ID: ${vars.orderNumber}\n\nCustomer:\n${vars.memberName || 'Customer'}\n\nPhone:\n${vars.clientPhone || 'N/A'}\n\nEmail:\n${vars.clientEmail}\n\nItems:\n${formattedItems}\n\nTotal:\n${total} ${currency}\n\nPayment:\nPaid\n\nShipping Address:\n${address}`;
  },
};
