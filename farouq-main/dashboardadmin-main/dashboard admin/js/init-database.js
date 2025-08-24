// scripts/init-database.js
// سكريبت تهيئة قاعدة البيانات وإدراج البيانات الافتراضية

const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
require('dotenv').config();

// إعدادات قاعدة البيانات
const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    port: process.env.DB_PORT || 3306,
    multipleStatements: true
};

// الدالة الرئيسية لتهيئة قاعدة البيانات
async function initializeDatabase() {
    let connection;
    
    try {
        console.log('🚀 بدء تهيئة قاعدة البيانات...');
        console.log('========================================');
        
        // الاتصال بـ MySQL (بدون تحديد قاعدة بيانات)
        connection = await mysql.createConnection(dbConfig);
        console.log('✅ تم الاتصال بـ MySQL بنجاح');
        
        // إنشاء قاعدة البيانات
        await createDatabase(connection);
        
        // استخدام قاعدة البيانات
        await connection.query(`USE ${process.env.DB_NAME || 'solar_management'}`);
        console.log('✅ تم الانتقال إلى قاعدة البيانات');
        
        // إنشاء الجداول
        await createTables(connection);
        
        // إدراج البيانات الافتراضية
        await insertDefaultData(connection);
        
        // إنشاء الفيوز والإجراءات المخزنة
        await createViewsAndProcedures(connection);
        
        // إنشاء التريجرز
        await createTriggers(connection);
        
        // إنشاء الفهارس
        await createIndexes(connection);
        
        console.log('========================================');
        console.log('🎉 تم إنجاز تهيئة قاعدة البيانات بنجاح!');
        console.log('========================================');
        
        // عرض إحصائيات قاعدة البيانات
        await showDatabaseStats(connection);
        
    } catch (error) {
        console.error('❌ خطأ في تهيئة قاعدة البيانات:', error.message);
        throw error;
    } finally {
        if (connection) {
            await connection.end();
            console.log('📊 تم إغلاق الاتصال بقاعدة البيانات');
        }
    }
}

