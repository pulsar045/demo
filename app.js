const express = require('express');
const session = require('express-session');
const bodyParser = require('body-parser');
const bcrypt = require('bcrypt');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const DB = path.join(__dirname,'data','sms.db');

const db = new sqlite3.Database(DB, (err)=>{ if(err) console.error(err); else console.log('DB ready'); });

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({extended:false}));
app.use(session({ secret: 'sms-html-secret', resave:false, saveUninitialized:false, cookie:{ maxAge: 24*60*60*1000 }}));
app.use(express.static(path.join(__dirname,'public')));

// auth middleware
function requireAuth(req,res,next){ if(req.session.user) return next(); res.status(401).json({error:'unauthorized'}); }
function requireAdmin(req,res,next){ if(req.session.user && req.session.user.role==='admin') return next(); res.status(403).json({error:'forbidden'}); }

// Routes - static HTML pages are in /public (login.html, student-dashboard.html, admin-dashboard.html)

// API: login
app.post('/api/login', (req,res)=>{
  const { username, password } = req.body;
  if(!username||!password) return res.status(400).json({error:'missing credentials'});
  db.get('SELECT id, username, password_hash, role FROM users WHERE username = ?', [username], (err,row)=>{
    if(err) return res.status(500).json({error:'server'});
    if(!row) return res.status(401).json({error:'invalid'});
    bcrypt.compare(password, row.password_hash, (err,same)=>{
      if(err) return res.status(500).json({error:'server'});
      if(!same) return res.status(401).json({error:'invalid'});
      // load student profile if applicable
      if(row.role==='student'){
        db.get('SELECT * FROM students WHERE user_id = ?', [row.id], (err, student)=>{
          req.session.user = { id: row.id, username: row.username, role: row.role, studentId: student.id };
          res.json({ok:true,role:'student'});
        });
      } else {
        req.session.user = { id: row.id, username: row.username, role: row.role };
        res.json({ok:true, role:'admin'});
      }
    });
  });
});

app.post('/api/logout',(req,res)=>{ req.session.destroy(()=>res.json({ok:true})); });

// Student APIs
app.get('/api/student/profile', requireAuth, (req,res)=>{
  if(req.session.user.role!=='student') return res.status(403).json({error:'forbidden'});
  db.get('SELECT * FROM students WHERE id = ?', [req.session.user.studentId], (err, student)=>{
    if(err) return res.status(500).json({error:'server'});
    res.json({student});
  });
});

app.get('/api/student/dashboard', requireAuth, (req,res)=>{
  if(req.session.user.role!=='student') return res.status(403).json({error:'forbidden'});
  const sid = req.session.user.studentId;
  db.serialize(()=>{
    db.get('SELECT * FROM students WHERE id = ?', [sid], (err,student)=>{
      if(err) return res.status(500).json({error:'server'});
      db.all('SELECT day,period,subject FROM timetable WHERE class = ? ORDER BY day,period', [student.class], (err,timetable)=>{
        db.all('SELECT subject,grade FROM grades WHERE student_id = ?', [sid], (err,grades)=>{
          db.all('SELECT date,status FROM attendance WHERE student_id = ?', [sid], (err,attendance)=>{
            db.all('SELECT title,body,created_at FROM announcements ORDER BY created_at DESC LIMIT 10', [], (err,announcements)=>{
              res.json({student, timetable, grades, attendance, announcements});
            });
          });
        });
      });
    });
  });
});

app.post('/api/student/update-contact', requireAuth, (req,res)=>{
  if(req.session.user.role!=='student') return res.status(403).json({error:'forbidden'});
  const { phone, email } = req.body;
  const sid = req.session.user.studentId;
  db.run('UPDATE students SET phone = ?, email = ? WHERE id = ?', [phone, email, sid], function(err){
    if(err) return res.status(500).json({error:'server'});
    res.json({ok:true});
  });
});

// Admin APIs
app.get('/api/admin/students', requireAuth, requireAdmin, (req,res)=>{
  db.all('SELECT s.id, s.name, s.class, s.roll_number, s.phone, s.email, u.username FROM students s JOIN users u ON s.user_id = u.id', [], (err,rows)=>{
    if(err) return res.status(500).json({error:'server'});
    res.json({students:rows});
  });
});

app.post('/api/admin/students', requireAuth, requireAdmin, (req,res)=>{
  const { name, class:cls, roll_number, phone, email, username, password } = req.body;
  if(!name||!username) return res.status(400).json({error:'missing'});
  bcrypt.hash(password||'password', 10, (err,hash)=>{
    if(err) return res.status(500).json({error:'server'});
    db.run('INSERT INTO users (username, password_hash, role) VALUES (?,?,?)', [username, hash, 'student'], function(err){
      if(err) return res.status(500).json({error:'server'});
      const userId = this.lastID;
      db.run('INSERT INTO students (user_id, name, class, roll_number, phone, email) VALUES (?,?,?,?,?,?)', [userId, name, cls, roll_number, phone, email], function(err){
        if(err) return res.status(500).json({error:'server'});
        res.json({ok:true});
      });
    });
  });
});

app.post('/api/admin/announcements', requireAuth, requireAdmin, (req,res)=>{
  const { title, body } = req.body;
  db.run('INSERT INTO announcements (title, body) VALUES (?,?)', [title, body], function(err){
    if(err) return res.status(500).json({error:'server'});
    res.json({ok:true});
  });
});

app.post('/api/admin/grades', requireAuth, requireAdmin, (req,res)=>{
  const { student_id, subject, grade } = req.body;
  db.run('INSERT INTO grades (student_id, subject, grade) VALUES (?,?,?)', [student_id, subject, grade], function(err){
    if(err) return res.status(500).json({error:'server'});
    res.json({ok:true});
  });
});

app.post('/api/admin/attendance', requireAuth, requireAdmin, (req,res)=>{
  const { student_id, date, status } = req.body;
  db.run('INSERT INTO attendance (student_id, date, status) VALUES (?,?,?)', [student_id, date, status], function(err){
    if(err) return res.status(500).json({error:'server'});
    res.json({ok:true});
  });
});

// simple status
app.get('/api/me', (req,res)=>{ res.json({user: req.session.user || null}); });

const PORT = process.env.PORT||3000;
app.listen(PORT, ()=>console.log('Server on',PORT));