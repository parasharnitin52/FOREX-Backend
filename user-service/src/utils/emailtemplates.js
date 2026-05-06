import nodemailer from 'nodemailer';
import emailValidator from "email-validator";
import { SESClient, SendEmailCommand } from "@aws-sdk/client-ses";
import { getRedisClient } from "../redis/redisclient.js"; 
import crypto from 'crypto';
import dotenv from "dotenv";

dotenv.config({ path: "../.env.user" });


const ELASTIC_EMAIL_USER = process.env.ELASTIC_EMAIL_USER || 'noreply@ggsforex.com';
const ELASTIC_EMAIL_API_KEY = process.env.ELASTIC_EMAIL_API_KEY || 'CD5C3650765608F314BD00D0EF328FC56083';
const ELASTIC_SMTP_PORT = process.env.ELASTIC_SMTP_PORT || 2525;
const ELASTIC_SMTP_HOST = process.env.ELASTIC_SMTP_HOST || 'smtp.elasticemail.com';

const transporter = nodemailer.createTransport({
    host: ELASTIC_SMTP_HOST,
    port: ELASTIC_SMTP_PORT,             // Or 587 / 465 depending on your setup
    secure: false,          // true for port 465, false for others
    auth: {
        user: ELASTIC_EMAIL_USER, // your Elastic Email account email
        pass: ELASTIC_EMAIL_API_KEY // your SMTP/API key
    }
});



export const sendWelcomeEmail = async ( 
    email,
    fullName ) => {

    if (!emailValidator.validate(email)) {
        throw new Error("Invalid recipient email address");
    }
    const currentYear = new Date().getFullYear();

    const htmlContent = `
   <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
    <div style="background: #6A44F2; padding: 20px;">
      <img src="https://vendor-4a6k.vercel.app/_next/image?url=%2FdashboardLogo.png&w=384&q=75" alt="Hobbeeme Logo" style="height: 40px;" />
    </div>
    <div style="padding: 20px;">
      <h2>Hey ${fullName.split(' ')[0]}, welcome to Hobbeeme!</h2>
      <p><strong>We’re thrilled to have you onboard.</strong></p>
      <p>Hobbeeme is your go-to space to discover and book classes, hobbies, and unique experiences across Dubai — from pottery and painting to dance, fitness, music, and more.</p>
      <p>Here’s what you can do now:</p>
      <ul>
        <li>Explore hundreds of activities</li>
        <li>Book and manage experiences from the app</li>
        <li>Earn rewards, cashback & vouchers</li>
        <li>Host private or group events</li>
        <li>Send or redeem gift cards</li>
      </ul>
      <p>Let your hobby journey begin — we’ll be right here to guide you.</p>
      <hr />
      <div style="text-align: center;">
        <p style="font-size: 12px;">© ${currentYear} Hobbeeme. All rights reserved.</p>
        <p style="font-size: 12px;">
           This is an automated message from the Hobbeeme Booking System. Please do not reply.
        </p>
        <p style="font-size: 12px;">
           You are receiving this email because you are a registered user of Hobbeeme.
          For any assistance, please contact support via the app or visit our <a href="https://hobbeeme.com/help"> Help Center</a>.
        </p>
       </div>
    </div>
    </div>
    `;
  

// sned email by elastic email 
        const msg = {
        to: email,
        from: ELASTIC_EMAIL_USER,
        subject: 'OTP verification',
        text: `Your account verification code is ${otp}`,
        html: htmlContent,
    };

    try {
        const info = await transporter.sendMail(msg);
        console.log("Email sent:", info.messageId);
    } catch (error) {
        console.error('Error sending email:', error);
        if (error.response) {
            console.error(error.response.body);
        }
    }
// end email by elastic email


    // // const subject = ;
    // const sesClient = new SESClient({
    //     region: process.env.AWS_REGION,
    //     credentials: {
    //         accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    //         secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    //     },
    // });

    // const params = {
    //     Source: process.env.AWS_SES_SENDER_EMAIL,
    //     Destination: {
    //       ToAddresses: [email],
    //     },
    //     Message: {
    //         Subject: {
    //             Charset: 'UTF-8',
    //             Data: `Hey ${fullName.split(' ')[0]}, welcome to Hobbeeme!`,
    //         },
    //         Body: {
    //             Html: {
    //                 Charset: 'UTF-8',
    //                 Data: htmlContent,
    //             },
    //             Text: {
    //                 Charset: "UTF-8",
    //                 Data: `Hey ${fullName.split(' ')[0]}, welcome to Hobbeeme!`
    //             }
    //         },
           
    //     },
        
    // };

    // await sesClient.send(new SendEmailCommand(params));
    // console.log(`Welcome mail sent successfully on ${email}!`);
};

