import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getDb, ensureUsersSchema, requireEnvOptional } from '../db.js';

const router = express.Router();

function getJwtSecret() {
    return requireEnvOptional('JWT_SECRET', 'dev_secret_change_me');
}

function signToken(user) {
    return jwt.sign(
        {
            sub: user.id,
            role: normalizeAppRole(user.role),
            name: user.name,
            agentCategory: user.agent_category || null
        },
        getJwtSecret(),
        { expiresIn: '7d' }
    );
}

function normalizeEmail(email) {
    return String(email || '').trim().toLowerCase();
}

function normalizeMobile(mobile) {
    return String(mobile || '').trim();
}

function normalizeAppRole(dbRole) {
    const role = String(dbRole || '').trim().toUpperCase();
    if (role === 'ADMIN' || role === 'OWNER') return 'ADMIN';
    if (role === 'MANAGER') return 'MANAGER';
    if (role === 'CALLING_TEAM') return 'CALLING_TEAM';
    if (role === 'ACCOUNTS') return 'ACCOUNTS';
    if (role === 'SALES_PERSON' || role === 'SALESPERSON' || role === 'SALESMAN') return 'SALES_PERSON';
    if (role === 'INSTALLER') return 'INSTALLER';
    if (role === 'AGENT') return 'AGENT';
    // Default legacy roles fall back to AGENT so the UI still works.
    return 'AGENT';
}

// Middleware
export function authRequired(req, res, next) {
    const header = String(req.headers.authorization || '');
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (!token) {
        res.status(401).json({ error: 'Missing Authorization Bearer token' });
        return;
    }
    try {
        req.user = jwt.verify(token, getJwtSecret());
        next();
    } catch (e) {
        res.status(401).json({ error: 'Invalid token' });
    }
}

export function adminOnly(req, res, next) {
    const role = String(req.user?.role || '').toUpperCase();
    if (role !== 'ADMIN' && role !== 'OWNER') {
        res.status(403).json({ error: 'Admin only' });
        return;
    }
    next();
}

export function adminOrManager(req, res, next) {
    const role = String(req.user?.role || '').toUpperCase();
    if (role !== 'ADMIN' && role !== 'OWNER' && role !== 'MANAGER') {
        res.status(403).json({ error: 'Admin or Manager only' });
        return;
    }
    next();
}

export function callingOrAdminOrManager(req, res, next) {
    const role = String(req.user?.role || '').toUpperCase();
    if (role !== 'CALLING_TEAM' && role !== 'ADMIN' && role !== 'OWNER' && role !== 'MANAGER') {
        res.status(403).json({ error: 'Calling Team, Admin or Manager only' });
        return;
    }
    next();
}

// Routes
router.post('/login', async (req, res) => {
    try {
        const { mobile, password } = req.body || {};
        if (!mobile || !password) {
            res.status(400).json({ error: 'mobile and password are required' });
            return;
        }
        const normalizedMobile = normalizeMobile(mobile);
        const db = await getDb();
        await ensureUsersSchema(db);
        const [rows] = await db.execute(
            'SELECT id, name, email, mobile, password, role, agent_category, status FROM users WHERE mobile = ? LIMIT 1',
            [normalizedMobile]
        );
        const user = Array.isArray(rows) ? rows[0] : null;
        if (!user) {
            res.status(401).json({ error: 'User not found' });
            return;
        }
        if (String(user.status || '').toUpperCase() !== 'ACTIVE') {
            res.status(401).json({ error: 'User is inactive' });
            return;
        }

        const ok = await bcrypt.compare(String(password), String(user.password || ''));
        if (!ok) {
            res.status(401).json({ error: 'Incorrect password' });
            return;
        }
        const token = signToken(user);
        res.json({
            token,
            user: {
                id: user.id,
                name: user.name,
                role: normalizeAppRole(user.role),
                agentCategory: user.agent_category || undefined
            }
        });
    } catch (e) {
        res.status(500).json({ error: String(e?.message || e) });
    }
});

export default router;