// إنشاء قاعدة البيانات
async function createDatabase(connection) {
    try {
        const dbName = process.env.DB_NAME || 'solar_management';
        
        // حذف قاعدة البيانات إذا كانت موجودة
        await connection.query(`DROP DATABASE IF EXISTS ${dbName}`);
        console.log('🗑️  تم حذف قاعدة البيانات السابقة (إن وجدت)');
        
        // إنشاء قاعدة البيانات الجديدة
        await connection.query(`CREATE DATABASE ${dbName} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
        console.log('📊 تم إنشاء قاعدة البيانات الجديدة');
        
    } catch (error) {
        console.error('❌ خطأ في إنشاء قاعدة البيانات:', error.message);
        throw error;
    }
}

// إنشاء الجداول
async function createTables(connection) {
    console.log('🔨 إنشاء الجداول...');
    
    try {
        // جدول المديرين
        await connection.query(`
            CREATE TABLE admins (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                email VARCHAR(150) NOT NULL UNIQUE,
                phone VARCHAR(20) NOT NULL,
                password VARCHAR(255) NOT NULL,
                image_path VARCHAR(255) NULL,
                is_active BOOLEAN DEFAULT TRUE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                last_login TIMESTAMP NULL,
                login_attempts INT DEFAULT 0,
                locked_until TIMESTAMP NULL,
                INDEX idx_email (email),
                INDEX idx_active (is_active),
                INDEX idx_created (created_at)
            ) ENGINE=InnoDB CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);
        console.log('  ✅ تم إنشاء جدول المديرين');
        
        // جدول المستخدمين
        await connection.query(`
            CREATE TABLE users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                username VARCHAR(50) NOT NULL UNIQUE,
                password VARCHAR(255) NOT NULL,
                first_name VARCHAR(50) NOT NULL,
                last_name VARCHAR(50) NOT NULL,
                email VARCHAR(150) NULL,
                address TEXT NOT NULL,
                system_size DECIMAL(5,2) NOT NULL COMMENT 'Solar system size in kW',
                system_price DECIMAL(10,2) NOT NULL COMMENT 'System price in currency',
                phone_number VARCHAR(20) NOT NULL,
                registration_date DATE DEFAULT (CURDATE()),
                is_active BOOLEAN DEFAULT TRUE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                notes TEXT NULL,
                contract_signed BOOLEAN DEFAULT FALSE,
                installation_date DATE NULL,
                completion_date DATE NULL,
                INDEX idx_username (username),
                INDEX idx_email (email),
                INDEX idx_active (is_active),
                INDEX idx_created (created_at),
                INDEX idx_system_size (system_size),
                INDEX idx_completion (completion_date)
            ) ENGINE=InnoDB CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);
        console.log('  ✅ تم إنشاء جدول المستخدمين');
        
        // جدول المهام
        await connection.query(`
            CREATE TABLE tasks (
                id INT AUTO_INCREMENT PRIMARY KEY,
                title VARCHAR(200) NOT NULL,
                description TEXT NULL,
                priority ENUM('Low', 'Medium', 'High') DEFAULT 'Medium',
                status ENUM('Pending', 'In Progress', 'Completed', 'Cancelled') DEFAULT 'Pending',
                due_date DATE NULL,
                assigned_to INT NULL,
                created_by INT NULL,
                user_id INT NULL COMMENT 'Related user if task is user-specific',
                category VARCHAR(50) DEFAULT 'General',
                completed_at TIMESTAMP NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (assigned_to) REFERENCES admins(id) ON DELETE SET NULL,
                FOREIGN KEY (created_by) REFERENCES admins(id) ON DELETE SET NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                INDEX idx_priority (priority),
                INDEX idx_status (status),
                INDEX idx_due_date (due_date),
                INDEX idx_assigned (assigned_to),
                INDEX idx_user (user_id),
                INDEX idx_category (category)
            ) ENGINE=InnoDB CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);
        console.log('  ✅ تم إنشاء جدول المهام');
        
        // جدول الوثائق
        await connection.query(`
            CREATE TABLE documents (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                document_type VARCHAR(100) NOT NULL,
                document_name VARCHAR(150) NOT NULL,
                document_number INT NOT NULL,
                file_path VARCHAR(255) NULL,
                is_completed BOOLEAN DEFAULT FALSE,
                is_required BOOLEAN DEFAULT TRUE,
                uploaded_at TIMESTAMP NULL,
                verified_at TIMESTAMP NULL,
                verified_by INT NULL,
                notes TEXT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (verified_by) REFERENCES admins(id) ON DELETE SET NULL,
                UNIQUE KEY unique_user_doc (user_id, document_number),
                INDEX idx_user_id (user_id),
                INDEX idx_completed (is_completed),
                INDEX idx_required (is_required),
                INDEX idx_doc_type (document_type)
            ) ENGINE=InnoDB CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);
        console.log('  ✅ تم إنشاء جدول الوثائق');
        
        // جدول سجل الأنشطة
        await connection.query(`
            CREATE TABLE activity_logs (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_type ENUM('admin', 'user') NOT NULL,
                user_id INT NOT NULL,
                action VARCHAR(100) NOT NULL,
                entity_type VARCHAR(50) NULL,
                entity_id INT NULL,
                description TEXT NULL,
                ip_address VARCHAR(45) NULL,
                user_agent TEXT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                INDEX idx_user_type (user_type, user_id),
                INDEX idx_action (action),
                INDEX idx_created (created_at),
                INDEX idx_entity (entity_type, entity_id)
            ) ENGINE=InnoDB CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);
        console.log('  ✅ تم إنشاء جدول سجل الأنشطة');
        
        // جدول الإعدادات
        await connection.query(`
            CREATE TABLE settings (
                id INT AUTO_INCREMENT PRIMARY KEY,
                setting_key VARCHAR(100) NOT NULL UNIQUE,
                setting_value TEXT NOT NULL,
                setting_type ENUM('string', 'number', 'boolean', 'json') DEFAULT 'string',
                category VARCHAR(50) DEFAULT 'general',
                description TEXT NULL,
                is_public BOOLEAN DEFAULT FALSE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_category (category),
                INDEX idx_public (is_public)
            ) ENGINE=InnoDB CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);
        console.log('  ✅ تم إنشاء جدول الإعدادات');
        
        // جدول الجلسات
        await connection.query(`
            CREATE TABLE user_sessions (
                session_id VARCHAR(128) PRIMARY KEY,
                user_type ENUM('admin', 'user') NOT NULL,
                user_id INT NOT NULL,
                ip_address VARCHAR(45) NOT NULL,
                user_agent TEXT NULL,
                is_active BOOLEAN DEFAULT TRUE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                expires_at TIMESTAMP NOT NULL,
                last_activity TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_user (user_type, user_id),
                INDEX idx_active (is_active),
                INDEX idx_expires (expires_at)
            ) ENGINE=InnoDB CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);
        console.log('  ✅ تم إنشاء جدول الجلسات');
        
    } catch (error) {
        console.error('❌ خطأ في إنشاء الجداول:', error.message);
        throw error;
    }
}

