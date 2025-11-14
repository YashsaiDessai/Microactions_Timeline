(async function () {
  // 1) Get the current session
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    window.location.href = 'auth.html';
    return;
  }

  const user = session.user;

  // 2) Fetch profile from Supabase
  const { data: profileData, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (error) {
    console.error("Error fetching profile:", error.message);
  }

  // 3) Populate profile info
  const profileName = document.getElementById('profileName');
  const profileEmail = document.getElementById('profileEmail');
  const profileJoined = document.getElementById('profileJoined');
  const profileAvatar = document.querySelector('.profile-container img');

  if (profileName) profileName.textContent = profileData?.full_name || user.user_metadata?.full_name || 'Eco Hero 🌱';
  if (profileEmail) profileEmail.textContent = `Email: ${user.email || 'Not provided'}`;
  if (profileJoined) profileJoined.textContent = `Joined: ${new Date(user.created_at).toLocaleDateString() || 'Unknown'}`;
if (profileAvatar) {
  profileAvatar.src = profileData?.avatar_url 
    || 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=150&q=80'; 
  // This is a scenic placeholder image from Unsplash
}

  // 4) Logout button
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      await supabase.auth.signOut();
      window.location.href = 'auth.html';
    });
  }

  // 5) Optional: Edit profile
  const editBtn = document.getElementById('editProfileBtn');
  if (editBtn) {
    editBtn.addEventListener('click', () => {
      const newName = prompt("Enter new display name:", profileData?.full_name || '');
      const newAvatar = prompt("Enter new avatar URL:", profileData?.avatar_url || '');
      if (!newName) return alert("Name cannot be empty");

      supabase.from('profiles').update({ full_name: newName, avatar_url: newAvatar }).eq('id', user.id)
        .then(({ error }) => {
          if (error) return alert(error.message);
          alert("Profile updated!");
          window.location.reload();
        });
    });
  }
})();
