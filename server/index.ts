import 'dotenv/config';
import express from 'express';
import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import * as Y from 'yjs';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import cors from 'cors';
import { Resend } from 'resend';
import fs from 'fs';
import path from 'path';

const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '10mb' }));
const server = createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

const JWT_SECRET = process.env.JWT_SECRET || 'nexus-notes-secret-change-in-production';
const REFRESH_SECRET = process.env.REFRESH_SECRET || 'nexus-refresh-secret-change-in-production';
const USERS_FILE = path.join(__dirname, 'users.json');

// ─── Email configuration (Resend) ────────────────────────────────────────────

const RESEND_API_KEY = process.env.RESEND_API_KEY || '';
const EMAIL_FROM = process.env.EMAIL_FROM || 'Nexus Notes <onboarding@resend.dev>';
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

const resend = RESEND_API_KEY ? new Resend(RESEND_API_KEY) : null;

async function sendEmail(to: string, subject: string, html: string): Promise<boolean> {
  console.log(`[EMAIL] ─────────────────────────────────`);
  console.log(`[EMAIL] Sending to: ${to}`);
  console.log(`[EMAIL] Subject: ${subject}`);

  if (!resend) {
    console.log(`[EMAIL] ⚠ No RESEND_API_KEY found!`);
    console.log(`[EMAIL] Set it with: set RESEND_API_KEY=re_yourkey`);
    console.log(`[EMAIL] Email would have been sent to: ${to}`);
    console.log(`[EMAIL] ─────────────────────────────────`);
    return false;
  }

  try {
    const { data, error } = await resend.emails.send({
      from: EMAIL_FROM,
      to: [to],
      subject,
      html,
    });

    if (error) {
      console.error('[EMAIL] ❌ Resend error:', JSON.stringify(error));
      return false;
    }

    console.log('[EMAIL] ✅ Sent successfully! Email ID:', data?.id);
    console.log(`[EMAIL] ─────────────────────────────────`);
    return true;
  } catch (e) {
    console.error('[EMAIL] ❌ Send exception:', e);
    return false;
  }
}

