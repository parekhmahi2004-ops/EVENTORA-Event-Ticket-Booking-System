const nodeMailer = require('nodemailer');
const dotenv = require('dotenv');

dotenv.config();    

const transporter = nodeMailer.createTransport({
    service: 'gmail',
    auth: { 
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

const sendBookingEmail = async (userEmail, userName, eventTitle) => {
    try {
        const mailOptions = {   
            from: process.env.EMAIL_USER,
            to: userEmail,
            subject : `Booking Confirmed: ${eventTitle}`,
            html: `
            <h2>Hello ${userName},</h2>
            <p>Your booking for "<strong>${eventTitle}</strong>" has been confirmed.</p>
            <p>Thank you for choosing EVENTORA !!!!!!</p>`,

        };


        await transporter.sendMail(mailOptions);
        console.log(`Email sent to ${userEmail}: ${mailOptions.subject}`);
    } catch (error) {
        console.error('Error sending email:', error);
    }
};






const sendOtpEmail = async (userEmail, otp, type) => {

    try {
        const title = type === 'Account Verification' ? 'Verify your EVENTORA Account' : 'EVENTORA Booking Verification';
        const msg = type === 'Account Verification' 
        ? 'Please use the following OTP to verify your new Eventora  Account.' 
        : 'Please use the following OTP to verify and confirm your event booking.';




        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: userEmail,
            subject: title,
            html: `
             <div style="font-family: Arial, sans-serif; text-align: center; padding: 20px; ">
              <h2 style="color: #111;">${title}</h2>  
              <p style="font-size: 16px; color: #555;">${msg}</p>
              <div style ="margin: 20px auto; padding: 15px;font-size: 24px; font-weight: bold; color: #fff; background-color: #007BFF; width: fit-content; border-radius: 5px;">
                ${otp}
              </div>
              <p style="font-size: 14px; color: #999;">This OTP will expire in 5 minutes.</p>   
             </div>
            `
        };

        await transporter.sendMail(mailOptions);
        console.log(`OTP sent to ${userEmail}: ${type}`);
    } catch (error) {
        console.error('Error sending OTP email:', error);
    }
};



module.exports = { sendBookingEmail, sendOtpEmail};