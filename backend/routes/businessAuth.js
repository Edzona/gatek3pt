const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Business = require('../middleware/verifyToken');
const verifyToken = require('../middleware/verifyToken');
const sendEmail = require('../utils/emailService');

// POST /business/register - Create new business account
router.post('/business/register', async (req, res) => {
    try {
        const { email, password, name, businessName, businessEmail, businessPhone, businessType, address, city } = req.body;

        // Validate input
        if (!email || !password || !name || !businessName || !businessEmail || !businessPhone || !businessType) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        if (password.length < 6) {
            return res.status(400).json({ error: 'Password must be at least 6 characters' });
        }

        // Check if business email already exists
        const existingBusiness = await Business.findOne({ businessEmail });
        if (existingBusiness) {
            return res.status(400).json({ error: 'Business email already registered' });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // create user account
        const user = new User({
            email,
            password: hashedPassword,
            name,
            userType: 'business',
            isEmailVerified: false
        });

        // generate verification token
        const verificationToken = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '24h' });
        user.emailVerificationToken = verificationToken;
        user.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);

        await user.save();

        // create business account
        const business = new Business({
            businessName,
            businessEmail,
            businessPhone,
            businessType,
            address,
            city,
            owner: user._id,
            isVerified: false
        });

        const businessVerificationToken = jwt.sign({ businessId: business._id }, process.env.JWT_SECRET, { expiresIn: '24h' });
        business.verificationToken = businessVerificationToken;
        business.verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);

        await business.save();

        // Link business to user
        user.business.push(business._id);
        await user.save();

        // send verification emails
        const verifyUserLink = `${process.env.FRONTEND_URL}/verify-email/${verificationToken}`;
        const verifyBusinessLink = `${process.env.FRONTEND_URL}/verify-business/${businessVerificationToken}`;

        await sendEmail({
            to: email,
            subject: 'Verify Your Account',
            html: `Click here to verify: <a href="${verifyUserLink}">${verifyUserLink}</a>`
        });

        await sendEmail({
            to: businessEmail,
            subject: 'Verify Your Business',
            html: `Click here to verify: <a href="${verifyBusinessLink}">${verifyBusinessLink}</a>`
        });

        res.status(201).json({
            message: 'Business account created! Check your email to verify.',
            userId: user._id,
            businessId: business._id
        });
    } catch (error) {
        console.error('Business registration error:', error);
        res.status(500).json({ error: 'Registration failed' });
    }
});

// POST /business/login - login as business owner
router.post('/business/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email }).populate('businesses');
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        // check if user is a business account
        if (user.userType !== 'business' || user.businesses.length === 0) {
            return res.status(403).json({ error: 'Not a business account' });
        }

        if (!user.isEmailVerified) {
            // resend email verification (rate-limited)
            const now = new Date();
            if (!user.lastVerificationEmailSent || now - user.lastVerificationEmailSent > 2 * 60 * 1000) {
                await sendEmail({
                    to: email,
                    subject: 'Verify your account',
                    html:  `Click here to verify: <a href="${process.env.FRONTEND_URL}/verify-email/${user.emailVerificationToken}">Verify</a>`
                });
                user.lastVerificationEmailSent = now;
                await user.save();
            }
            return res.status(403).json({ error: 'Please verify your email before logging in' });
        }

        const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });

        res.json({
            token,
            user: {
                _id: user._id,
                email: user.email,
                name: user.name,
                userType: user.userType,
                businesses: user.businesses
            },
            isBusinessAccount: true
        });
    } catch (error) {
        console.error('Business login error:', error);
        res.status(500).json({ error: 'Login failed' });
    }
});

// POST /business/verify-business/:token - Verify business account
router.post('/business/verify-business/:token', async (req, res) => {
    try {
        const { token } = req.params;
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const business = await Business.findById(decoded.businessId);
        if (!business) return res.status(404).json({ error: 'Business not found' });

        business.isVerified = true;
        business.verificationToken = undefined;
        business.verificationExpires = undefined;
        await business.save();

        res.json({ message: 'Business verified successfully!' });
    } catch (error) {
        console.error('Business verification error:', error);
        res.status(400).json({ error: 'Invalid or expired verification link' });
    }
});

module.exports = router;