const express = require('express');
const mongoose = require('mongoose');
const bodyParser = require('body-parser');
const cors = require('cors');
const multer = require('multer');
const path = require('path');

const app = express();

// Enhanced Middleware Configuration
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));
app.use(cors({
    origin: ['http://localhost:3000', 'http://localhost:3001', 'http://127.0.0.1:3000'],
    credentials: true
}));

// Serve static files
app.use('/uploads', express.static('uploads'));

// Enhanced MongoDB Connection with better error handling
mongoose.connect('mongodb://localhost:27017/pfms', { 
    useNewUrlParser: true, 
    useUnifiedTopology: true,
    serverSelectionTimeoutMS: 5000 // 5 second timeout
})
.then(() => {
    console.log('✅ Connected to MongoDB successfully');
    console.log('Database:', mongoose.connection.name);
})
.catch(err => {
    console.error('❌ MongoDB connection error:', err.message);
    process.exit(1);
});

// Monitor MongoDB connection
mongoose.connection.on('disconnected', () => {
    console.log('⚠️  MongoDB disconnected');
});

mongoose.connection.on('error', (err) => {
    console.error('❌ MongoDB error:', err);
});

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads/')
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname))
    }
});

const upload = multer({ 
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: function (req, file, cb) {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Only image files are allowed!'), false);
        }
    }
});

