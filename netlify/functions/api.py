import os
import sys
import json
import uuid
import datetime
import functools
import requests
from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}})

# ─────────────────────────────────────────────
# Supabase REST client (no SDK needed)
# ─────────────────────────────────────────────
SUPABASE_URL = os.environ.get('SUPABASE_URL', '').rstrip('/')
SUPABASE_KEY = os.environ.get('SUPABASE_SERVICE_KEY', os.environ.get('SUPABASE_KEY', ''))

if not SUPABASE_URL or not SUPABASE_KEY:
    print("[FATAL] SUPABASE_URL and SUPABASE_SERVICE_KEY must be set as environment variables.", file=sys.stderr)

HEADERS = {
    "apikey": SUPABASE_KEY,
    "Authorization": f"Bearer {SUPABASE_KEY}",
    "Content-Type": "application/json",
    "Prefer": "return=representation",
}

def supa_get(table, query=""):
    url = f"{SUPABASE_URL}/rest/v1/{table}{('?' + query) if query else ''}"
    r = requests.get(url, headers=HEADERS, timeout=10)
    r.raise_for_status()
    return r.json()

def supa_post(table, data):
    url = f"{SUPABASE_URL}/rest/v1/{table}"
    r = requests.post(url, headers=HEADERS, json=data, timeout=10)
    r.raise_for_status()
    result = r.json()
    return result[0] if isinstance(result, list) and result else result

def supa_patch(table, match_field, match_val, data):
    url = f"{SUPABASE_URL}/rest/v1/{table}?{match_field}=eq.{match_val}"
    r = requests.patch(url, headers=HEADERS, json=data, timeout=10)
    r.raise_for_status()
    result = r.json()
    return result[0] if isinstance(result, list) and result else result

def supa_delete(table, match_field, match_val):
    url = f"{SUPABASE_URL}/rest/v1/{table}?{match_field}=eq.{match_val}"
    r = requests.delete(url, headers=HEADERS, timeout=10)
    r.raise_for_status()
    return True

# ─────────────────────────────────────────────
# Password hashing — matches the TS implementation
# ─────────────────────────────────────────────
def hash_password(password: str) -> str:
    h = 0
    for ch in password:
        h = (h << 5) - h + ord(ch)
        h = (h + 2**31) % (2**32) - 2**31
    return f"hash_{h}_{password[:2]}"

def check_password(password: str, hashed: str) -> bool:
    return hash_password(password) == hashed

def generate_token() -> str:
    return 'tok_' + uuid.uuid4().hex + uuid.uuid4().hex[:8]

def now_iso() -> str:
    return datetime.datetime.utcnow().isoformat() + "Z"

def log_action(user_id: str, email: str, action: str):
    try:
        supa_post("audit_logs", {
            "id": f"log_{int(datetime.datetime.utcnow().timestamp()*1000)}_{uuid.uuid4().hex[:4]}",
            "user_id": user_id,
            "user_email": email,
            "action": action,
            "timestamp": now_iso(),
        })
    except Exception as e:
        print(f"[Log Error] {e}", file=sys.stderr)

# ─────────────────────────────────────────────
# Auth decorators
# ─────────────────────────────────────────────
def auth_required(f):
    @functools.wraps(f)
    def decorated(*args, **kwargs):
        auth = request.headers.get('Authorization', '')
        if not auth.startswith('Bearer '):
            return jsonify({"error": "Unauthorized. No token provided."}), 401
        token = auth.split(' ', 1)[1]
        try:
            sessions = supa_get("sessions", f"token=eq.{token}")
        except Exception as e:
            return jsonify({"error": f"DB error: {e}"}), 500
        if not sessions:
            return jsonify({"error": "Unauthorized. Session expired or invalid."}), 401
        user_id = sessions[0]['user_id']
        try:
            users = supa_get("users", f"id=eq.{user_id}")
        except Exception as e:
            return jsonify({"error": f"DB error: {e}"}), 500
        if not users:
            return jsonify({"error": "Unauthorized. User not found."}), 401
        user = users[0]
        if user.get('status') == 'inactive':
            return jsonify({"error": "Forbidden. Your account is deactivated."}), 403
        return f(user, *args, **kwargs)
    return decorated

