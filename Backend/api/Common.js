import express from 'express';
import { getDb } from '../db.js';
import { authRequired, adminOnly } from './Auth.js';

const router = express.Router();

// --------------------------
// Plant Types Master
// --------------------------
router.get('/plant-types', authRequired, async (req, res) => {
    try {
        res.removeHeader('Last-Modified');
        res.setHeader('ETag', `noetag-${Date.now()}`);
        const db = await getDb();
        // Plant types table is not in the new schema, return empty results
        res.status(200).json({ plantTypes: [] });
    } catch (e) {
        res.status(500).json({ error: String(e?.message || e) });
    }
});

router.post('/admin/plant-types', authRequired, adminOnly, async (req, res) => {
    try {
        const { code, name } = req.body || {};
        if (!code || !name) {
            res.status(400).json({ error: 'code and name are required' });
            return;
        }
        // Plant types table is not in the new schema
        res.status(501).json({ error: 'Plant types management is not available in the current schema' });
    } catch (e) {
        res.status(500).json({ error: String(e?.message || e) });
    }
});

router.put('/admin/plant-types/:id', authRequired, adminOnly, async (req, res) => {
    try {
        const { id } = req.params;
        const { code, name, isActive } = req.body || {};
        // Plant types table is not in the new schema
        res.status(501).json({ error: 'Plant types management is not available in the current schema' });
    } catch (e) {
        res.status(500).json({ error: String(e?.message || e) });
    }
});

export default router;
