<?php
// view_feedback.php
require_once 'config.php';
require_login();

// If you want only certain users to view (admins), add an is_admin check here.
// e.g. if ($_SESSION['role'] !== 'admin') { http_response_code(403); exit('Forbidden'); }

$db = get_db();
$rows = $db->query("SELECT * FROM feedback ORDER BY created_at DESC LIMIT 200")->fetchAll();
?>
<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Feedback List</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet"/>
</head>
<body class="bg-light">
  <div class="container py-4">
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h3>Feedback (latest)</h3>
      <a href="index.html" class="btn btn-sm btn-outline-secondary">Home</a>
    </div>

    <table class="table table-striped table-bordered">
      <thead>
        <tr>
          <th>#</th><th>User</th><th>Email</th><th>Rating</th><th>Message</th><th>When</th>
        </tr>
      </thead>
      <tbody>
        <?php foreach ($rows as $r): ?>
          <tr>
            <td><?php echo htmlspecialchars($r['id']); ?></td>
            <td><?php echo htmlspecialchars($r['user_name'] ?: $r['user_id']); ?></td>
            <td><?php echo htmlspecialchars($r['email']); ?></td>
            <td><?php echo htmlspecialchars($r['rating']); ?></td>
            <td style="max-width:400px;white-space:pre-wrap;"><?php echo htmlspecialchars($r['message']); ?></td>
            <td><?php echo htmlspecialchars($r['created_at']); ?></td>
          </tr>
        <?php endforeach; ?>
      </tbody>
    </table>
  </div>
</body>
</html>