def require_role(roles):
    def decorator(f):
        @functools.wraps(f)
        def decorated(current_user, *args, **kwargs):
            if current_user.get('role') not in roles:
                return jsonify({"error": "Forbidden. Insufficient permissions."}), 403
            return f(current_user, *args, **kwargs)
        return decorated
    return decorator

def strip_password(user: dict) -> dict:
    return {k: v for k, v in user.items() if k != 'password_hash'}

# ─────────────────────────────────────────────
# AUTH ROUTES
# ─────────────────────────────────────────────
@app.route('/api/auth/register', methods=['POST'])
def register():
    d = request.get_json() or {}
    required = ['first_name', 'last_name', 'organization', 'email', 'phone', 'password']
    if not all(d.get(k) for k in required):
        return jsonify({"error": "All fields are required."}), 400
    try:
        existing = supa_get("users", f"email=eq.{d['email'].lower()}")
    except Exception as e:
        return jsonify({"error": f"DB error: {e}"}), 500
    if existing:
        return jsonify({"error": "Email address already registered."}), 400
    new_user = {
        "id": f"usr_{int(datetime.datetime.utcnow().timestamp()*1000)}_{uuid.uuid4().hex[:4]}",
        "first_name": d['first_name'],
        "last_name": d['last_name'],
        "organization": d['organization'],
        "email": d['email'].lower(),
        "phone": d['phone'],
        "password_hash": hash_password(d['password']),
        "role": "user",
        "status": "active",
        "created_at": now_iso(),
        "updated_at": now_iso(),
    }
    try:
        supa_post("users", new_user)
    except Exception as e:
        return jsonify({"error": f"Registration failed: {e}"}), 500
    log_action(new_user['id'], new_user['email'], "User registered successfully")
    return jsonify({"message": "User registered successfully. You can now login."}), 201

@app.route('/api/auth/login', methods=['POST'])
def login():
    d = request.get_json() or {}
    if not d.get('email') or not d.get('password'):
        return jsonify({"error": "Email and password are required."}), 400
    try:
        users = supa_get("users", f"email=eq.{d['email'].lower()}")
    except Exception as e:
        return jsonify({"error": f"DB error: {e}"}), 500
    if not users or not check_password(d['password'], users[0].get('password_hash', '')):
        return jsonify({"error": "Invalid email or password."}), 401
    user = users[0]
    if user.get('status') == 'inactive':
        return jsonify({"error": "Your account is deactivated. Please contact support."}), 403
    token = generate_token()
    session = {
        "id": f"ses_{int(datetime.datetime.utcnow().timestamp()*1000)}",
        "user_id": user['id'],
        "token": token,
        "login_time": now_iso(),
    }
    try:
        supa_post("sessions", session)
    except Exception as e:
        return jsonify({"error": f"Session error: {e}"}), 500
    log_action(user['id'], user['email'], "User logged in successfully")
    return jsonify({"token": token, "user": strip_password(user)})

@app.route('/api/auth/logout', methods=['POST'])
@auth_required
def logout(current_user):
    auth = request.headers.get('Authorization', '')
    token = auth.split(' ', 1)[1] if auth.startswith('Bearer ') else ''
    try:
        supa_delete("sessions", "token", token)
    except Exception:
        pass
    log_action(current_user['id'], current_user['email'], "User logged out")
    return jsonify({"message": "Logged out successfully."})

@app.route('/api/auth/me', methods=['GET'])
@auth_required
def get_me(current_user):
    return jsonify(strip_password(current_user))

@app.route('/api/auth/forgot-password', methods=['POST'])
def forgot_password():
    d = request.get_json() or {}
    email = d.get('email', '').lower()
    if not email:
        return jsonify({"error": "Email is required."}), 400
    try:
        users = supa_get("users", f"email=eq.{email}")
    except Exception as e:
        return jsonify({"error": f"DB error: {e}"}), 500
    if not users:
        return jsonify({"error": "No account found with this email."}), 404
    log_action(users[0]['id'], email, "Requested password reset")
    return jsonify({"message": "Password reset link sent (simulated). Use /api/auth/reset-password with email + new password."})

