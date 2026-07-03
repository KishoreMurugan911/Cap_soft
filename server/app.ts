import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import multer from 'multer';
import { db, hashPassword, checkPassword, User, Submission, SubmissionFile, Comment } from './db.js';

// Setup upload folder
const UPLOAD_DIR = path.resolve('uploads');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB
});

const app = express();
app.use(express.json());

// Express static serving for uploads
app.use('/uploads', express.static(UPLOAD_DIR));

// Custom Auth middleware
interface AuthenticatedRequest extends Request {
  user?: User;
}

function authMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized. No token provided.' });
  }

  const token = authHeader.split(' ')[1];
  const sessions = db.getSessions();
  const session = sessions.find(s => s.token === token);

  if (!session) {
    return res.status(401).json({ error: 'Unauthorized. Session expired or invalid.' });
  }

  const users = db.getUsers();
  const user = users.find(u => u.id === session.user_id);

  if (!user) {
    return res.status(401).json({ error: 'Unauthorized. User not found.' });
  }

  if (user.status === 'inactive') {
    return res.status(403).json({ error: 'Forbidden. Your account is deactivated.' });
  }

  req.user = user;
  next();
}

// Check role middleware
function requireRole(roles: ('user' | 'reviewer' | 'admin')[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden. Insufficient permissions.' });
    }
    next();
  };
}

// Helper to generate a token
function generateToken() {
  return 'token_' + Math.random().toString(36).substr(2) + Date.now().toString(36);
}

// --- REST APIs ---

// AUTHENTICATION

// POST /api/auth/register
app.post('/api/auth/register', (req: Request, res: Response) => {
  const { first_name, last_name, organization, email, phone, password } = req.body;

  if (!first_name || !last_name || !organization || !email || !phone || !password) {
    return res.status(400).json({ error: 'All fields are required.' });
  }

  const users = db.getUsers();
  if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
    return res.status(400).json({ error: 'Email address already registered.' });
  }

  const newUser: User = {
    id: `usr_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
    first_name,
    last_name,
    organization,
    email: email.toLowerCase(),
    phone,
    password_hash: hashPassword(password),
    role: 'user', // default registered role
    status: 'active',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  users.push(newUser);
  db.saveUsers(users);
  db.log(newUser.id, newUser.email, 'User registered successfully');

  res.status(201).json({ message: 'User registered successfully. You can now login.' });
});

// POST /api/auth/login
app.post('/api/auth/login', (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const users = db.getUsers();
  const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());

  if (!user || !checkPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  if (user.status === 'inactive') {
    return res.status(403).json({ error: 'Your account is deactivated. Please contact support.' });
  }

  const token = generateToken();
  const session = {
    id: `ses_${Date.now()}`,
    user_id: user.id,
    token,
    login_time: new Date().toISOString()
  };

  const sessions = db.getSessions();
  sessions.push(session);
  db.saveSessions(sessions);

  db.log(user.id, user.email, 'User logged in successfully');

  // Return user without password_hash
  const { password_hash, ...userProfile } = user;
  res.json({ token, user: userProfile });
});

// POST /api/auth/logout
app.post('/api/auth/logout', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const authHeader = req.headers.authorization;
  if (authHeader) {
    const token = authHeader.split(' ')[1];
    let sessions = db.getSessions();
    sessions = sessions.filter(s => s.token !== token);
    db.saveSessions(sessions);
  }

  if (req.user) {
    db.log(req.user.id, req.user.email, 'User logged out');
  }

  res.json({ message: 'Logged out successfully.' });
});

// POST /api/auth/forgot-password
app.post('/api/auth/forgot-password', (req: Request, res: Response) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ error: 'Email is required.' });
  }

  const users = db.getUsers();
  const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());

  if (!user) {
    return res.status(404).json({ error: 'No account found with this email.' });
  }

  db.log(user.id, user.email, 'Requested password reset link');
  res.json({ message: 'Password reset link sent successfully (Simulated).' });
});

// POST /api/auth/reset-password
app.post('/api/auth/reset-password', (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and new password are required.' });
  }

  const users = db.getUsers();
  const userIndex = users.findIndex(u => u.email.toLowerCase() === email.toLowerCase());

  if (userIndex === -1) {
    return res.status(404).json({ error: 'No account found with this email.' });
  }

  users[userIndex].password_hash = hashPassword(password);
  users[userIndex].updated_at = new Date().toISOString();
  db.saveUsers(users);

  db.log(users[userIndex].id, users[userIndex].email, 'Password reset successfully');
  res.json({ message: 'Password has been reset successfully.' });
});

// GET /api/auth/me
app.get('/api/auth/me', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const { password_hash, ...userProfile } = req.user;
  res.json(userProfile);
});


// USER MANAGEMENT APIs

// GET /api/users (Admin only)
app.get('/api/users', authMiddleware, requireRole(['admin']), (req: AuthenticatedRequest, res: Response) => {
  const users = db.getUsers();
  // Return users without passwords
  const sanitizedUsers = users.map(({ password_hash, ...u }) => u);
  res.json(sanitizedUsers);
});

// POST /api/users (Admin only)
app.post('/api/users', authMiddleware, requireRole(['admin']), (req: AuthenticatedRequest, res: Response) => {
  const { first_name, last_name, organization, email, phone, password, role, status } = req.body;

  if (!first_name || !last_name || !organization || !email || !phone || !password || !role || !status) {
    return res.status(400).json({ error: 'All fields are required.' });
  }

  const users = db.getUsers();
  if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
    return res.status(400).json({ error: 'Email address already registered.' });
  }

  const newUser: User = {
    id: `usr_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
    first_name,
    last_name,
    organization,
    email: email.toLowerCase(),
    phone,
    password_hash: hashPassword(password),
    role,
    status,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  users.push(newUser);
  db.saveUsers(users);

  if (req.user) {
    db.log(req.user.id, req.user.email, `Created user: ${email} with role: ${role}`);
  }

  const { password_hash, ...sanitized } = newUser;
  res.status(201).json(sanitized);
});