// إدراج البيانات الافتراضية
async function insertDefaultData(connection) {
    console.log('📝 إدراج البيانات الافتراضية...');
    
    try {
        // تشفير كلمات المرور الافتراضية
        const adminPassword1 = await bcrypt.hash('159789*ahmad***9090', 10);
        const adminPassword2 = await bcrypt.hash('159789*bilal***9090', 10);
        const adminPassword3 = await bcrypt.hash('admin123', 10);
        
        // إدراج المديرين الافتراضيين
        await connection.query(`
            INSERT INTO admins (name, email, phone, password) VALUES
            ('Ahmad Farouq', 'ahmadfarouq321@gmail.com', '0796908910', ?),
            ('Bilal Katkat', 'bilalkatkat321@gmail.com', '0796908910', ?),
            ('Super Admin', 'admin@redseasun.com', '+962791234567', ?)
        `, [adminPassword1, adminPassword2, adminPassword3]);
        console.log('  ✅ تم إدراج المديرين الافتراضيين');
        
        // تشفير كلمات مرور المستخدمين
        const userPasswords = await Promise.all([
            bcrypt.hash('pass123', 10),
            bcrypt.hash('secure456', 10),
            bcrypt.hash('mypass789', 10),
            bcrypt.hash('sara1234', 10)
        ]);
        
        // إدراج المستخدمين النموذجيين
        await connection.query(`
            INSERT INTO users (username, password, first_name, last_name, email, address, system_size, system_price, phone_number, registration_date) VALUES
            ('john_doe', ?, 'John', 'Doe', 'john@example.com', '123 Main St, Amman, Jordan', 5.50, 15000.00, '+962791111111', '2023-11-15'),
            ('jane_smith', ?, 'Jane', 'Smith', 'jane@example.com', '456 Oak Ave, Zarqa, Jordan', 8.00, 22000.00, '+962792222222', '2023-11-20'),
            ('ahmed_ali', ?, 'Ahmed', 'Ali', 'ahmed@example.com', '789 Palm St, Irbid, Jordan', 6.20, 18500.00, '+962793333333', '2023-12-01'),
            ('sara_williams', ?, 'Sara', 'Williams', 'sara@example.com', '101 Pine Rd, Aqaba, Jordan', 7.50, 21000.00, '+962794444444', '2023-12-05')
        `, userPasswords);
        console.log('  ✅ تم إدراج المستخدمين النموذجيين');
        
        // إدراج المهام النموذجية
        await connection.query(`
            INSERT INTO tasks (title, description, priority, status, due_date, assigned_to, created_by, user_id, category) VALUES
            ('Review system proposal for John Doe', 'Review and approve the solar system proposal submitted for John Doe', 'High', 'Pending', '2024-01-15', 1, 1, 1, 'Technical Review'),
            ('Contact Jane Smith for missing documents', 'Follow up with Jane Smith for the remaining documentation', 'Medium', 'In Progress', '2024-01-10', 2, 1, 2, 'Documentation'),
            ('Schedule site survey for Ahmed Ali', 'Arrange site survey appointment for Ahmed Ali installation', 'High', 'Pending', '2024-01-12', 1, 2, 3, 'Site Survey'),
            ('Prepare installation team for Sara Williams', 'Coordinate installation team and schedule for Sara Williams project', 'Medium', 'Pending', '2024-01-20', 2, 1, 4, 'Installation'),
            ('Update system database', 'Update the user management system database with latest information', 'Low', 'Completed', '2023-12-20', 1, 1, NULL, 'System Maintenance'),
            ('Prepare monthly analytics report', 'Generate comprehensive analytics report for December 2023', 'Medium', 'In Progress', '2024-01-05', 1, 1, NULL, 'Reporting')
        `);
        console.log('  ✅ تم إدراج المهام النموذجية');
        
        // إدراج الإعدادات الافتراضية
        await connection.query(`
            INSERT INTO settings (setting_key, setting_value, setting_type, category, description, is_public) VALUES
            ('site_title', 'Red Sea Sun Energy Management', 'string', 'general', 'Website title', TRUE),
            ('default_language', 'ar', 'string', 'general', 'Default system language', FALSE),
            ('max_users_per_page', '20', 'number', 'display', 'Maximum users to display per page', FALSE),
            ('enable_email_notifications', 'true', 'boolean', 'notifications', 'Enable email notifications', FALSE),
            ('system_maintenance_mode', 'false', 'boolean', 'system', 'Enable maintenance mode', FALSE),
            ('max_file_upload_size', '10485760', 'number', 'files', 'Maximum file upload size in bytes (10MB)', FALSE),
            ('session_timeout', '3600', 'number', 'security', 'Session timeout in seconds (1 hour)', FALSE),
            ('password_min_length', '8', 'number', 'security', 'Minimum password length', FALSE),
            ('backup_frequency', 'daily', 'string', 'backup', 'Automatic backup frequency', FALSE),
            ('company_address', 'Jordan, Zarqa', 'string', 'company', 'Company address', TRUE)
        `);
        console.log('  ✅ تم إدراج الإعدادات الافتراضية');
        
        // إدراج الوثائق لكل مستخدم باستخدام حلقة
        const documentTypes = [
            { type: 'Identity', name: 'National ID', required: true },
            { type: 'Identity', name: 'Passport Copy', required: false },
            { type: 'Address', name: 'Utility Bill', required: true },
            { type: 'Address', name: 'Property Ownership', required: true },
            { type: 'Financial', name: 'Bank Statement', required: true },
            { type: 'Financial', name: 'Income Certificate', required: true },
            { type: 'Technical', name: 'Site Survey', required: true },
            { type: 'Technical', name: 'Electrical Assessment', required: true },
            { type: 'Legal', name: 'Installation Permit', required: true },
            { type: 'Legal', name: 'Grid Connection Approval', required: true },
            { type: 'Contract', name: 'Purchase Agreement', required: true },
            { type: 'Contract', name: 'Warranty Document', required: true },
            { type: 'Insurance', name: 'System Insurance', required: false },
            { type: 'Compliance', name: 'Safety Certificate', required: true },
            { type: 'Compliance', name: 'Quality Assurance', required: true },
            { type: 'Installation', name: 'Completion Certificate', required: true },
            { type: 'Installation', name: 'Handover Document', required: true }
        ];
        
        // إدراج الوثائق لكل مستخدم (1-4)
        for (let userId = 1; userId <= 4; userId++) {
            for (let i = 0; i < documentTypes.length; i++) {
                const doc = documentTypes[i];
                await connection.query(`
                    INSERT INTO documents (user_id, document_type, document_name, document_number, is_required)
                    VALUES (?, ?, ?, ?, ?)
                `, [userId, doc.type, doc.name, i + 1, doc.required]);
            }
        }
        console.log('  ✅ تم إدراج الوثائق لجميع المستخدمين');
        
        // تحديث بعض الوثائق كمكتملة
        // المستخدم الأول (John) - 7 وثائق مكتملة
        await connection.query(`
            UPDATE documents SET is_completed = TRUE, verified_at = NOW(), verified_by = 1 
            WHERE user_id = 1 AND document_number IN (1,2,3,4,5,6,7)
        `);
        
        // المستخدم الثاني (Jane) - جميع الوثائق مكتملة
        await connection.query(`
            UPDATE documents SET is_completed = TRUE, verified_at = NOW(), verified_by = 1 
            WHERE user_id = 2
        `);
        
        // المستخدم الثالث (Ahmed) - 10 وثائق مكتملة
        await connection.query(`
            UPDATE documents SET is_completed = TRUE, verified_at = NOW(), verified_by = 2
            WHERE user_id = 3 AND document_number IN (1,2,3,4,5,6,7,8,9,10)
        `);
        
        console.log('  ✅ تم تحديث حالة إكمال الوثائق');
        
    } catch (error) {
        console.error('❌ خطأ في إدراج البيانات الافتراضية:', error.message);
        throw error;
    }
}

