import express from 'express';
import bcrypt from 'bcryptjs';
import { getDb, ensureUsersSchema, ensureTeamsSchema, ensureTeamMembersSchema } from '../db.js';
import { authRequired, adminOnly } from './Auth.js';

const router = express.Router();

function normalizeEmail(email) {
    return String(email || '').trim().toLowerCase();
}

function normalizeDbRole(appRole) {
    const role = String(appRole || '').trim().toUpperCase();
    if (!role) return '';
    if (role === 'ADMIN') return 'Admin';
    if (role === 'OWNER') return 'Owner';
    if (role === 'MANAGER') return 'Manager';
    if (role === 'SALESPERSON' || role === 'SALES_PERSON' || role === 'SALESMAN') return 'Salesman';
    if (role === 'CALLING_TEAM') return 'Calling_Team';
    if (role === 'ACCOUNTS') return 'Accounts';
    if (role === 'INSTALLER') return 'Installer';
    if (role === 'AGENT') return 'Agent';
    return String(appRole);
}

function normalizeAppRole(dbRole) {
    const role = String(dbRole || '').trim().toUpperCase();
    if (role === 'ADMIN' || role === 'OWNER') return 'ADMIN';
    if (role === 'MANAGER') return 'MANAGER';
    if (role === 'CALLING_TEAM' || role === 'CALLING-TEAM' || role === 'CALLING TEAM' || role === 'CALLINGTEAM') return 'CALLING_TEAM';
    if (role === 'ACCOUNTS') return 'ACCOUNTS';
    if (role === 'SALES_PERSON' || role === 'SALESPERSON' || role === 'SALESMAN' || role === 'SALESMEN') return 'SALES_PERSON';
    if (role === 'INSTALLER') return 'INSTALLER';
    if (role === 'AGENT') return 'AGENT';
    return 'AGENT';
}

// Admin: create users
router.post('/admin/users', authRequired, adminOnly, async (req, res) => {
    try {
        const { name, email, password, role, agentCategory, mobile, team_id, teamId } = req.body || {};
        if (!name || !email || !password || !role) {
            res.status(400).json({ error: 'name, email, password, role are required' });
            return;
        }
        const normalizedEmail = normalizeEmail(email);
        const db = await getDb();
        await ensureUsersSchema(db);
        await ensureTeamsSchema(db);
        await ensureTeamMembersSchema(db);
        const passwordHash = await bcrypt.hash(String(password), 10);

        const normalizedRole = normalizeDbRole(role);
        const normalizedStatus = 'Active';

        const normalizedTeamId = team_id ?? teamId;

        const [result] = await db.execute(
            'INSERT INTO users (name, email, password, role, agent_category, mobile, team_id, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [name, normalizedEmail, passwordHash, normalizedRole, agentCategory || null, mobile || null, normalizedTeamId || null, normalizedStatus]
        );

        const id = result?.insertId;

        const safeTeamId = normalizedTeamId ? String(normalizedTeamId).trim() : '';
        if (safeTeamId) {
            const [teamRows] = await db.execute('SELECT 1 AS ok FROM teams WHERE id = ? AND is_active = 1 LIMIT 1', [safeTeamId]);
            const exists = Array.isArray(teamRows) && Boolean(teamRows[0]?.ok);
            if (exists) {
                await db.execute('INSERT IGNORE INTO team_members (team_id, user_id) VALUES (?, ?)', [safeTeamId, id]);
            }
        }

        res.json({ ok: true, id });
    } catch (e) {
        res.status(500).json({ error: String(e?.message || e) });
    }
});

