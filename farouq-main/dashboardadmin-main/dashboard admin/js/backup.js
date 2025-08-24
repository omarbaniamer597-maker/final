r// scripts/backup.js
// سكريبت النسخ الاحتياطي لقاعدة البيانات

const mysql = require('mysql2/promise');
const fs = require('fs').promises;
const path = require('path');
const { exec } = require('child_process');
const { promisify } = require('util');
require('dotenv').config();

const execAsync = promisify(exec);

class DatabaseBackup {
    constructor() {
        this.dbConfig = {
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            database: process.env.DB_NAME || 'solar_management',
            port: process.env.DB_PORT || 3306
        };
        
        this.backupDir = process.env.BACKUP_DIR || './backups';
        this.retentionDays = parseInt(process.env.BACKUP_RETENTION_DAYS) || 30;
    }

    // إنشاء مجلد النسخ الاحتياطية إذا لم يكن موجوداً
    async ensureBackupDirectory() {
        try {
            await fs.mkdir(this.backupDir, { recursive: true });
            console.log(`📁 تم التأكد من وجود مجلد النسخ الاحتياطية: ${this.backupDir}`);
        } catch (error) {
            console.error('❌ خطأ في إنشاء مجلد النسخ الاحتياطية:', error.message);
            throw error;
        }
    }

    // إنشاء نسخة احتياطية باستخدام mysqldump
    async createMySQLDump() {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const filename = `backup_${this.dbConfig.database}_${timestamp}.sql`;
        const filepath = path.join(this.backupDir, filename);

        try {
            console.log('🔄 بدء إنشاء النسخة الاحتياطية باستخدام mysqldump...');

            // تجميع أمر mysqldump
            const dumpCommand = [
                'mysqldump',
                `--host=${this.dbConfig.host}`,
                `--port=${this.dbConfig.port}`,
                `--user=${this.dbConfig.user}`,
                this.dbConfig.password ? `--password=${this.dbConfig.password}` : '',
                '--single-transaction',
                '--routines',
                '--triggers',
                '--lock-tables=false',
                '--complete-insert',
                '--extended-insert',
                '--comments',
                '--dump-date',
                this.dbConfig.database,
                `> "${filepath}"`
            ].filter(Boolean).join(' ');

            // تنفيذ أمر النسخ الاحتياطي
            const { stdout, stderr } = await execAsync(dumpCommand);
            
            if (stderr && !stderr.includes('Warning')) {
                throw new Error(`mysqldump error: ${stderr}`);
            }

            // التحقق من حجم الملف
            const stats = await fs.stat(filepath);
            const fileSizeKB = Math.round(stats.size / 1024);

            console.log(`✅ تم إنشاء النسخة الاحتياطية بنجاح:`);
            console.log(`   📄 الملف: ${filename}`);
            console.log(`   📊 الحجم: ${fileSizeKB} KB`);
            console.log(`   📅 التاريخ: ${new Date().toLocaleString('ar-JO')}`);

            return {
                filename,
                filepath,
                size: stats.size,
                created: new Date()
            };

        } catch (error) {
            console.error('❌ خطأ في إنشاء النسخة الاحتياطية:', error.message);
            
            // في حالة فشل mysqldump، استخدم النسخ الاحتياطي اليدوي
            console.log('🔄 محاولة النسخ الاحتياطي اليدوي...');
            return await this.createManualBackup();
        }
    }

