import express from 'express';
import { getDb, ensureUsersSchema, ensureTeamsSchema, ensureTeamMembersSchema } from '../db.js';
import { authRequired, adminOnly } from './Auth.js';

const router = express.Router();

// --------------------------
// Admin: Locations (State + City master)
// --------------------------
router.get('/admin/locations', authRequired, adminOnly, async (req, res) => {
    try {
        const db = await getDb();
        await ensureTeamsSchema(db);
        const [rows] = await db.execute(
            'SELECT id, state, city, name AS teamName, is_active AS isActive, created_at AS createdAt, updated_at AS updatedAt FROM teams ORDER BY created_at DESC'
        );
        res.json({ locations: rows });
    } catch (e) {
        res.status(500).json({ error: 'Failed to load locations.' });
    }
});

// Read-only: Locations master for all authenticated users
router.get('/locations', authRequired, async (req, res) => {
    try {
        const db = await getDb();
        await ensureTeamsSchema(db);
        const [rows] = await db.execute(
            'SELECT id, state, city, name AS teamName FROM teams WHERE is_active = 1 ORDER BY name ASC'
        );
        res.json({ locations: rows });
    } catch (e) {
        res.status(500).json({ error: 'Failed to load locations.' });
    }
});

router.post('/admin/locations', authRequired, adminOnly, async (req, res) => {
    try {
        const { state, city, teamName } = req.body || {};
        if (!state || !city) {
            res.status(400).json({ error: 'state and city are required' });
            return;
        }

        const db = await getDb();
        await ensureTeamsSchema(db);

        const name = String(teamName || `${String(city)} Team`).trim();
        const [result] = await db.execute(
            'INSERT INTO teams (name, state, city, is_active) VALUES (?, ?, ?, 1)',
            [name, String(state), String(city)]
        );
        res.json({ ok: true, id: result?.insertId });
    } catch (e) {
        res.status(500).json({ error: String(e?.message || e) });
    }
});

router.put('/admin/locations/:id', authRequired, adminOnly, async (req, res) => {
    try {
        const { id } = req.params;
        const { state, city, teamName, isActive } = req.body || {};
        if (!state || !city) {
            res.status(400).json({ error: 'state and city are required' });
            return;
        }

        const db = await getDb();
        await ensureTeamsSchema(db);

        const [existingRows] = await db.execute(
            'SELECT name, is_active AS isActive FROM teams WHERE id = ? LIMIT 1',
            [String(id)]
        );
        const existing = Array.isArray(existingRows) ? existingRows?.[0] : null;
        if (!existing) {
            res.status(404).json({ error: 'Location not found' });
            return;
        }

        const trimmed = String(teamName || '').trim();
        const name = trimmed ? trimmed : String(existing?.name || '').trim();
        const activeFlag = typeof isActive === 'boolean' ? (isActive ? 1 : 0) : (existing?.isActive ? 1 : 0);

        await db.execute(
            'UPDATE teams SET name = ?, state = ?, city = ?, is_active = ? WHERE id = ?',
            [name, String(state), String(city), activeFlag, String(id)]
        );
        res.json({ ok: true });
    } catch (e) {
        if (String(e?.message || '').includes('Duplicate') || String(e?.code || '').includes('ER_DUP_ENTRY')) {
            res.status(400).json({ error: 'Team name already exists. Please use a different Team Name.' });
            return;
        }
        res.status(500).json({ error: String(e?.message || e) });
    }
});

router.patch('/admin/locations/:id/disable', authRequired, adminOnly, async (req, res) => {
    try {
        const { id } = req.params;
        const db = await getDb();
        await ensureTeamsSchema(db);
        await db.execute('UPDATE teams SET is_active = 0 WHERE id = ?', [String(id)]);
        res.json({ ok: true });
    } catch (e) {
        res.status(500).json({ error: String(e?.message || e) });
    }
});

router.delete('/admin/locations/:id', authRequired, adminOnly, async (req, res) => {
    try {
        const { id } = req.params;
        const db = await getDb();
        await ensureTeamsSchema(db);
        await ensureUsersSchema(db);

        // Remove members first to satisfy FK constraints (if present)
        await db.execute('DELETE FROM team_members WHERE team_id = ?', [String(id)]);
        await db.execute('DELETE FROM teams WHERE id = ?', [String(id)]);
        res.json({ ok: true });
    } catch (e) {
        res.status(500).json({ error: String(e?.message || e) });
    }
});