// إنشاء الفيوز والإجراءات المخزنة
async function createViewsAndProcedures(connection) {
    console.log('🔧 إنشاء الفيوز والإجراءات المخزنة...');
    
    try {
        // فيو لعرض إحصائيات المستخدمين
        await connection.query(`
            CREATE VIEW user_progress_view AS
            SELECT 
                u.id,
                u.username,
                u.first_name,
                u.last_name,
                u.email,
                u.phone_number,
                u.system_size,
                u.system_price,
                u.registration_date,
                u.is_active,
                COUNT(d.id) as total_documents,
                SUM(CASE WHEN d.is_completed = TRUE THEN 1 ELSE 0 END) as completed_documents,
                ROUND((SUM(CASE WHEN d.is_completed = TRUE THEN 1 ELSE 0 END) / COUNT(d.id)) * 100, 2) as completion_percentage,
                CASE 
                    WHEN SUM(CASE WHEN d.is_completed = TRUE THEN 1 ELSE 0 END) = COUNT(d.id) THEN 'Complete'
                    ELSE 'In Progress'
                END as status
            FROM users u
            LEFT JOIN documents d ON u.id = d.user_id AND d.is_required = TRUE
            WHERE u.is_active = TRUE
            GROUP BY u.id
        `);
        console.log('  ✅ تم إنشاء فيو إحصائيات المستخدمين');
        
        // فيو لعرض إحصائيات المهام
        await connection.query(`
            CREATE VIEW task_statistics_view AS
            SELECT 
                COUNT(*) as total_tasks,
                SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) as completed_tasks,
                SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) as pending_tasks,
                SUM(CASE WHEN status = 'In Progress' THEN 1 ELSE 0 END) as in_progress_tasks,
                SUM(CASE WHEN priority = 'High' AND status != 'Completed' THEN 1 ELSE 0 END) as high_priority_pending,
                SUM(CASE WHEN due_date < CURDATE() AND status != 'Completed' THEN 1 ELSE 0 END) as overdue_tasks
            FROM tasks
        `);
        console.log('  ✅ تم إنشاء فيو إحصائيات المهام');
        
        // إجراء مخزن لتسجيل الأنشطة
        await connection.query(`
            CREATE PROCEDURE LogActivity(
                IN p_user_type ENUM('admin', 'user'),
                IN p_user_id INT,
                IN p_action VARCHAR(100),
                IN p_entity_type VARCHAR(50),
                IN p_entity_id INT,
                IN p_description TEXT,
                IN p_ip_address VARCHAR(45)
            )
            BEGIN
                INSERT INTO activity_logs (user_type, user_id, action, entity_type, entity_id, description, ip_address)
                VALUES (p_user_type, p_user_id, p_action, p_entity_type, p_entity_id, p_description, p_ip_address);
            END
        `);
        console.log('  ✅ تم إنشاء إجراء تسجيل الأنشطة');
        
    } catch (error) {
        console.error('❌ خطأ في إنشاء الفيوز والإجراءات:', error.message);
        throw error;
    }
}