    // إنشاء نسخة احتياطية يدوية
    async createManualBackup() {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const filename = `manual_backup_${this.dbConfig.database}_${timestamp}.sql`;
        const filepath = path.join(this.backupDir, filename);

        let connection;
        let backupContent = '';

        try {
            console.log('🔄 بدء النسخ الاحتياطي اليدوي...');
            
            connection = await mysql.createConnection(this.dbConfig);

            // إضافة header للملف
            backupContent += `-- Red Sea Sun Energy Management System Backup\n`;
            backupContent += `-- Database: ${this.dbConfig.database}\n`;
            backupContent += `-- Generated: ${new Date().toISOString()}\n`;
            backupContent += `-- Host: ${this.dbConfig.host}:${this.dbConfig.port}\n\n`;
            backupContent += `SET FOREIGN_KEY_CHECKS = 0;\n`;
            backupContent += `SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";\n`;
            backupContent += `SET time_zone = "+00:00";\n\n`;

            // الحصول على قائمة الجداول
            const [tables] = await connection.query('SHOW TABLES');
            const tableNames = tables.map(row => Object.values(row)[0]);

            console.log(`📊 جداول قاعدة البيانات: ${tableNames.length}`);

            // نسخ كل جدول
            for (const tableName of tableNames) {
                console.log(`  🔄 نسخ جدول: ${tableName}`);
                
                // هيكل الجدول
                const [createTable] = await connection.query(`SHOW CREATE TABLE ${tableName}`);
                backupContent += `\n-- Table structure for ${tableName}\n`;
                backupContent += `DROP TABLE IF EXISTS \`${tableName}\`;\n`;
                backupContent += `${createTable[0]['Create Table']};\n\n`;

                // بيانات الجدول
                const [rows] = await connection.query(`SELECT * FROM ${tableName}`);
                
                if (rows.length > 0) {
                    backupContent += `-- Dumping data for table ${tableName}\n`;
                    backupContent += `LOCK TABLES \`${tableName}\` WRITE;\n`;
                    backupContent += `/*!40000 ALTER TABLE \`${tableName}\` DISABLE KEYS */;\n`;

                    // تجميع البيانات في مجموعات لتحسين الأداء
                    const batchSize = 100;
                    for (let i = 0; i < rows.length; i += batchSize) {
                        const batch = rows.slice(i, i + batchSize);
                        const values = batch.map(row => {
                            const escapedValues = Object.values(row).map(value => {
                                if (value === null) return 'NULL';
                                if (typeof value === 'string') {
                                    return `'${value.replace(/'/g, "\\'").replace(/\n/g, '\\n').replace(/\r/g, '\\r')}'`;
                                }
                                if (value instanceof Date) {
                                    return `'${value.toISOString().slice(0, 19).replace('T', ' ')}'`;
                                }
                                return value.toString();
                            }).join(',');
                            return `(${escapedValues})`;
                        }).join(',\n');

                        const columns = Object.keys(rows[0]).map(col => `\`${col}\``).join(',');
                        backupContent += `INSERT INTO \`${tableName}\` (${columns}) VALUES\n${values};\n`;
                    }

                    backupContent += `/*!40000 ALTER TABLE \`${tableName}\` ENABLE KEYS */;\n`;
                    backupContent += `UNLOCK TABLES;\n\n`;
                }
            }

            // نسخ الفيوز
            const [views] = await connection.query(`
                SELECT TABLE_NAME FROM information_schema.VIEWS 
                WHERE TABLE_SCHEMA = ?
            `, [this.dbConfig.database]);

            for (const view of views) {
                const viewName = view.TABLE_NAME;
                console.log(`  👁️ نسخ فيو: ${viewName}`);
                
                const [createView] = await connection.query(`SHOW CREATE VIEW ${viewName}`);
                backupContent += `\n-- View structure for ${viewName}\n`;
                backupContent += `DROP VIEW IF EXISTS \`${viewName}\`;\n`;
                backupContent += `${createView[0]['Create View']};\n\n`;
            }

            // نسخ الإجراءات المخزنة
            const [procedures] = await connection.query(`
                SELECT ROUTINE_NAME FROM information_schema.ROUTINES 
                WHERE ROUTINE_SCHEMA = ? AND ROUTINE_TYPE = 'PROCEDURE'
            `, [this.dbConfig.database]);

            for (const proc of procedures) {
                const procName = proc.ROUTINE_NAME;
                console.log(`  ⚙️ نسخ إجراء: ${procName}`);
                
                const [createProc] = await connection.query(`SHOW CREATE PROCEDURE ${procName}`);
                backupContent += `\n-- Procedure structure for ${procName}\n`;
                backupContent += `DROP PROCEDURE IF EXISTS \`${procName}\`;\n`;
                backupContent += `DELIMITER ;;\n`;
                backupContent += `${createProc[0]['Create Procedure']};;\n`;
                backupContent += `DELIMITER ;\n\n`;
            }

            // إضافة footer
            backupContent += `SET FOREIGN_KEY_CHECKS = 1;\n`;
            backupContent += `-- Backup completed successfully\n`;

            // كتابة الملف
            await fs.writeFile(filepath, backupContent, 'utf8');

            // التحقق من حجم الملف
            const stats = await fs.stat(filepath);
            const fileSizeKB = Math.round(stats.size / 1024);

            console.log(`✅ تم إنشاء النسخة الاحتياطية اليدوية بنجاح:`);
            console.log(`   📄 الملف: ${filename}`);
            console.log(`   📊 الحجم: ${fileSizeKB} KB`);
            console.log(`   📅 التاريخ: ${new Date().toLocaleString('ar-JO')}`);

            return {
                filename,
                filepath,
                size: stats.size,
                created: new Date()
            };

        } catch (error) {
            console.error('❌ خطأ في النسخ الاحتياطي اليدوي:', error.message);
            throw error;
        } finally {
            if (connection) {
                await connection.end();
            }
        }
    }