@app.route('/api/auth/reset-password', methods=['POST'])
def reset_password():
    d = request.get_json() or {}
    email = d.get('email', '').lower()
    password = d.get('password')
    if not email or not password:
        return jsonify({"error": "Email and new password are required."}), 400
    try:
        users = supa_get("users", f"email=eq.{email}")
    except Exception as e:
        return jsonify({"error": f"DB error: {e}"}), 500
    if not users:
        return jsonify({"error": "No account found with this email."}), 404
    try:
        supa_patch("users", "email", email, {"password_hash": hash_password(password), "updated_at": now_iso()})
    except Exception as e:
        return jsonify({"error": f"DB error: {e}"}), 500
    log_action(users[0]['id'], email, "Password reset successfully")
    return jsonify({"message": "Password has been reset successfully."})

# ─────────────────────────────────────────────
# USER MANAGEMENT
# ─────────────────────────────────────────────
@app.route('/api/users', methods=['GET'])
@auth_required
@require_role(['admin'])
def get_users(current_user):
    try:
        users = supa_get("users", "order=created_at.asc")
        return jsonify([strip_password(u) for u in users])
    except Exception as e:
        return jsonify({"error": f"DB error: {e}"}), 500

@app.route('/api/users', methods=['POST'])
@auth_required
@require_role(['admin'])
def create_user(current_user):
    d = request.get_json() or {}
    required = ['first_name', 'last_name', 'organization', 'email', 'phone', 'password', 'role', 'status']
    if not all(d.get(k) for k in required):
        return jsonify({"error": "All fields are required."}), 400
    try:
        if supa_get("users", f"email=eq.{d['email'].lower()}"):
            return jsonify({"error": "Email already registered."}), 400
    except Exception as e:
        return jsonify({"error": f"DB error: {e}"}), 500
    new_user = {
        "id": f"usr_{int(datetime.datetime.utcnow().timestamp()*1000)}_{uuid.uuid4().hex[:4]}",
        "first_name": d['first_name'], "last_name": d['last_name'],
        "organization": d['organization'], "email": d['email'].lower(),
        "phone": d['phone'], "password_hash": hash_password(d['password']),
        "role": d['role'], "status": d['status'],
        "created_at": now_iso(), "updated_at": now_iso(),
    }
    try:
        created = supa_post("users", new_user)
    except Exception as e:
        return jsonify({"error": f"DB error: {e}"}), 500
    log_action(current_user['id'], current_user['email'], f"Admin created user: {d['email']}")
    return jsonify(strip_password(created if isinstance(created, dict) else new_user)), 201

@app.route('/api/users/<user_id>', methods=['PUT'])
@auth_required
def update_user(current_user, user_id):
    if current_user['role'] != 'admin' and current_user['id'] != user_id:
        return jsonify({"error": "Forbidden."}), 403
    d = request.get_json() or {}
    updates = {}
    for field in ['first_name', 'last_name', 'organization', 'phone']:
        if d.get(field): updates[field] = d[field]
    if current_user['role'] == 'admin':
        if d.get('role'): updates['role'] = d['role']
        if d.get('status'): updates['status'] = d['status']
    if d.get('password'):
        updates['password_hash'] = hash_password(d['password'])
    updates['updated_at'] = now_iso()
    try:
        updated = supa_patch("users", "id", user_id, updates)
        users = supa_get("users", f"id=eq.{user_id}")
    except Exception as e:
        return jsonify({"error": f"DB error: {e}"}), 500
    if not users:
        return jsonify({"error": "User not found."}), 404
    log_action(current_user['id'], current_user['email'], f"Updated profile for: {users[0]['email']}")
    return jsonify(strip_password(users[0]))

@app.route('/api/users/<user_id>', methods=['DELETE'])
@auth_required
@require_role(['admin'])
def delete_user(current_user, user_id):
    if current_user['id'] == user_id:
        return jsonify({"error": "Cannot delete your own account."}), 400
    try:
        users = supa_get("users", f"id=eq.{user_id}")
        if not users:
            return jsonify({"error": "User not found."}), 404
        supa_delete("users", "id", user_id)
    except Exception as e:
        return jsonify({"error": f"DB error: {e}"}), 500
    log_action(current_user['id'], current_user['email'], f"Deleted user: {users[0]['email']}")
    return jsonify({"message": "User deleted successfully."})

