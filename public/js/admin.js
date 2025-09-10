
async function fetchJSON(url,opts){ const r = await fetch(url,opts); if(!r.ok) throw await r.json(); return r.json(); }
document.addEventListener('DOMContentLoaded', async ()=>{
  try{
    const me = await fetchJSON('/api/me');
    if(!me.user || me.user.role!=='admin') return window.location='/login.html';
    // load students
    const s = await fetchJSON('/api/admin/students');
    const table = document.getElementById('studentsTable');
    s.students.forEach(st=>{ const tr=document.createElement('tr'); tr.innerHTML=`<td>${st.id}</td><td>${st.name}</td><td>${st.class||''}</td><td>${st.email||''}</td><td>${st.username||''}</td>`; table.appendChild(tr); });
    document.getElementById('createStudentForm').addEventListener('submit', async (e)=>{
      e.preventDefault(); const fd=new FormData(e.target); const body={ name:fd.get('name'), 'class':fd.get('class'), roll_number:fd.get('roll_number'), phone:fd.get('phone'), email:fd.get('email'), username:fd.get('username'), password:fd.get('password') };
      await fetchJSON('/api/admin/students',{method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body)});
      alert('Student created — refresh to see updates');
    });
    document.getElementById('announceForm').addEventListener('submit', async (e)=>{ e.preventDefault(); const fd=new FormData(e.target); await fetchJSON('/api/admin/announcements',{method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({title:fd.get('title'), body:fd.get('body')})}); alert('Posted'); });
    document.getElementById('gradeForm').addEventListener('submit', async (e)=>{ e.preventDefault(); const fd=new FormData(e.target); await fetchJSON('/api/admin/grades',{method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({student_id:fd.get('student_id'), subject:fd.get('subject'), grade:fd.get('grade')})}); alert('Grade added'); });
    document.getElementById('attForm').addEventListener('submit', async (e)=>{ e.preventDefault(); const fd=new FormData(e.target); await fetchJSON('/api/admin/attendance',{method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({student_id:fd.get('student_id'), date:fd.get('date'), status:fd.get('status')})}); alert('Attendance marked'); });
    document.getElementById('logout').addEventListener('click', async (e)=>{ e.preventDefault(); await fetch('/api/logout',{method:'POST'}); window.location='/login.html'; });
  }catch(err){ console.error(err); window.location='/login.html'; }
});