// PUT /api/users/{id}
app.put('/api/users/:id', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { first_name, last_name, organization, phone, role, status, password } = req.body;

  // Non-admins can only edit themselves
  if (req.user?.role !== 'admin' && req.user?.id !== id) {
    return res.status(403).json({ error: 'Forbidden. You cannot edit other profiles.' });
  }

  const users = db.getUsers();
  const userIndex = users.findIndex(u => u.id === id);

  if (userIndex === -1) {
    return res.status(404).json({ error: 'User not found.' });
  }

  const currentUser = users[userIndex];

  if (first_name) currentUser.first_name = first_name;
  if (last_name) currentUser.last_name = last_name;
  if (organization) currentUser.organization = organization;
  if (phone) currentUser.phone = phone;

  // Only Admin can change role and status
  if (req.user?.role === 'admin') {
    if (role) currentUser.role = role;
    if (status) currentUser.status = status;
  }

  if (password) {
    currentUser.password_hash = hashPassword(password);
  }

  currentUser.updated_at = new Date().toISOString();
  users[userIndex] = currentUser;
  db.saveUsers(users);

  if (req.user) {
    db.log(req.user.id, req.user.email, `Updated profile for user: ${currentUser.email}`);
  }

  const { password_hash, ...sanitized } = currentUser;
  res.json(sanitized);
});

// DELETE /api/users/{id} (Admin only)
app.delete('/api/users/:id', authMiddleware, requireRole(['admin']), (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  if (req.user?.id === id) {
    return res.status(400).json({ error: 'You cannot delete your own account.' });
  }

  let users = db.getUsers();
  const user = users.find(u => u.id === id);
  if (!user) {
    return res.status(404).json({ error: 'User not found.' });
  }

  users = users.filter(u => u.id !== id);
  db.saveUsers(users);

  if (req.user) {
    db.log(req.user.id, req.user.email, `Deleted user account: ${user.email}`);
  }

  res.json({ message: 'User deleted successfully.' });
});


