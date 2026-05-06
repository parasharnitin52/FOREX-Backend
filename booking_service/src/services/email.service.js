

import { SESClient } from "@aws-sdk/client-ses";
import nodemailer from 'nodemailer';

console.log("🔧 EMAIL SERVICE: Loading email.service.js");

const sesClient = new SESClient({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

const ELASTIC_EMAIL_USER = process.env.ELASTIC_EMAIL_USER || 'noreply@ggsforex.com';
const ELASTIC_EMAIL_API_KEY = process.env.ELASTIC_EMAIL_API_KEY || 'CD5C3650765608F314BD00D0EF328FC56083';
const ELASTIC_SMTP_PORT = process.env.ELASTIC_SMTP_PORT || 2525;
const ELASTIC_SMTP_HOST = process.env.ELASTIC_SMTP_HOST || 'smtp.elasticemail.com';

console.log("📧 EMAIL SERVICE: Configuration loaded");
console.log("📧 ELASTIC_EMAIL_USER:", ELASTIC_EMAIL_USER);
console.log("📧 ELASTIC_SMTP_HOST:", ELASTIC_SMTP_HOST);
console.log("📧 ELASTIC_SMTP_PORT:", ELASTIC_SMTP_PORT);

const transporter = nodemailer.createTransport({
    host: ELASTIC_SMTP_HOST,
    port: Number(ELASTIC_SMTP_PORT || 2525),
    secure: false,
    auth: {
        user: ELASTIC_EMAIL_USER,
        pass: ELASTIC_EMAIL_API_KEY
    },
      connectionTimeout: 20000,
  greetingTimeout: 20000,
  socketTimeout: 20000,
});

console.log("✅ EMAIL SERVICE: Nodemailer transporter created");

// 🔥 ADD THIS EXACTLY HERE (ONCE)
transporter.verify((err, success) => {
  if (err) {
    console.error("❌ SMTP VERIFY FAILED:", err.message);
  } else {
    console.log("✅ SMTP VERIFY SUCCESS");
  }
});

/**
 * Generate booking confirmation email HTML
 */
const generateBookingEmailHTML = (bookingData) => {
  console.log("🎨 EMAIL SERVICE: Starting HTML generation");
  console.log("🎨 EMAIL SERVICE: Booking data received:", JSON.stringify(bookingData, null, 2));

  try {
    const {
      bookingRef,
      bookingDate,
      userName,
      userEmail,
      userMobile,
      userAddress,
      travellerName,
      travellerPassport,
      travelCountry,
      remitterName,
      remitterPAN,
      relationship,
      dateOfTravel,
      purposeOfTravel,
      deliveryMode,
      deliveryAddress,
      deliveryPincode,
      currency,
      forexQuantity,
      bookingType,
      rate,
      product,
      transactionId,
      totalINR,
      gst,
      tcs,
      serviceCharges,
      deliveryCharges,
      grandTotal,
      paymentStatus,
    } = bookingData;

    console.log("🎨 EMAIL SERVICE: Destructured booking data successfully");
    console.log("🎨 EMAIL SERVICE: Booking Ref:", bookingRef);
    console.log("🎨 EMAIL SERVICE: User Email:", userEmail);
    console.log("🎨 EMAIL SERVICE: Grand Total:", grandTotal);

    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: Arial, sans-serif; background-color: #f4f4f4; margin: 0; padding: 20px; }
    .container { max-width: 700px; margin: 0 auto; background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; }
    .header h1 { margin: 0; font-size: 28px; }
    .status-badge { display: inline-block; background: #10b981; color: white; padding: 8px 20px; border-radius: 20px; font-weight: bold; margin-top: 10px; }
    .content { padding: 30px; }
    .section { margin-bottom: 25px; }
    .section-title { font-size: 18px; font-weight: bold; color: #333; border-bottom: 2px solid #667eea; padding-bottom: 8px; margin-bottom: 15px; }
    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; }
    .info-item { padding: 12px; background: #f8f9fa; border-radius: 6px; }
    .info-label { font-size: 12px; color: #6b7280; text-transform: uppercase; font-weight: 600; margin-bottom: 4px; }
    .info-value { font-size: 16px; color: #1f2937; font-weight: 500; }
    .highlight-box { background: #e0e7ff; padding: 20px; border-radius: 8px; border-left: 4px solid #667eea; margin: 20px 0; }
    .calculation { font-size: 15px; line-height: 1.8; color: #374151; }
    .grand-total { background: #dbeafe; padding: 20px; border-radius: 8px; text-align: center; font-size: 24px; font-weight: bold; color: #1e40af; margin-top: 20px; }
    .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #6b7280; font-size: 14px; }
    .declaration { background: #fef3c7; padding: 15px; border-radius: 6px; margin: 15px 0; }
    .declaration-item { display: flex; align-items: start; margin: 8px 0; font-size: 14px; color: #92400e; }
    .declaration-item::before { content: "✓"; margin-right: 10px; font-weight: bold; color: #16a34a; }
    @media (max-width: 600px) {
      .info-grid { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <div class="container">
    <!-- Header -->
    <div class="header">
      <h1>🎉 Booking Confirmed!</h1>
      <div class="status-badge">${paymentStatus || "Confirmed"}</div>
    </div>

    <!-- Content -->
    <div class="content">
      <!-- Personal Info -->
      <div class="section">
        <div class="section-title">Personal Info</div>
        <div class="info-grid">
          <div class="info-item">
            <div class="info-label">Name</div>
            <div class="info-value">${userName}</div>
          </div>
          <div class="info-item">
            <div class="info-label">Email</div>
            <div class="info-value">${userEmail}</div>
          </div>
          <div class="info-item">
            <div class="info-label">Mobile</div>
            <div class="info-value">${userMobile}</div>
          </div>
          <div class="info-item">
            <div class="info-label">Address</div>
            <div class="info-value">${userAddress || "N/A"}</div>
          </div>
        </div>
      </div>

      <!-- Booking Info -->
      <div class="section">
        <div class="section-title">Booking Info</div>
        <div class="info-grid">
          <div class="info-item">
            <div class="info-label">Booking ID</div>
            <div class="info-value">${bookingRef}</div>
          </div>
          <div class="info-item">
            <div class="info-label">Booking Date</div>
            <div class="info-value">${bookingDate}</div>
          </div>
          <div class="info-item">
            <div class="info-label">Currency</div>
            <div class="info-value">${currency}</div>
          </div>
          <div class="info-item">
            <div class="info-label">Forex Quantity</div>
            <div class="info-value">${forexQuantity}</div>
          </div>
          <div class="info-item">
            <div class="info-label">Booking Type</div>
            <div class="info-value">${bookingType}</div>
          </div>
          <div class="info-item">
            <div class="info-label">Rate</div>
            <div class="info-value">₹${rate}</div>
          </div>
          <div class="info-item">
            <div class="info-label">Product</div>
            <div class="info-value">${product}</div>
          </div>
          <div class="info-item">
            <div class="info-label">Transaction ID</div>
            <div class="info-value">${transactionId}</div>
          </div>
        </div>
      </div>

      <!-- Total INR Amount -->
      <div class="highlight-box">
        <div style="font-size: 14px; color: #4b5563; margin-bottom: 5px;">Total INR Amount</div>
        <div style="font-size: 20px; font-weight: bold; color: #1f2937;">
          ${forexQuantity} × ₹${rate} = <span style="color: #667eea;">₹${totalINR}</span>
        </div>
      </div>

      <!-- Travel Details -->
      <div class="section">
        <div class="section-title">Travel Details</div>
        <div class="info-grid">
          <div class="info-item">
            <div class="info-label">Date of Travel</div>
            <div class="info-value">${dateOfTravel}</div>
          </div>
          <div class="info-item">
            <div class="info-label">Purpose of Travel</div>
            <div class="info-value">${purposeOfTravel}</div>
          </div>
          <div class="info-item">
            <div class="info-label">Delivery Mode</div>
            <div class="info-value">${deliveryMode}</div>
          </div>
          <div class="info-item">
            <div class="info-label">Delivery Pincode</div>
            <div class="info-value">${deliveryPincode || "N/A"}</div>
          </div>
        </div>
        ${deliveryAddress ? `
        <div class="info-item" style="margin-top: 15px;">
          <div class="info-label">Delivery Address</div>
          <div class="info-value">${deliveryAddress}</div>
        </div>
        ` : ''}
      </div>

      <!-- Traveller Details -->
      <div class="section">
        <div class="section-title">Traveller Details</div>
        <div class="info-grid">
          <div class="info-item">
            <div class="info-label">Traveller's Name (as per PAN card)</div>
            <div class="info-value">${travellerName}</div>
          </div>
          <div class="info-item">
            <div class="info-label">Travelling Country</div>
            <div class="info-value">${travelCountry}</div>
          </div>
          <div class="info-item">
            <div class="info-label">Traveller Passport Number</div>
            <div class="info-value">${travellerPassport}</div>
          </div>
          <div class="info-item">
            <div class="info-label">Remitter Name (as per PAN card)</div>
            <div class="info-value">${remitterName}</div>
          </div>
          <div class="info-item">
            <div class="info-label">Relationship with Traveller</div>
            <div class="info-value">${relationship}</div>
          </div>
          <div class="info-item">
            <div class="info-label">Remitter PAN Number</div>
            <div class="info-value">${remitterPAN}</div>
          </div>
        </div>
      </div>

      <!-- Declaration -->
      <div class="section">
        <div class="section-title">Declaration</div>
        <div class="declaration">
          <div class="declaration-item">I Confirm that traveller is an Indian Resident</div>
          <div class="declaration-item">Declare that traveller has not purchased any forex by paying in cash for the same trip earlier from GGS Forex</div>
          <div class="declaration-item">I confirm that traveller name mentioned is same as on Passport</div>
          <div class="declaration-item">I authorize GGS Forex to verify my PAN for TCS compliance. I understand that 5% TCS applies to education travel and 20% TCS applies to leisure/holiday travel, as per applicable laws</div>
        </div>
      </div>

      <!-- Payment Breakdown -->
      <div class="section">
        <div class="section-title">Payment Breakdown</div>
        <div class="calculation">
          <div style="display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #e5e7eb;">
            <span>Forex Value</span>
            <strong>₹${totalINR}</strong>
          </div>
          <div style="display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #e5e7eb;">
            <span>GST</span>
            <strong>₹${gst}</strong>
          </div>
          <div style="display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #e5e7eb;">
            <span>TCS</span>
            <strong>₹${tcs}</strong>
          </div>
          <div style="display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #e5e7eb;">
            <span>Service Charges</span>
            <strong>₹${serviceCharges}</strong>
          </div>
          <div style="display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #e5e7eb;">
            <span>Delivery Charges</span>
            <strong>₹${deliveryCharges}</strong>
          </div>
          <div style="display: flex; justify-content: space-between; padding: 10px 0;">
            <span>Payment Status</span>
            <strong style="color: #10b981;">${paymentStatus || "Paid"}</strong>
          </div>
        </div>

        <div class="grand-total">
          Grand Total: ₹${grandTotal}
        </div>
      </div>

      <!-- Footer Note -->
      <div style="background: #f0fdf4; padding: 15px; border-radius: 6px; border-left: 4px solid #10b981; margin-top: 20px;">
        <p style="margin: 0; color: #166534; font-size: 14px;">
          <strong>✅ Thank you for booking with GGS Forex!</strong><br>
          Your booking has been confirmed. You will receive your forex as per the selected delivery mode.
        </p>
      </div>
    </div>

    <!-- Footer -->
    <div class="footer">
      <p style="margin: 5px 0;">Need help? Contact us at support@ggsforex.com</p>
      <p style="margin: 5px 0;">© ${new Date().getFullYear()} GGS Forex. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
    `;

    console.log("✅ EMAIL SERVICE: HTML generated successfully");
    console.log("✅ EMAIL SERVICE: HTML length:", htmlContent.length, "characters");
    
    return htmlContent;
  } catch (error) {
    console.error("❌ EMAIL SERVICE: Error generating HTML:", error);
    console.error("❌ EMAIL SERVICE: Error stack:", error.stack);
    throw error;
  }
};

//new Agent HTML 
const generateBookingEmailAgentHTML = (bookingData) => {
  console.log("🎨 EMAIL SERVICE: Starting HTML generation");
  console.log("🎨 EMAIL SERVICE: Booking data received:", JSON.stringify(bookingData, null, 2));

  try {
    const {
      bookingRef,
      bookingDate,
      userName,
      userEmail,
      userMobile,
      userAddress,
      travellerName,
      travellerPassport,
      travelCountry,
      remitterName,
      remitterPAN,
      relationship,
      dateOfTravel,
      purposeOfTravel,
      deliveryMode,
      deliveryAddress,
      deliveryPincode,
      currency,
      forexQuantity,
      bookingType,
      rate,
      product,
      totalINR,
      gst,
      tcs,
      serviceCharges,
      deliveryCharges,
      grandTotal,
      paymentStatus,
    } = bookingData;

    console.log("🎨 EMAIL SERVICE: Destructured booking data successfully");
    console.log("🎨 EMAIL SERVICE: Booking Ref:", bookingRef);
    console.log("🎨 EMAIL SERVICE: User Email:", userEmail);
    console.log("🎨 EMAIL SERVICE: Grand Total:", grandTotal);

    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: Arial, sans-serif; background-color: #f4f4f4; margin: 0; padding: 20px; }
    .container { max-width: 700px; margin: 0 auto; background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; }
    .header h1 { margin: 0; font-size: 28px; }
    .status-badge { display: inline-block; background: #10b981; color: white; padding: 8px 20px; border-radius: 20px; font-weight: bold; margin-top: 10px; }
    .content { padding: 30px; }
    .section { margin-bottom: 25px; }
    .section-title { font-size: 18px; font-weight: bold; color: #333; border-bottom: 2px solid #667eea; padding-bottom: 8px; margin-bottom: 15px; }
    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; }
    .info-item { padding: 12px; background: #f8f9fa; border-radius: 6px; }
    .info-label { font-size: 12px; color: #6b7280; text-transform: uppercase; font-weight: 600; margin-bottom: 4px; }
    .info-value { font-size: 16px; color: #1f2937; font-weight: 500; }
    .highlight-box { background: #e0e7ff; padding: 20px; border-radius: 8px; border-left: 4px solid #667eea; margin: 20px 0; }
    .calculation { font-size: 15px; line-height: 1.8; color: #374151; }
    .grand-total { background: #dbeafe; padding: 20px; border-radius: 8px; text-align: center; font-size: 24px; font-weight: bold; color: #1e40af; margin-top: 20px; }
    .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #6b7280; font-size: 14px; }
    .declaration { background: #fef3c7; padding: 15px; border-radius: 6px; margin: 15px 0; }
    .declaration-item { display: flex; align-items: start; margin: 8px 0; font-size: 14px; color: #92400e; }
    .declaration-item::before { content: "✓"; margin-right: 10px; font-weight: bold; color: #16a34a; }
    @media (max-width: 600px) {
      .info-grid { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🎉 Booking Confirmed!</h1>
      <div class="status-badge">${paymentStatus || "Confirmed"}</div>
    </div>

    <div class="content">
      <div class="section">
        <div class="section-title">Personal Info</div>
        <div class="info-grid">
          <div class="info-item"><div class="info-label">Name</div><div class="info-value">${userName}</div></div>
          <div class="info-item"><div class="info-label">Email</div><div class="info-value">${userEmail}</div></div>
          <div class="info-item"><div class="info-label">Mobile</div><div class="info-value">${userMobile}</div></div>
          <div class="info-item"><div class="info-label">Address</div><div class="info-value">${userAddress || "N/A"}</div></div>
        </div>
      </div>

      <div class="section">
        <div class="section-title">Booking Info</div>
        <div class="info-grid">
          <div class="info-item"><div class="info-label">Booking ID</div><div class="info-value">${bookingRef}</div></div>
          <div class="info-item"><div class="info-label">Booking Date</div><div class="info-value">${bookingDate}</div></div>
          <div class="info-item"><div class="info-label">Currency</div><div class="info-value">${currency}</div></div>
          <div class="info-item"><div class="info-label">Forex Quantity</div><div class="info-value">${forexQuantity}</div></div>
          <div class="info-item"><div class="info-label">Booking Type</div><div class="info-value">${bookingType}</div></div>
          <div class="info-item"><div class="info-label">Rate</div><div class="info-value">₹${rate}</div></div>
          <div class="info-item"><div class="info-label">Product</div><div class="info-value">${product}</div></div>
        </div>
      </div>

      <div class="highlight-box">
        ${forexQuantity} × ₹${rate} = <strong>₹${totalINR}</strong>
      </div>

      <div class="section">
        <div class="section-title">Payment Breakdown</div>
        <div class="calculation">
          <div style="display:flex;justify-content:space-between;"><span>Forex</span><strong>₹${totalINR}</strong></div>
          <div style="display:flex;justify-content:space-between;"><span>GST</span><strong>₹${gst}</strong></div>
          <div style="display:flex;justify-content:space-between;"><span>TCS</span><strong>₹${tcs}</strong></div>
          <div style="display:flex;justify-content:space-between;"><span>Service Charges</span><strong>₹${serviceCharges}</strong></div>
          <div style="display:flex;justify-content:space-between;"><span>Delivery Charges</span><strong>₹${deliveryCharges}</strong></div>
        </div>

        <div class="grand-total">
          Grand Total: ₹${grandTotal}
        </div>
      </div>
    </div>

    <div class="footer">
      <p>© ${new Date().getFullYear()} GGS Forex</p>
    </div>
  </div>
</body>
</html>
    `;

    console.log("✅ EMAIL SERVICE: HTML generated successfully");
    return htmlContent;
  } catch (error) {
    console.error("❌ EMAIL SERVICE: Error generating HTML:", error);
    throw error;
  }
};

/**
 * Send booking confirmation email to user and admin
 */
export const sendBookingConfirmationEmail = async (bookingData) => {
  console.log("📧 EMAIL SERVICE: sendBookingConfirmationEmail called");
  console.log("📧 EMAIL SERVICE: Input bookingData:", JSON.stringify(bookingData, null, 2));

  try {
    console.log("📧 EMAIL SERVICE: Generating HTML email...");
    const emailHTML = generateBookingEmailAgentHTML(bookingData);
    console.log("✅ EMAIL SERVICE: HTML generated, length:", emailHTML.length);

    // Email to user
    console.log("📧 EMAIL SERVICE: Preparing user email options...");
    const userMailOptions = {
      from: `"GGS Forex" <${ELASTIC_EMAIL_USER}>`,
      to: bookingData.userEmail,
      subject: `Booking Confirmed - ${bookingData.bookingRef}`,
      html: emailHTML,
    };
    console.log("📧 EMAIL SERVICE: User email options:", JSON.stringify(userMailOptions, null, 2));

    // Email to admin
    const adminEmail = process.env.ADMIN_EMAIL || "nitinxxpvt@gmail.com";
    console.log("📧 EMAIL SERVICE: Admin email address:", adminEmail);
    
    const adminMailOptions = {
      from: `"GGS Forex" <${ELASTIC_EMAIL_USER}>`,
      to: adminEmail,
      subject: `New Booking Received - ${bookingData.bookingRef}`,
      html: emailHTML,
    };
    console.log("📧 EMAIL SERVICE: Admin email options prepared");

    // Send both emails
    console.log(`📧 EMAIL SERVICE: Sending confirmation email to user: ${bookingData.userEmail}`);
    console.log(`📧 EMAIL SERVICE: Sending confirmation email to admin: ${adminEmail}`);

    console.log("📧 EMAIL SERVICE: Calling Promise.allSettled for both emails...");
    const [userEmailResult, adminEmailResult] = await Promise.allSettled([
      transporter.sendMail(userMailOptions),
      transporter.sendMail(adminMailOptions),
    ]);

    console.log("📧 EMAIL SERVICE: Promise.allSettled completed");
    console.log("📧 EMAIL SERVICE: User email result:", JSON.stringify(userEmailResult, null, 2));
    console.log("📧 EMAIL SERVICE: Admin email result:", JSON.stringify(adminEmailResult, null, 2));

    if (userEmailResult.status === "fulfilled") {
      console.log("✅ EMAIL SERVICE: User email sent successfully");
      console.log("✅ EMAIL SERVICE: User email response:", userEmailResult.value);
    } else {
      console.error("❌ EMAIL SERVICE: User email failed");
      console.error("❌ EMAIL SERVICE: User email error:", userEmailResult.reason?.message);
      console.error("❌ EMAIL SERVICE: User email error stack:", userEmailResult.reason?.stack);
    }

    if (adminEmailResult.status === "fulfilled") {
      console.log("✅ EMAIL SERVICE: Admin email sent successfully");
      console.log("✅ EMAIL SERVICE: Admin email response:", adminEmailResult.value);
    } else {
      console.error("❌ EMAIL SERVICE: Admin email failed");
      console.error("❌ EMAIL SERVICE: Admin email error:", adminEmailResult.reason?.message);
      console.error("❌ EMAIL SERVICE: Admin email error stack:", adminEmailResult.reason?.stack);
    }

    const result = {
      userEmailSent: userEmailResult.status === "fulfilled",
      adminEmailSent: adminEmailResult.status === "fulfilled",
    };

    console.log("📧 EMAIL SERVICE: Final result:", JSON.stringify(result, null, 2));
    return result;
  } catch (error) {
    console.error("❌ EMAIL SERVICE: Error in sendBookingConfirmationEmail:", error);
    console.error("❌ EMAIL SERVICE: Error message:", error.message);
    console.error("❌ EMAIL SERVICE: Error stack:", error.stack);
    throw error;
  }
};


// ─────────────────────────────────────────────────────────────────────────────
// HTML TEMPLATE
// Sections always present: Delivery Details, TCS row
// ─────────────────────────────────────────────────────────────────────────────

 
const generateSellBookingEmailHTML = (d) => {
  const fmt = (val) => (val && val !== "N/A" ? val : "N/A");

  const inr = (val) => {
    const n = parseFloat((val || "0").toString().replace(/[₹,]/g, ""));
    return "₹" + (isNaN(n) ? "0.00" : n.toLocaleString("en-IN", { minimumFractionDigits: 2 }));
  };

  const customerName = d.customerName || d.userName || "N/A";
  const customerEmail = d.customerEmail || d.userEmail || "N/A";
  const customerPhone = d.customerPhoneNumber || d.userMobile || "N/A";

  const delivery = d.deliverySaleDetails || {};

  const fullAddress = [
    delivery?.streetAddress,
    delivery?.city,
    delivery?.state,
    delivery?.pincode
  ]
    .filter(Boolean)
    .join(", ");

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8"/>
<title>Booking Confirmed</title>

<style>
body{
  font-family:Arial, sans-serif;
  background:#f3f4f6;
  padding:20px;
  margin:0;
}

.wrap{
  max-width:700px;
  margin:auto;
  background:#ffffff;
  border-radius:8px;
  overflow:hidden;
  box-shadow:0 2px 10px rgba(0,0,0,0.08);
}

.header{
  background:linear-gradient(135deg,#5b6ee1,#7c3aed);
  padding:26px;
  text-align:center;
  color:#fff;
}

.header h1{
  margin:0;
  font-size:22px;
  font-weight:600;
}

.badge{
  background:#22c55e;
  padding:6px 16px;
  border-radius:20px;
  font-size:12px;
  margin-top:10px;
  display:inline-block;
  font-weight:600;
}

.section{
  padding:24px;
}

.title{
  font-size:15px;
  font-weight:600;
  color:#374151;
  margin-bottom:12px;
  border-bottom:2px solid #6366f1;
  padding-bottom:6px;
}

.grid{
  display:grid;
  grid-template-columns:1fr 1fr;
  gap:12px;
}

.grid > div{
  background:#f9fafb;
  padding:12px;
  border-radius:6px;
  border:1px solid #e5e7eb;
}

.full{
  grid-column:1/-1;
}

.label{
  font-size:11px;
  color:#6b7280;
  margin-bottom:4px;
}

.value{
  font-size:14px;
  font-weight:500;
  color:#111827;
}

.box{
  background:#eef2ff;
  padding:14px;
  border-radius:6px;
  margin-top:15px;
  border-left:4px solid #6366f1;
  font-size:14px;
}

.pay-table{
  width:100%;
  border-collapse:collapse;
}

.pay-table td{
  padding:10px 0;
  border-bottom:1px solid #e5e7eb;
  font-size:14px;
}

.pay-table td:last-child{
  text-align:right;
  font-weight:600;
}

.total{
  background:#e0e7ff;
  color:#1e3a8a;
  padding:14px;
  border-radius:6px;
  margin-top:12px;
  display:flex;
  justify-content:space-between;
  font-weight:700;
  font-size:16px;
}

.decl{
  background:#fffbeb;
  padding:12px;
  border-radius:6px;
  margin-top:15px;
  font-size:13px;
  color:#92400e;
  border:1px solid #fde68a;
}

.footer{
  background:#f9fafb;
  color:#6b7280;
  padding:18px;
  text-align:center;
  font-size:12px;
  border-top:1px solid #e5e7eb;
}

@media (max-width:600px){
  .grid{
    grid-template-columns:1fr;
  }
}
</style>
</head>

<body>
<div class="wrap">

<div class="header">
  <h1>🎉 Booking Confirmed</h1>
</div>

<div class="section">

<div class="title">Booking Details</div>
<div class="grid">
  <div><div class="label">Booking ID</div><div class="value">${fmt(d.bookingRef)}</div></div>
  <div><div class="label">Order Type</div><div class="value">${fmt(d.bookingType)}</div></div>
  <div><div class="label">Currency</div><div class="value">${fmt(d.currency)}</div></div>
  <div><div class="label">Product</div><div class="value">${fmt(d.product)}</div></div>
  <div><div class="label">Forex Quantity</div><div class="value">${fmt(d.forexQuantity)}</div></div>
  <div><div class="label">Rate</div><div class="value">₹${fmt(d.rate)}</div></div>
  <div><div class="label">Booking Date</div><div class="value">${fmt(d.bookingDate)}</div></div>
</div>

<div class="box">
  <b>Total:</b> ${fmt(d.currency)} ${fmt(d.forexQuantity)} × ₹${fmt(d.rate)} = ${inr(d.totalINR)}
</div>

<div class="title">Customer Details</div>
<div class="grid">
  <div><div class="label">Name</div><div class="value">${fmt(customerName)}</div></div>
  <div><div class="label">Email</div><div class="value">${fmt(customerEmail)}</div></div>
  <div><div class="label">Phone</div><div class="value">${fmt(customerPhone)}</div></div>

  ${
    fullAddress
      ? `<div class="full"><div class="label">Delivery Address</div><div class="value">${fullAddress}</div></div>`
      : ""
  }
</div>

<div class="title">Declaration</div>
<div class="decl">
  ✔ Are you an Indian citizen or residing in India for 182 days or more?
</div>

<div class="title">Payment Details</div>
<table class="pay-table">
  <tr><td>Forex Value</td><td>${inr(d.totalINR)}</td></tr>
  <tr><td>GST</td><td>${inr(d.gst)}</td></tr>
  <tr><td>TCS</td><td>${inr(d.tcs)}</td></tr>
  <tr><td>Service Charges</td><td>${inr(d.serviceCharges)}</td></tr>
  <tr><td>Delivery Charges</td><td>${inr(d.deliveryCharges)}</td></tr>
</table>

<div class="total">
  <span>Grand Total</span>
  <span>${inr(d.grandTotal)}</span>
</div>

</div>

<div class="footer">
  © ${new Date().getFullYear()} GGS Forex • support@ggsforex.com
</div>

</div>
</body>
</html>`;
};
// ─────────────────────────────────────────────────────────────────────────────
// SEND — user + admin via Promise.allSettled
// ─────────────────────────────────────────────────────────────────────────────
export const sendSellBookingConfirmationEmail = async (bookingData) => {
  console.log("📧 SELL EMAIL SERVICE: sendSellBookingConfirmationEmail called for:", bookingData.bookingRef);
 
  try {
    const emailHTML = generateSellBookingEmailHTML(bookingData);
    console.log("✅ SELL EMAIL SERVICE: HTML generated, length:", emailHTML.length);
 
    const FROM = `"GGS Forex" <${ELASTIC_EMAIL_USER}>`;
    const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "nitinxxpvt@gmail.com";
 
    const userMailOptions = {
      from: FROM,
      to: bookingData.userEmail,
      subject: `Booking Confirmed – ${bookingData.bookingRef} | GGS Forex`,
      html: emailHTML,
    };
 
    const adminMailOptions = {
      from: FROM,
      to: ADMIN_EMAIL,
      subject: `[ADMIN] New SELL Booking – ${bookingData.bookingRef}`,
      html: emailHTML,
    };
 
    console.log(`📧 SELL EMAIL SERVICE: Sending to user: ${bookingData.userEmail}`);
    console.log(`📧 SELL EMAIL SERVICE: Sending to admin: ${ADMIN_EMAIL}`);
 
    const [userResult, adminResult] = await Promise.allSettled([
      transporter.sendMail(userMailOptions),
      transporter.sendMail(adminMailOptions),
    ]);
 
    if (userResult.status === "fulfilled") {
      console.log("✅ SELL EMAIL SERVICE: User email sent — messageId:", userResult.value.messageId);
    } else {
      console.error("❌ SELL EMAIL SERVICE: User email failed:", userResult.reason?.message);
    }
 
    if (adminResult.status === "fulfilled") {
      console.log("✅ SELL EMAIL SERVICE: Admin email sent — messageId:", adminResult.value.messageId);
    } else {
      console.error("❌ SELL EMAIL SERVICE: Admin email failed:", adminResult.reason?.message);
    }
 
    return {
      userEmailSent:  userResult.status  === "fulfilled",
      adminEmailSent: adminResult.status === "fulfilled",
      userMessageId:  userResult.value?.messageId  || null,
      adminMessageId: adminResult.value?.messageId || null,
    };
  } catch (error) {
    console.error("❌ SELL EMAIL SERVICE: Threw unexpectedly:", error.message);
    throw error;
  }
};

export default { sendBookingConfirmationEmail ,sendSellBookingConfirmationEmail};