// --------------------------
// Admin: Teams (city-wise)
// --------------------------
router.get('/admin/teams', authRequired, adminOnly, async (req, res) => {
    try {
        const db = await getDb();
        await ensureUsersSchema(db);
        await ensureTeamsSchema(db);
        await ensureTeamMembersSchema(db);
        const [teams] = await db.execute(
            'SELECT id, name, state, city, is_active AS isActive, created_at AS createdAt FROM teams ORDER BY created_at DESC'
        );
        const [members] = await db.execute(
            'SELECT tm.team_id AS teamId, u.id AS userId, u.name, u.role, u.agent_category AS agentCategory, u.status FROM team_members tm JOIN users u ON u.id = tm.user_id ORDER BY u.name ASC'
        );
        res.json({ teams, members });
    } catch (e) {
        res.status(500).json({ error: String(e?.message || e) });
    }
});

// Read-only: teams list for all authenticated users (no members)
router.get('/teams', authRequired, async (req, res) => {
    try {
        const db = await getDb();
        await ensureTeamsSchema(db);
        const [teams] = await db.execute(
            'SELECT id, name, state, city, is_active AS isActive, created_at AS createdAt FROM teams WHERE is_active = 1 ORDER BY created_at DESC'
        );
        res.json({ teams });
    } catch (e) {
        res.status(500).json({ error: String(e?.message || e) });
    }
});

// Get members of a specific team
router.get('/teams/:id/members', authRequired, async (req, res) => {
    try {
        const { id } = req.params;
        const db = await getDb();
        await ensureUsersSchema(db);
        await ensureTeamsSchema(db);
        await ensureTeamMembersSchema(db);

        const [members] = await db.execute(
            `SELECT 
                tm.team_id AS teamId, 
                u.id AS userId, 
                u.name, 
                u.role, 
                u.agent_category AS agentCategory,
                t.city,
                u.status
             FROM team_members tm 
             JOIN users u ON u.id = tm.user_id 
             LEFT JOIN teams t ON t.id = tm.team_id
             WHERE tm.team_id = ?
             ORDER BY u.name ASC`,
            [String(id)]
        );
        res.json({ members });
    } catch (e) {
        res.status(500).json({ error: String(e?.message || e) });
    }
});

router.post('/admin/teams', authRequired, adminOnly, async (req, res) => {
    try {
        const { name, city, state } = req.body || {};
        if (!name || !city || !state) {
            return res.status(400).json({ error: 'name, city, and state are required' });
        }
        const db = await getDb();
        await ensureUsersSchema(db);
        await ensureTeamsSchema(db);
        const [result] = await db.execute(
            'INSERT INTO teams (name, state, city, is_active) VALUES (?, ?, ?, 1)',
            [String(name), String(state), String(city)]
        );
        res.json({ ok: true, id: result?.insertId });
    } catch (e) {
        res.status(500).json({ error: String(e?.message || e) });
    }
});

router.put('/admin/teams/:id', authRequired, adminOnly, async (req, res) => {
    try {
        const { id } = req.params;
        const { name, city, state, isActive } = req.body || {};
        const db = await getDb();
        await ensureUsersSchema(db);
        await ensureTeamsSchema(db);
        await db.execute(
            'UPDATE teams SET name = ?, state = ?, city = ?, is_active = ? WHERE id = ?',
            [String(name), state ? String(state) : null, String(city), isActive ? 1 : 0, id]
        );
        res.json({ ok: true });
    } catch (e) {
        res.status(500).json({ error: String(e?.message || e) });
    }
});

router.put('/admin/teams/:id/members', authRequired, adminOnly, async (req, res) => {
    try {
        const { id } = req.params;
        const { userIds } = req.body || {};
        const list = Array.isArray(userIds) ? userIds.map(String) : [];
        const db = await getDb();
        await ensureUsersSchema(db);
        await ensureTeamsSchema(db);
        await ensureTeamMembersSchema(db);

        await db.execute('DELETE FROM team_members WHERE team_id = ?', [id]);
        for (const uid of list) {
            await db.execute('INSERT INTO team_members (team_id, user_id) VALUES (?, ?)', [id, uid]);
        }
        res.json({ ok: true });
    } catch (e) {
        res.status(500).json({ error: String(e?.message || e) });
    }
});

export default router;