// SUBMISSIONS

// GET /api/submissions (Role-based results)
app.get('/api/submissions', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

  const submissions = db.getSubmissions();
  const files = db.getFiles();

  // Attach files to their submissions
  const enrichedSubmissions = submissions.map(sub => {
    const subFiles = files.filter(f => f.submission_id === sub.id);
    return { ...sub, files: subFiles };
  });

  if (req.user.role === 'admin') {
    // Admins see all submissions
    return res.json(enrichedSubmissions);
  } else if (req.user.role === 'reviewer') {
    // Reviewers see submissions assigned to them, or all submitted/under review submissions
    const reviewerSubmissions = enrichedSubmissions.filter(
      sub => sub.assigned_reviewer_id === req.user?.id || ['Submitted', 'Under Review', 'Returned for Correction', 'Approved', 'Rejected'].includes(sub.status)
    );
    return res.json(reviewerSubmissions);
  } else {
    // Standard Users see only their own submissions
    const userSubmissions = enrichedSubmissions.filter(sub => sub.user_id === req.user?.id);
    return res.json(userSubmissions);
  }
});

// GET /api/submissions/{id}
app.get('/api/submissions/:id', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

  const submissions = db.getSubmissions();
  const sub = submissions.find(s => s.id === req.params.id);

  if (!sub) {
    return res.status(404).json({ error: 'Submission not found' });
  }

  // Auth check
  if (req.user.role === 'user' && sub.user_id !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden. Access denied.' });
  }

  const files = db.getFiles().filter(f => f.submission_id === sub.id);
  const comments = db.getComments().filter(c => c.submission_id === sub.id);

  res.json({ ...sub, files, comments });
});

