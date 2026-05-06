import { SESClient, SendEmailCommand } from "@aws-sdk/client-ses";
import {getRedisClient}  from "../redis/redisclient.js";
import crypto from "crypto";
import { emailTemplates ,generateWelcomeEmailHTML, generateWelcomeEmailText } from "../utils/emailltemplates.js";
import nodemailer from 'nodemailer';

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

const transporter = nodemailer.createTransport({
    host: ELASTIC_SMTP_HOST,
    port: Number(ELASTIC_SMTP_PORT || 2525),             // Or 587 / 465 depending on your setup
    secure: false,          // true for port 465, false for others
    auth: {
        user: ELASTIC_EMAIL_USER, // your Elastic Email account email
        pass: ELASTIC_EMAIL_API_KEY // your SMTP/API key
    }
});



// Generate OTP + hashed OTP
function generateOtp() {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const hashedOtp = crypto.createHash("sha256").update(otp).digest("hex");
  return { otp, hashedOtp };
}

// Send email via SES
async function sendEmail(to, subject, htmlContent, textContent) {
  // const params = {
  //   Source: process.env.AWS_SES_SENDER_EMAIL,
  //   Destination: { ToAddresses: [to] },
  //   Message: {
  //     Subject: { Data: subject },
  //     Body: {
  //       Html: { Data: htmlContent },
  //       Text: { Data: textContent },
  //     },
  //   },
  // };
  // await sesClient.send(new SendEmailCommand(params));
    // sned email by elastic email 
        const msg = {
            to: to,
            from: ELASTIC_EMAIL_USER,
            subject: subject,
            text: textContent,
            html: htmlContent,
        };

        try {
          await transporter.verify();
            const info = await transporter.sendMail(msg);
            console.log("Email sent:", info.messageId);
        } catch (error) {
            console.error('Error sending email:', error);
            if (error.response) {
                console.error(error.response.body);
            }
        }
    // end email by elastic email
}


export async function sendEmailOTP(email, type, fullName = "User") {
  const templateFn = emailTemplates[type];
  if (!templateFn) throw new Error(`Invalid email template type: ${type}`);

  const { otp, hashedOtp } = generateOtp();
  const redisClient = await getRedisClient();
  const redisKey = `email:otp:${type}:${email}`;

  await redisClient.hSet(redisKey, {
    otp: hashedOtp,
    createdAt: Date.now().toString(),
    attempts: "0",
  });
  await redisClient.expire(redisKey, 1800);

  const template = templateFn(fullName, otp);

  try {
    await sendEmail(email, template.subject, template.html, template.text);
  } catch (err) {
    if (err.message.includes("Email address is not verified")) {
      console.warn("⚠️ SES Error: Email not verified", email);
      return { success: false, message: "Email address is not verified in SES" };
    }
    throw err;
  }

  return { success: true, otp: process.env.NODE_ENV === "development" ? otp : undefined };
}




// Verify OTP
export async function verifyEmailOTP(email, type, inputOtp) {
  const redisClient = await getRedisClient();
  const redisKey = `email:otp:${type}:${email}`;
  const data = await redisClient.hGetAll(redisKey);

  if (!data || !data.otp) return false;

  const hashedInput = crypto.createHash("sha256").update(inputOtp).digest("hex");
  // console.log("🔍 hashedInput:", hashedInput, "storedOtp:", data.otp);

  if (hashedInput === data.otp) {
    // Mark verified
    await redisClient.setEx(`email:verified:${type}:${email}`, 1800, "true");
    await redisClient.del(redisKey);
    return true;
  }

  return false;
}

// Check if verified
export async function isEmailVerified(email, type) {
  const redisClient = await getRedisClient();
  const verified = await redisClient.get(`email:verified:${type}:${email}`);
  return verified === "true";
}

async function sendEmaill(to, subject, htmlContent, textContent) {
  // const params = {
  //   Source: process.env.AWS_SES_SENDER_EMAIL,
  //   Destination: { ToAddresses: [to] },
  //   Message: {
  //     Subject: { Data: subject },
  //     Body: {
  //       Html: { Data: htmlContent },
  //       Text: { Data: textContent },
  //     },
  //   },
  // };
  // await sesClient.send(new SendEmailCommand(params));
    // sned email by elastic email 
        const msg = {
            to: to,
            from: ELASTIC_EMAIL_USER,
            subject: subject,
            text: textContent,
            html: htmlContent,
            headers: {
    "X-ElasticEmail-TrackClicks": "false",
    "X-ElasticEmail-TrackOpens": "false",
  },
        };

        try {
          await transporter.verify();
            const info = await transporter.sendMail(msg);
            console.log("Email sent:", info.messageId);
        } catch (error) {
            console.error('Error sending email:', error);
            if (error.response) {
                console.error(error.response.body);
            }
        }
    // end email by elastic email
}

// New function for welcome email
export async function sendWelcomeEmaill(fullName, email) {
  const registrationDate = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });

  const htmlContent = generateWelcomeEmailHTML(fullName, email, registrationDate);
  const textContent = generateWelcomeEmailText(fullName, email, registrationDate);

  await sendEmaill(
    email,
    'Welcome to GGS Forex (P) Ltd.',
    htmlContent,
    textContent,
    
  );
}