    // تنظيف النسخ الاحتياطية القديمة
    async cleanupOldBackups() {
        try {
            console.log(`🧹 تنظيف النسخ الاحتياطية الأقدم من ${this.retentionDays} يوماً...`);

            const files = await fs.readdir(this.backupDir);
            const cutoffDate = new Date();
            cutoffDate.setDate(cutoffDate.getDate() - this.retentionDays);

            let deletedCount = 0;
            let deletedSize = 0;

            for (const file of files) {
                if (file.endsWith('.sql')) {
                    const filepath = path.join(this.backupDir, file);
                    const stats = await fs.stat(filepath);
                    
                    if (stats.mtime < cutoffDate) {
                        deletedSize += stats.size;
                        await fs.unlink(filepath);
                        deletedCount++;
                        console.log(`  🗑️ تم حذف: ${file}`);
                    }
                }
            }

            if (deletedCount > 0) {
                const deletedSizeKB = Math.round(deletedSize / 1024);
                console.log(`✅ تم حذف ${deletedCount} ملف (${deletedSizeKB} KB)`);
            } else {
                console.log('ℹ️  لا توجد ملفات قديمة للحذف');
            }

        } catch (error) {
            console.error('❌ خطأ في تنظيف النسخ الاحتياطية:', error.message);
        }
    }

    // الحصول على قائمة النسخ الاحتياطية
    async getBackupList() {
        try {
            const files = await fs.readdir(this.backupDir);
            const backups = [];

            for (const file of files) {
                if (file.endsWith('.sql')) {
                    const filepath = path.join(this.backupDir, file);
                    const stats = await fs.stat(filepath);
                    
                    backups.push({
                        filename: file,
                        filepath: filepath,
                        size: stats.size,
                        created: stats.mtime,
                        sizeKB: Math.round(stats.size / 1024)
                    });
                }
            }

            // ترتيب حسب تاريخ الإنشاء (الأحدث أولاً)
            return backups.sort((a, b) => b.created - a.created);

        } catch (error) {
            console.error('❌ خطأ في الحصول على قائمة النسخ الاحتياطية:', error.message);
            return [];
        }
    }

    // استعادة نسخة احتياطية
    async restoreBackup(backupFilepath) {
        try {
            console.log(`🔄 بدء استعادة النسخة الاحتياطية: ${path.basename(backupFilepath)}`);

            // التحقق من وجود الملف
            await fs.access(backupFilepath);

            // استعادة باستخدام mysql command
            const restoreCommand = [
                'mysql',
                `--host=${this.dbConfig.host}`,
                `--port=${this.dbConfig.port}`,
                `--user=${this.dbConfig.user}`,
                this.dbConfig.password ? `--password=${this.dbConfig.password}` : '',
                this.dbConfig.database,
                `< "${backupFilepath}"`
            ].filter(Boolean).join(' ');

            const { stdout, stderr } = await execAsync(restoreCommand);
            
            if (stderr && !stderr.includes('Warning')) {
                throw new Error(`mysql restore error: ${stderr}`);
            }

            console.log('✅ تم استعادة النسخة الاحتياطية بنجاح');

        } catch (error) {
            console.error('❌ خطأ في استعادة النسخة الاحتياطية:', error.message);
            throw error;
        }
    }

    // تشغيل النسخ الاحتياطي الكامل
    async performFullBackup() {
        try {
            console.log('🌟 بدء النسخ الاحتياطي الكامل...');
            console.log('========================================');

            // التأكد من وجود مجلد النسخ الاحتياطية
            await this.ensureBackupDirectory();

            // إنشاء النسخة الاحتياطية
            const backup = await this.createMySQLDump();

            // تنظيف النسخ القديمة
            await this.cleanupOldBackups();

            // عرض قائمة النسخ الاحتياطية
            const backups = await this.getBackupList();
            console.log(`\n📋 النسخ الاحتياطية المتاحة: ${backups.length}`);
            backups.slice(0, 5).forEach((backup, index) => {
                console.log(`  ${index + 1}. ${backup.filename} (${backup.sizeKB} KB) - ${backup.created.toLocaleString('ar-JO')}`);
            });

            console.log('========================================');
            console.log('✨ تم إنجاز النسخ الاحتياطي بنجاح!');

            return backup;

        } catch (error) {
            console.error('💥 فشل في النسخ الاحتياطي:', error.message);
            throw error;
        }
    }

    // تسجيل النشاط في قاعدة البيانات
    async logBackupActivity(action, details) {
        let connection;
        try {
            connection = await mysql.createConnection(this.dbConfig);
            await connection.query(`
                INSERT INTO activity_logs (user_type, user_id, action, entity_type, description)
                VALUES ('admin', 1, ?, 'backup', ?)
            `, [action, details]);
        } catch (error) {
            console.error('خطأ في تسجيل نشاط النسخ الاحتياطي:', error.message);
        } finally {
            if (connection) {
                await connection.end();
            }
        }
    }
}

// تشغيل السكريبت
async function main() {
    const backup = new DatabaseBackup();
    
    try {
        const result = await backup.performFullBackup();
        
        // تسجيل النشاط
        await backup.logBackupActivity('CREATE_BACKUP', `Created backup: ${result.filename}`);
        
        process.exit(0);
    } catch (error) {
        await backup.logBackupActivity('BACKUP_ERROR', `Backup failed: ${error.message}`);
        process.exit(1);
    }
}

// تصدير الكلاس للاستخدام في ملفات أخرى
module.exports = DatabaseBackup;

// تشغيل المباشر إذا تم استدعاء الملف مباشرة
if (require.main === module) {
    main();
}