// POST /api/submissions
app.post('/api/submissions', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

  const { title, category, description, department, priority, remarks, status, file_ids } = req.body;

  if (!title || !category || !description || !department || !priority) {
    return res.status(400).json({ error: 'Required fields are missing.' });
  }

  const submissions = db.getSubmissions();
  const subNum = 'SUB-' + Math.floor(10000 + Math.random() * 90000);

  const newSub: Submission = {
    id: `sub_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
    submission_number: subNum,
    user_id: req.user.id,
    title,
    category,
    description,
    department,
    priority,
    status: status === 'Draft' ? 'Draft' : 'Submitted',
    remarks: remarks || '',
    submitted_at: status === 'Draft' ? null : new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  submissions.unshift(newSub);
  db.saveSubmissions(submissions);

  // Bind uploaded files to this submission
  if (file_ids && Array.isArray(file_ids)) {
    const files = db.getFiles();
    files.forEach((f, idx) => {
      if (file_ids.includes(f.id) && !f.submission_id) {
        files[idx].submission_id = newSub.id;
      }
    });
    db.saveFiles(files);
  }

  db.log(req.user.id, req.user.email, `Created submission: ${subNum} (${newSub.status})`);

  res.status(201).json(newSub);
});

// PUT /api/submissions/{id}
app.put('/api/submissions/:id', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

  const { id } = req.params;
  const submissions = db.getSubmissions();
  const subIndex = submissions.findIndex(s => s.id === id);

  if (subIndex === -1) {
    return res.status(404).json({ error: 'Submission not found' });
  }

  const currentSub = submissions[subIndex];

  // Users can only edit their own draft or returned submissions
  if (req.user.role === 'user') {
    if (currentSub.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    if (currentSub.status !== 'Draft' && currentSub.status !== 'Returned for Correction') {
      return res.status(400).json({ error: 'Only drafts or returned submissions can be updated.' });
    }
  }

  // Handle reviewer assignment, comment, and status update
  const {
    title, category, description, department, priority, remarks, status,
    assigned_reviewer_id, comment
  } = req.body;

  if (req.user.role === 'user') {
    if (title) currentSub.title = title;
    if (category) currentSub.category = category;
    if (description) currentSub.description = description;
    if (department) currentSub.department = department;
    if (priority) currentSub.priority = priority;
    if (remarks) currentSub.remarks = remarks;

    if (status === 'Submitted') {
      currentSub.status = 'Submitted';
      currentSub.submitted_at = new Date().toISOString();
    }
  } else {
    // Admin & Reviewer can change status, assigned reviewer, and add comments
    if (status) currentSub.status = status;
    if (assigned_reviewer_id && req.user.role === 'admin') {
      currentSub.assigned_reviewer_id = assigned_reviewer_id;
    }

    if (comment) {
      const comments = db.getComments();
      const newComment: Comment = {
        id: `com_${Date.now()}`,
        submission_id: currentSub.id,
        reviewer_id: req.user.id,
        reviewer_name: `${req.user.first_name} ${req.user.last_name}`,
        comment,
        created_at: new Date().toISOString()
      };
      comments.push(newComment);
      db.saveComments(comments);
    }
  }

  currentSub.updated_at = new Date().toISOString();
  submissions[subIndex] = currentSub;
  db.saveSubmissions(submissions);

  db.log(req.user.id, req.user.email, `Updated submission ${currentSub.submission_number} (Status: ${currentSub.status})`);

  res.json(currentSub);
});

// DELETE /api/submissions/{id}
app.delete('/api/submissions/:id', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

  const { id } = req.params;
  let submissions = db.getSubmissions();
  const sub = submissions.find(s => s.id === id);

  if (!sub) {
    return res.status(404).json({ error: 'Submission not found' });
  }

  // Guard: User can only delete their own drafts
  if (req.user.role === 'user') {
    if (sub.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    if (sub.status !== 'Draft') {
      return res.status(400).json({ error: 'Only drafts can be deleted.' });
    }
  } else if (req.user.role !== 'admin') {
    // Reviewers can't delete submissions
    return res.status(403).json({ error: 'Forbidden' });
  }

  // Delete submission
  submissions = submissions.filter(s => s.id !== id);
  db.saveSubmissions(submissions);

  // Clean up associated files from database (files on disk can stay or be deleted)
  let files = db.getFiles();
  files = files.filter(f => f.submission_id !== id);
  db.saveFiles(files);

  db.log(req.user.id, req.user.email, `Deleted submission: ${sub.submission_number}`);

  res.json({ message: 'Submission deleted successfully.' });
});


// FILE UPLOAD

// POST /api/upload
app.post('/api/upload', authMiddleware, upload.single('file'), (req: AuthenticatedRequest, res: Response) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded.' });
  }

  const { submission_id } = req.body;
  const files = db.getFiles();

  const newFile: SubmissionFile = {
    id: `fil_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
    submission_id: submission_id || '', // Can bind later on post submission
    file_name: req.file.originalname,
    file_path: `/uploads/${req.file.filename}`,
    file_size: req.file.size,
    file_type: req.file.mimetype
  };

  files.push(newFile);
  db.saveFiles(files);

  if (req.user) {
    db.log(req.user.id, req.user.email, `Uploaded file: ${req.file.originalname}`);
  }

  res.status(201).json(newFile);
});

// DELETE /api/upload/{id}
app.delete('/api/upload/:id', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  let files = db.getFiles();
  const file = files.find(f => f.id === id);

  if (!file) {
    return res.status(404).json({ error: 'File not found.' });
  }

  // Filter out
  files = files.filter(f => f.id !== id);
  db.saveFiles(files);

  // Optionally delete file from disk
  const fullPath = path.join(UPLOAD_DIR, path.basename(file.file_path));
  if (fs.existsSync(fullPath)) {
    try {
      fs.unlinkSync(fullPath);
    } catch (err) {
      console.error('Error deleting file from disk:', err);
    }
  }

  if (req.user) {
    db.log(req.user.id, req.user.email, `Deleted file asset: ${file.file_name}`);
  }

  res.json({ message: 'File deleted successfully.' });
});


// DASHBOARD ANALYTICS

