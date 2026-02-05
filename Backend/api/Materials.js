import express from 'express';
import { getDb, ensureMaterialsSchema } from '../db.js';
import { authRequired, adminOnly, adminOrManager } from './Auth.js';
import { ensureOffGridDefaultsUpserted } from '../seeds.js';

const router = express.Router();

/**
 * UTILITIES
 */
function normalizeCategory(category) {
    const c = String(category || '');
    return c
        .replace(/^(Hybrid-|OffGrid-|AttaChakki-|AataChakki-|AtaChakki-|ATA CHAKKI-|ATTA CHAKKI-)/i, '')
        .trim();
}

async function runWithDeadlockRetry(fn, { maxRetries = 4, baseDelayMs = 120 } = {}) {
    let lastErr;
    for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
        try {
            return await fn();
        } catch (e) {
            lastErr = e;
            const code = e?.code;
            const errno = Number(e?.errno);
            const isDeadlock = code === 'ER_LOCK_DEADLOCK' || errno === 1213;
            const isLockWaitTimeout = code === 'ER_LOCK_WAIT_TIMEOUT' || errno === 1205;
            if (!isDeadlock && !isLockWaitTimeout) throw e;
            if (attempt >= maxRetries) throw e;
            const delay = baseDelayMs * Math.pow(2, attempt);
            await new Promise((r) => setTimeout(r, delay));
        }
    }
    throw lastErr;
}

function getCategoryWhereForTemplateCode(code) {
    const c = String(code || '').toUpperCase();
    const normSql = "UPPER(REPLACE(REPLACE(REPLACE(category,' ',''),'-',''),'_',''))";

    if (c === 'OFF_GRID') {
        return {
            sql: `(category LIKE ? OR ${normSql} = ? OR ${normSql} LIKE ? )`,
            params: ['OffGrid-%', 'OFFGRID', 'OFFGRID%']
        };
    }
    if (c === 'HYBRID') {
        return {
            sql: `(category LIKE ? OR ${normSql} = ? OR ${normSql} LIKE ? )`,
            params: ['Hybrid-%', 'HYBRID', 'HYBRID%']
        };
    }
    if (c === 'ON_GRID') {
        return {
            sql: `(${normSql} = ? OR ${normSql} LIKE ?) AND ${normSql} NOT LIKE 'OFFGRID%' AND ${normSql} NOT LIKE 'HYBRID%' AND ${normSql} NOT LIKE 'ATTA%'`,
            params: ['ONGRID', 'ONGRID%']
        };
    }
    if (c === 'ATTA_CHAKKI') {
        return {
            sql: `(
                category LIKE ? OR category LIKE ?
                OR ${normSql} LIKE ? OR ${normSql} LIKE ?
            )`,
            params: ['Atta%', 'Aata%', 'ATTACHAKKI%', 'ATACHAKKI%']
        };
    }
    return { sql: '1=1', params: [] };
}

/**
 * MATERIALS MASTER
 */
router.get('/materials', authRequired, async (req, res) => {
    try {
        res.setHeader('ETag', `noetag-${Date.now()}`);
        const db = await getDb();
        await ensureMaterialsSchema(db);

        // Simple fetch of materials and options
        const [materials] = await db.execute(
            'SELECT id, name, category, gst AS gstPercent, is_active AS isActive FROM materials ORDER BY created_at DESC'
        );
        const [options] = await db.execute(
            'SELECT id, material_id AS materialId, name, price, rate_per_watt AS ratePerWatt, is_active AS isActive FROM material_options ORDER BY created_at DESC'
        );

        res.status(200).json({ materials, options });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

router.post('/materials', authRequired, adminOnly, async (req, res) => {
    try {
        const { name, category, gstPercent } = req.body;
        if (!name || !category) return res.status(400).json({ error: 'name and category required' });

        const db = await getDb();
        const [result] = await db.execute(
            'INSERT INTO materials (name, category, gst, is_active) VALUES (?, ?, ?, 1)',
            [String(name), String(category), Number(gstPercent || 0)]
        );
        res.json({ ok: true, id: result.insertId });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

router.put('/materials/:id', authRequired, adminOnly, async (req, res) => {
    try {
        const { id } = req.params;
        const { name, category, gstPercent, isActive } = req.body;
        const db = await getDb();
        await db.execute(
            'UPDATE materials SET name = ?, category = ?, gst = ?, is_active = ? WHERE id = ?',
            [String(name), String(category), Number(gstPercent || 0), isActive ? 1 : 0, id]
        );
        res.json({ ok: true });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

/**
 * MATERIAL OPTIONS
 */
router.post('/materials/:id/options', authRequired, adminOnly, async (req, res) => {
    try {
        const { id } = req.params;
        const { name, price, ratePerWatt } = req.body;
        const db = await getDb();
        const [result] = await db.execute(
            'INSERT INTO material_options (material_id, name, price, rate_per_watt, is_active) VALUES (?, ?, ?, ?, 1)',
            [id, String(name), price ?? null, ratePerWatt ?? null]
        );
        res.json({ ok: true, id: result.insertId });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

router.put('/material-options/:id', authRequired, adminOnly, async (req, res) => {
    try {
        const { id } = req.params;
        const { name, price, ratePerWatt, isActive } = req.body;
        const db = await getDb();
        await db.execute(
            'UPDATE material_options SET name = ?, price = ?, rate_per_watt = ?, is_active = ? WHERE id = ?',
            [String(name), price ?? null, ratePerWatt ?? null, isActive ? 1 : 0, id]
        );
        res.json({ ok: true });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

/**
 * QUOTATION TEMPLATES
 */
router.get('/quotation-templates/:code', authRequired, async (req, res) => {
    try {
        const { code } = req.params;
        const db = await getDb();
        const where = getCategoryWhereForTemplateCode(code);

        const [materials] = await db.execute(
            `SELECT id, name, category, gst AS gstPercent, is_active AS isActive 
             FROM materials WHERE is_active = 1 AND ${where.sql} 
             ORDER BY category ASC, name ASC`,
            where.params
        );

        if (!materials.length) return res.json({ template: { code }, items: [] });

        const ids = materials.map(m => m.id);
        const [options] = await db.execute(
            `SELECT id, material_id AS materialId, name, price FROM material_options 
             WHERE is_active = 1 AND material_id IN (${ids.map(() => '?').join(',')}) 
             ORDER BY created_at ASC`,
            ids
        );

        const firstOptMap = new Map(options.map(o => [String(o.materialId), o]));

        const items = materials.map((m, idx) => {
            const opt = firstOptMap.get(String(m.id));
            return {
                id: String(m.id),
                materialId: String(m.id),
                optionId: opt ? String(opt.id) : null,
                quantity: 1,
                sortOrder: idx * 10,
                gstPercent: Number(m.gstPercent || 0),
                rate: opt?.price ?? 0
            };
        });

        res.json({ template: { code }, items });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

export default router;