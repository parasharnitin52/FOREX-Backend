export const emailTemplates = {
  verifyEmail: (fullName, otp) => {
    const firstName = fullName.split(" ")[0];
    return {
      subject: "Verify your GGS-FOREX email",
      html: `
        <div style="font-family: Arial, sans-serif; max-width:600px; margin:auto; background:#fff; border-radius:8px; overflow:hidden;">
          <div style="background:#6A44F2; padding:20px; text-align:center; color:#fff;">
            <h2>Email Verification</h2>
          </div>
          <div style="padding:20px; color:#333;">
            <p>Hi <b>${firstName}</b>,</p>
            <p>You’re one step away from unlocking everything <b>GGS-FOREX</b> has to offer.</p>
            <p style="font-size:20px; font-weight:bold; color:#6A44F2; text-align:center;">${otp}</p>
            <p>This code will expire in <b>30 minutes</b>.</p>
          </div>
          <div style="background:#f9f9f9; padding:15px; text-align:center; font-size:12px; color:#888;">
            © ${new Date().getFullYear()} GGS-FOREX. All rights reserved.
          </div>
        </div>
      `,
      text: `Your GGS-FOREX verification code is ${otp}`,
    };
  },

  forgotPassword: (fullName, otp) => {
    const firstName = fullName.split(" ")[0];
    return {
      subject: "Reset your GGS-FOREX password",
      html: `
        <div style="font-family: Arial, sans-serif; max-width:600px; margin:auto; background:#fff; border-radius:8px; overflow:hidden;">
          <div style="background:#ff5252; padding:20px; text-align:center; color:#fff;">
            <h2>Password Reset</h2>
          </div>
          <div style="padding:20px; color:#333;">
            <p>Hi <b>${firstName}</b>,</p>
            <p>You requested a password reset. Use this code:</p>
            <p style="font-size:20px; font-weight:bold; color:#ff5252; text-align:center;">${otp}</p>
            <p>This code will expire in <b>30 minutes</b>. If you didn’t request this, ignore this email.</p>
          </div>
          <div style="background:#f9f9f9; padding:15px; text-align:center; font-size:12px; color:#888;">
            © ${new Date().getFullYear()} GGS-FOREX. All rights reserved.
          </div>
        </div>
      `,
      text: `Your GGS-FOREX password reset code is ${otp}`,
    };
  },

  updateEmail: (fullName, otp) => {
    const firstName = fullName.split(" ")[0];
    return {
      subject: "Confirm your new email for GGS-FOREX",
      html: `
        <div style="font-family: Arial, sans-serif; max-width:600px; margin:auto; background:#fff; border-radius:8px; overflow:hidden;">
          <div style="background:#2196f3; padding:20px; text-align:center; color:#fff;">
            <h2>Email Update</h2>
          </div>
          <div style="padding:20px; color:#333;">
            <p>Hi <b>${firstName}</b>,</p>
            <p>We received a request to update your email. Use this code to confirm:</p>
            <p style="font-size:20px; font-weight:bold; color:#2196f3; text-align:center;">${otp}</p>
            <p>This code will expire in <b>30 minutes</b>. If you didn’t request this, ignore this email.</p>
          </div>
          <div style="background:#f9f9f9; padding:15px; text-align:center; font-size:12px; color:#888;">
            © ${new Date().getFullYear()} GGS-FOREX. All rights reserved.
          </div>
        </div>
      `,
      text: `Your GGS-FOREX email update code is ${otp}`,
    };
  },

  login: (fullName, otp) => {
    const firstName = fullName.split(" ")[0];
    return {
      subject: "Your GGS-FOREX Login OTP",
      html: `
        <div style="font-family: Arial, sans-serif; max-width:600px; margin:auto; background:#fff; border-radius:8px; overflow:hidden;">
          <div style="background:#4caf50; padding:20px; text-align:center; color:#fff;">
            <h2>Login Verification</h2>
          </div>
          <div style="padding:20px; color:#333;">
            <p>Hi <b>${firstName}</b>,</p>
            <p>Use the following OTP to log in to your <b>GGS-FOREX</b> account:</p>
            <p style="
              font-size:24px;
              font-weight:bold;
              color:#FFD700;
              text-align:center;
              background-color:#000;
              padding:10px 0;
              border-radius:5px;
              display:inline-block;
            ">
              ${otp}
            </p>
            <p>This code will expire in <b>30 minutes</b>.</p>
          </div>
          <div style="background:#f9f9f9; padding:15px; text-align:center; font-size:12px; color:#888;">
            © ${new Date().getFullYear()} GGS-FOREX. All rights reserved.
          </div>
        </div>
      `,
      text: `Your GGS-FOREX login OTP is ${otp}`,
    };
  },
};