# ─────────────────────────────────────────────
# SUBMISSIONS
# ─────────────────────────────────────────────
def enrich_submission(sub):
    try:
        files = supa_get("submission_files", f"submission_id=eq.{sub['id']}")
    except Exception:
        files = []
    return {**sub, "files": files}

@app.route('/api/submissions', methods=['GET'])
@auth_required
def get_submissions(current_user):
    try:
        subs = supa_get("submissions", "order=updated_at.desc")
    except Exception as e:
        return jsonify({"error": f"DB error: {e}"}), 500
    role = current_user['role']
    uid = current_user['id']
    if role == 'admin':
        filtered = subs
    elif role == 'reviewer':
        filtered = [s for s in subs if s.get('assigned_reviewer_id') == uid or s['status'] != 'Draft']
    else:
        filtered = [s for s in subs if s['user_id'] == uid]
    return jsonify([enrich_submission(s) for s in filtered])

@app.route('/api/submissions/<sub_id>', methods=['GET'])
@auth_required
def get_submission(current_user, sub_id):
    try:
        subs = supa_get("submissions", f"id=eq.{sub_id}")
    except Exception as e:
        return jsonify({"error": f"DB error: {e}"}), 500
    if not subs:
        return jsonify({"error": "Submission not found."}), 404
    sub = subs[0]
    if current_user['role'] == 'user' and sub['user_id'] != current_user['id']:
        return jsonify({"error": "Forbidden."}), 403
    try:
        files = supa_get("submission_files", f"submission_id=eq.{sub_id}")
        comments = supa_get("comments", f"submission_id=eq.{sub_id}&order=created_at.asc")
    except Exception as e:
        return jsonify({"error": f"DB error: {e}"}), 500
    return jsonify({**sub, "files": files, "comments": comments})

@app.route('/api/submissions', methods=['POST'])
@auth_required
def create_submission(current_user):
    d = request.get_json() or {}
    for field in ['title', 'category', 'description', 'department', 'priority']:
        if not d.get(field):
            return jsonify({"error": f"Field '{field}' is required."}), 400
    sub_num = 'SUB-' + str(10000 + int(uuid.uuid4().hex[:4], 16) % 90000)
    is_draft = d.get('status') == 'Draft'
    new_sub = {
        "id": f"sub_{int(datetime.datetime.utcnow().timestamp()*1000)}_{uuid.uuid4().hex[:4]}",
        "submission_number": sub_num,
        "user_id": current_user['id'],
        "title": d['title'], "category": d['category'],
        "description": d['description'], "department": d['department'],
        "priority": d['priority'], "status": "Draft" if is_draft else "Submitted",
        "remarks": d.get('remarks', ''),
        "submitted_at": None if is_draft else now_iso(),
        "updated_at": now_iso(),
        "assigned_reviewer_id": None,
    }
    try:
        created = supa_post("submissions", new_sub)
        # Bind any pre-uploaded files
        file_ids = d.get('file_ids', [])
        for fid in file_ids:
            try:
                supa_patch("submission_files", "id", fid, {"submission_id": new_sub['id']})
            except Exception:
                pass
    except Exception as e:
        return jsonify({"error": f"DB error: {e}"}), 500
    log_action(current_user['id'], current_user['email'], f"Created submission: {sub_num} ({new_sub['status']})")
    return jsonify(created if isinstance(created, dict) else new_sub), 201

