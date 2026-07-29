import nodemailer from 'nodemailer';

// Create transporter
const createTransporter = () => {
  // For development, you can use Gmail with app password
  // For production, use services like SendGrid, AWS SES, etc.
  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false, // true for 465, false for other ports
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS, // Use app password for Gmail
    },
    tls: {
      rejectUnauthorized: false
    }
  });
};

const getFrontendBaseUrl = () => {
  const fallback = 'http://localhost:3000';
  const base = process.env.FRONTEND_URL || fallback;
  return base.replace(/\/+$/, '');
};

// Send verification email
export const sendVerificationEmail = async (email, token, name) => {
  try {
    const transporter = createTransporter();
    const frontendBase = getFrontendBaseUrl();
    const verificationUrl = `${frontendBase}/verify-email/${encodeURIComponent(
      token
    )}`;
    
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'Verify Your Email - Finds App',
      html: `
        <div style="max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif;">
          <h2 style="color: #333;">Welcome to Finds, ${name}!</h2>
          <p>Thank you for registering with Finds. Please verify your email address to complete your registration.</p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${verificationUrl}" 
               style="background-color: #007bff; color: white; padding: 12px 30px; 
                      text-decoration: none; border-radius: 5px; display: inline-block;">
              Verify Email Address
            </a>
          </div>
          
          <p>If the button doesn't work, copy and paste this link into your browser:</p>
          <p style="word-break: break-all; color: #666;">${verificationUrl}</p>
          
          <p style="color: #666; font-size: 14px;">
            This verification link will expire in 24 hours.
          </p>
          
          <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
          <p style="color: #999; font-size: 12px;">
            If you didn't create an account with Finds, please ignore this email.
          </p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);
    console.log(`Verification email sent to ${email}`);
    return true;
  } catch (error) {
    console.error('Error sending verification email:', error);
    return false;
  }
};

// Send verification email for login attempts
export const sendLoginVerificationEmail = async (email, token, name) => {
  try {
    const transporter = createTransporter();
    const frontendBase = getFrontendBaseUrl();
    const verificationUrl = `${frontendBase}/verify-email/${encodeURIComponent(
      token
    )}`;
    
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'Email Verification Required - Finds App',
      html: `
        <div style="max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif;">
          <h2 style="color: #333;">Email Verification Required</h2>
          <p>Hi ${name},</p>
          <p>You attempted to log in to your Finds account, but your email address hasn't been verified yet.</p>
          <p>Please verify your email address to access your account:</p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${verificationUrl}" 
               style="background-color: #007bff; color: white; padding: 12px 30px; 
                      text-decoration: none; border-radius: 5px; display: inline-block;">
              Verify Email Address
            </a>
          </div>
          
          <p>If the button doesn't work, copy and paste this link into your browser:</p>
          <p style="word-break: break-all; color: #666;">${verificationUrl}</p>
          
          <p style="color: #666; font-size: 14px;">
            This verification link will expire in 24 hours.
          </p>
          
          <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
          <p style="color: #999; font-size: 12px;">
            If you didn't try to log in to Finds, please ignore this email.
          </p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);
    console.log(`Login verification email sent to ${email}`);
    return true;
  } catch (error) {
    console.error('Error sending login verification email:', error);
    return false;
  }
};

// Send business verification email
export const sendBusinessVerificationEmail = async (email, token, businessName) => {
  try {
    const transporter = createTransporter();
    const frontendBase = getFrontendBaseUrl();
    const verificationUrl = `${frontendBase}/verify-business/${encodeURIComponent(
      token
    )}`;

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'Verify Your Business - Finds App',
      html: `
        <div style="max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif;">
          <h2 style="color: #333;">Verify ${businessName}</h2>
          <p>Thanks for registering your business with Finds. Please verify your business email address to activate your business account.</p>

          <div style="text-align: center; margin: 30px 0;">
            <a href="${verificationUrl}"
               style="background-color: #007bff; color: white; padding: 12px 30px;
                      text-decoration: none; border-radius: 5px; display: inline-block;">
              Verify Business
            </a>
          </div>

          <p>If the button doesn't work, copy and paste this link into your browser:</p>
          <p style="word-break: break-all; color: #666;">${verificationUrl}</p>

          <p style="color: #666; font-size: 14px;">
            This verification link will expire in 24 hours.
          </p>

          <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
          <p style="color: #999; font-size: 12px;">
            If you didn't register a business with Finds, please ignore this email.
          </p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);
    console.log(`Business verification email sent to ${email}`);
    return true;
  } catch (error) {
    console.error('Error sending business verification email:', error);
    return false;
  }
};

// Send welcome email after verification
export const sendWelcomeEmail = async (email, name) => {
  try {
    const transporter = createTransporter();
    
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'Welcome to Finds! 🎉',
      html: `
        <div style="max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif;">
          <h2 style="color: #333;">Welcome to Finds, ${name}! 🎉</h2>
          <p>Your email has been successfully verified. You can now enjoy all the features of Finds!</p>
          
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="color: #333; margin-top: 0;">Get Started:</h3>
            <ul style="color: #666;">
              <li>Complete your profile</li>
              <li>Find amazing places</li>
              <li>Connect with friends</li>
              <li>Share your discoveries</li>
            </ul>
          </div>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${process.env.FRONTEND_URL}" 
               style="background-color: #28a745; color: white; padding: 12px 30px; 
                      text-decoration: none; border-radius: 5px; display: inline-block;">
              Start Exploring
            </a>
          </div>
          
          <p style="color: #666;">Happy finding!</p>
          <p style="color: #666;">The Finds Team</p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);
    console.log(`Welcome email sent to ${email}`);
    return true;
  } catch (error) {
    console.error('Error sending welcome email:', error);
    return false;
  }
};

export const sendPasswordResetEmail = async (email, token, name) => {
  try {
    const transporter = createTransporter();
    const frontendBase = getFrontendBaseUrl();
    const resetUrl = `${frontendBase}/reset-password?token=${encodeURIComponent(token)}`;

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'Password Reset - Finds App',
      html: `
        <div style="max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif;">
          <h2 style="color: #333;">Password Reset Request</h2>
          <p>Hi ${name || 'User'},</p>
          <p>We received a request to reset your password. Click the button below to set a new password.</p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetUrl}" 
               style="background-color: #007bff; color: white; padding: 12px 30px; 
                      text-decoration: none; border-radius: 5px; display: inline-block;">
              Reset Password
            </a>
          </div>
          
          <p>If the button doesn't work, copy and paste this link into your browser:</p>
          <p style="word-break: break-all; color: #666;">${resetUrl}</p>
          
          <p style="color: #666; font-size: 14px;">
            This link will expire in 1 hour.
          </p>
          
          <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
          <p style="color: #999; font-size: 12px;">
            If you didn't request a password reset, please ignore this email.
          </p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);
    console.log(`Password reset email sent to ${email}`);
    return true;
  } catch (error) {
    console.error('Error sending password reset email:', error);
    return false;
  }
};
