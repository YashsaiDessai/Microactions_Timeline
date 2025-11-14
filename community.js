(async function () {
  const { data: { session } } = await supabase.auth.getSession();
  const user = session?.user || null;

  // 1. Create profile map for name rendering
  async function loadProfileMap() {
    const { data: profiles } = await supabase.from('profiles').select('id, full_name');
    return Object.fromEntries((profiles || []).map(p => [p.id, p.full_name || 'User']));
  }

  async function loadPosts() {
    const profileMap = await loadProfileMap();

    // Just fetch posts (no join—more robust!)
    const { data: posts, error } = await supabase
      .from('community_posts')
      .select('*')
      .order('likes_count', { ascending: false });

    const container = document.getElementById('postsContainer');
    container.innerHTML = '';
    if (error || !posts?.length) {
      container.innerHTML = '<p class="text-center text-muted">No posts yet. Be the first to share!</p>';
      return;
    }

    posts.forEach(post => {
      // Lookup name/default initials
      const name = profileMap[post.user_id] || 'User';
      const initials = name !== 'User'
        ? `<span class="rounded-circle bg-success text-white d-inline-flex justify-content-center align-items-center"
              style="width:40px;height:40px;font-weight:bold;font-size:20px;">
                ${name.split(" ").map(x => x[0]).join('').toUpperCase()}
           </span>`
        : `<i class="bi bi-person-circle" style="font-size:2rem;vertical-align:middle;"></i>`;

      const created = new Date(post.created_at).toLocaleString();
      const isOwnPost = !!user && user.id === post.user_id; // Hide like button for own posts

      container.innerHTML += `
        <div class="card mb-3 shadow-sm community-post" style="border-left:4px solid #198754;">
          <div class="row g-0 align-items-center">
            <div class="col-auto p-3">${initials}</div>
            <div class="col">
              <div class="d-flex justify-content-between align-items-center">
                <div class="fw-bold">${name}</div>
                <div class="text-muted small">${created}</div>
              </div>
              <div class="mt-2 fs-5">${post.content.replace(/\n/g, "<br>")}</div>
            </div>
            <div class="col-auto px-4">
              <div>
                ${
                  !isOwnPost && user
                  ? `<button class="btn btn-outline-success like-btn d-inline-flex align-items-center" data-post="${post.id}">
                      <i class="bi bi-hand-thumbs-up${post.likes_count > 0 ? '-fill' : ''}"></i>
                      <span class="ms-1">${post.likes_count || 0}</span>
                    </button>`
                  : `<span class="text-muted"><i class="bi bi-hand-thumbs-up"></i> ${post.likes_count || 0}</span>`
                }
              </div>
            </div>
          </div>
        </div>
      `;
    });

    // Like/unlike button handler
    document.querySelectorAll('.like-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!user) return showAlert('Please log in to like posts.', 'warning');
        const postId = btn.dataset.post;
        const postObj = posts.find(p => p.id === postId);

        // See if a like already exists
        const { data: existingLike } = await supabase.from('post_likes')
          .select('id').eq('post_id', postId).eq('user_id', user.id).maybeSingle();

        if (existingLike) {
          // Unlike logic
          await supabase.from('post_likes').delete().eq('id', existingLike.id);
          await supabase.from('community_posts').update({
            likes_count: postObj.likes_count > 0 ? postObj.likes_count - 1 : 0
          }).eq('id', postId);
        } else {
          await supabase.from('post_likes').insert([{ post_id: postId, user_id: user.id }]);
          await supabase.from('community_posts').update({
            likes_count: (postObj.likes_count || 0) + 1
          }).eq('id', postId);
        }
        await loadPosts();
      });
    });
  }

  // Leaderboard logic
  async function loadLeaderboard() {
    const { data: profiles } = await supabase.from('profiles').select('id, full_name');
    const { data: userChals } = await supabase.from('user_challenges').select('user_id, challenge_id');
    const { data: chals } = await supabase.from('challenges').select('id, points');
    const userPoints = {};
    if (chals && userChals) {
      userChals.forEach(uc => {
        const chal = chals.find(c => c.id === uc.challenge_id);
        if (chal) userPoints[uc.user_id] = (userPoints[uc.user_id] || 0) + chal.points;
      });
    }
    const { data: posts } = await supabase.from('community_posts').select('user_id, likes_count');
    posts.forEach(post => {
      userPoints[post.user_id] = (userPoints[post.user_id] || 0) + (post.likes_count || 0);
    });
    const sorted = Object.entries(userPoints)
      .map(([user_id, points]) => ({
        user_id,
        points,
        name: profiles.find(p => p.id === user_id)?.full_name || 'User'
      }))
      .sort((a, b) => b.points - a.points);

    const leaderboardList = document.getElementById('leaderboardList');
    leaderboardList.innerHTML = '';
    sorted.forEach(user => {
      leaderboardList.innerHTML += `
        <li class="list-group-item d-flex justify-content-between align-items-center">
          ${user.name}
          <span class="badge bg-success rounded-pill">${user.points} pts</span>
        </li>
      `;
    });
  }

  // Post creation handler
  const createBtn = document.getElementById('createPostBtn');
  if (createBtn) {
    createBtn.addEventListener('click', async (e) => {
      e.preventDefault();
      if (!user) return showAlert('Please log in to post.', 'warning');
      const content = document.getElementById('newPostContent').value.trim();
      if (!content) return showAlert('Write something first.', 'danger');
      const { error } = await supabase.from('community_posts').insert([{ user_id: user.id, content, likes_count: 0 }]);
      if (error) return showAlert(error.message, 'danger');
      document.getElementById('newPostContent').value = '';
      await loadPosts();
      await loadLeaderboard();
      showAlert('Post added!', 'success');
    });
  }

  function showAlert(msg, type = 'info') {
    const alertBox = document.getElementById('postAlert');
    if (!alertBox) return alert(msg);
    alertBox.innerHTML = `<div class="alert alert-${type} mt-2">${msg}</div>`;
    setTimeout(() => { alertBox.innerHTML = ''; }, 2000);
  }

  await Promise.all([loadPosts(), loadLeaderboard()]);
})();
