<?php
require_once 'db_connection.php';

// الحصول على جميع المشرفين
function getAdmins() {
    global $pdo;
    $stmt = $pdo->prepare("SELECT id, name, email, phone, image, created_at FROM admins");
    $stmt->execute();
    return $stmt->fetchAll(PDO::FETCH_ASSOC);
}

// إضافة مشرف جديد
function addAdmin($name, $email, $phone, $password, $image = null) {
    global $pdo;
    
    // تشفير كلمة المرور
    $hashedPassword = password_hash($password, PASSWORD_DEFAULT);
    
    $stmt = $pdo->prepare("INSERT INTO admins (name, email, phone, password, image) VALUES (?, ?, ?, ?, ?)");
    return $stmt->execute([$name, $email, $phone, $hashedPassword, $image]);
}

// حذف مشرف
function deleteAdmin($id) {
    global $pdo;
    $stmt = $pdo->prepare("DELETE FROM admins WHERE id = ?");
    return $stmt->execute([$id]);
}

// حذف جميع المشرفين
function deleteAllAdmins() {
    global $pdo;
    $stmt = $pdo->prepare("DELETE FROM admins");
    return $stmt->execute();
}

// التحقق من وجود البريد الإلكتروني
function emailExists($email) {
    global $pdo;
    $stmt = $pdo->prepare("SELECT COUNT(*) FROM admins WHERE email = ?");
    $stmt->execute([$email]);
    return $stmt->fetchColumn() > 0;
}
?>