router.put('/admin/users/:id', authRequired, adminOnly, async (req, res) => {
    try {
        const { id } = req.params;
        const { name, email, role, agentCategory, mobile, team_id, teamId, teamIds, status, password, state, city, states, cities } = req.body || {};
        const db = await getDb();
        await ensureUsersSchema(db);
        await ensureTeamsSchema(db);
        await ensureTeamMembersSchema(db);

        const updates = [];
        const params = [];

        if (name !== undefined) {
            updates.push('name = ?');
            params.push(String(name));
        }
        if (email !== undefined) {
            updates.push('email = ?');
            params.push(email ? normalizeEmail(email) : null);
        }
        if (role !== undefined) {
            updates.push('role = ?');
            params.push(String(role));
        }
        if (agentCategory !== undefined) {
            updates.push('agent_category = ?');
            params.push(agentCategory ? String(agentCategory) : null);
        }
        if (mobile !== undefined) {
            updates.push('mobile = ?');
            params.push(mobile ? String(mobile) : null);
        }

        const nextStates = Array.isArray(states)
            ? states.map(String).map(s => s.trim()).filter(Boolean)
            : (state ? [String(state).trim()].filter(Boolean) : undefined);
        const nextCities = Array.isArray(cities)
            ? cities.map(String).map(s => s.trim()).filter(Boolean)
            : (city ? [String(city).trim()].filter(Boolean) : undefined);

        if (nextStates !== undefined) {
            updates.push('states = ?');
            params.push(nextStates.length ? JSON.stringify(nextStates) : null);
        }
        if (nextCities !== undefined) {
            updates.push('cities = ?');
            params.push(nextCities.length ? JSON.stringify(nextCities) : null);
        }
        const normalizedTeamId = team_id ?? teamId;
        const normalizedTeamIds = Array.isArray(teamIds) ? teamIds.map(String).map(s => s.trim()).filter(Boolean) : [];

        if (normalizedTeamId !== undefined) {
            updates.push('team_id = ?');
            params.push(normalizedTeamId ? String(normalizedTeamId) : null);
        }
        if (status !== undefined) {
            updates.push('status = ?');
            params.push(String(status).toUpperCase() === 'INACTIVE' ? 'Inactive' : 'Active');
        }
        if (password) {
            const passwordHash = await bcrypt.hash(String(password), 10);
            updates.push('password = ?');
            params.push(passwordHash);
        }

        if (updates.length === 0) {
            res.status(400).json({ error: 'No fields to update' });
            return;
        }

        params.push(id);
        await db.execute(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, params);

        // Persist multi-team memberships when provided.
        // We keep users.team_id as a legacy "primary" team (first in list).
        if (Array.isArray(teamIds)) {
            await db.execute('DELETE FROM team_members WHERE user_id = ?', [String(id)]);
            for (const tid of normalizedTeamIds) {
                if (!tid) continue;
                const [teamRows] = await db.execute('SELECT 1 AS ok FROM teams WHERE id = ? AND is_active = 1 LIMIT 1', [String(tid)]);
                const exists = Array.isArray(teamRows) && Boolean(teamRows[0]?.ok);
                if (!exists) continue;
                await db.execute('INSERT IGNORE INTO team_members (team_id, user_id) VALUES (?, ?)', [String(tid), String(id)]);
            }

            const legacyPrimary = normalizedTeamIds[0] || null;
            await db.execute('UPDATE users SET team_id = ? WHERE id = ?', [legacyPrimary, String(id)]);
        }
        res.json({ ok: true });
    } catch (e) {
        res.status(500).json({ error: String(e?.message || e) });
    }
});

router.get('/admin/users', authRequired, adminOnly, async (req, res) => {
    try {
        const db = await getDb();
        await ensureUsersSchema(db);
        await ensureTeamsSchema(db);
        await ensureTeamMembersSchema(db);
        const [rows] = await db.execute(
            `SELECT 
                u.id, u.name, u.email, u.role, u.agent_category AS agentCategory, u.mobile, u.status, u.team_id, u.created_at AS createdAt,
                u.states AS states,
                u.cities AS cities,
                t.name as teamName, t.city as city, t.state as state,
                GROUP_CONCAT(DISTINCT tm.team_id) AS teamIds
             FROM users u 
             LEFT JOIN teams t ON u.team_id = t.id
             LEFT JOIN team_members tm ON tm.user_id = u.id
             GROUP BY u.id
             ORDER BY u.created_at DESC`
        );
        const users = (Array.isArray(rows) ? rows : []).map((u) => ({
            ...u,
            role: normalizeAppRole(u?.role),
            states: (() => {
                try {
                    const raw = u?.states;
                    if (!raw) return [];
                    if (Array.isArray(raw)) return raw;
                    return JSON.parse(String(raw));
                } catch {
                    return [];
                }
            })(),
            cities: (() => {
                try {
                    const raw = u?.cities;
                    if (!raw) return [];
                    if (Array.isArray(raw)) return raw;
                    return JSON.parse(String(raw));
                } catch {
                    return [];
                }
            })(),
            teamIds: String(u?.teamIds || '')
                .split(',')
                .map(s => String(s || '').trim())
                .filter(Boolean)
        }));
        res.json({ users });
    } catch (e) {
        res.status(500).json({ error: String(e?.message || e) });
    }
});

router.patch('/admin/users/:id/disable', authRequired, adminOnly, async (req, res) => {
    try {
        const { id } = req.params;
        const db = await getDb();
        await ensureUsersSchema(db);
        await db.execute('UPDATE users SET status = \'INACTIVE\' WHERE id = ?', [id]);
        res.json({ ok: true });
    } catch (e) {
        res.status(500).json({ error: String(e?.message || e) });
    }
});

router.delete('/admin/users/:id', authRequired, adminOnly, async (req, res) => {
    try {
        const { id } = req.params;
        const db = await getDb();
        await ensureUsersSchema(db);
        await ensureTeamsSchema(db);

        // Remove from teams first to satisfy FK constraints.
        await db.execute('DELETE FROM team_members WHERE user_id = ?', [String(id)]);
        await db.execute('DELETE FROM users WHERE id = ?', [String(id)]);

        res.json({ ok: true });
    } catch (e) {
        res.status(500).json({ error: String(e?.message || e) });
    }
});

export default router;