export const sendEmailVerificationMail = async(email, fullName) => {
    if (!emailValidator.validate(email)) {
        throw new Error("Invalid recipient email address");
    }

    // Step 1: Generate 6-digit OTP and hash it
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const hashedOtp = crypto.createHash('sha256').update(otp).digest('hex');

    //Step 2: Set Key
    const rediskey = `email:otp:${email}`;

    // Store OTP in Redis with a TTL
    const expirationTime = 1800; // OTP expires in 30 minutes (1800 seconds)

    const redisClient = await getRedisClient();

    //Step 3: Set Redis key with Otp
    await redisClient.hSet(rediskey, {
        otp: hashedOtp,
        createdAt: Date.now().toString(), // stored as string; convert as needed
        attempts: "0"
    });
     
    // Step 4: Set expiration using the key (TTL)
    await redisClient.expire(rediskey, expirationTime);  

    const currentYear = new Date().getFullYear();
    
    //Step 5: Email Verification Template
    const emailVerificationContent = `
    <!DOCTYPE html>
        <html>
            <body style="margin:0; padding:0; font-family:Arial, sans-serif; background-color:#f4f4f4;">
                <table align="center" cellpadding="0" cellspacing="0" width="600" style="background-color:#ffffff;">
                    <tr>
                        <td align="center" bgcolor="#673ab7" style="padding: 20px;">
                           <img src="https://vendor-4a6k.vercel.app/_next/image?url=%2FdashboardLogo.png&w=384&q=75" alt="Hobbeeme Logo" width="150" style="display:block;">
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 30px 40px 20px 40px;">
                            <p style="font-size:16px;">Hi <strong>${fullName.split(' ')[0]}</strong>,</p>
                            <p style="font-size:15px; color:#333;">
                                You’re just one step away from unlocking everything Hobbeeme has to offer.
                                <br><br>
                                To complete your signup and activate your account, please enter the 6-digit code:
                            </p>
                            <p style="font-size:24px; font-weight:bold; color:#673ab7;">${otp}</p>
                            <p style="font-size:14px; color:#666;">
                                This code is valid for the next <strong>30 minutes</strong>.
                                Verifying your email helps us keep your account secure and ensure you never miss booking updates, rewards, or offers.
                            </p>
                            <p style="font-size:14px; color:#999;">
                                If you didn’t sign up for Hobbeeme, feel free to ignore this message.
                            </p>
                        </td>
                    </tr>
                    <tr>
                        <td bgcolor="#eeeeee" style="padding: 20px; font-size:12px; color:#888; text-align:center;">
                            © ${currentYear} Hobbeeme. All rights reserved.<br><br>
                            This is an automated message from the Hobbeeme Booking System. Please do not reply.<br>
                            You are receiving this email because you are a registered user of Hobbeeme.
                            For any assistance, please contact support via the app or visit our <a href="https://hobbeeme.com/help" style="color:#673ab7;">Help Center</a>.
                        </td>
                    </tr>
                </table>
            </body>
        </html>
    `;



// sned email by elastic email 
        const msg = {
        to: email,
        from: ELASTIC_EMAIL_USER,
        subject: 'OTP verification',
        text: `Your account verification code is ${otp}`,
        html: htmlContent,
    };

    try {
        const info = await transporter.sendMail(msg);
        console.log("Email sent:", info.messageId);
    } catch (error) {
        console.error('Error sending email:', error);
        if (error.response) {
            console.error(error.response.body);
        }
    }
// end email by elastic email

    // // const subject = ;
    // const sesClient = new SESClient({
    //     region: process.env.AWS_REGION,
    //     credentials: {
    //         accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    //         secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    //     },
    // });

    // const params = {
    //     Source: process.env.AWS_SES_SENDER_EMAIL,
    //     Destination: {
    //       ToAddresses: [email],
    //     },
    //     Message: {
    //         Subject: {
    //             Charset: 'UTF-8',
    //             Data: `One last step — verify your email`,
    //         },
    //         Body: {
    //             Html: {
    //                 Charset: 'UTF-8',
    //                 Data: emailVerificationContent,
    //             },
    //             Text: {
    //                 Charset: "UTF-8",
    //                 Data: `One last step — verify your email`
    //             }
    //         },
           
    //     },
        
    // };

    // await sesClient.send(new SendEmailCommand(params));
    // console.log(`Email verification mail sent successfully on ${email}!`);
}