export const generateWelcomeEmailHTML = (fullName, email, registrationDate) => {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      background-color: #f5f5f5;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
    }
    .email-wrapper {
      width: 100%;
      background-color: #f5f5f5;
      padding: 20px 0;
    }
    .email-container {
      max-width: 600px;
      margin: 0 auto;
      background-color: #ffffff;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    }
    .header {
      text-align: center;
      padding: 40px 20px 20px;
      background-color: #ffffff;
    }
    .logo {
      max-width: 200px;
      height: auto;
      margin-bottom: 10px;
      display: block;
      margin-left: auto;
      margin-right: auto;
    }
    .company-name {
      margin: 10px 0;
      color: #333;
      font-size: 20px;
      font-weight: 600;
    }
    .tagline {
      color: #666;
      font-size: 14px;
      margin: 10px 0;
    }
    .content {
      padding: 20px 30px;
    }
    .greeting {
      font-size: 22px;
      color: #333;
      margin-bottom: 10px;
      font-weight: 600;
      line-height: 1.4;
    }
    .emoji {
      font-size: 24px;
      display: inline-block;
    }
    .message {
      color: #666;
      line-height: 1.6;
      margin: 20px 0;
      font-size: 15px;
    }
    .account-details {
      background-color: #f8f9fa;
      border-radius: 8px;
      padding: 20px;
      margin: 30px 0;
    }
    .detail-title {
      font-weight: 600;
      color: #333;
      margin-bottom: 15px;
      font-size: 16px;
    }
    .detail-row {
      display: table;
      width: 100%;
      padding: 10px 0;
      border-bottom: 1px solid #e9ecef;
    }
    .detail-row:last-child {
      border-bottom: none;
    }
    .detail-label {
      display: table-cell;
      color: #666;
      font-size: 14px;
      padding-right: 15px;
      vertical-align: top;
      width: 50%;
    }
    .detail-value {
      display: table-cell;
      color: #333;
      font-weight: 500;
      font-size: 14px;
      text-align: right;
      word-break: break-word;
    }
    .status-active {
      color: #28a745;
      font-weight: 600;
    }
    .verify-button {
      display: block;
      width: 100%;
      padding: 16px;
      background-color: #2563eb;
      color: #ffffff !important;
      text-align: center;
      text-decoration: none;
      border-radius: 6px;
      font-weight: 600;
      font-size: 16px;
      margin: 25px 0;
      border: none;
    }
    .verify-button:hover {
      background-color: #1d4ed8;
    }
    .features {
      margin: 30px 0;
    }
    .features-title {
      font-weight: 600;
      color: #333;
      margin-bottom: 15px;
      font-size: 16px;
    }
    .feature-item {
      display: table;
      width: 100%;
      margin: 12px 0;
      color: #666;
    }
    .feature-icon {
      display: table-cell;
      padding-right: 12px;
      font-size: 18px;
      width: 30px;
    }
    .feature-text {
      display: table-cell;
      vertical-align: middle;
      font-size: 14px;
    }
    .support-section {
      background-color: #f8f9fa;
      border-radius: 8px;
      padding: 20px;
      margin: 30px 0;
    }
    .support-title {
      font-weight: 600;
      color: #333;
      margin-bottom: 15px;
      font-size: 16px;
    }
    .support-item {
      display: table;
      width: 100%;
      margin: 10px 0;
    }
    .support-icon {
      display: table-cell;
      padding-right: 10px;
      font-size: 16px;
      width: 25px;
    }
    .support-text {
      display: table-cell;
      vertical-align: middle;
      font-size: 14px;
      color: #2563eb;
      font-weight: 500;
    }
    .support-note {
      font-size: 12px;
      color: #666;
      margin-top: 15px;
    }
    .footer {
      padding: 25px 30px;
      text-align: center;
      color: #999;
      font-size: 12px;
      border-top: 1px solid #e9ecef;
      background-color: #fafafa;
    }
    .footer-copyright {
      margin-bottom: 10px;
    }
    .footer-links {
      margin: 10px 0;
    }
    .footer-link {
      color: #2563eb;
      text-decoration: none;
      margin: 0 10px;
      font-size: 12px;
    }
    .footer-link:hover {
      text-decoration: underline;
    }
    .disclaimer {
      font-size: 12px;
      color: #999;
      margin-top: 30px;
      line-height: 1.5;
    }

    /* Mobile Responsive */
    @media only screen and (max-width: 600px) {
      .email-wrapper {
        padding: 10px;
      }
      .email-container {
        border-radius: 0;
      }
      .content {
        padding: 20px 20px;
      }
      .greeting {
        font-size: 20px;
      }
      .detail-label,
      .detail-value {
        display: block;
        width: 100%;
        text-align: left;
        padding: 5px 0;
      }
      .detail-value {
        font-weight: 600;
        margin-bottom: 10px;
      }
      .footer {
        padding: 20px 15px;
      }
    }
  </style>
</head>
<body>
  <div class="email-wrapper">
    <div class="email-container">
      <!-- Header -->
      <div class="header">
        <img src="https://www.ggsforex.com/images/logo.svg" alt="GGS Forex Logo" class="logo" onerror="this.style.display='none';">
        <h3 class="company-name">GGS Forex (P) Ltd.</h3>
        <p class="tagline">One stop for all your forex needs</p>
      </div>

      <!-- Content -->
      <div class="content">
        <h2 class="greeting">Welcome to GGS Forex (P) Ltd., ${fullName} <span class="emoji">👋</span></h2>
        
        <p class="message">
          Your account has been successfully created.<br>
          You can now manage bookings, access invoices, and get support — all in one place.
        </p>

        <!-- Account Details Box -->
        <div class="account-details">
          <div class="detail-title">Account Details</div>
          
          <div class="detail-row">
            <span class="detail-label">Registered Email:</span>
            <span class="detail-value">${email}</span>
          </div>
          
          <div class="detail-row">
            <span class="detail-label">Account Status:</span>
            <span class="detail-value status-active">Active</span>
          </div>
          
          <div class="detail-row">
            <span class="detail-label">Registration Date:</span>
            <span class="detail-value">${registrationDate}</span>
          </div>
        </div>

        <a href="https://www.ggsforex.com/" class="verify-button">
          Log In to Your Account
        </a>

        <!-- Features Section -->
        <div class="features">
          <div class="features-title">What you can do with your account:</div>
          
          <div class="feature-item">
            <span class="feature-icon">📖</span>
            <span class="feature-text">View & manage bookings</span>
          </div>
          
          <div class="feature-item">
            <span class="feature-icon">📄</span>
            <span class="feature-text">Download invoices</span>
          </div>
          
          <div class="feature-item">
            <span class="feature-icon">✏️</span>
            <span class="feature-text">Modify or cancel bookings</span>
          </div>
          
          <div class="feature-item">
            <span class="feature-icon">🎧</span>
            <span class="feature-text">Access 24×7 support</span>
          </div>
        </div>

        <!-- Support Section -->
        <div class="support-section">
          <div class="support-title">Need help? We've got you covered.</div>
          
          <div>
            <div class="support-item">
              <span class="support-icon">📞</span>
              <span class="support-text">9896038666</span>
            </div>
            
            <div class="support-item">
              <span class="support-icon">✉️</span>
              <span class="support-text">support@ggsforex.com</span>
            </div>
          </div>
          
          <p class="support-note">Support available 24×7</p>
        </div>

        <p class="disclaimer">
          If you didn't create this account, please ignore this email or contact our support team immediately.
        </p>
      </div>

      <!-- Footer -->
      <div class="footer">
        <p class="footer-copyright">© ${new Date().getFullYear()} GGS Forex (P) Ltd. All rights reserved.</p>
        <div class="footer-links">
          <a href="https://www.ggsforex.com/privacy-policy" class="footer-link">Privacy Policy</a>
          <a href="https://www.ggsforex.com/terms-and-conditions" class="footer-link">Terms & Conditions</a>
        </div>
      </div>
    </div>
  </div>
</body>
</html>
  `;
};

export const generateWelcomeEmailText = (fullName, email, registrationDate) => {
  return `
Welcome to GGS Forex (P) Ltd., ${fullName}!

Your account has been successfully created.

Account Details:
- Registered Email: ${email}
- Account Status: Active
- Registration Date: ${registrationDate}

You can now log in to your account at: https://www.ggsforex.com/

What you can do with your account:
- View & manage bookings
- Download invoices
- Modify or cancel bookings
- Access 24×7 support

Need help? We've got you covered.
Phone: 9896038666
Email: support@ggsforex.com
Support available 24×7

If you didn't create this account, please ignore this email or contact our support team immediately.

© ${new Date().getFullYear()} GGS Forex (P) Ltd. All rights reserved.
Privacy Policy: https://www.ggsforex.com/privacy-policy
Terms & Conditions: https://www.ggsforex.com/terms-and-conditions
  `;
};