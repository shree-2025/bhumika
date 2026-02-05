import express from 'express';
import { getDb, ensureProjectsSchema } from '../db.js';
import { authRequired, callingOrAdminOrManager } from './Auth.js';

const router = express.Router();

function isAllowedLeadSource(source) {
    const allowed = [
        'Ads (AICC / Agency)',
        'Reference',
        'Organic',
        'Newspaper',
        'Indiamart',
        'Justdial',
        'Other'
    ];
    if (!source) return true;
    return allowed.includes(String(source));
}

router.get('/', authRequired, callingOrAdminOrManager, async (req, res) => {
    try {
        const db = await getDb();
        await ensureProjectsSchema(db);
        const [rows] = await db.execute(
            `SELECT 
        id,
        customer_name AS name,
        email,
        address,
        mobile AS phone,
        city,
        assigned_team_id AS teamId,
        sales_person AS salesPerson,
        source,
        DATE_FORMAT(created_at, "%Y-%m-%d") AS createdAt
      FROM projects
      ORDER BY updated_at DESC`
        );
        const leads = (Array.isArray(rows) ? rows : []).map((r) => ({
            ...r,
            status: 'NEW'
        }));
        res.json({ leads });
    } catch (e) {
        res.status(500).json({ error: String(e?.message || e) });
    }
});

router.post('/', authRequired, callingOrAdminOrManager, async (req, res) => {
    try {
        const { name, phone, city, teamId, salesPerson, source, email, address } = req.body || {};
        if (!name || !phone) {
            res.status(400).json({ error: 'name and phone are required' });
            return;
        }

        if (!isAllowedLeadSource(source)) {
            res.status(400).json({ error: 'Invalid lead source' });
            return;
        }

        const db = await getDb();
        await ensureProjectsSchema(db);

        const [result] = await db.execute(
            `INSERT INTO projects (customer_name, email, address, city, mobile, assigned_team_id, sales_person, source)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                String(name),
                email ? String(email) : null,
                address ? String(address) : null,
                city ? String(city) : null,
                String(phone),
                teamId ? String(teamId) : null,
                salesPerson ? String(salesPerson) : null,
                source ? String(source) : null
            ]
        );

        res.json({ ok: true, id: String(result?.insertId) });
    } catch (e) {
        res.status(500).json({ error: String(e?.message || e) });
    }
});

router.put('/:code', authRequired, callingOrAdminOrManager, async (req, res) => {
    try {
        const id = String(req.params.code || '').trim();
        if (!id) {
            res.status(400).json({ error: 'Invalid lead id' });
            return;
        }

        const { name, phone, city, teamId, salesPerson, source, email, address } = req.body || {};
        const db = await getDb();
        await ensureProjectsSchema(db);

        const updates = [];
        const params = [];

        if (name !== undefined) {
            updates.push('customer_name = ?');
            params.push(name ? String(name) : null);
        }
        if (email !== undefined) {
            updates.push('email = ?');
            params.push(email ? String(email) : null);
        }
        if (address !== undefined) {
            updates.push('address = ?');
            params.push(address ? String(address) : null);
        }
        if (phone !== undefined) {
            updates.push('mobile = ?');
            params.push(phone ? String(phone) : null);
        }
        if (city !== undefined) {
            updates.push('city = ?');
            params.push(city ? String(city) : null);
        }
        if (teamId !== undefined) {
            updates.push('assigned_team_id = ?');
            params.push(teamId ? String(teamId) : null);
        }
        if (salesPerson !== undefined) {
            updates.push('sales_person = ?');
            params.push(salesPerson ? String(salesPerson) : null);
        }
        if (source !== undefined) {
            if (!isAllowedLeadSource(source)) {
                res.status(400).json({ error: 'Invalid lead source' });
                return;
            }
            updates.push('source = ?');
            params.push(source ? String(source) : null);
        }

        if (updates.length === 0) {
            res.status(400).json({ error: 'No fields to update' });
            return;
        }

        params.push(id);
        const [result] = await db.execute(`UPDATE projects SET ${updates.join(', ')} WHERE id = ?`, params);
        if (result?.affectedRows === 0) {
            res.status(404).json({ error: 'Lead not found' });
            return;
        }

        res.json({ ok: true });
    } catch (e) {
        res.status(500).json({ error: String(e?.message || e) });
    }
});

router.delete('/:code', authRequired, callingOrAdminOrManager, async (req, res) => {
    try {
        const id = String(req.params.code || '').trim();
        if (!id) {
            res.status(400).json({ error: 'Invalid lead id' });
            return;
        }
        const db = await getDb();
        await ensureProjectsSchema(db);
        const [result] = await db.execute('DELETE FROM projects WHERE id = ?', [id]);
        if (result?.affectedRows === 0) {
            res.status(404).json({ error: 'Lead not found' });
            return;
        }
        res.json({ ok: true });
    } catch (e) {
        res.status(500).json({ error: String(e?.message || e) });
    }
});

// POST /api/leads/:code/convert-to-project
router.post('/:code/convert-to-project', authRequired, callingOrAdminOrManager, async (req, res) => {
    try {
        const { code } = req.params;
        const { teamId } = req.body;
        
        const db = await getDb();
        
        // Update the lead to PROJECT status and assign team
        await db.execute(
            `UPDATE projects SET assigned_team_id = ?, status = 'PROJECT', updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
            [teamId, code]
        );
        
        // Create tracking entries (execution + survey)
        await createProjectTrackingEntries(db, code);
        
        res.json({ ok: true, message: `Lead ${code} converted to project with team ${teamId}` });
    } catch (e) {
        console.error('[Leads API] Error converting lead:', e);
        res.status(500).json({ error: String(e?.message || e) });
    }
});

export default router;