function resetEmailTemplate(code: string, username: string): string {
  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 480px; margin: 0 auto; padding: 40px 20px;">
      <div style="text-align: center; margin-bottom: 32px;">
        <div style="width: 48px; height: 48px; border-radius: 12px; background: linear-gradient(135deg, #22d3ee, #a855f7); display: inline-flex; align-items: center; justify-content: center; color: white; font-weight: bold; font-size: 20px;">N</div>
      </div>
      <h2 style="color: #fff; text-align: center; margin-bottom: 8px;">Password Reset</h2>
      <p style="color: #999; text-align: center; margin-bottom: 32px;">Hi ${username}, here's your reset code:</p>
      <div style="background: #12121a; border: 1px solid rgba(255,255,255,0.1); border-radius: 12px; padding: 24px; text-align: center; margin-bottom: 24px;">
        <div style="font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #22d3ee; font-family: monospace;">${code}</div>
      </div>
      <p style="color: #666; text-align: center; font-size: 14px;">This code expires in 10 minutes. If you didn't request this, ignore this email.</p>
      <hr style="border: none; border-top: 1px solid rgba(255,255,255,0.06); margin: 32px 0;" />
      <p style="color: #444; text-align: center; font-size: 12px;">Nexus Notes — Local-first collaborative notes</p>
    </div>
  `;
}

// ─── User storage ────────────────────────────────────────────────────────────

interface User {
  id: string;
  username: string;
  email: string;
  name: string;
  passwordHash: string;
  createdAt: string;
}

function loadUsers(): User[] {
  try {
    if (fs.existsSync(USERS_FILE)) {
      return JSON.parse(fs.readFileSync(USERS_FILE, 'utf-8'));
    }
  } catch {}
  return [];
}

function saveUsers(users: User[]) {
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

function findUserByUsername(username: string): User | undefined {
  return loadUsers().find((u) => u.username.toLowerCase() === username.toLowerCase());
}

function findUserByEmail(email: string): User | undefined {
  return loadUsers().find((u) => u.email.toLowerCase() === email.toLowerCase());
}

function findUserById(id: string): User | undefined {
  return loadUsers().find((u) => u.id === id);
}

// Detect if input is email or username
function isEmail(input: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input);
}

// ─── Rate limiting ───────────────────────────────────────────────────────────

const rateLimits = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(store: Map<string, { count: number; resetAt: number }>, key: string, maxAttempts: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = store.get(key);
  if (!entry || now > entry.resetAt) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxAttempts) return false;
  entry.count++;
  return true;
}

// ─── Token generation ────────────────────────────────────────────────────────

const refreshTokens = new Map<string, { userId: string; expiresAt: number }>();

function generateTokenPair(user: { id: string; username: string }) {
  const token = jwt.sign({ userId: user.id, username: user.username }, JWT_SECRET, { expiresIn: '2h' });
  const refreshToken = jwt.sign({ userId: user.id }, REFRESH_SECRET, { expiresIn: '30d' });
  refreshTokens.set(refreshToken, { userId: user.id, expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000 });
  return { token, refreshToken };
}

// ─── Auth middleware ──────────────────────────────────────────────────────────

function authMiddleware(req: express.Request, res: express.Response, next: express.NextFunction) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) {
    res.status(401).json({ error: 'No token provided' });
    return;
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string; username: string };
    (req as any).userId = decoded.userId;
    (req as any).username = decoded.username;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// ─── Auth routes ─────────────────────────────────────────────────────────────

// Register (username + email + password)
app.post('/api/auth/register', async (req, res) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(rateLimits, `reg:${ip}`, 5, 60000)) {
    res.status(429).json({ error: 'Too many attempts. Try again in a minute.' });
    return;
  }

  try {
    const { username, email, password, name } = req.body;

    if (!username || !email || !password) {
      res.status(400).json({ error: 'Username, email, and password are required' });
      return;
    }

    if (username.length < 3) {
      res.status(400).json({ error: 'Username must be at least 3 characters' });
      return;
    }

    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      res.status(400).json({ error: 'Username can only contain letters, numbers, and underscores' });
      return;
    }

    if (!isEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address' });
      return;
    }

    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters' });
      return;
    }

    if (findUserByUsername(username)) {
      res.status(409).json({ error: 'Username is already taken' });
      return;
    }

    if (findUserByEmail(email)) {
      res.status(409).json({ error: 'An account with this email already exists' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user: User = {
      id: crypto.randomUUID(),
      username: username.toLowerCase().trim(),
      email: email.toLowerCase().trim(),
      name: name?.trim() || username.trim(),
      passwordHash,
      createdAt: new Date().toISOString(),
    };

    const users = loadUsers();
    users.push(user);
    saveUsers(users);

    const { token, refreshToken } = generateTokenPair(user);

    res.json({
      token,
      refreshToken,
      user: { id: user.id, username: user.username, email: user.email, name: user.name },
    });
  } catch (e) {
    console.error('Register error:', e);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// Login (username OR email + password)
app.post('/api/auth/login', async (req, res) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(rateLimits, `login:${ip}`, 10, 60000)) {
    res.status(429).json({ error: 'Too many attempts. Try again in a minute.' });
    return;
  }

  try {
    const { identifier, password } = req.body;
    // identifier = username or email

    if (!identifier || !password) {
      res.status(400).json({ error: 'Username/email and password are required' });
      return;
    }

    // Find user by username or email
    const user = isEmail(identifier)
      ? findUserByEmail(identifier)
      : findUserByUsername(identifier);

    if (!user) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    const { token, refreshToken } = generateTokenPair(user);

    res.json({
      token,
      refreshToken,
      user: { id: user.id, username: user.username, email: user.email, name: user.name },
    });
  } catch (e) {
    console.error('Login error:', e);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Refresh token
app.post('/api/auth/refresh', (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      res.status(400).json({ error: 'Refresh token required' });
      return;
    }

    const stored = refreshTokens.get(refreshToken);
    if (!stored || stored.expiresAt < Date.now()) {
      refreshTokens.delete(refreshToken);
      res.status(401).json({ error: 'Invalid or expired refresh token' });
      return;
    }

    const decoded = jwt.verify(refreshToken, REFRESH_SECRET) as { userId: string };
    const user = findUserById(decoded.userId);
    if (!user) {
      res.status(401).json({ error: 'User not found' });
      return;
    }

    refreshTokens.delete(refreshToken);
    const tokens = generateTokenPair(user);

    res.json({
      token: tokens.token,
      refreshToken: tokens.refreshToken,
      user: { id: user.id, username: user.username, email: user.email, name: user.name },
    });
  } catch {
    res.status(401).json({ error: 'Invalid refresh token' });
  }
});

// Get current user
app.get('/api/auth/me', authMiddleware, (req, res) => {
  const userId = (req as any).userId;
  const user = findUserById(userId);
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  res.json({ id: user.id, username: user.username, email: user.email, name: user.name });
});

// ─── Password reset (secure email-based) ─────────────────────────────────────

interface ResetToken {
  userId: string;
  codeHash: string;
  expiresAt: number;
  used: boolean;
}

const resetTokens = new Map<string, ResetToken>();

function generateResetCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

// Forgot password — send reset code to registered email
app.post('/api/auth/forgot-password', async (req, res) => {
  const ip = req.ip || 'unknown';
  console.log(`[RESET] Password reset requested from IP: ${ip}`);

  if (!checkRateLimit(rateLimits, `reset:${ip}`, 3, 300000)) {
    console.log('[RESET] Rate limited');
    res.status(429).json({ error: 'Too many reset attempts. Try again in 5 minutes.' });
    return;
  }

  try {
    const { identifier } = req.body;
    if (!identifier) {
      res.status(400).json({ error: 'Username or email is required' });
      return;
    }

    console.log(`[RESET] Looking up account for: ${identifier}`);

    // Find user by username or email
    const user = isEmail(identifier)
      ? findUserByEmail(identifier)
      : findUserByUsername(identifier);

    // ALWAYS return same message — never reveal whether account exists
    const genericMessage = 'If an account with that username/email exists, a reset code has been sent to the registered email address.';

    if (!user) {
      console.log('[RESET] No account found — returning generic message');
      res.json({ success: true, message: genericMessage });
      return;
    }

    console.log(`[RESET] Account found: ${user.username} (${user.email})`);

    const code = generateResetCode();
    const codeHash = await bcrypt.hash(code, 10);
    const tokenId = crypto.randomUUID();

    // Invalidate any previous reset tokens for this user
    for (const [key, token] of resetTokens) {
      if (token.userId === user.id) resetTokens.delete(key);
    }

    resetTokens.set(tokenId, {
      userId: user.id,
      codeHash,
      expiresAt: Date.now() + 10 * 60 * 1000,
      used: false,
    });

    console.log(`[RESET] Sending reset code to: ${user.email}`);

    // Send code ONLY to the registered email
    const sent = await sendEmail(
      user.email,
      'Nexus Notes — Password Reset Code',
      resetEmailTemplate(code, user.name || user.username)
    );

    if (!sent) {
      console.log('[RESET] ⚠ Email sending failed — code NOT delivered');
    } else {
      console.log('[RESET] ✅ Reset email sent successfully');
    }

    // Clean expired tokens
    for (const [key, token] of resetTokens) {
      if (token.expiresAt < Date.now()) resetTokens.delete(key);
    }

    // NEVER return the code or tokenId to the frontend
    res.json({ success: true, message: genericMessage });
  } catch (e) {
    console.error('Forgot password error:', e);
    res.status(500).json({ error: 'Password reset failed' });
  }
});

// Verify reset code (user enters code from email)
app.post('/api/auth/verify-reset', async (req, res) => {
  try {
    const { identifier, code } = req.body;
    if (!identifier || !code) {
      res.status(400).json({ error: 'Username/email and reset code are required' });
      return;
    }

    const user = isEmail(identifier)
      ? findUserByEmail(identifier)
      : findUserByUsername(identifier);

    if (!user) {
      res.status(400).json({ error: 'Invalid reset code' });
      return;
    }

    // Find the reset token for this user
    let matchingToken: ResetToken | null = null;
    let matchingKey = '';
    for (const [key, token] of resetTokens) {
      if (token.userId === user.id && !token.used && token.expiresAt > Date.now()) {
        matchingToken = token;
        matchingKey = key;
        break;
      }
    }

    if (!matchingToken) {
      res.status(400).json({ error: 'No valid reset code found. Request a new one.' });
      return;
    }

    const valid = await bcrypt.compare(code, matchingToken.codeHash);
    if (!valid) {
      res.status(400).json({ error: 'Invalid reset code' });
      return;
    }

    // Generate short-lived reset JWT
    const resetJWT = jwt.sign(
      { userId: user.id, purpose: 'password-reset' },
      JWT_SECRET,
      { expiresIn: '10m' }
    );

    // Mark code as used
    matchingToken.used = true;

    res.json({ success: true, resetToken: resetJWT });
  } catch (e) {
    console.error('Verify reset error:', e);
    res.status(500).json({ error: 'Verification failed' });
  }
});

// Reset password (with valid reset JWT)
app.post('/api/auth/reset-password', async (req, res) => {
  try {
    const { resetToken, newPassword } = req.body;
    if (!resetToken || !newPassword) {
      res.status(400).json({ error: 'Reset token and new password are required' });
      return;
    }

    if (newPassword.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters' });
      return;
    }

    const decoded = jwt.verify(resetToken, JWT_SECRET) as { userId: string; purpose: string };
    if (decoded.purpose !== 'password-reset') {
      res.status(400).json({ error: 'Invalid reset token' });
      return;
    }

    const users = loadUsers();
    const userIndex = users.findIndex((u) => u.id === decoded.userId);
    if (userIndex === -1) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    users[userIndex].passwordHash = await bcrypt.hash(newPassword, 12);
    saveUsers(users);

    // Invalidate all refresh tokens for this user
    for (const [key, token] of refreshTokens) {
      if (token.userId === decoded.userId) refreshTokens.delete(key);
    }

    // Clean up reset tokens
    for (const [key, token] of resetTokens) {
      if (token.userId === decoded.userId) resetTokens.delete(key);
    }

    res.json({ success: true, message: 'Password has been reset. Please log in with your new password.' });
  } catch (e) {
    if (e instanceof jwt.TokenExpiredError) {
      res.status(400).json({ error: 'Reset token has expired. Please request a new one.' });
      return;
    }
    console.error('Reset password error:', e);
    res.status(500).json({ error: 'Password reset failed' });
  }
});

// ─── Health check ────────────────────────────────────────────────────────────

app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    documents: docs.size,
    connections: Array.from(connections.values()).reduce((sum, room) => sum + room.size, 0),
  });
});

// ─── Yjs WebSocket collaboration ─────────────────────────────────────────────

const docs = new Map<string, Y.Doc>();

function getYDoc(docName: string): Y.Doc {
  if (!docs.has(docName)) {
    const doc = new Y.Doc();
    docs.set(docName, doc);
  }
  return docs.get(docName)!;
}

const connections = new Map<string, Set<WebSocket>>();

wss.on('connection', (ws: WebSocket) => {
  let docName = '';
  let ydoc: Y.Doc | null = null;

  ws.on('message', (message: Buffer) => {
    try {
      const msg = new Uint8Array(message);

      if (!docName) {
        docName = Buffer.from(msg).toString('utf-8');
        ydoc = getYDoc(docName);

        if (!connections.has(docName)) {
          connections.set(docName, new Set());
        }
        connections.get(docName)!.add(ws);

        const state = Y.encodeStateAsUpdate(ydoc);
        const header = Buffer.from([0]);
        ws.send(Buffer.concat([header, Buffer.from(state)]));
        return;
      }

      if (ydoc) {
        Y.applyUpdate(ydoc, msg);

        const room = connections.get(docName);
        if (room) {
          room.forEach((client) => {
            if (client !== ws && client.readyState === WebSocket.OPEN) {
              client.send(msg);
            }
          });
        }
      }
    } catch (e) {
      console.error('Error processing message:', e);
    }
  });

  ws.on('close', () => {
    if (docName && connections.has(docName)) {
      connections.get(docName)!.delete(ws);
      if (connections.get(docName)!.size === 0) {
        connections.delete(docName);
      }
    }
  });

  ws.on('error', (err) => {
    console.error('WebSocket error:', err);
  });
});

// ─── Document persistence API ────────────────────────────────────────────────

app.get('/api/documents/:id', authMiddleware, (req, res) => {
  const id = String(req.params.id);
  const doc = docs.get(id);
  if (!doc) {
    res.status(404).json({ error: 'Document not found' });
    return;
  }
  const state = Y.encodeStateAsUpdate(doc);
  res.json({ id, state: Buffer.from(state).toString('base64') });
});

app.post('/api/documents/:id', authMiddleware, (req, res) => {
  const doc = getYDoc(String(req.params.id));
  const { state } = req.body;
  if (!state) {
    res.status(400).json({ error: 'Missing state' });
    return;
  }
  const update = new Uint8Array(Buffer.from(state, 'base64'));
  Y.applyUpdate(doc, update);
  res.json({ success: true });
});

// ─── Start server ────────────────────────────────────────────────────────────

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`Nexus Notes server running on port ${PORT}`);
  console.log(`Email: ${RESEND_API_KEY ? 'Resend configured' : 'DEV MODE — set RESEND_API_KEY to send real emails'}`);
  console.log(`Auth: POST /api/auth/register, POST /api/auth/login`);
  console.log(`WebSocket: ws://localhost:${PORT}/ws`);
});