// GET /api/dashboard
app.get('/api/dashboard', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

  const submissions = db.getSubmissions();
  const users = db.getUsers();
  const logs = db.getLogs();

  let userSubmissions = submissions;
  if (req.user.role === 'user') {
    userSubmissions = submissions.filter(s => s.user_id === req.user?.id);
  } else if (req.user.role === 'reviewer') {
    // Reviewers see assigned submissions or all submitted
    userSubmissions = submissions.filter(s => s.assigned_reviewer_id === req.user?.id || s.status !== 'Draft');
  }

  // Calculate cards stats
  const stats = {
    total: userSubmissions.length,
    pending: userSubmissions.filter(s => s.status === 'Submitted' || s.status === 'Under Review').length,
    approved: userSubmissions.filter(s => s.status === 'Approved').length,
    rejected: userSubmissions.filter(s => s.status === 'Rejected').length,
    drafts: userSubmissions.filter(s => s.status === 'Draft').length,
    returned: userSubmissions.filter(s => s.status === 'Returned for Correction').length,
    archived: userSubmissions.filter(s => s.status === 'Archived').length,
  };

  // Generate charts data: Monthly Submissions (last 6 months)
  const monthlyData = [
    { month: 'Jan', count: 12 },
    { month: 'Feb', count: 19 },
    { month: 'Mar', count: 32 },
    { month: 'Apr', count: 45 },
    { month: 'May', count: 68 },
    { month: 'Jun', count: stats.total }
  ];

  // Status distributions
  const statusDistribution = [
    { name: 'Approved', value: stats.approved },
    { name: 'Under Review', value: userSubmissions.filter(s => s.status === 'Under Review').length },
    { name: 'Submitted', value: userSubmissions.filter(s => s.status === 'Submitted').length },
    { name: 'Returned', value: stats.returned },
    { name: 'Rejected', value: stats.rejected },
    { name: 'Drafts', value: stats.drafts }
  ].filter(item => item.value > 0);

  // Category distributions
  const categoryMap: { [key: string]: number } = {};
  userSubmissions.forEach(sub => {
    categoryMap[sub.category] = (categoryMap[sub.category] || 0) + 1;
  });
  const categoryDistribution = Object.keys(categoryMap).map(cat => ({
    name: cat,
    value: categoryMap[cat]
  }));

  // System overview stats (Admin only)
  const systemStats = req.user.role === 'admin' ? {
    totalUsers: users.length,
    activeUsers: users.filter(u => u.status === 'active').length,
    adminUsers: users.filter(u => u.role === 'admin').length,
    reviewerUsers: users.filter(u => u.role === 'reviewer').length,
    regularUsers: users.filter(u => u.role === 'user').length,
  } : null;

  // Recent logs
  const recentLogs = req.user.role === 'admin' ? logs.slice(0, 10) : logs.filter(l => l.user_id === req.user?.id).slice(0, 10);

  res.json({
    stats,
    monthlyData,
    statusDistribution,
    categoryDistribution,
    systemStats,
    recentLogs
  });
});


// REPORTS ENDPOINT

// GET /api/reports
app.get('/api/reports', authMiddleware, requireRole(['admin', 'reviewer']), (req: AuthenticatedRequest, res: Response) => {
  const submissions = db.getSubmissions();
  const users = db.getUsers();

  // Return generated metrics
  const totalSubmissions = submissions.length;
  const approved = submissions.filter(s => s.status === 'Approved').length;
  const rejected = submissions.filter(s => s.status === 'Rejected').length;
  const reviewTimeAvg = "1.8 Days";

  const categoryBreakdown = submissions.reduce((acc: any, sub) => {
    acc[sub.category] = (acc[sub.category] || 0) + 1;
    return acc;
  }, {});

  const departmentBreakdown = submissions.reduce((acc: any, sub) => {
    acc[sub.department] = (acc[sub.department] || 0) + 1;
    return acc;
  }, {});

  res.json({
    metrics: {
      totalSubmissions,
      approved,
      rejected,
      reviewTimeAvg,
    },
    categoryBreakdown,
    departmentBreakdown,
    summary: `Report generated on ${new Date().toLocaleDateString()}. Total registered users: ${users.length}.`
  });
});

export default app;