// إنشاء التريجرز
async function createTriggers(connection) {
    console.log('⚡ إنشاء التريجرز...');
    
    try {
        // تريجر لإنشاء الوثائق الافتراضية عند إضافة مستخدم جديد
        await connection.query(`
            CREATE TRIGGER after_user_insert
                AFTER INSERT ON users
                FOR EACH ROW
            BEGIN
                DECLARE doc_counter INT DEFAULT 1;
                
                INSERT INTO documents (user_id, document_type, document_name, document_number, is_required) VALUES
                (NEW.id, 'Identity', 'National ID', doc_counter, TRUE);
                SET doc_counter = doc_counter + 1;
                
                INSERT INTO documents (user_id, document_type, document_name, document_number, is_required) VALUES
                (NEW.id, 'Identity', 'Passport Copy', doc_counter, FALSE),
                (NEW.id, 'Address', 'Utility Bill', doc_counter + 1, TRUE),
                (NEW.id, 'Address', 'Property Ownership', doc_counter + 2, TRUE),
                (NEW.id, 'Financial', 'Bank Statement', doc_counter + 3, TRUE),
                (NEW.id, 'Financial', 'Income Certificate', doc_counter + 4, TRUE),
                (NEW.id, 'Technical', 'Site Survey', doc_counter + 5, TRUE),
                (NEW.id, 'Technical', 'Electrical Assessment', doc_counter + 6, TRUE),
                (NEW.id, 'Legal', 'Installation Permit', doc_counter + 7, TRUE),
                (NEW.id, 'Legal', 'Grid Connection Approval', doc_counter + 8, TRUE),
                (NEW.id, 'Contract', 'Purchase Agreement', doc_counter + 9, TRUE),
                (NEW.id, 'Contract', 'Warranty Document', doc_counter + 10, TRUE),
                (NEW.id, 'Insurance', 'System Insurance', doc_counter + 11, FALSE),
                (NEW.id, 'Compliance', 'Safety Certificate', doc_counter + 12, TRUE),
                (NEW.id, 'Compliance', 'Quality Assurance', doc_counter + 13, TRUE),
                (NEW.id, 'Installation', 'Completion Certificate', doc_counter + 14, TRUE),
                (NEW.id, 'Installation', 'Handover Document', doc_counter + 15, TRUE);
            END
        `);
        console.log('  ✅ تم إنشاء تريجر إضافة المستخدم');
        
        // تريجر لتسجيل حذف المستخدم
        await connection.query(`
            CREATE TRIGGER before_user_delete
                BEFORE DELETE ON users
                FOR EACH ROW
            BEGIN
                INSERT INTO activity_logs (user_type, user_id, action, entity_type, entity_id, description)
                VALUES ('admin', 1, 'DELETE_USER', 'user', OLD.id, CONCAT('User deleted: ', OLD.first_name, ' ', OLD.last_name));
            END
        `);
        console.log('  ✅ تم إنشاء تريجر حذف المستخدم');
        
    } catch (error) {
        console.error('❌ خطأ في إنشاء التريجرز:', error.message);
        throw error;
    }
}

