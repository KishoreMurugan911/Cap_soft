import fs from 'fs';
import path from 'path';

// Define DB structures
export interface User {
  id: string;
  first_name: string;
  last_name: string;
  organization: string;
  email: string;
  phone: string;
  password_hash: string;
  role: 'user' | 'reviewer' | 'admin';
  status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
}

export interface Role {
  id: string;
  role_name: string;
}

export interface Submission {
  id: string;
  submission_number: string;
  user_id: string;
  title: string;
  category: string;
  description: string;
  department: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'Draft' | 'Submitted' | 'Under Review' | 'Returned for Correction' | 'Approved' | 'Rejected' | 'Archived';
  remarks: string;
  submitted_at: string | null;
  updated_at: string;
  assigned_reviewer_id?: string;
}

export interface SubmissionFile {
  id: string;
  submission_id: string;
  file_name: string;
  file_path: string;
  file_size: number;
  file_type: string;
}

export interface Comment {
  id: string;
  submission_id: string;
  reviewer_id: string;
  reviewer_name: string;
  comment: string;
  created_at: string;
}

export interface AuditLog {
  id: string;
  user_id: string;
  user_email: string;
  action: string;
  timestamp: string;
}

export interface Session {
  id: string;
  user_id: string;
  token: string;
  login_time: string;
}

interface DatabaseSchema {
  users: User[];
  submissions: Submission[];
  submissionFiles: SubmissionFile[];
  comments: Comment[];
  auditLogs: AuditLog[];
  sessions: Session[];
}

const DB_FILE = path.resolve('db.json');

// Mock password hashing (since we want real-feeling JWT and bcrypt, we can do simple salt/hashing or simple encoding)
export function hashPassword(password: string): string {
  // A simple, reliable custom hashing function for sandbox environment
  let hash = 0;
  for (let i = 0; i < password.length; i++) {
    const char = password.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0; // Convert to 32bit integer
  }
  return `hash_${hash}_${password.substring(0, 2)}`;
}

export function checkPassword(password: string, hash: string): boolean {
  return hashPassword(password) === hash;
}