@app.route('/api/submissions/<sub_id>', methods=['PUT'])
@auth_required
def update_submission(current_user, sub_id):
    try:
        subs = supa_get("submissions", f"id=eq.{sub_id}")
    except Exception as e:
        return jsonify({"error": f"DB error: {e}"}), 500
    if not subs:
        return jsonify({"error": "Submission not found."}), 404
    sub = subs[0]
    d = request.get_json() or {}
    role = current_user['role']
    updates = {}
    if role == 'user':
        if sub['user_id'] != current_user['id']:
            return jsonify({"error": "Forbidden."}), 403
        if sub['status'] not in ['Draft', 'Returned for Correction']:
            return jsonify({"error": "Only drafts or returned submissions can be edited."}), 400
        for f in ['title', 'category', 'description', 'department', 'priority', 'remarks']:
            if d.get(f): updates[f] = d[f]
        if d.get('status') == 'Submitted':
            updates['status'] = 'Submitted'
            updates['submitted_at'] = now_iso()
    else:
        if d.get('status'): updates['status'] = d['status']
        if d.get('assigned_reviewer_id') and role == 'admin':
            updates['assigned_reviewer_id'] = d['assigned_reviewer_id']
        if d.get('comment'):
            comment = {
                "id": f"com_{int(datetime.datetime.utcnow().timestamp()*1000)}",
                "submission_id": sub_id,
                "reviewer_id": current_user['id'],
                "reviewer_name": f"{current_user['first_name']} {current_user['last_name']}",
                "comment": d['comment'],
                "created_at": now_iso(),
            }
            try:
                supa_post("comments", comment)
            except Exception as e:
                return jsonify({"error": f"Comment DB error: {e}"}), 500
    updates['updated_at'] = now_iso()
    try:
        supa_patch("submissions", "id", sub_id, updates)
        updated = supa_get("submissions", f"id=eq.{sub_id}")
    except Exception as e:
        return jsonify({"error": f"DB error: {e}"}), 500
    log_action(current_user['id'], current_user['email'], f"Updated submission {sub['submission_number']} → {updates.get('status', sub['status'])}")
    return jsonify(updated[0] if updated else {**sub, **updates})

@app.route('/api/submissions/<sub_id>', methods=['DELETE'])
@auth_required
def delete_submission(current_user, sub_id):
    try:
        subs = supa_get("submissions", f"id=eq.{sub_id}")
    except Exception as e:
        return jsonify({"error": f"DB error: {e}"}), 500
    if not subs:
        return jsonify({"error": "Submission not found."}), 404
    sub = subs[0]
    role = current_user['role']
    if role == 'user':
        if sub['user_id'] != current_user['id']:
            return jsonify({"error": "Forbidden."}), 403
        if sub['status'] != 'Draft':
            return jsonify({"error": "Only drafts can be deleted."}), 400
    elif role == 'reviewer':
        return jsonify({"error": "Forbidden."}), 403
    try:
        supa_delete("submissions", "id", sub_id)
    except Exception as e:
        return jsonify({"error": f"DB error: {e}"}), 500
    log_action(current_user['id'], current_user['email'], f"Deleted submission: {sub['submission_number']}")
    return jsonify({"message": "Submission deleted successfully."})

# ─────────────────────────────────────────────
# FILE RECORDS (metadata only — actual files go to Supabase Storage via frontend)
# ─────────────────────────────────────────────
@app.route('/api/files', methods=['POST'])
@auth_required
def create_file_record(current_user):
    """Store a file metadata record after the frontend uploads to Supabase Storage."""
    d = request.get_json() or {}
    required = ['file_name', 'file_path', 'file_size', 'file_type']
    if not all(d.get(k) for k in required):
        return jsonify({"error": "file_name, file_path, file_size, file_type are required."}), 400
    new_file = {
        "id": f"fil_{int(datetime.datetime.utcnow().timestamp()*1000)}_{uuid.uuid4().hex[:4]}",
        "submission_id": d.get('submission_id', ''),
        "file_name": d['file_name'],
        "file_path": d['file_path'],
        "file_size": d['file_size'],
        "file_type": d['file_type'],
    }
    try:
        created = supa_post("submission_files", new_file)
    except Exception as e:
        return jsonify({"error": f"DB error: {e}"}), 500
    log_action(current_user['id'], current_user['email'], f"Registered file: {d['file_name']}")
    return jsonify(created if isinstance(created, dict) else new_file), 201

@app.route('/api/files/<file_id>', methods=['DELETE'])
@auth_required
def delete_file_record(current_user, file_id):
    try:
        files = supa_get("submission_files", f"id=eq.{file_id}")
        if not files:
            return jsonify({"error": "File not found."}), 404
        supa_delete("submission_files", "id", file_id)
    except Exception as e:
        return jsonify({"error": f"DB error: {e}"}), 500
    log_action(current_user['id'], current_user['email'], f"Deleted file record: {files[0].get('file_name','')}")
    return jsonify({"message": "File record deleted.", "file_path": files[0].get('file_path', '')})

