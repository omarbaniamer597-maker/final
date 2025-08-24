// config/database.js
const mysql = require('mysql2/promise');
require('dotenv').config();

// إعدادات الاتصال بقاعدة البيانات
const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'solar_management',
    port: process.env.DB_PORT || 3306,
    charset: 'utf8mb4',
    timezone: '+00:00',
    acquireTimeout: 60000,
    timeout: 60000,
    reconnect: true,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    ssl: false
};

// إنشاء pool للاتصالات
const pool = mysql.createPool(dbConfig);

// دالة للتحقق من الاتصال
async function testConnection() {
    try {
        const connection = await pool.getConnection();
        console.log('✅ Connected to MySQL database successfully!');
        console.log(`📊 Database: ${dbConfig.database}`);
        console.log(`🖥️  Host: ${dbConfig.host}:${dbConfig.port}`);
        connection.release();
        return true;
    } catch (error) {
        console.error('❌ Database connection failed:', error.message);
        return false;
    }
}

// دالة للحصول على إحصائيات قاعدة البيانات
async function getDatabaseStats() {
    try {
        const [users] = await pool.query('SELECT COUNT(*) as count FROM users WHERE is_active = 1');
        const [admins] = await pool.query('SELECT COUNT(*) as count FROM admins WHERE is_active = 1');
        const [tasks] = await pool.query('SELECT COUNT(*) as count FROM tasks');
        const [completedTasks] = await pool.query('SELECT COUNT(*) as count FROM tasks WHERE status = "Completed"');
        
        return {
            totalUsers: users[0].count,
            totalAdmins: admins[0].count,
            totalTasks: tasks[0].count,
            completedTasks: completedTasks[0].count
        };
    } catch (error) {
        console.error('Error fetching database stats:', error);
        return null;
    }
}

// دالة لتنفيذ الاستعلامات بأمان
async function executeQuery(query, params = []) {
    try {
        const [results] = await pool.execute(query, params);
        return { success: true, data: results };
    } catch (error) {
        console.error('Query execution error:', error);
        return { success: false, error: error.message };
    }
}

// دالة لإدراج سجل في جدول الأنشطة
async function logActivity(userType, userId, action, entityType = null, entityId = null, description = null, ipAddress = null) {
    const query = `
        INSERT INTO activity_logs (user_type, user_id, action, entity_type, entity_id, description, ip_address)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `;
    
    return await executeQuery(query, [userType, userId, action, entityType, entityId, description, ipAddress]);
}

// دالة لتنظيف الجلسات المنتهية الصلاحية
async function cleanupExpiredSessions() {
    const query = 'DELETE FROM user_sessions WHERE expires_at < NOW()';
    return await executeQuery(query);
}

// دالة للنسخ الاحتياطي الأساسي
async function createBackup() {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFile = `backup_${timestamp}.sql`;
    
    // في التطبيق الحقيقي، استخدم mysqldump
    console.log(`📦 Backup would be created: ${backupFile}`);
    return backupFile;
}

module.exports = {
    pool,
    testConnection,
    getDatabaseStats,
    executeQuery,
    logActivity,
    cleanupExpiredSessions,
    createBackup
};