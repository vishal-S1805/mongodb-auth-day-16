const express = require('express');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const app = express();
const port = 3000;
const JWT_SECRET = 'day16_super_secure_secret_token_key';

app.use(express.json());

mongoose.connect('mongodb://127.0.0.1:27017/day16_db')
    .then(() => console.log('🔌 Connected securely to MongoDB database system.'))
    .catch(err => console.error('❌ Database connection error layout:', err));

const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true }, // Level-1 system protection for unique emails
    password: { type: String, required: true },
    role: { type: String, enum: ['user', 'admin'], default: 'user' }
});
const User = mongoose.model('User', userSchema);

const tokenBlacklist = [];


const authenticateToken = (req, res, next) => {
    try {
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1];

        if (!token) {
            return res.status(401).json({ status: "error", message: "Access denied. Token missing." });
        }

        if (tokenBlacklist.includes(token)) {
            return res.status(401).json({ status: "error", message: "Token is invalid. You have logged out." });
        }

        jwt.verify(token, JWT_SECRET, (err, user) => {
            if (err) {
                return res.status(403).json({ status: "error", message: "Token invalid or expired." });
            }
            req.user = user;
            next();
        });
    } catch (error) {
        res.status(500).json({ status: "error", message: "Internal validation failure." });
    }
};

const authorizeRole = (requiredRole) => {
    return (req, res, next) => {
        if (!req.user || req.user.role !== requiredRole) {
            return res.status(403).json({ status: "error", message: `Access denied. Only ${requiredRole} accounts allowed.` });
        }
        next();
    };
};


app.post('/signup', async (req, res) => {
    try {
        const { name, email, password, role } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ status: "error", message: "Missing required profile fields." });
        }

        const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
        if (existingUser) {
            return res.status(400).json({ status: "error", message: "Email already registered. Try logging in." });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = new User({
            name,
            email: email.toLowerCase().trim(),
            password: hashedPassword,
            role: role || 'user'
        });

        await newUser.save();
        res.status(201).json({ status: "success", message: "Account created successfully." });

    } catch (err) {
        res.status(500).json({ status: "error", message: err.message });
    }
});

app.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email: email.toLowerCase().trim() });
        
        if (!user) {
            return res.status(400).json({ status: "error", message: "Invalid credentials." });
        }

        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.status(400).json({ status: "error", message: "Invalid credentials." });
        }

        const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: '1h' });
        res.json({ status: "success", message: "Login successful!", token });

    } catch (err) {
        res.status(500).json({ status: "error", message: err.message });
    }
});

app.get('/admin', authenticateToken, authorizeRole('admin'), (req, res) => {
    res.json({ status: "success", message: "Welcome to the secure Admin Dashboard control panel!" });
});

app.post('/logout', authenticateToken, (req, res) => {
    try {
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1];

        if (token && !tokenBlacklist.includes(token)) {
            tokenBlacklist.push(token);
        }

        res.json({ status: "success", message: "Logged out successfully. Token invalidated system-wide." });
    } catch (err) {
        res.status(500).json({ status: "error", message: err.message });
    }
});

app.listen(port, () => {
    console.log(`====================================================`);
    console.log(`🚀 Day 16 Secure Server Live at http://localhost:${port}`);
    console.log(`====================================================`);
});