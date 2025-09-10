
async function fetchJSON(url){ const r = await fetch(url); if(!r.ok) throw await r.json(); return r.json(); }
document.addEventListener('DOMContentLoaded', async ()=>{
  try{
    const me = await fetchJSON('/api/me');
    if(!me.user) return window.location='/login.html';
    if(me.user.role!=='student') return window.location='/login.html';
    const data = await fetchJSON('/api/student/dashboard');
    const s = data.student;
    const prof = document.getElementById('profileCard');
    prof.innerHTML = `<h2>${s.name}</h2><p>Class: ${s.class} | Roll: ${s.roll_number}</p>
      <form id="updateContact"><label>Phone<input name="phone" value="${s.phone||''}"></label><label>Email<input name="email" value="${s.email||''}"></label><button>Update</button></form><div id="msg"></div>`;
    document.getElementById('updateContact').addEventListener('submit', async (e)=>{
      e.preventDefault();
      const fd = new FormData(e.target);
      await fetch('/api/student/update-contact',{method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({phone:fd.get('phone'), email:fd.get('email')})});
      document.getElementById('msg').textContent='Updated';
    });
    const tt = document.getElementById('timetable');
    data.timetable.forEach(r=>{ const tr=document.createElement('tr'); tr.innerHTML=`<td>${r.day}</td><td>${r.period}</td><td>${r.subject}</td>`; tt.appendChild(tr); });
    const grades = document.getElementById('grades');
    data.grades.forEach(g=>{ const tr=document.createElement('tr'); tr.innerHTML=`<td>${g.subject}</td><td>${g.grade}</td>`; grades.appendChild(tr); });
    const att = document.getElementById('attendance');
    data.attendance.forEach(a=>{ const tr=document.createElement('tr'); tr.innerHTML=`<td>${a.date}</td><td>${a.status}</td>`; att.appendChild(tr); });
    const ann = document.getElementById('announcements');
    data.announcements.forEach(n=>{ const d=document.createElement('div'); d.className='announcement'; d.innerHTML=`<strong>${n.title}</strong>: ${n.body}`; ann.appendChild(d); });
    document.getElementById('logout').addEventListener('click', async (e)=>{ e.preventDefault(); await fetch('/api/logout',{method:'POST'}); window.location='/login.html'; });
  }catch(err){ console.error(err); window.location='/login.html'; }
});
