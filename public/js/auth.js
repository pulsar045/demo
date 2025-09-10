
document.getElementById('loginForm').addEventListener('submit', async (e)=>{
  e.preventDefault();
  const fd = new FormData(e.target);
  const body = { username: fd.get('username'), password: fd.get('password') };
  const res = await fetch('/api/login', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body) });
  const j = await res.json();
  const msg = document.getElementById('loginMsg');
  if(res.ok) {
    if(j.role==='admin') window.location = '/admin-dashboard.html';
    else window.location = '/student-dashboard.html';
  } else {
    msg.textContent = j.error || 'Login failed';
    msg.style.color = 'crimson';
  }
});
