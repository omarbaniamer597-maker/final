<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, DELETE');
header('Access-Control-Allow-Headers: Content-Type');

require_once 'admin_functions.php';

$action = $_GET['action'] ?? '';

try {
    switch ($action) {
        case 'getAll':
            $admins = getAdmins();
            // معالجة الصور إذا كانت موجودة
            foreach ($admins as &$admin) {
                if ($admin['image']) {
                    $admin['image'] = 'data:image/jpeg;base64,' . base64_encode($admin['image']);
                }
            }
            echo json_encode(['success' => true, 'admins' => $admins]);
            break;
            
        case 'add':
            $name = $_POST['name'] ?? '';
            $email = $_POST['email'] ?? '';
            $phone = $_POST['phone'] ?? '';
            $password = $_POST['password'] ?? '';
            $image = null;
            
            // معالجة صورة المشرف إذا تم رفعها
            if (isset($_FILES['image']) && $_FILES['image']['error'] === UPLOAD_ERR_OK) {
                $image = file_get_contents($_FILES['image']['tmp_name']);
            }
            
            if (empty($name) || empty($email) || empty($phone) || empty($password)) {
                echo json_encode(['success' => false, 'message' => 'All fields are required']);
                exit;
            }
            
            if (addAdmin($name, $email, $phone, $password, $image)) {
                // الحصول على آخر ID تم إدخاله
                global $pdo;
                $lastId = $pdo->lastInsertId();
                echo json_encode(['success' => true, 'id' => $lastId, 'image' => $image ? 'data:image/jpeg;base64,' . base64_encode($image) : null]);
            } else {
                echo json_encode(['success' => false, 'message' => 'Failed to add admin']);
            }
            break;
            
        case 'delete':
            $id = $_GET['id'] ?? 0;
            if (deleteAdmin($id)) {
                echo json_encode(['success' => true]);
            } else {
                echo json_encode(['success' => false, 'message' => 'Failed to delete admin']);
            }
            break;
            
        case 'deleteAll':
            if (deleteAllAdmins()) {
                echo json_encode(['success' => true]);
            } else {
                echo json_encode(['success' => false, 'message' => 'Failed to delete all admins']);
            }
            break;
            
        case 'checkEmail':
            $email = $_GET['email'] ?? '';
            if (emailExists($email)) {
                echo json_encode(['exists' => true]);
            } else {
                echo json_encode(['exists' => false]);
            }
            break;
            
        default:
            echo json_encode(['success' => false, 'message' => 'Invalid action']);
            break;
    }
} catch (Exception $e) {
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
?>