const ctx = document.getElementById('impactChart').getContext('2d');
const impactChart = new Chart(ctx, {
  type: 'doughnut',
  data: {
    labels: ['Environment', 'User', 'Surroundings'],
    datasets: [{
      data: [0, 0, 0],
      backgroundColor: ['#28a745', '#20c997', '#6f42c1']
    }]
  },
  options: {
    plugins: { legend: { position: 'bottom' } }
  }
});

(async function () {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    window.location.href = 'auth.html';
    return;
  }
  const user = session.user;

  // Load profile
  const { data: profileRow, error: profileError } = await supabase
    .from('profiles')
    .select('full_name')
    .eq('id', user.id)
    .single();

  if (profileError) console.error("Error fetching profile:", profileError.message);

  document.getElementById('userName').textContent = profileRow?.full_name || 'Eco Hero';

  // Load microactions, render UI and update chart & achievements
  async function loadMicroactions() {
    const { data, error } = await supabase
      .from('microactions')
      .select('*')
      .eq('user_id', user.id)
      .order('performed_at', { ascending: false });

    const tbody = document.getElementById('microactionsTableBody');
    tbody.innerHTML = '';

    if (error) {
      console.error("Error fetching microactions:", error.message);
      tbody.innerHTML = `<tr><td colspan="4" class="text-center">Error loading microactions</td></tr>`;
      return;
    }

    if (data && data.length > 0) {
      data.forEach(row => {
        const photoCell = row.image_url
          ? `<img src="${row.image_url}" alt="action photo" style="max-width:40px; border-radius:6px;"/>`
          : 'No photo';
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${new Date(row.performed_at).toLocaleDateString()}</td>
                        <td>${row.action}</td>
                        <td>${row.points}</td>
                        <td>${photoCell}</td>`;
        tbody.appendChild(tr);
      });
    } else {
      tbody.innerHTML = `<tr><td colspan="4" class="text-center">No microactions yet.</td></tr>`;
    }

    const gallery = document.getElementById('microactionsGallery');
    if (gallery) {
      gallery.innerHTML = '';
      if (data && data.length > 0) {
        data.forEach(row => {
          gallery.innerHTML += `
            <div class="card mb-2" style="max-width: 250px;">
              ${row.image_url
                ? `<img src="${row.image_url}" class="card-img-top" alt="action photo" style="max-height:180px;object-fit:cover;">`
                : '<div class="card-img-top bg-secondary" style="height:180px;"></div>'}
              <div class="card-body">
                <h5 class="card-title">${row.action}</h5>
                <p class="card-text">Date: ${new Date(row.performed_at).toLocaleDateString()}</p>
                <span class="badge bg-success">Points: ${row.points}</span>
              </div>
            </div>
          `;
        });
      }
    }

    updateImpactChart(data);
    renderAchievements(data);
  }

  // Update the chart with point sums based on keywords in microaction descriptions
 function updateImpactChart(microactions) {
  let benefitEnvPoints = 0,
      benefitUserPoints = 0,
      benefitSurroundPoints = 0;

  microactions.forEach(({ points, benefit_env, benefit_user, benefit_surroundings }) => {
    if (benefit_env) benefitEnvPoints += points;
    if (benefit_user) benefitUserPoints += points;
    if (benefit_surroundings) benefitSurroundPoints += points;
  });

  const total = benefitEnvPoints + benefitUserPoints + benefitSurroundPoints;
  if (total === 0) {
    impactChart.data.datasets[0].data = [0, 0, 0];
  } else {
    impactChart.data.datasets[0].data = [benefitEnvPoints, benefitUserPoints, benefitSurroundPoints];
  }

  // Update labels if needed
  impactChart.data.labels = ['Environment', 'User', 'Surroundings'];

  impactChart.update();
}

  // Render dynamic achievements with emojis
  function renderAchievements(microactions) {
    const container = document.querySelector('.list-group-flush');
    container.innerHTML = '';

    const streakDays = calculateStreak(microactions);
    const plasticFreeWeek = microactions.some(m => m.action.toLowerCase().includes('plastic-free'));
    const collectiveImpact = microactions.reduce((sum, m) => sum + m.points, 0);

    [
      { emoji: '🔥', text: `Streak: ${streakDays} day(s) of eco-actions` },
      { emoji: '🏆', text: `Badge: ${plasticFreeWeek ? 'Plastic-Free Week' : 'No badge yet'}` },
      { emoji: '🌍', text: `Collective Impact: ${collectiveImpact} points earned` }
    ].forEach(({ emoji, text }) => {
      const li = document.createElement('li');
      li.className = 'list-group-item d-flex align-items-center gap-2';
      li.innerHTML = `<span style="font-size:1.5rem;">${emoji}</span>${text}`;
      container.appendChild(li);
    });
  }

  // Calculate consecutive days streak
  function calculateStreak(microactions) {
    if (microactions.length === 0) return 0;

    const dates = [...new Set(microactions
      .map(m => new Date(m.performed_at).setHours(0, 0, 0, 0)))
      ].sort((a, b) => b - a);

    let streak = 1;
    for (let i = 1; i < dates.length; i++) {
      if (dates[i] === dates[i - 1] - 86400000) {
        streak++;
      } else {
        break;
      }
    }
    return streak;
  }

  await loadMicroactions();

  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      await supabase.auth.signOut();
      window.location.href = 'auth.html';
    });
  }

  supabase.auth.onAuthStateChange((event, session) => {
    if (!session) window.location.href = 'auth.html';
  });

})();