# ─────────────────────────────────────────────
# DASHBOARD
# ─────────────────────────────────────────────
@app.route('/api/dashboard', methods=['GET'])
@auth_required
def get_dashboard(current_user):
    try:
        all_subs = supa_get("submissions", "order=updated_at.desc")
        all_users = supa_get("users")
        all_logs = supa_get("audit_logs", "order=timestamp.desc&limit=10")
    except Exception as e:
        return jsonify({"error": f"DB error: {e}"}), 500
    role = current_user['role']
    uid = current_user['id']
    if role == 'admin':
        subs = all_subs
    elif role == 'reviewer':
        subs = [s for s in all_subs if s.get('assigned_reviewer_id') == uid or s['status'] != 'Draft']
    else:
        subs = [s for s in all_subs if s['user_id'] == uid]
    stats = {
        "total": len(subs),
        "pending": sum(1 for s in subs if s['status'] in ['Submitted', 'Under Review']),
        "approved": sum(1 for s in subs if s['status'] == 'Approved'),
        "rejected": sum(1 for s in subs if s['status'] == 'Rejected'),
        "drafts": sum(1 for s in subs if s['status'] == 'Draft'),
        "returned": sum(1 for s in subs if s['status'] == 'Returned for Correction'),
        "archived": sum(1 for s in subs if s['status'] == 'Archived'),
    }
    cat_map = {}
    for s in subs:
        cat_map[s['category']] = cat_map.get(s['category'], 0) + 1
    system_stats = None
    if role == 'admin':
        system_stats = {
            "totalUsers": len(all_users),
            "activeUsers": sum(1 for u in all_users if u['status'] == 'active'),
            "adminUsers": sum(1 for u in all_users if u['role'] == 'admin'),
            "reviewerUsers": sum(1 for u in all_users if u['role'] == 'reviewer'),
            "regularUsers": sum(1 for u in all_users if u['role'] == 'user'),
        }
    if role == 'admin':
        recent_logs = all_logs
    else:
        recent_logs = [l for l in all_logs if l.get('user_id') == uid][:10]
    return jsonify({
        "stats": stats,
        "monthlyData": [
            {"month": "Jan", "count": 12}, {"month": "Feb", "count": 19},
            {"month": "Mar", "count": 32}, {"month": "Apr", "count": 45},
            {"month": "May", "count": 68}, {"month": "Jun", "count": stats["total"]},
        ],
        "statusDistribution": [
            {"name": k, "value": v} for k, v in {
                "Approved": stats["approved"], "Under Review": sum(1 for s in subs if s['status'] == 'Under Review'),
                "Submitted": sum(1 for s in subs if s['status'] == 'Submitted'),
                "Returned": stats["returned"], "Rejected": stats["rejected"], "Drafts": stats["drafts"],
            }.items() if v > 0
        ],
        "categoryDistribution": [{"name": k, "value": v} for k, v in cat_map.items()],
        "systemStats": system_stats,
        "recentLogs": recent_logs,
    })

# ─────────────────────────────────────────────
# REPORTS
# ─────────────────────────────────────────────
@app.route('/api/reports', methods=['GET'])
@auth_required
@require_role(['admin', 'reviewer'])
def get_reports(current_user):
    try:
        subs = supa_get("submissions")
        users = supa_get("users")
    except Exception as e:
        return jsonify({"error": f"DB error: {e}"}), 500
    cat_map = {}
    dept_map = {}
    for s in subs:
        cat_map[s['category']] = cat_map.get(s['category'], 0) + 1
        dept_map[s['department']] = dept_map.get(s['department'], 0) + 1
    return jsonify({
        "metrics": {
            "totalSubmissions": len(subs),
            "approved": sum(1 for s in subs if s['status'] == 'Approved'),
            "rejected": sum(1 for s in subs if s['status'] == 'Rejected'),
            "reviewTimeAvg": "1.8 Days",
        },
        "categoryBreakdown": cat_map,
        "departmentBreakdown": dept_map,
        "summary": f"Report generated on {datetime.date.today().isoformat()}. Total registered users: {len(users)}.",
    })


# ─────────────────────────────────────────────
# Netlify function handler
# ─────────────────────────────────────────────
def handler(event, context):
    from serverless_wsgi import handle_request
    return handle_request(app, event, context)
