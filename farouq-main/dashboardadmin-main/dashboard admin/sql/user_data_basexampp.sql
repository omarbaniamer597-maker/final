-- ===================================
-- قاعدة بيانات إدارة المستخدمين لشركة Red Sea Sun
-- Solar Energy Management System Database
-- ===================================

-- إنشاء قاعدة البيانات
DROP DATABASE IF EXISTS solar_management;
CREATE DATABASE solar_management CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE solar_management;

-- ===================================
-- جدول المديرين (Admins)
-- ===================================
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
);

-- ===================================
-- جدول المستخدمين (Users)
-- ===================================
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
);

-- ===================================
-- جدول المهام (Tasks)
-- ===================================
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
);

-- ===================================
-- جدول الوثائق (Documents)
-- ===================================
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
);

-- ===================================
-- جدول تسجيل الأنشطة (Activity Logs)
-- ===================================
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
);

-- ===================================
-- جدول الإعدادات (Settings)
-- ===================================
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
);

-- ===================================
-- جدول الجلسات (Sessions)
-- ===================================
CREATE TABLE user_sessions (
    id VARCHAR(128) PRIMARY KEY,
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
);

-- ===================================
-- إدراج البيانات الأساسية
-- ===================================

-- إدراج المديرين الافتراضيين
INSERT INTO admins (name, email, phone, password) VALUES
('Ahmad Farouq', 'ahmadfarouq321@gmail.com', '0796908910', '$2b$10$encrypted_password_hash_1'),
('Bilal Katkat', 'bilalkatkat321@gmail.com', '0796908910', '$2b$10$encrypted_password_hash_2'),
('Super Admin', 'admin@redseasun.com', '+962791234567', '$2b$10$encrypted_password_hash_3');

-- إدراج المستخدمين النموذجيين
INSERT INTO users (username, password, first_name, last_name, email, address, system_size, system_price, phone_number, registration_date) VALUES
('john_doe', '$2b$10$hashed_password_1', 'John', 'Doe', 'john@example.com', '123 Main St, Amman, Jordan', 5.50, 15000.00, '+962791111111', '2023-11-15'),
('jane_smith', '$2b$10$hashed_password_2', 'Jane', 'Smith', 'jane@example.com', '456 Oak Ave, Zarqa, Jordan', 8.00, 22000.00, '+962792222222', '2023-11-20'),
('ahmed_ali', '$2b$10$hashed_password_3', 'Ahmed', 'Ali', 'ahmed@example.com', '789 Palm St, Irbid, Jordan', 6.20, 18500.00, '+962793333333', '2023-12-01'),
('sara_williams', '$2b$10$hashed_password_4', 'Sara', 'Williams', 'sara@example.com', '101 Pine Rd, Aqaba, Jordan', 7.50, 21000.00, '+962794444444', '2023-12-05');

-- إدراج أنواع الوثائق المطلوبة لكل مستخدم
INSERT INTO documents (user_id, document_type, document_name, document_number, is_required) VALUES
-- للمستخدم الأول
(1, 'Identity', 'National ID', 1, TRUE),
(1, 'Identity', 'Passport Copy', 2, FALSE),
(1, 'Address', 'Utility Bill', 3, TRUE),
(1, 'Address', 'Property Ownership', 4, TRUE),
(1, 'Financial', 'Bank Statement', 5, TRUE),
(1, 'Financial', 'Income Certificate', 6, TRUE),
(1, 'Technical', 'Site Survey', 7, TRUE),
(1, 'Technical', 'Electrical Assessment', 8, TRUE),
(1, 'Legal', 'Installation Permit', 9, TRUE),
(1, 'Legal', 'Grid Connection Approval', 10, TRUE),
(1, 'Contract', 'Purchase Agreement', 11, TRUE),
(1, 'Contract', 'Warranty Document', 12, TRUE),
(1, 'Insurance', 'System Insurance', 13, FALSE),
(1, 'Compliance', 'Safety Certificate', 14, TRUE),
(1, 'Compliance', 'Quality Assurance', 15, TRUE),
(1, 'Installation', 'Completion Certificate', 16, TRUE),
(1, 'Installation', 'Handover Document', 17, TRUE);