function getInitialData(): DatabaseSchema {
  // Generate some realistic seed data so the dashboard is beautiful right away
  const initialUsers: User[] = [
    {
      id: 'usr_admin',
      first_name: 'Marcus',
      last_name: 'Chen',
      organization: 'Acme Enterprise',
      email: 'admin@copcorporate.com',
      phone: '+1 (555) 019-2834',
      password_hash: hashPassword('admin123'),
      role: 'admin',
      status: 'active',
      created_at: '2026-01-10T08:00:00Z',
      updated_at: '2026-01-10T08:00:00Z',
    },
    {
      id: 'usr_reviewer_1',
      first_name: 'Sarah',
      last_name: 'Jenkins',
      organization: 'Compliance Dept',
      email: 'sarah@copcorporate.com',
      phone: '+1 (555) 012-3456',
      password_hash: hashPassword('reviewer123'),
      role: 'reviewer',
      status: 'active',
      created_at: '2026-01-12T09:30:00Z',
      updated_at: '2026-01-12T09:30:00Z',
    },
    {
      id: 'usr_user_1',
      first_name: 'David',
      last_name: 'Miller',
      organization: 'DevOps & Cloud Solutions',
      email: 'david@copcorporate.com',
      phone: '+1 (555) 015-6789',
      password_hash: hashPassword('user123'),
      role: 'user',
      status: 'active',
      created_at: '2026-01-15T10:00:00Z',
      updated_at: '2026-01-15T10:00:00Z',
    },
    {
      id: 'usr_user_2',
      first_name: 'Elena',
      last_name: 'Rodriguez',
      organization: 'Marketing Agency Inc.',
      email: 'elena@copcorporate.com',
      phone: '+1 (555) 017-4321',
      password_hash: hashPassword('user123'),
      role: 'user',
      status: 'active',
      created_at: '2026-02-01T11:00:00Z',
      updated_at: '2026-02-01T11:00:00Z',
    }
  ];

  const initialSubmissions: Submission[] = [
    {
      id: 'sub_1',
      submission_number: 'SUB-92041',
      user_id: 'usr_user_1',
      title: 'Cloud Migration Plan v2',
      category: 'Infrastructure',
      description: 'Comprehensive design strategy to shift legacy database clusters to modern containerized microservices with minimal downtime.',
      department: 'IT Infrastructure',
      priority: 'high',
      status: 'Under Review',
      remarks: 'Awaiting feedback from Sarah on security group compliance.',
      submitted_at: '2026-06-24T14:30:00Z',
      updated_at: '2026-06-25T09:15:00Z',
      assigned_reviewer_id: 'usr_reviewer_1'
    },
    {
      id: 'sub_2',
      submission_number: 'SUB-92038',
      user_id: 'usr_user_1',
      title: 'Quarterly Security Audit',
      category: 'Compliance',
      description: 'Full automated and manual code audit results for our payment gateway integration including dependency vulnerability scans.',
      department: 'Security & Quality',
      priority: 'critical',
      status: 'Approved',
      remarks: 'All high and medium issues resolved.',
      submitted_at: '2026-06-23T11:00:00Z',
      updated_at: '2026-06-23T16:45:00Z',
      assigned_reviewer_id: 'usr_reviewer_1'
    },
    {
      id: 'sub_3',
      submission_number: 'SUB-92035',
      user_id: 'usr_user_2',
      title: 'Frontend Rebrand Assets',
      category: 'Marketing',
      description: 'Vector SVG logos, redesigned typography sheets, and dark/light color palette specifications for the company rebrand.',
      department: 'Creative & Design',
      priority: 'medium',
      status: 'Submitted',
      remarks: 'Uploaded complete design zip file containing Figma export.',
      submitted_at: '2026-06-22T09:00:00Z',
      updated_at: '2026-06-22T09:00:00Z'
    },
    {
      id: 'sub_4',
      submission_number: 'SUB-92029',
      user_id: 'usr_user_2',
      title: 'Partner API Documentation',
      category: 'Technical',
      description: 'Detailed OpenAPI / Swagger specification drafts detailing core B2B endpoint contracts, rate limits, and error schemas.',
      department: 'Product Integration',
      priority: 'low',
      status: 'Rejected',
      remarks: 'Incomplete scope. Missing webhooks parameters documentation. Please re-submit.',
      submitted_at: '2026-06-21T16:20:00Z',
      updated_at: '2026-06-22T10:30:00Z',
      assigned_reviewer_id: 'usr_reviewer_1'
    },
    {
      id: 'sub_5',
      submission_number: 'SUB-92011',
      user_id: 'usr_user_1',
      title: 'User Authentication RFC',
      category: 'Security',
      description: 'Request for comments on implementing federated SSO protocols across internal dashboards using secure OAuth flows.',
      department: 'Security & Quality',
      priority: 'critical',
      status: 'Approved',
      remarks: 'Approved by security team.',
      submitted_at: '2026-06-18T10:15:00Z',
      updated_at: '2026-06-19T14:00:00Z',
      assigned_reviewer_id: 'usr_reviewer_1'
    },
    {
      id: 'sub_6',
      submission_number: 'SUB-91998',
      user_id: 'usr_user_1',
      title: 'Budget Proposal FY24',
      category: 'Finance',
      description: 'Proposed operational expenditures for developer tooling licenses, cloud server compute power, and test infrastructure.',
      department: 'Finance Planning',
      priority: 'medium',
      status: 'Returned for Correction',
      remarks: 'Missing actual quotes from major cloud providers. Please attach.',
      submitted_at: '2026-06-15T08:30:00Z',
      updated_at: '2026-06-16T12:00:00Z',
      assigned_reviewer_id: 'usr_reviewer_1'
    },
    {
      id: 'sub_7',
      submission_number: 'SUB-91985',
      user_id: 'usr_user_1',
      title: 'Legacy DB Archive Plan',
      category: 'Infrastructure',
      description: 'Draft plan to archive database entries older than 5 years into cold S3 storage to speed up database queries.',
      department: 'IT Infrastructure',
      priority: 'low',
      status: 'Draft',
      remarks: 'Still editing the details of compression parameters.',
      submitted_at: null,
      updated_at: '2026-06-28T10:00:00Z'
    }
  ];

  const initialFiles: SubmissionFile[] = [
    {
      id: 'fil_1',
      submission_id: 'sub_1',
      file_name: 'cloud-migration-spec-v2.pdf',
      file_path: '/uploads/cloud-migration-spec-v2.pdf',
      file_size: 1420500,
      file_type: 'application/pdf'
    },
    {
      id: 'fil_2',
      submission_id: 'sub_2',
      file_name: 'payment-audit-report.docx',
      file_path: '/uploads/payment-audit-report.docx',
      file_size: 524000,
      file_type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    },
    {
      id: 'fil_3',
      submission_id: 'sub_3',
      file_name: 'rebrand-assets.zip',
      file_path: '/uploads/rebrand-assets.zip',
      file_size: 12582900,
      file_type: 'application/zip'
    }
  ];

  const initialComments: Comment[] = [
    {
      id: 'com_1',
      submission_id: 'sub_1',
      reviewer_id: 'usr_reviewer_1',
      reviewer_name: 'Sarah Jenkins',
      comment: 'The containerized architecture looks excellent, but please elaborate on the replication strategy for the database.',
      created_at: '2026-06-25T09:15:00Z'
    },
    {
      id: 'com_2',
      submission_id: 'sub_4',
      reviewer_id: 'usr_reviewer_1',
      reviewer_name: 'Sarah Jenkins',
      comment: 'Rejected because we need a full breakdown of OAuth parameters. Standard credentials fields are not enough.',
      created_at: '2026-06-22T10:30:00Z'
    },
    {
      id: 'com_3',
      submission_id: 'sub_6',
      reviewer_id: 'usr_reviewer_1',
      reviewer_name: 'Sarah Jenkins',
      comment: 'Please upload actual quotes in XLSX format from cloud providers so we can reconcile with the general ledger.',
      created_at: '2026-06-16T12:00:00Z'
    }
  ];

  const initialLogs: AuditLog[] = [
    {
      id: 'log_1',
      user_id: 'usr_admin',
      user_email: 'admin@copcorporate.com',
      action: 'System initialized with demo dataset',
      timestamp: '2026-06-29T08:00:00Z'
    },
    {
      id: 'log_2',
      user_id: 'usr_user_1',
      user_email: 'david@copcorporate.com',
      action: 'LoggedIn to system',
      timestamp: '2026-06-29T10:15:00Z'
    },
    {
      id: 'log_3',
      user_id: 'usr_user_1',
      user_email: 'david@copcorporate.com',
      action: 'Created submission SUB-92041',
      timestamp: '2026-06-24T14:30:00Z'
    }
  ];

  return {
    users: initialUsers,
    submissions: initialSubmissions,
    submissionFiles: initialFiles,
    comments: initialComments,
    auditLogs: initialLogs,
    sessions: []
  };
}

