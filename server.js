// server.js
const express = require('express');
const path = require('path');
const multer = require('multer');
const { body, validationResult } = require('express-validator');
const helmet = require('helmet');
const morgan = require('morgan');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

// Security middleware
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            scriptSrc: ["'self'"],
            imgSrc: ["'self'", "data:", "blob:"]
        }
    }
}));
app.use(morgan('dev'));

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'public/uploads/');
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

const fileFilter = (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (extname && mimetype) {
        cb(null, true);
    } else {
        cb(new Error('Only image files are allowed (jpeg, jpg, png, gif, webp)'));
    }
};

const upload = multer({ 
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
    fileFilter: fileFilter
});

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Ensure upload directory exists
const fs = require('fs');
if (!fs.existsSync('public/uploads')) {
    fs.mkdirSync('public/uploads', { recursive: true });
}

// Validation middleware for account creation
const validateAccount = [
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('google_password').notEmpty().withMessage('Google password is required'),
    body('moonton_password').notEmpty().withMessage('Moonton password is required'),
    body('secondary_password').notEmpty().withMessage('Secondary password is required'),
    body('images').custom((value, { req }) => {
        if (!req.files || req.files.length === 0) {
            throw new Error('At least one image is required');
        }
        if (req.files.length > 40) {
            throw new Error('Maximum 40 images allowed');
        }
        return true;
    })
];

// Routes
app.get('/', async (req, res) => {
    try {
        const accounts = await db.getAllAccounts();
        res.render('home', { 
            title: 'Account Marketplace',
            accounts,
            success: req.query.success
        });
    } catch (error) {
        console.error('Error fetching accounts:', error);
        res.status(500).render('error', { error: 'Failed to load accounts' });
    }
});

app.get('/add', (req, res) => {
    res.render('add', { 
        title: 'Add New Account',
        errors: [],
        formData: {}
    });
});

app.post('/add', 
    upload.array('images', 40), // Max 40 files
    validateAccount,
    async (req, res) => {
        const errors = validationResult(req);
        
        if (!errors.isEmpty()) {
            // Clean up uploaded files if validation fails
            if (req.files && req.files.length > 0) {
                req.files.forEach(file => {
                    fs.unlinkSync(file.path);
                });
            }
            
            return res.status(400).render('add', {
                title: 'Add New Account',
                errors: errors.array(),
                formData: req.body
            });
        }

        try {
            // Create account in database
            const accountId = await db.createAccount({
                email: req.body.email,
                google_password: req.body.google_password,
                moonton_password: req.body.moonton_password,
                secondary_password: req.body.secondary_password
            });

            // Save image paths
            const imagePaths = req.files.map(file => `/uploads/${file.filename}`);
            await db.addAccountImages(accountId, imagePaths);

            res.redirect('/?success=true');
        } catch (error) {
            console.error('Error creating account:', error);
            
            // Clean up files on error
            if (req.files && req.files.length > 0) {
                req.files.forEach(file => {
                    fs.unlinkSync(file.path);
                });
            }
            
            res.status(500).render('add', {
                title: 'Add New Account',
                errors: [{ msg: 'Failed to create account. Please try again.' }],
                formData: req.body
            });
        }
    }
);

// Add to server.js (after the delete endpoint)

app.get('/api/stats', async (req, res) => {
    try {
        const accounts = await db.getAllAccounts();
        const totalAccounts = accounts.length;
        const totalImages = accounts.reduce((sum, account) => sum + (account.image_count || 0), 0);
        
        res.json({
            totalAccounts,
            totalImages,
            uptime: process.uptime(),
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error fetching stats:', error);
        res.status(500).json({ error: 'Failed to load statistics' });
    }
});

app.get('/account/:id', async (req, res) => {
    try {
        const account = await db.getAccountById(req.params.id);
        if (!account) {
            return res.status(404).render('error', { error: 'Account not found' });
        }
        res.render('detail', { 
            title: `Account #${account.id}`,
            account 
        });
    } catch (error) {
        console.error('Error fetching account:', error);
        res.status(500).render('error', { error: 'Failed to load account details' });
    }
});

app.delete('/api/account/:id', async (req, res) => {
    try {
        const account = await db.getAccountById(req.params.id);
        if (!account) {
            return res.status(404).json({ error: 'Account not found' });
        }

        // Delete image files
        account.images.forEach(imagePath => {
            const fullPath = path.join(__dirname, 'public', imagePath);
            if (fs.existsSync(fullPath)) {
                fs.unlinkSync(fullPath);
            }
        });

        // Delete from database
        await db.deleteAccount(req.params.id);
        
        res.json({ success: true });
    } catch (error) {
        console.error('Error deleting account:', error);
        res.status(500).json({ error: 'Failed to delete account' });
    }
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).render('error', { error: 'Something went wrong!' });
});

// 404 handler
app.use((req, res) => {
    res.status(404).render('error', { error: 'Page not found' });
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log('Press Ctrl+C to stop');
});