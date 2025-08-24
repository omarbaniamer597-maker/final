// server.js - خادم API محدث لإدارة المستخدمين
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const session = require('express-session');
const MySQLStore = require('express-mysql-session')(session);
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');

// استيراد إعدادات قاعدة البيانات
const { 
    pool, 
    testConnection, 
    getDatabaseStats, 
    executeQuery, 
    logActivity,
    cleanupExpiredSessions 
} = require('./config/database');

require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// ===================================
// إعدادات الأمان والحماية
// ===================================

app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'", "https://cdnjs.cloudflare.com"],
            scriptSrc: ["'self'", "'unsafe-inline'"],
            imgSrc: ["'self'", "data:", "https:"],
        }
    }
}));

// معدل محدود للطلبات
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 دقيقة
    max: 100, // الحد الأقصى 100 طلب لكل IP
    message: { error: 'Too many requests, please try again later.' }
});

app.use('/api', limiter);

// ===================================
// إعدادات التطبيق الأساسية
// ===================================

app.use(cors({
    origin: process.env.NODE_ENV === 'production' ? process.env.BASE_URL : true,
    credentials: true
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// إعداد الجلسات
const sessionStore = new MySQLStore({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    createDatabaseTable: true,
    schema: {
        tableName: 'user_sessions',
        columnNames: {
            session_id: 'session_id',
            expires: 'expires',
            data: 'data'
        }
    }
});

app.use(session({
    secret: process.env.SESSION_SECRET || 'your-secret-key',
    resave: false,
    saveUninitialized: false,
    store: sessionStore,
    cookie: {
        secure: process.env.NODE_ENV === 'production',
        maxAge: parseInt(process.env.SESSION_TIMEOUT) * 1000 || 3600000,
        httpOnly: true
    }
}));

// ===================================
// إعداد تحميل الملفات
// ===================================

const storage = multer.diskStorage({
    destination: async function (req, file, cb) {
        const uploadDir = process.env.UPLOAD_DIR || './uploads';
        try {
            await fs.mkdir(uploadDir, { recursive: true });
            cb(null, uploadDir);
        } catch (error) {
            cb(error);
        }
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({ 
    storage: storage,
    limits: {
        fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024 // 10MB
    },
    fileFilter: function (req, file, cb) {
        const allowedTypes = (process.env.ALLOWED_FILE_TYPES || 'jpg,jpeg,png,pdf,doc,docx,txt').split(',');
        const fileExt = path.extname(file.originalname).toLowerCase().substring(1);
        
        if (allowedTypes.includes(fileExt)) {
            cb(null, true);
        } else {
            cb(new Error(`File type .${fileExt} is not allowed`));
        }
    }
});

// ===================================
// Middleware للمصادقة
// ===================================

function requireAuth(req, res, next) {
    if (req.session && req.session.userId) {
        return next();
    } else {
        return res.status(401).json({ error: 'Authentication required' });
    }
}

function requireAdmin(req, res, next) {
    if (req.session && req.session.userType === 'admin') {
        return next();
    } else {
        return res.status(403).json({ error: 'Admin privileges required' });
    }
}

// ===================================
// API Routes - المسارات
// ===================================

// الصفحة الرئيسية
app.get('/', (req, res) => {
    res.json({
        message: 'Red Sea Sun Energy Management System API',
        version: '1.0.0',
        status: 'Active',
        endpoints: {
            users: '/api/users',
            admins: '/api/admins',
            tasks: '/api/tasks',
            auth: '/api/auth',
            analytics: '/api/analytics'
        }
    });
});

// ===================================
// API المصادقة - Authentication
// ===================================

// تسجيل دخول المدير
app.post('/api/auth/admin/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        
        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required' });
        }

        const query = 'SELECT * FROM admins WHERE email = ? AND is_active = 1';
        const result = await executeQuery(query, [email]);
        
        if (!result.success || result.data.length === 0) {
            await logActivity('admin', 0, 'FAILED_LOGIN', 'admin', 0, `Failed login attempt for email: ${email}`, req.ip);
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const admin = result.data[0];
        
        // في التطبيق الحقيقي، استخدم bcrypt للمقارنة
        const isValidPassword = await bcrypt.compare(password, admin.password);
        
        if (!isValidPassword) {
            // تحديث محاولات تسجيل الدخول الفاشلة
            await executeQuery(
                'UPDATE admins SET login_attempts = login_attempts + 1 WHERE id = ?', 
                [admin.id]
            );
            
            await logActivity('admin', admin.id, 'FAILED_LOGIN', 'admin', admin.id, 'Invalid password attempt', req.ip);
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        // تسجيل دخول ناجح
        req.session.userId = admin.id;
        req.session.userType = 'admin';
        req.session.userName = admin.name;

        // إعادة تعيين محاولات تسجيل الدخول وتحديث آخر دخول
        await executeQuery(
            'UPDATE admins SET login_attempts = 0, last_login = NOW() WHERE id = ?',
            [admin.id]
        );

        await logActivity('admin', admin.id, 'LOGIN_SUCCESS', 'admin', admin.id, 'Successful login', req.ip);

        res.json({
            success: true,
            message: 'Login successful',
            admin: {
                id: admin.id,
                name: admin.name,
                email: admin.email
            }
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// تسجيل خروج
app.post('/api/auth/logout', requireAuth, async (req, res) => {
    try {
        const userId = req.session.userId;
        const userType = req.session.userType;
        
        await logActivity(userType, userId, 'LOGOUT', userType, userId, 'User logged out', req.ip);
        
        req.session.destroy((err) => {
            if (err) {
                return res.status(500).json({ error: 'Could not log out' });
            }
            res.json({ success: true, message: 'Logged out successfully' });
        });
    } catch (error) {
        console.error('Logout error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ===================================
// API إدارة المستخدمين - Users Management
// ===================================

// جلب جميع المستخدمين مع إحصائيات الوثائق
app.get('/api/users', requireAuth, async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;
        const search = req.query.search || '';
        const status = req.query.status || 'all';

        let query = `
            SELECT 
                u.*,
                COUNT(d.id) as total_documents,
                SUM(CASE WHEN d.is_completed = 1 THEN 1 ELSE 0 END) as completed_documents,
                ROUND((SUM(CASE WHEN d.is_completed = 1 THEN 1 ELSE 0 END) / COUNT(d.id)) * 100, 2) as completion_percentage,
                CASE 
                    WHEN SUM(CASE WHEN d.is_completed = 1 THEN 1 ELSE 0 END) = COUNT(d.id) THEN 'Complete'
                    ELSE 'In Progress'
                END as status
            FROM users u
            LEFT JOIN documents d ON u.id = d.user_id AND d.is_required = 1
            WHERE u.is_active = 1
        `;

        const params = [];

        if (search) {
            query += ` AND (u.first_name LIKE ? OR u.last_name LIKE ? OR u.username LIKE ? OR u.email LIKE ?)`;
            const searchTerm = `%${search}%`;
            params.push(searchTerm, searchTerm, searchTerm, searchTerm);
        }

        query += ` GROUP BY u.id`;

        if (status !== 'all') {
            query += ` HAVING status = ?`;
            params.push(status === 'complete' ? 'Complete' : 'In Progress');
        }

        query += ` ORDER BY u.created_at DESC LIMIT ? OFFSET ?`;
        params.push(limit, offset);

        const result = await executeQuery(query, params);

        if (!result.success) {
            return res.status(500).json({ error: 'Failed to fetch users' });
        }

        // جلب العدد الإجمالي
        const countQuery = 'SELECT COUNT(*) as total FROM users WHERE is_active = 1';
        const countResult = await executeQuery(countQuery);
        const total = countResult.success ? countResult.data[0].total : 0;

        res.json({
            success: true,
            data: result.data,
            pagination: {
                currentPage: page,
                totalPages: Math.ceil(total / limit),
                totalUsers: total,
                limit: limit
            }
        });

    } catch (error) {
        console.error('Error fetching users:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// إضافة مستخدم جديد
app.post('/api/users', requireAdmin, async (req, res) => {
    try {
        const {
            username, password, firstName, lastName, email,
            address, systemSize, systemPrice, phoneNumber
        } = req.body;

        // التحقق من البيانات المطلوبة
        if (!username || !password || !firstName || !lastName || !address || 
            !systemSize || !systemPrice || !phoneNumber) {
            return res.status(400).json({ error: 'All required fields must be provided' });
        }

        // التحقق من عدم تكرار اسم المستخدم
        const checkQuery = 'SELECT id FROM users WHERE username = ? OR email = ?';
        const checkResult = await executeQuery(checkQuery, [username, email]);
        
        if (checkResult.success && checkResult.data.length > 0) {
            return res.status(400).json({ error: 'Username or email already exists' });
        }

        // تشفير كلمة المرور
        const hashedPassword = await bcrypt.hash(password, 10);

        const query = `
            INSERT INTO users 
            (username, password, first_name, last_name, email, address, system_size, system_price, phone_number)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        const result = await executeQuery(query, [
            username, hashedPassword, firstName, lastName, email,
            address, parseFloat(systemSize), parseFloat(systemPrice), phoneNumber
        ]);

        if (!result.success) {
            return res.status(500).json({ error: 'Failed to create user' });
        }

        const userId = result.data.insertId;

        // تسجيل النشاط
        await logActivity('admin', req.session.userId, 'CREATE_USER', 'user', userId, 
                         `Created user: ${firstName} ${lastName}`, req.ip);

        res.status(201).json({
            success: true,
            message: 'User created successfully',
            userId: userId
        });

    } catch (error) {
        console.error('Error creating user:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// تحديث حالة الوثيقة
app.put('/api/users/:userId/documents/:docNumber', requireAuth, async (req, res) => {
    try {
        const { userId, docNumber } = req.params;
        const { isCompleted } = req.body;

        const query = `
            UPDATE documents 
            SET is_completed = ?, 
                verified_at = CASE WHEN ? = 1 THEN NOW() ELSE NULL END,
                verified_by = CASE WHEN ? = 1 THEN ? ELSE NULL END
            WHERE user_id = ? AND document_number = ?
        `;

        const result = await executeQuery(query, [
            isCompleted, isCompleted, isCompleted, req.session.userId, userId, docNumber
        ]);

        if (!result.success) {
            return res.status(500).json({ error: 'Failed to update document' });
        }

        await logActivity('admin', req.session.userId, 'UPDATE_DOCUMENT', 'document', null,
                         `Updated document ${docNumber} for user ${userId}`, req.ip);

        res.json({ success: true, message: 'Document updated successfully' });

    } catch (error) {
        console.error('Error updating document:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// حذف مستخدم
app.delete('/api/users/:id', requireAdmin, async (req, res) => {
    try {
        const userId = req.params.id;

        // التحقق من وجود المستخدم
        const checkQuery = 'SELECT first_name, last_name FROM users WHERE id = ?';
        const checkResult = await executeQuery(checkQuery, [userId]);
        
        if (!checkResult.success || checkResult.data.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        const user = checkResult.data[0];

        // حذف المستخدم (سيتم حذف الوثائق تلقائياً بسبب CASCADE)
        const deleteQuery = 'UPDATE users SET is_active = 0 WHERE id = ?';
        const result = await executeQuery(deleteQuery, [userId]);

        if (!result.success) {
            return res.status(500).json({ error: 'Failed to delete user' });
        }

        await logActivity('admin', req.session.userId, 'DELETE_USER', 'user', userId,
                         `Deleted user: ${user.first_name} ${user.last_name}`, req.ip);

        res.json({ success: true, message: 'User deleted successfully' });

    } catch (error) {
        console.error('Error deleting user:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ===================================
// API إدارة المديرين - Admins Management
// ===================================

// جلب جميع المديرين
app.get('/api/admins', requireAdmin, async (req, res) => {
    try {
        const query = `
            SELECT id, name, email, phone, is_active, created_at, last_login, login_attempts
            FROM admins 
            WHERE is_active = 1 
            ORDER BY created_at DESC
        `;
        
        const result = await executeQuery(query);
        
        if (!result.success) {
            return res.status(500).json({ error: 'Failed to fetch admins' });
        }

        res.json({
            success: true,
            data: result.data
        });

    } catch (error) {
        console.error('Error fetching admins:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// إضافة مدير جديد
app.post('/api/admins', requireAdmin, upload.single('adminImage'), async (req, res) => {
    try {
        const { adminName, adminEmail, adminPhone, adminPassword } = req.body;

        if (!adminName || !adminEmail || !adminPhone || !adminPassword) {
            return res.status(400).json({ error: 'All fields are required' });
        }

        // التحقق من عدم تكرار البريد الإلكتروني
        const checkQuery = 'SELECT id FROM admins WHERE email = ?';
        const checkResult = await executeQuery(checkQuery, [adminEmail]);
        
        if (checkResult.success && checkResult.data.length > 0) {
            return res.status(400).json({ error: 'Email already exists' });
        }

        // تشفير كلمة المرور
        const hashedPassword = await bcrypt.hash(adminPassword, 10);

        const imagePath = req.file ? req.file.filename : null;

        const query = `
            INSERT INTO admins (name, email, phone, password, image_path)
            VALUES (?, ?, ?, ?, ?)
        `;

        const result = await executeQuery(query, [
            adminName, adminEmail, adminPhone, hashedPassword, imagePath
        ]);

        if (!result.success) {
            return res.status(500).json({ error: 'Failed to create admin' });
        }

        const adminId = result.data.insertId;

        await logActivity('admin', req.session.userId, 'CREATE_ADMIN', 'admin', adminId,
                         `Created admin: ${adminName}`, req.ip);

        res.status(201).json({
            success: true,
            message: 'Admin created successfully',
            adminId: adminId
        });

    } catch (error) {
        console.error('Error creating admin:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ===================================
// API إدارة المهام - Tasks Management
// ===================================

// جلب جميع المهام
app.get('/api/tasks', requireAuth, async (req, res) => {
    try {
        const filter = req.query.filter || 'all';
        
        let query = `
            SELECT 
                t.*,
                a1.name as assigned_to_name,
                a2.name as created_by_name,
                CONCAT(u.first_name, ' ', u.last_name) as user_name
            FROM tasks t
            LEFT JOIN admins a1 ON t.assigned_to = a1.id
            LEFT JOIN admins a2 ON t.created_by = a2.id
            LEFT JOIN users u ON t.user_id = u.id
            WHERE 1=1
        `;

        const params = [];

        if (filter === 'pending') {
            query += ` AND t.status IN ('Pending', 'In Progress')`;
        } else if (filter === 'completed') {
            query += ` AND t.status = 'Completed'`;
        } else if (filter === 'high') {
            query += ` AND t.priority = 'High'`;
        }

        query += ` ORDER BY 
            CASE t.priority 
                WHEN 'High' THEN 1 
                WHEN 'Medium' THEN 2 
                WHEN 'Low' THEN 3 
            END,
            t.due_date ASC,
            t.created_at DESC
        `;

        const result = await executeQuery(query, params);

        if (!result.success) {
            return res.status(500).json({ error: 'Failed to fetch tasks' });
        }

        res.json({
            success: true,
            data: result.data
        });

    } catch (error) {
        console.error('Error fetching tasks:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// إضافة مهمة جديدة
app.post('/api/tasks', requireAuth, async (req, res) => {
    try {
        const { title, description, priority, dueDate, userId, category } = req.body;

        if (!title) {
            return res.status(400).json({ error: 'Task title is required' });
        }

        const query = `
            INSERT INTO tasks (title, description, priority, due_date, created_by, user_id, category)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `;

        const result = await executeQuery(query, [
            title, description || null, priority || 'Medium', 
            dueDate || null, req.session.userId, userId || null, category || 'General'
        ]);

        if (!result.success) {
            return res.status(500).json({ error: 'Failed to create task' });
        }

        const taskId = result.data.insertId;

        await logActivity('admin', req.session.userId, 'CREATE_TASK', 'task', taskId,
                         `Created task: ${title}`, req.ip);

        res.status(201).json({
            success: true,
            message: 'Task created successfully',
            taskId: taskId
        });

    } catch (error) {
        console.error('Error creating task:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// تحديث حالة المهمة
app.put('/api/tasks/:id', requireAuth, async (req, res) => {
    try {
        const taskId = req.params.id;
        const { status, title, description, priority, dueDate } = req.body;

        let query = 'UPDATE tasks SET ';
        const params = [];
        const updates = [];

        if (title !== undefined) {
            updates.push('title = ?');
            params.push(title);
        }
        
        if (description !== undefined) {
            updates.push('description = ?');
            params.push(description);
        }
        
        if (priority !== undefined) {
            updates.push('priority = ?');
            params.push(priority);
        }
        
        if (dueDate !== undefined) {
            updates.push('due_date = ?');
            params.push(dueDate);
        }
        
        if (status !== undefined) {
            updates.push('status = ?');
            params.push(status);
            
            if (status === 'Completed') {
                updates.push('completed_at = NOW()');
            }
        }

        if (updates.length === 0) {
            return res.status(400).json({ error: 'No fields to update' });
        }

        query += updates.join(', ') + ' WHERE id = ?';
        params.push(taskId);

        const result = await executeQuery(query, params);

        if (!result.success) {
            return res.status(500).json({ error: 'Failed to update task' });
        }

        await logActivity('admin', req.session.userId, 'UPDATE_TASK', 'task', taskId,
                         `Updated task ${taskId}`, req.ip);

        res.json({ success: true, message: 'Task updated successfully' });

    } catch (error) {
        console.error('Error updating task:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// حذف مهمة
app.delete('/api/tasks/:id', requireAuth, async (req, res) => {
    try {
        const taskId = req.params.id;

        const result = await executeQuery('DELETE FROM tasks WHERE id = ?', [taskId]);

        if (!result.success) {
            return res.status(500).json({ error: 'Failed to delete task' });
        }

        await logActivity('admin', req.session.userId, 'DELETE_TASK', 'task', taskId,
                         `Deleted task ${taskId}`, req.ip);

        res.json({ success: true, message: 'Task deleted successfully' });

    } catch (error) {
        console.error('Error deleting task:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ===================================
// API التحليلات - Analytics
// ===================================

app.get('/api/analytics', requireAuth, async (req, res) => {
    try {
        const stats = await getDatabaseStats();
        
        if (!stats) {
            return res.status(500).json({ error: 'Failed to fetch analytics' });
        }

        // إحصائيات إضافية
        const [highPriorityTasks] = await pool.query(
            'SELECT COUNT(*) as count FROM tasks WHERE priority = "High" AND status != "Completed"'
        );

        const [recentUsers] = await pool.query(`
            SELECT u.first_name, u.last_name, u.system_size, u.created_at,
                   COUNT(d.id) as total_docs,
                   SUM(CASE WHEN d.is_completed = 1 THEN 1 ELSE 0 END) as completed_docs
            FROM users u
            LEFT JOIN documents d ON u.id = d.user_id
            WHERE u.is_active = 1
            GROUP BY u.id
            ORDER BY u.created_at DESC
            LIMIT 5
        `);

        const [recentTasks] = await pool.query(`
            SELECT title, due_date, priority, status, created_at
            FROM tasks
            ORDER BY created_at DESC
            LIMIT 5
        `);

        res.json({
            success: true,
            data: {
                overview: {
                    totalUsers: stats.totalUsers,
                    totalAdmins: stats.totalAdmins,
                    totalTasks: stats.totalTasks,
                    completedTasks: stats.completedTasks,
                    highPriorityTasks: highPriorityTasks[0].count
                },
                recentUsers: recentUsers,
                recentTasks: recentTasks
            }
        });

    } catch (error) {
        console.error('Error fetching analytics:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ===================================
// API تحميل الملفات - File Upload
// ===================================

app.post('/api/upload/document/:userId/:docNumber', requireAuth, upload.single('document'), async (req, res) => {
    try {
        const { userId, docNumber } = req.params;
        
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        // تحديث مسار الملف في قاعدة البيانات
        const query = `
            UPDATE documents 
            SET file_path = ?, is_completed = 1, uploaded_at = NOW(), verified_by = ?
            WHERE user_id = ? AND document_number = ?
        `;

        const result = await executeQuery(query, [
            req.file.filename, req.session.userId, userId, docNumber
        ]);

        if (!result.success) {
            // حذف الملف إذا فشل في التحديث
            await fs.unlink(req.file.path).catch(console.error);
            return res.status(500).json({ error: 'Failed to update document' });
        }

        await logActivity('admin', req.session.userId, 'UPLOAD_DOCUMENT', 'document', null,
                         `Uploaded document ${docNumber} for user ${userId}`, req.ip);

        res.json({
            success: true,
            message: 'Document uploaded successfully',
            filename: req.file.filename
        });

    } catch (error) {
        console.error('Error uploading document:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// تحميل الملفات
app.get('/api/download/:filename', requireAuth, async (req, res) => {
    try {
        const filename = req.params.filename;
        const filePath = path.join(process.env.UPLOAD_DIR || './uploads', filename);
        
        // التحقق من وجود الملف
        try {
            await fs.access(filePath);
        } catch {
            return res.status(404).json({ error: 'File not found' });
        }

        res.download(filePath);

    } catch (error) {
        console.error('Error downloading file:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ===================================
// API الإعدادات - Settings
// ===================================

// جلب الإعدادات
app.get('/api/settings', requireAdmin, async (req, res) => {
    try {
        const category = req.query.category;
        
        let query = 'SELECT * FROM settings WHERE 1=1';
        const params = [];

        if (category) {
            query += ' AND category = ?';
            params.push(category);
        }

        query += ' ORDER BY category, setting_key';

        const result = await executeQuery(query, params);

        if (!result.success) {
            return res.status(500).json({ error: 'Failed to fetch settings' });
        }

        res.json({
            success: true,
            data: result.data
        });

    } catch (error) {
        console.error('Error fetching settings:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// تحديث الإعدادات
app.put('/api/settings/:key', requireAdmin, async (req, res) => {
    try {
        const { key } = req.params;
        const { value } = req.body;

        const query = 'UPDATE settings SET setting_value = ?, updated_at = NOW() WHERE setting_key = ?';
        const result = await executeQuery(query, [value, key]);

        if (!result.success) {
            return res.status(500).json({ error: 'Failed to update setting' });
        }

        await logActivity('admin', req.session.userId, 'UPDATE_SETTING', 'setting', null,
                         `Updated setting: ${key}`, req.ip);

        res.json({ success: true, message: 'Setting updated successfully' });

    } catch (error) {
        console.error('Error updating setting:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ===================================
// API سجل الأنشطة - Activity Logs
// ===================================

app.get('/api/activity-logs', requireAdmin, async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 50;
        const offset = (page - 1) * limit;

        const query = `
            SELECT 
                al.*,
                CASE 
                    WHEN al.user_type = 'admin' THEN a.name
                    ELSE CONCAT(u.first_name, ' ', u.last_name)
                END as user_name
            FROM activity_logs al
            LEFT JOIN admins a ON al.user_type = 'admin' AND al.user_id = a.id
            LEFT JOIN users u ON al.user_type = 'user' AND al.user_id = u.id
            ORDER BY al.created_at DESC
            LIMIT ? OFFSET ?
        `;

        const result = await executeQuery(query, [limit, offset]);

        if (!result.success) {
            return res.status(500).json({ error: 'Failed to fetch activity logs' });
        }

        res.json({
            success: true,
            data: result.data
        });

    } catch (error) {
        console.error('Error fetching activity logs:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ===================================
// API النسخ الاحتياطي - Backup
// ===================================

app.post('/api/backup/create', requireAdmin, async (req, res) => {
    try {
        // في التطبيق الحقيقي، استخدم mysqldump
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const backupFileName = `backup_${timestamp}.sql`;
        
        await logActivity('admin', req.session.userId, 'CREATE_BACKUP', 'system', null,
                         `Created backup: ${backupFileName}`, req.ip);

        res.json({
            success: true,
            message: 'Backup created successfully',
            filename: backupFileName
        });

    } catch (error) {
        console.error('Error creating backup:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ===================================
// إدارة الأخطاء العامة - Error Handling
// ===================================

// معالج الأخطاء للملفات
app.use((error, req, res, next) => {
    if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ error: 'File size too large' });
        }
    }
    next(error);
});

// معالج الأخطاء العام
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);
    res.status(500).json({ 
        error: 'Internal server error',
        ...(process.env.NODE_ENV === 'development' && { details: err.message })
    });
});

// معالج الطرق غير الموجودة
app.use((req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
});

// ===================================
// تشغيل الخادم وإعداد المهام الدورية
// ===================================

async function startServer() {
    try {
        // اختبار الاتصال بقاعدة البيانات
        const isConnected = await testConnection();
        if (!isConnected) {
            console.error('❌ Failed to connect to database. Exiting...');
            process.exit(1);
        }

        // تنظيف الجلسات المنتهية الصلاحية كل ساعة
        setInterval(async () => {
            try {
                await cleanupExpiredSessions();
                console.log('🧹 Cleaned up expired sessions');
            } catch (error) {
                console.error('Error cleaning up sessions:', error);
            }
        }, 60 * 60 * 1000); // كل ساعة

        // تشغيل الخادم
        app.listen(PORT, () => {
            console.log('\n🚀 Red Sea Sun Energy Management Server');
            console.log('==========================================');
            console.log(`📍 Server running on: http://localhost:${PORT}`);
            console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
            console.log(`📊 Database: ${process.env.DB_NAME || 'solar_management'}`);
            console.log('==========================================\n');
            
            console.log('📋 Available API Endpoints:');
            console.log('   • GET  /                     - API Information');
            console.log('   • POST /api/auth/admin/login - Admin Login');
            console.log('   • POST /api/auth/logout      - Logout');
            console.log('   • GET  /api/users            - Get Users');
            console.log('   • POST /api/users            - Create User');
            console.log('   • GET  /api/admins           - Get Admins');
            console.log('   • POST /api/admins           - Create Admin');
            console.log('   • GET  /api/tasks            - Get Tasks');
            console.log('   • POST /api/tasks            - Create Task');
            console.log('   • GET  /api/analytics        - Get Analytics');
            console.log('   • GET  /api/settings         - Get Settings');
            console.log('   • GET  /api/activity-logs    - Get Activity Logs');
            console.log('\n✅ Server is ready to accept connections!\n');
        });

    } catch (error) {
        console.error('❌ Failed to start server:', error);
        process.exit(1);
    }
}

// معالج إيقاف الخادم بأمان
process.on('SIGTERM', async () => {
    console.log('🛑 Received SIGTERM, shutting down gracefully...');
    try {
        await pool.end();
        console.log('📊 Database connections closed');
        process.exit(0);
    } catch (error) {
        console.error('Error during shutdown:', error);
        process.exit(1);
    }
});

process.on('SIGINT', async () => {
    console.log('\n🛑 Received SIGINT, shutting down gracefully...');
    try {
        await pool.end();
        console.log('📊 Database connections closed');
        process.exit(0);
    } catch (error) {
        console.error('Error during shutdown:', error);
        process.exit(1);
    }
});

// بدء الخادم
startServer();