export function loadDB(): DatabaseSchema {
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, 'utf-8');
      return JSON.parse(data);
    }
  } catch (err) {
    console.error('Error reading database file:', err);
  }
  const defaultData = getInitialData();
  saveDB(defaultData);
  return defaultData;
}

export function saveDB(data: DatabaseSchema): void {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error writing to database file:', err);
  }
}

// Global DB instance helpers
export const db = {
  getUsers: () => loadDB().users,
  saveUsers: (users: User[]) => {
    const current = loadDB();
    current.users = users;
    saveDB(current);
  },
  getSubmissions: () => loadDB().submissions,
  saveSubmissions: (subs: Submission[]) => {
    const current = loadDB();
    current.submissions = subs;
    saveDB(current);
  },
  getFiles: () => loadDB().submissionFiles,
  saveFiles: (files: SubmissionFile[]) => {
    const current = loadDB();
    current.submissionFiles = files;
    saveDB(current);
  },
  getComments: () => loadDB().comments,
  saveComments: (comments: Comment[]) => {
    const current = loadDB();
    current.comments = comments;
    saveDB(current);
  },
  getLogs: () => loadDB().auditLogs,
  saveLogs: (logs: AuditLog[]) => {
    const current = loadDB();
    current.auditLogs = logs;
    saveDB(current);
  },
  getSessions: () => loadDB().sessions,
  saveSessions: (sessions: Session[]) => {
    const current = loadDB();
    current.sessions = sessions;
    saveDB(current);
  },
  log: (user_id: string, user_email: string, action: string) => {
    const current = loadDB();
    const newLog: AuditLog = {
      id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      user_id,
      user_email,
      action,
      timestamp: new Date().toISOString()
    };
    current.auditLogs.unshift(newLog); // Put new logs first
    saveDB(current);
  }
};
