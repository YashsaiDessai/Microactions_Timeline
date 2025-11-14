(async function () {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    alert('Please login first.');
    window.location.href = 'auth.html';
    return;
  }
  const user = session.user;

  // Load microactions into table and gallery
  async function loadMicroactions() {
    const { data, error } = await supabase
      .from('microactions')
      .select('*')
      .eq('user_id', user.id)
      .order('performed_at', { ascending: false });

    const tbody = document.getElementById('microactionsTableBody');
    if (tbody) {
      tbody.innerHTML = '';
      if (error) {
        console.error("Error fetching microactions:", error.message);
        tbody.innerHTML = `<tr><td colspan="5" class="text-center">Error loading microactions</td></tr>`;
        return;
      }
      if (data && data.length > 0) {
        data.forEach(row => {
          // Make sure image_url is present and full URL
          let imgSrc = row.image_url;
          if (imgSrc && !imgSrc.startsWith('http')) {
            imgSrc = `https://eywahtfutmqzvgkyqwzz.supabase.co/storage/v1/object/public/microaction-images/${imgSrc}`;
          }
          const photoCell = imgSrc
            ? `<img src="${imgSrc}" alt="action photo" style="max-width:60px; border-radius:8px;"/>`
            : 'No photo';
          const tr = document.createElement('tr');
          tr.innerHTML = `
            <td>${new Date(row.performed_at).toLocaleDateString()}</td>
            <td>${row.action}</td>
            <td>${row.points}</td>
            <td>${photoCell}</td>
            <td>
              <button class="btn btn-sm btn-danger" data-id="${row.id}">Delete</button>
            </td>
          `;
          tbody.appendChild(tr);
        });
      } else {
        tbody.innerHTML = `<tr><td colspan="5" class="text-center">No microactions yet.</td></tr>`;
      }
    }

    // Gallery view
    const gallery = document.getElementById('microactionsGallery');
    if (gallery) {
      gallery.innerHTML = '';
      if (data && data.length > 0) {
        data.forEach(row => {
          // Make sure image_url is present and full URL
          let imgSrc = row.image_url;
          if (imgSrc && !imgSrc.startsWith('http')) {
            imgSrc = `https://eywahtfutmqzvgkyqwzz.supabase.co/storage/v1/object/public/microaction-images/${imgSrc}`;
          }
          gallery.innerHTML += `
            <div class="card mb-2" style="max-width: 250px;">
              ${imgSrc
                ? `<img src="${imgSrc}" class="card-img-top" alt="action photo" style="max-height:180px;object-fit:cover;">`
                : '<div class="card-img-top bg-secondary" style="height:180px;"></div>'}
              <div class="card-body">
                <h5 class="card-title">${row.action}</h5>
                <p class="card-text">Date: ${new Date(row.performed_at).toLocaleDateString()}</p>
                <span class="badge bg-success">Points: ${row.points}</span>
                <button class="btn btn-sm btn-danger mt-2" data-id="${row.id}">Delete</button>
              </div>
            </div>
          `;
        });
      }
    }

    // Bind delete button handlers
    setTimeout(() => {
      document.querySelectorAll('button[data-id]').forEach(btn => {
        btn.onclick = async function () {
          const id = btn.getAttribute('data-id');
          if (confirm('Are you sure you want to delete this microaction?')) {
            await deleteMicroaction(id);
          }
        };
      });
    }, 50);
  }

  // Function to delete a microaction by ID
  async function deleteMicroaction(microactionId) {
    const { error } = await supabase
      .from('microactions')
      .delete()
      .eq('id', microactionId);

    if (error) {
      alert('Error deleting microaction: ' + error.message);
      return;
    }
    alert('Microaction deleted!');
    await loadMicroactions();
  }

  await loadMicroactions();

  // Function to calculate points based on benefits
  function calculatePoints({ env, user, surroundings }) {
    let points = 0;
    if (env) points += 5;
    if (user) points += 3;
    if (surroundings) points += 2;
    return points;
  }

  const form = document.getElementById('microactionForm');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const action = document.getElementById('actionInput').value.trim();
      if (!action) return alert('Please enter an action.');

      const env = document.getElementById('benefitEnv').checked;
      const userBenefit = document.getElementById('benefitUser').checked;
      const surroundings = document.getElementById('benefitSurroundings').checked;
      const points = calculatePoints({ env, user: userBenefit, surroundings });

      const fileInput = document.getElementById('microactionImage');
      if (fileInput.files.length === 0) {
        alert('Please upload or capture an image.');
        return;
      }

      const file = fileInput.files[0];
      const filePath = `user_${user.id}_${Date.now()}_${file.name}`;
      console.log("Uploading:", filePath, file);

      // Upload image
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('microaction-images')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false,
          contentType: file.type
        });

      if (uploadError) {
        console.error('Image upload failed:', uploadError);
        alert('Image upload failed! Please check your bucket policy.');
        return;
      }

      // Get public image URL
      const { data: publicUrlData } = supabase.storage
        .from('microaction-images')
        .getPublicUrl(filePath);

      let image_url = publicUrlData?.publicUrl;
      if (!image_url) {
        // Fallback: manually construct public URL
        image_url = `https://eywahtfutmqzvgkyqwzz.supabase.co/storage/v1/object/public/microaction-images/${filePath}`;
      }

      console.log("✅ Image uploaded successfully:", image_url);

      // Insert microaction with public image URL
      const { error: insertError } = await supabase.from('microactions').insert([{
        user_id: user.id,
        action,
        points,
        image_url,
        performed_at: new Date().toISOString(),
        benefit_env: env,
        benefit_user: userBenefit,
        benefit_surroundings: surroundings
      }]);

      if (insertError) {
        console.error('Database insert error:', insertError);
        alert('Error saving microaction: ' + insertError.message);
        return;
      }

      alert('Microaction added successfully!');
      form.reset();
      await loadMicroactions();
    });
  }
})();