// Enhanced Schemas with proper validation
const UserSchema = new mongoose.Schema({
    name: { type: String, required: [true, 'Name is required'], trim: true },
    email: { type: String, required: [true, 'Email is required'], unique: true, trim: true },
    profilePhoto: { type: String, default: null },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

const BudgetSchema = new mongoose.Schema({
    category: { type: String, required: [true, 'Category is required'], trim: true },
    amount: { type: Number, required: [true, 'Amount is required'], min: [0, 'Amount must be positive'] },
    period: { type: String, enum: ['monthly', 'weekly', 'yearly'], default: 'monthly' },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

const ExpenseSchema = new mongoose.Schema({
    category: { type: String, required: [true, 'Category is required'], trim: true },
    amount: { type: Number, required: [true, 'Amount is required'], min: [0, 'Amount must be positive'] },
    date: { type: String, required: [true, 'Date is required'] },
    description: { type: String, trim: true },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

const InvestmentSchema = new mongoose.Schema({
    type: { type: String, required: [true, 'Investment type is required'], trim: true },
    amount: { type: Number, required: [true, 'Amount is required'], min: [0, 'Amount must be positive'] },
    date: { type: String, required: [true, 'Date is required'] },
    description: { type: String, trim: true },
    expectedReturn: { type: Number, min: 0 },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

const DebtSchema = new mongoose.Schema({
    name: { type: String, required: [true, 'Debt name is required'], trim: true },
    amount: { type: Number, required: [true, 'Amount is required'], min: [0, 'Amount must be positive'] },
    interest: { type: Number, required: [true, 'Interest rate is required'], min: [0, 'Interest must be positive'] },
    dueDate: { type: String, required: [true, 'Due date is required'] },
    description: { type: String, trim: true },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

const BillSchema = new mongoose.Schema({
    name: { type: String, required: [true, 'Bill name is required'], trim: true },
    amount: { type: Number, required: [true, 'Amount is required'], min: [0.01, 'Amount must be greater than 0'] },
    dueDate: { type: String, required: [true, 'Due date is required'] },
    status: { type: String, enum: ['pending', 'paid', 'overdue'], default: 'pending' },
    category: { type: String, trim: true },
    description: { type: String, trim: true },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

const GoalSchema = new mongoose.Schema({
    name: { type: String, required: [true, 'Goal name is required'], trim: true },
    targetAmount: { type: Number, required: [true, 'Target amount is required'], min: [0.01, 'Target amount must be greater than 0'] },
    currentAmount: { type: Number, default: 0, min: [0, 'Current amount cannot be negative'] },
    targetDate: { type: String, required: [true, 'Target date is required'] },
    category: { type: String, trim: true },
    description: { type: String, trim: true },
    status: { type: String, enum: ['active', 'completed', 'paused'], default: 'active' },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

// Create Models
const User = mongoose.model('User', UserSchema);
const Budget = mongoose.model('Budget', BudgetSchema);
const Expense = mongoose.model('Expense', ExpenseSchema);
const Investment = mongoose.model('Investment', InvestmentSchema);
const Debt = mongoose.model('Debt', DebtSchema);
const Bill = mongoose.model('Bill', BillSchema);
const Goal = mongoose.model('Goal', GoalSchema);

// Generic error handler function
const handleError = (res, error, operation = 'Operation') => {
    console.error(`❌ ${operation} failed:`, error);
    
    if (error.name === 'ValidationError') {
        const errors = Object.values(error.errors).map(err => err.message);
        return res.status(400).json({ error: 'Validation failed', details: errors });
    }
    
    if (error.code === 11000) {
        return res.status(400).json({ error: 'Duplicate entry', details: 'This record already exists' });
    }
    
    res.status(500).json({ error: 'Internal server error', details: error.message });
};

// Generic CRUD operations helper
const createCRUDRoutes = (model, routeName) => {
    // Create
    app.post(`/api/pfms/${routeName}`, async (req, res) => {
        try {
            console.log(`📝 Creating new ${routeName}:`, req.body);
            
            const document = new model(req.body);
            await document.save();
            
            console.log(`✅ ${routeName} created successfully:`, document._id);
            res.status(201).json(document);
        } catch (error) {
            handleError(res, error, `Create ${routeName}`);
        }
    });

    // Read all
    app.get(`/api/pfms/${routeName}`, async (req, res) => {
        try {
            console.log(`📋 Fetching all ${routeName}`);
            
            const documents = await model.find().sort({ createdAt: -1 });
            
            console.log(`✅ Found ${documents.length} ${routeName}`);
            res.json(documents);
        } catch (error) {
            handleError(res, error, `Fetch ${routeName}`);
        }
    });

    // Read one
    app.get(`/api/pfms/${routeName}/:id`, async (req, res) => {
        try {
            console.log(`🔍 Fetching ${routeName} with ID:`, req.params.id);
            
            const document = await model.findById(req.params.id);
            if (!document) {
                return res.status(404).json({ error: `${routeName} not found` });
            }
            
            console.log(`✅ Found ${routeName}:`, document._id);
            res.json(document);
        } catch (error) {
            handleError(res, error, `Fetch ${routeName}`);
        }
    });

    // Update
    app.put(`/api/pfms/${routeName}/:id`, async (req, res) => {
        try {
            console.log(`📝 Updating ${routeName}:`, req.params.id, req.body);
            
            req.body.updatedAt = new Date();
            const document = await model.findByIdAndUpdate(
                req.params.id, 
                req.body, 
                { new: true, runValidators: true }
            );
            
            if (!document) {
                return res.status(404).json({ error: `${routeName} not found` });
            }
            
            console.log(`✅ ${routeName} updated successfully`);
            res.json(document);
        } catch (error) {
            handleError(res, error, `Update ${routeName}`);
        }
    });

    // Delete
    app.delete(`/api/pfms/${routeName}/:id`, async (req, res) => {
        try {
            console.log(`🗑️  Deleting ${routeName}:`, req.params.id);
            
            const document = await model.findByIdAndDelete(req.params.id);
            if (!document) {
                return res.status(404).json({ error: `${routeName} not found` });
            }
            
            console.log(`✅ ${routeName} deleted successfully`);
            res.json({ message: `${routeName} deleted successfully`, deleted: document });
        } catch (error) {
            handleError(res, error, `Delete ${routeName}`);
        }
    });
};

// Create CRUD routes for all models
createCRUDRoutes(User, 'users');
createCRUDRoutes(Budget, 'budgets');
createCRUDRoutes(Expense, 'expenses');
createCRUDRoutes(Investment, 'investments');
createCRUDRoutes(Debt, 'debts');
createCRUDRoutes(Bill, 'bills');
createCRUDRoutes(Goal, 'goals');

// Profile photo upload endpoint
app.post('/api/pfms/users/:id/profile-photo', upload.single('profilePhoto'), async (req, res) => {
    try {
        console.log('📸 Uploading profile photo for user:', req.params.id);
        
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        user.profilePhoto = `/uploads/${req.file.filename}`;
        user.updatedAt = new Date();
        await user.save();

        console.log('✅ Profile photo uploaded successfully');
        res.json({ 
            message: 'Profile photo uploaded successfully',
            profilePhoto: user.profilePhoto,
            user: user
        });
    } catch (error) {
        handleError(res, error, 'Profile photo upload');
    }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    const health = {
        status: 'OK',
        timestamp: new Date().toISOString(),
        database: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected',
        uptime: process.uptime()
    };
    res.json(health);
});

// Test endpoint to verify server is working
app.get('/api/test', (req, res) => {
    console.log('🧪 Test endpoint called');
    res.json({ 
        message: 'Server is working!', 
        timestamp: new Date().toISOString(),
        endpoints: [
            'GET /api/health',
            'POST /api/pfms/budgets',
            'POST /api/pfms/expenses', 
            'POST /api/pfms/investments',
            'POST /api/pfms/debts',
            'POST /api/pfms/bills',
            'POST /api/pfms/goals',
            'POST /api/pfms/users'
        ]
    });
});

// Error handling middleware
app.use((error, req, res, next) => {
    console.error('🚨 Unhandled error:', error);
    
    if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ error: 'File too large (max 5MB)' });
        }
    }
    
    res.status(500).json({ 
        error: 'Something went wrong!', 
        details: error.message 
    });
});

// Handle 404 for undefined routes
app.use('*', (req, res) => {
    res.status(404).json({ 
        error: 'Route not found', 
        path: req.originalUrl,
        method: req.method 
    });
});

// Graceful shutdown
process.on('SIGINT', async () => {
    console.log('\n🛑 Shutting down server...');
    await mongoose.connection.close();
    console.log('✅ MongoDB connection closed');
    process.exit(0);
});

// Start the server
const port = process.env.PORT || 3000;
app.listen(port, () => {
    console.log(`🚀 Server running on http://localhost:${port}`);
    console.log(`📊 Health check: http://localhost:${port}/api/health`);
    console.log(`🧪 Test endpoint: http://localhost:${port}/api/test`);
});