// إنشاء الفهارس المحسنة للأداء
async function createIndexes(connection) {
    console.log('📊 إنشاء الفهارس المحسنة...');
    
    try {
        await connection.query(`
            CREATE INDEX idx_user_documents_status ON documents(user_id, is_completed, is_required)
        `);
        
        await connection.query(`
            CREATE INDEX idx_tasks_status_priority ON tasks(status, priority, due_date)
        `);
        
        await connection.query(`
            CREATE INDEX idx_activity_logs_user_action ON activity_logs(user_type, user_id, action, created_at)
        `);
        
        await connection.query(`
            CREATE INDEX idx_user_registration_active ON users(registration_date, is_active)
        `);
        
        console.log('  ✅ تم إنشاء الفهارس المحسنة');
        
    } catch (error) {
        console.error('❌ خطأ في إنشاء الفهارس:', error.message);
        throw error;
    }
}

// عرض إحصائيات قاعدة البيانات
async function showDatabaseStats(connection) {
    try {
        console.log('📈 إحصائيات قاعدة البيانات:');
        console.log('========================================');
        
        const [users] = await connection.query('SELECT COUNT(*) as count FROM users');
        console.log(`👥 المستخدمون: ${users[0].count}`);
        
        const [admins] = await connection.query('SELECT COUNT(*) as count FROM admins');
        console.log(`👨‍💼 المديرون: ${admins[0].count}`);
        
        const [tasks] = await connection.query('SELECT COUNT(*) as count FROM tasks');
        console.log(`📝 المهام: ${tasks[0].count}`);
        
        const [documents] = await connection.query('SELECT COUNT(*) as count FROM documents');
        console.log(`📄 الوثائق: ${documents[0].count}`);
        
        const [completedDocs] = await connection.query('SELECT COUNT(*) as count FROM documents WHERE is_completed = TRUE');
        console.log(`✅ الوثائق المكتملة: ${completedDocs[0].count}`);
        
        const [settings] = await connection.query('SELECT COUNT(*) as count FROM settings');
        console.log(`⚙️  الإعدادات: ${settings[0].count}`);
        
        console.log('========================================');
        
        // عرض المستخدمين مع تقدم الوثائق
        console.log('📊 تقدم المستخدمين:');
        const [progressData] = await connection.query('SELECT * FROM user_progress_view');
        progressData.forEach(user => {
            console.log(`  • ${user.first_name} ${user.last_name}: ${user.completed_documents}/${user.total_documents} (${user.completion_percentage}%) - ${user.status}`);
        });
        
        console.log('========================================');
        
    } catch (error) {
        console.error('❌ خطأ في عرض الإحصائيات:', error.message);
    }
}

// تشغيل السكريبت
if (require.main === module) {
    initializeDatabase()
        .then(() => {
            console.log('✨ تم إنجاز التهيئة بنجاح!');
            process.exit(0);
        })
        .catch((error) => {
            console.error('💥 فشل في التهيئة:', error);
            process.exit(1);
        });
}

module.exports = { initializeDatabase };
