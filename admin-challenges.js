(async function () {
  // No session or admin checks
  const form = document.getElementById('challengeForm');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = document.getElementById('titleInput').value.trim();
    const description = document.getElementById('descInput').value.trim();
    const timeline = document.getElementById('timelineInput').value.trim();
    const points = parseInt(document.getElementById('pointsInput').value, 10);

    if (!title || !description || !timeline || !points || points < 1) {
      showMsg('All fields required.', 'danger');
      return;
    }

    const { error } = await supabase
      .from('challenges')
      .insert([{ title, description, timeline, points, created_at: new Date().toISOString() }]);
    if (error) {
      showMsg('Error adding challenge: ' + error.message, 'danger');
    } else {
      showMsg('Challenge added!', 'success');
      form.reset();
      await loadChallenges();
    }
  });

  function showMsg(msg, type) {
    document.getElementById('resultMsg').innerHTML = `<div class="alert alert-${type} mt-2">${msg}</div>`;
    setTimeout(() => { document.getElementById('resultMsg').innerHTML = ''; }, 3000);
  }

  // List challenges
  async function loadChallenges() {
    const { data, error } = await supabase
      .from('challenges')
      .select('*')
      .order('created_at', { ascending: false });
    const ul = document.getElementById('existingChallenges');
    ul.innerHTML = '';
    if (error || !data || data.length === 0) {
      ul.innerHTML = '<li class="list-group-item">No challenges yet.</li>';
      return;
    }
    data.forEach(ch => {
      ul.innerHTML += `<li class="list-group-item">
        <strong>${ch.title}</strong> (${ch.timeline || 'No timeline'})<br>
        ${ch.description}<br>
        <span class="badge bg-success">+${ch.points} pts</span>
      </li>`;
    });
  }

  await loadChallenges();
})();
