(async function () {
  // Get Supabase session & user
  const { data: { session }, error: sessionError } = await supabase.auth.getSession();
  const user = session?.user || null;

  // HTML target
  const details = document.getElementById('challengeDetails');

  // Show login prompt if not logged in
  if (!user) {
    details.innerHTML = `
      <div class="alert alert-warning my-4 p-4 text-center lead">
        You must <a href="auth.html">log in</a> to join challenges.
      </div>
    `;
    return;
  }

  // Get challenge ID from URL
  const urlParams = new URLSearchParams(window.location.search);
  const chId = urlParams.get('id');
  if (!chId) {
    details.innerHTML = `<div class="alert alert-danger my-4 p-4 text-center">Challenge not specified.</div>`;
    return;
  }

  // Fetch challenge
  const { data, error } = await supabase.from('challenges').select('*').eq('id', chId).single();
  if (error || !data) {
    details.innerHTML = '<div class="alert alert-danger my-4 p-4 text-center">Challenge not found.</div>';
    return;
  }

  // Check if user has joined
  let joined = false;
  const { data: joinedData } = await supabase
    .from('user_challenges')
    .select('id')
    .eq('user_id', user.id)
    .eq('challenge_id', chId)
    .maybeSingle();
  joined = !!joinedData;

  // Beautify timeline
  function formatTimeline(timelineRaw) {
    if (!timelineRaw) return `<i class="text-muted">No timeline provided.</i>`;
    // Split by commas, semis, or linebreaks, trim each, remove empties
    const entries = timelineRaw.split(/[\n,;]+/).map(s => s.trim()).filter(Boolean);
    if (entries.length <= 1) return `<span class="badge bg-info text-dark">${timelineRaw}</span>`;
    return `
      <ol class="list-group list-group-numbered mb-3">
        ${entries.map(item => `<li class="list-group-item">${item}</li>`).join('\n')}
      </ol>
    `;
  }

  // Render challenge details
  details.innerHTML = `
    <div class="card shadow p-4 mx-auto mt-4" style="max-width:600px;">
      <h2 class="fw-bold text-success mb-2 text-center">${data.title}</h2>
      <hr>
      <p class="lead mb-3">${data.description || '<i>No description.</i>'}</p>
      <div class="mb-2"><strong class="text-secondary">Points:</strong>
        <span class="badge bg-success ms-1 fs-6">+${data.points}</span>
      </div>
      <div class="mb-2">
        <strong class="text-secondary">Timeline:</strong>
        ${formatTimeline(data.timeline)}
      </div>
      <div class="mb-2"><strong class="text-secondary">Created:</strong>
        <span>${new Date(data.created_at).toLocaleString()}</span>
      </div>
      <div class="d-grid mt-4">
        ${!joined
          ? `<button class="btn btn-success btn-lg join-btn" id="joinChallengeBtn">Join Challenge</button>`
          : `<button class="btn btn-secondary btn-lg" disabled>Joined</button>`
        }
      </div>
    </div>
  `;

  // Handle join challenge
  const joinBtn = document.getElementById('joinChallengeBtn');
  if (joinBtn) {
    joinBtn.addEventListener('click', async () => {
      if (!user) return alert('Please log in to join!');
      joinBtn.disabled = true;
      joinBtn.innerText = "Joining...";
      const { error } = await supabase.from('user_challenges').insert([
        { user_id: user.id, challenge_id: chId }
      ]);
      if (error) {
        console.error("Join error:", error);
        alert("Failed to join challenge: " + error.message);
        joinBtn.disabled = false;
        joinBtn.innerText = "Join Challenge";
        return;
      }
      joinBtn.outerHTML = `<button class="btn btn-secondary btn-lg" disabled>Joined</button>`;
    });
  }
})();
