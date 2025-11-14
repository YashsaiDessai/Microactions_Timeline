(async function () {
  // Init and check session/user
  const { data: { session }, error: sessionErr } = await supabase.auth.getSession();
  const user = session?.user || null;
  let isAdmin = false;

  if (user) {
    // Check admin status
    const { data: profile, error: profileErr } = await supabase
      .from('profiles')
      .select('is_admin')
      .eq('id', user.id)
      .single();

    if (profile?.is_admin) {
      isAdmin = true;
    }
  }

  // Show Add Challenge button if admin
  const addBtn = document.getElementById('addChallengeBtn');
  if (addBtn && isAdmin) {
    addBtn.classList.remove('d-none');
    addBtn.addEventListener('click', () => {
      window.location.href = 'admin-challenges.html';
    });
  }

  // Load challenges list
  async function loadChallenges() {
    const { data, error } = await supabase.from('challenges').select('*').order('created_at', { ascending: false });
    const { data: joined } = user ? await supabase.from('user_challenges').select('challenge_id').eq('user_id', user.id) : { data: [] };
    const joinedSet = new Set((joined || []).map(r => r.challenge_id));

    const container = document.getElementById('challengesContainer');
    container.innerHTML = '';
    if (!data?.length) {
      container.innerHTML = '<p class="text-center">No challenges available yet.</p>';
      return;
    }
    data.forEach(ch => {
      const isJoined = joinedSet.has(ch.id);
      container.innerHTML += `
        <div class="col-md-4">
          <div class="card challenge-card p-4 mb-4">
            <h5 class="text-success fw-bold">${ch.title}</h5>
            <p>${ch.description || ''}</p>
            <strong>Timeline:</strong>
            <span class="badge bg-info text-dark">${new Date(ch.created_at).toLocaleDateString()}</span>
            <p><strong>Points:</strong> +${ch.points}</p>
            <a href="challenge-details.html?id=${ch.id}" class="btn btn-outline-primary btn-sm mb-2">View Timeline</a>
            ${isJoined
              ? `<button class="btn btn-secondary btn-sm w-100" disabled>Joined</button>`
              : `<button class="btn btn-success btn-sm w-100 join-btn" data-ch="${ch.id}">Join</button>`}
          </div>
        </div>
      `;
    });

    // bind join buttons
    document.querySelectorAll('.join-btn').forEach(b => {
      b.addEventListener('click', async () => {
        if (!user) return alert('Please log in to join a challenge.');
        const chId = b.dataset.ch;
        const { error } = await supabase.from('user_challenges').insert([{ user_id: user.id, challenge_id: chId }]);
        if (error) return alert(error.message);
        await loadChallenges();
      });
    });
  }

  await loadChallenges();
})();
