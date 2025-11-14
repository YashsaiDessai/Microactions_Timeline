<?php
// config.php
session_start(); // start session for login-checks

define('DB_HOST', '127.0.0.1');
define('DB_NAME', 'microactions'); // same as SQL
define('DB_USER', 'root');
define('DB_PASS', ''); // default XAMPP root password is empty

function get_db() {
    static $pdo;
    if ($pdo) return $pdo;
    $dsn = 'mysql:host='.DB_HOST.';dbname='.DB_NAME.';charset=utf8mb4';
    try {
        $pdo = new PDO($dsn, DB_USER, DB_PASS, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
    } catch (Exception $e) {
        // In production don't show raw errors
        die('Database connection failed: ' . $e->getMessage());
    }
    return $pdo;
}

// Helper to require login. Adjust to match your project's session variable names.
function require_login() {
    // We expect your auth system to set these session values after login:
    // $_SESSION['logged_in'] = true; $_SESSION['user_id'] = '...'; $_SESSION['user_name'] = '...';
    if (empty($_SESSION['logged_in']) || empty($_SESSION['user_id'])) {
        // Redirect to login page
        header('Location: auth.html'); // or auth.php — adjust to your project
        exit;
    }
}
?>
