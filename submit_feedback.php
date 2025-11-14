<?php
// submit_feedback.php
require_once 'config.php';
require_login();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    exit('Method not allowed');
}

// Read and sanitize input
$user_id = trim($_POST['user_id'] ?? '');
$user_name = trim($_POST['user_name'] ?? '');
$email = trim($_POST['email'] ?? '');
$rating = intval($_POST['rating'] ?? 0);
$message = trim($_POST['message'] ?? '');

// Basic server-side validation
$errors = [];
if ($user_id === '') $errors[] = 'Invalid user (not logged in).';
if ($rating < 1 || $rating > 5) $errors[] = 'Rating must be between 1 and 5.';
if (strlen($message) > 2000) $errors[] = 'Message too long (max 2000 chars).';

if (!empty($errors)) {
    // Show errors — you can replace this with redirect + flash in your app
    echo '<h3>Submission failed</h3><ul>';
    foreach ($errors as $e) echo '<li>' . htmlspecialchars($e) . '</li>';
    echo '</ul><a href="feedback.php">Back</a>';
    exit;
}

try {
    $db = get_db();
    $stmt = $db->prepare("INSERT INTO feedback (user_id, user_name, email, rating, message) VALUES (:user_id, :user_name, :email, :rating, :message)");
    $stmt->execute([
        ':user_id' => $user_id,
        ':user_name' => $user_name ?: null,
        ':email' => $email ?: null,
        ':rating' => $rating,
        ':message' => $message ?: null,
    ]);
} catch (Exception $ex) {
    // Log details server-side in real app
    die('Failed to save feedback: ' . $ex->getMessage());
}

// Redirect back with success message (simple)
header('Location: feedback.php?submitted=1');
exit;
