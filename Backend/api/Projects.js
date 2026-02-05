import express from 'express';
import { getDb, ensureProjectsSchema, ensureUsersSchema } from '../db.js';
import { authRequired } from './Auth.js';

const router = express.Router();

// Projects (stored as JSON payload for fast integration)
router.get('/', authRequired, async (req, res) => {
    try {
        const db = await getDb();
        await ensureProjectsSchema(db);

        const role = String(req.user?.role || '').toUpperCase();
        if (role === 'ADMIN' || role === 'OWNER' || role === 'MANAGER') {
            const [rows] = await db.execute('SELECT * FROM projects ORDER BY updated_at DESC');
            res.json({ projects: rows });
            return;
        }

        await ensureUsersSchema(db);
        const [uRows] = await db.execute('SELECT team_id FROM users WHERE id = ? LIMIT 1', [String(req.user?.sub || '')]);
        const teamId = Array.isArray(uRows) ? uRows?.[0]?.team_id : null;

        if (!teamId) {
            const [rows] = await db.execute('SELECT * FROM projects WHERE assigned_team_id IS NULL ORDER BY updated_at DESC');
            res.json({ projects: rows });
            return;
        }

        const [rows] = await db.execute(
            'SELECT * FROM projects WHERE assigned_team_id IS NULL OR assigned_team_id = ? ORDER BY updated_at DESC',
            [String(teamId)]
        );
        res.json({ projects: rows });
    } catch (e) {
        res.status(500).json({ error: String(e?.message || e) });
    }
});

router.put('/:id', authRequired, async (req, res) => {
    try {
        const { id } = req.params;
        const project = req.body;
        if (!project || String(project.id) !== String(id)) {
            res.status(400).json({ error: 'Invalid project payload' });
            return;
        }
        const db = await getDb();
        await ensureProjectsSchema(db);

        await db.execute(
            `INSERT INTO projects (id, customer_name, city, mobile, assigned_team_id, source)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         customer_name = VALUES(customer_name),
         city = VALUES(city),
         mobile = VALUES(mobile),
         assigned_team_id = VALUES(assigned_team_id),
         source = VALUES(source),
         updated_at = CURRENT_TIMESTAMP`,
            [
                project.id,
                project.customerName,
                project.city,
                project.mobile,
                project.assignedTeamId,
                project.source
            ]
        );

        res.json({ ok: true });
    } catch (e) {
        res.status(500).json({ error: String(e?.message || e) });
    }
});

export default router;
