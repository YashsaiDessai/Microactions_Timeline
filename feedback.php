<?php
// feedback.php
require_once 'config.php';
//require_login();



if (empty($_SESSION['logged_in'])) {
    $_SESSION['logged_in'] = true;
    $_SESSION['user_id']   = 'test_user';
    $_SESSION['user_name'] = 'Tester';
}

$user_id = $_SESSION['user_id'];
$user_name = $_SESSION['user_name'] ?? '';
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Feedback</title>
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet"/>
</head>
<body class="bg-light">
  <div class="container py-4">
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h3>Send Feedback</h3>
    
    </div>

    <div class="card shadow-sm">
      <div class="card-body">
        <form id="feedbackForm" method="post" action="submit_feedback.php" novalidate>
          <input type="hidden" name="user_id" value="<?php echo htmlspecialchars($user_id); ?>">
          <div class="mb-3">
            <label class="form-label">Name (optional)</label>
            <input name="user_name" class="form-control" value="<?php echo htmlspecialchars($user_name); ?>">
          </div>

          <div class="mb-3">
            <label class="form-label">Email (optional)</label>
            <input name="email" type="email" class="form-control" placeholder="you@example.com">
          </div>

          <div class="mb-3">
            <label class="form-label">Rating</label>
            <select name="rating" class="form-select" required>
              <option value="">Select rating</option>
              <option value="5">5 — Excellent</option>
              <option value="4">4 — Good</option>
              <option value="3">3 — Okay</option>
              <option value="2">2 — Poor</option>
              <option value="1">1 — Very poor</option>
            </select>
            <div class="invalid-feedback">Please give a rating (1–5).</div>
          </div>

          <div class="mb-3">
            <label class="form-label">Message</label>
            <textarea name="message" rows="5" class="form-control" placeholder="Any suggestions or bugs?"></textarea>
          </div>

          <button class="btn btn-success" type="submit">Submit</button>
          <div id="formAlert" class="mt-3"></div>
        </form>
      </div>
    </div>
  </div>

  <script>
    // basic client-side validation UI (progressively enhanced)
    (function() {
      const form = document.getElementById('feedbackForm');
      form.addEventListener('submit', function(e) {
        if (!form.checkValidity()) {
          e.preventDefault();
          e.stopPropagation();
          form.classList.add('was-validated');
          return;
        }
        // Let it submit normally to submit_feedback.php
      });
    })();
  </script>
</body>
</html>