-- نسخ نفس الوثائق للمستخدمين الآخرين
INSERT INTO documents (user_id, document_type, document_name, document_number, is_required)
SELECT 2, document_type, document_name, document_number, is_required FROM documents WHERE user_id = 1;

INSERT INTO documents (user_id, document_type, document_name, document_number, is_required)
SELECT 3, document_type, document_name, document_number, is_required FROM documents WHERE user_id = 1;

INSERT INTO documents (user_id, document_type, document_name, document_number, is_required)
SELECT 4, document_type, document_name, document_number, is_required FROM documents WHERE user_id = 1;

-- تحديث بعض الوثائق كمكتملة للمستخدم الأول (جون)
UPDATE documents SET is_completed = TRUE, verified_at = NOW(), verified_by = 1 
WHERE user_id = 1 AND document_number IN (1,2,3,4,5,6,7);

-- تحديث جميع الوثائق كمكتملة للمستخدم الثاني (جين)
UPDATE documents SET is_completed = TRUE, verified_at = NOW(), verified_by = 1 
WHERE user_id = 2;

-- تحديث جزء من الوثائق للمستخدم الثالث (أحمد)
UPDATE documents SET is_completed = TRUE, verified_at = NOW(), verified_by = 2
WHERE user_id = 3 AND document_number IN (1,2,3,4,5,6,7,8,9,10);

-- إدراج المهام النموذجية
INSERT INTO tasks (title, description, priority, status, due_date, assigned_to, created_by, user_id, category) VALUES
('Review system proposal for John Doe', 'Review and approve the solar system proposal submitted for John Doe', 'High', 'Pending', '2024-01-15', 1, 1, 1, 'Technical Review'),
('Contact Jane Smith for missing documents', 'Follow up with Jane Smith for the remaining documentation', 'Medium', 'In Progress', '2024-01-10', 2, 1, 2, 'Documentation'),
('Schedule site survey for Ahmed Ali', 'Arrange site survey appointment for Ahmed Ali installation', 'High', 'Pending', '2024-01-12', 1, 2, 3, 'Site Survey'),
('Prepare installation team for Sara Williams', 'Coordinate installation team and schedule for Sara Williams project', 'Medium', 'Pending', '2024-01-20', 2, 1, 4, 'Installation'),
('Update system database', 'Update the user management system database with latest information', 'Low', 'Completed', '2023-12-20', 1, 1, NULL, 'System Maintenance'),
('Prepare monthly analytics report', 'Generate comprehensive analytics report for December 2023', 'Medium', 'In Progress', '2024-01-05', 1, 1, NULL, 'Reporting');

-- إدراج الإعدادات الافتراضية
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
('company_address', 'Jordan, Zarqa', 'string', 'company', 'Company address', TRUE);

-- ===================================
-- إنشاء الفيوز (Views) للاستعلامات المعقدة
-- ===================================

-- فيو لعرض إحصائيات المستخدمين مع تقدم الوثائق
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
GROUP BY u.id;

-- فيو لعرض إحصائيات المهام
CREATE VIEW task_statistics_view AS
SELECT 
    COUNT(*) as total_tasks,
    SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) as completed_tasks,
    SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) as pending_tasks,
    SUM(CASE WHEN status = 'In Progress' THEN 1 ELSE 0 END) as in_progress_tasks,
    SUM(CASE WHEN priority = 'High' AND status != 'Completed' THEN 1 ELSE 0 END) as high_priority_pending,
    SUM(CASE WHEN due_date < CURDATE() AND status != 'Completed' THEN 1 ELSE 0 END) as overdue_tasks
FROM tasks;

-- فيو للأنشطة الأخيرة
CREATE VIEW recent_activities_view AS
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
LIMIT 50;

-- ===================================
-- إنشاء الإجراءات المخزنة (Stored Procedures)
-- ===================================

DELIMITER //

-- إجراء لإنشاء الوثائق الافتراضية للمستخدم الجديد
CREATE PROCEDURE CreateDefaultDocuments(IN user_id INT)
BEGIN
    DECLARE done INT DEFAULT FALSE;
    DECLARE doc_counter INT DEFAULT 1;
    
    INSERT INTO documents (user_id, document_type, document_name, document_number, is_required) VALUES
    (user_id, 'Identity', 'National ID', doc_counter, TRUE);
    SET doc_counter = doc_counter + 1;
    
    INSERT INTO documents (user_id, document_type, document_name, document_number, is_required) VALUES
    (user_id, 'Identity', 'Passport Copy', doc_counter, FALSE),
    (user_id, 'Address', 'Utility Bill', doc_counter + 1, TRUE),
    (user_id, 'Address', 'Property Ownership', doc_counter + 2, TRUE),
    (user_id, 'Financial', 'Bank Statement', doc_counter + 3, TRUE),
    (user_id, 'Financial', 'Income Certificate', doc_counter + 4, TRUE),
    (user_id, 'Technical', 'Site Survey', doc_counter + 5, TRUE),
    (user_id, 'Technical', 'Electrical Assessment', doc_counter + 6, TRUE),
    (user_id, 'Legal', 'Installation Permit', doc_counter + 7, TRUE),
    (user_id, 'Legal', 'Grid Connection Approval', doc_counter + 8, TRUE),
    (user_id, 'Contract', 'Purchase Agreement', doc_counter + 9, TRUE),
    (user_id, 'Contract', 'Warranty Document', doc_counter + 10, TRUE),
    (user_id, 'Insurance', 'System Insurance', doc_counter + 11, FALSE),
    (user_id, 'Compliance', 'Safety Certificate', doc_counter + 12, TRUE),
    (user_id, 'Compliance', 'Quality Assurance', doc_counter + 13, TRUE),
    (user_id, 'Installation', 'Completion Certificate', doc_counter + 14, TRUE),
    (user_id, 'Installation', 'Handover Document', doc_counter + 15, TRUE);
END //

-- إجراء لتسجيل الأنشطة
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
END //

DELIMITER ;

-- ===================================
-- إنشاء التريجرز (Triggers)
-- ===================================

DELIMITER //

-- تريجر لإنشاء الوثائق الافتراضية عند إضافة مستخدم جديد
CREATE TRIGGER after_user_insert
    AFTER INSERT ON users
    FOR EACH ROW
BEGIN
    CALL CreateDefaultDocuments(NEW.id);
END //

-- تريجر لتسجيل حذف المستخدم
CREATE TRIGGER before_user_delete
    BEFORE DELETE ON users
    FOR EACH ROW
BEGIN
    INSERT INTO activity_logs (user_type, user_id, action, entity_type, entity_id, description)
    VALUES ('admin', 1, 'DELETE_USER', 'user', OLD.id, CONCAT('User deleted: ', OLD.first_name, ' ', OLD.last_name));
END //

DELIMITER ;

-- ===================================
-- إنشاء الفهارس المحسنة للأداء
-- ===================================

-- فهارس مركبة لتحسين الاستعلامات
CREATE INDEX idx_user_documents_status ON documents(user_id, is_completed, is_required);
CREATE INDEX idx_tasks_status_priority ON tasks(status, priority, due_date);
CREATE INDEX idx_activity_logs_user_action ON activity_logs(user_type, user_id, action, created_at);
CREATE INDEX idx_user_registration_active ON users(registration_date, is_active);

-- ===================================
-- عرض معلومات قاعدة البيانات
-- ===================================

SELECT 'Database created successfully!' as Status;
SELECT COUNT(*) as 'Total Users' FROM users;
SELECT COUNT(*) as 'Total Admins' FROM admins;
SELECT COUNT(*) as 'Total Tasks' FROM tasks;
SELECT COUNT(*) as 'Total Documents' FROM documents;

-- عرض إحصائيات المستخدمين
SELECT * FROM user_progress_view;

-- عرض إحصائيات المهام
SELECT * FROM task_statistics_view