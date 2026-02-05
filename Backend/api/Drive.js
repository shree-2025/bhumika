import express from 'express';
import { google } from 'googleapis';
import { requireEnv } from '../db.js';
import { authRequired } from './Auth.js';

const router = express.Router();

function getDriveClient() {
    const raw = requireEnv('GOOGLE_SERVICE_ACCOUNT_JSON');
    const credentials = JSON.parse(raw);

    const auth = new google.auth.JWT({
        email: credentials.client_email,
        key: credentials.private_key,
        scopes: ['https://www.googleapis.com/auth/drive']
    });

    return google.drive({ version: 'v3', auth });
}

async function findFolderByName({ drive, parentId, name }) {
    const q = [
        "mimeType = 'application/vnd.google-apps.folder'",
        `name = '${name.replaceAll("'", "\\'")}'`,
        'trashed = false'
    ];
    if (parentId) q.push(`'${parentId}' in parents`);

    const res = await drive.files.list({
        q: q.join(' and '),
        fields: 'files(id, name)'
    });

    return res.data.files?.[0] || null;
}

async function createFolder({ drive, parentId, name }) {
    const res = await drive.files.create({
        requestBody: {
            name,
            mimeType: 'application/vnd.google-apps.folder',
            parents: parentId ? [parentId] : undefined
        },
        fields: 'id, name'
    });

    return res.data;
}

async function ensureFolder({ drive, parentId, name }) {
    const existing = await findFolderByName({ drive, parentId, name });
    if (existing?.id) return { folderId: existing.id };
    const created = await createFolder({ drive, parentId, name });
    return { folderId: created.id };
}

// Routes
router.post('/ensure-client-folder', async (req, res) => {
    try {
        const { clientKey } = req.body || {};
        if (!clientKey) {
            res.status(400).json({ error: 'clientKey is required' });
            return;
        }

        const drive = getDriveClient();
        const rootFolderId = process.env.DRIVE_ROOT_FOLDER_ID || '';
        const result = await ensureFolder({
            drive,
            parentId: rootFolderId || undefined,
            name: clientKey
        });

        res.json(result);
    } catch (e) {
        res.status(500).json({ error: String(e?.message || e) });
    }
});

router.post('/ensure-stage-folder', async (req, res) => {
    try {
        const { clientFolderId, stage } = req.body || {};
        if (!clientFolderId || !stage) {
            res.status(400).json({ error: 'clientFolderId and stage are required' });
            return;
        }

        const drive = getDriveClient();
        const result = await ensureFolder({
            drive,
            parentId: clientFolderId,
            name: stage
        });

        res.json(result);
    } catch (e) {
        res.status(500).json({ error: String(e?.message || e) });
    }
});

router.post('/upload', async (req, res) => {
    try {
        const { folderId, fileName, bytesBase64, mimeType } = req.body || {};
        if (!folderId || !fileName || !bytesBase64) {
            res.status(400).json({ error: 'folderId, fileName, bytesBase64 are required' });
            return;
        }

        const drive = getDriveClient();
        const buffer = Buffer.from(bytesBase64, 'base64');

        const result = await drive.files.create({
            requestBody: {
                name: fileName,
                parents: [folderId]
            },
            media: {
                mimeType: mimeType || 'application/octet-stream',
                body: buffer
            },
            fields: 'id'
        });

        const fileId = result.data.id;
        if (fileId) {
            try {
                await drive.permissions.create({
                    fileId,
                    requestBody: {
                        role: 'reader',
                        type: 'anyone'
                    }
                });
            } catch {
                // ignore sharing errors; file still exists
            }
        }

        res.json({ fileId });
    } catch (e) {
        res.status(500).json({ error: String(e?.message || e) });
    }
});

router.post('/make-public', authRequired, async (req, res) => {
    try {
        const { fileId } = req.body || {};
        if (!fileId) {
            res.status(400).json({ error: 'fileId is required' });
            return;
        }

        const drive = getDriveClient();
        await drive.permissions.create({
            fileId: String(fileId),
            requestBody: {
                role: 'reader',
                type: 'anyone'
            }
        });

        res.json({ ok: true });
    } catch (e) {
        res.status(500).json({ error: String(e?.message || e) });
    }
});

router.post('/delete', authRequired, async (req, res) => {
    try {
        const { fileId } = req.body || {};
        if (!fileId) {
            res.status(400).json({ error: 'fileId is required' });
            return;
        }

        const drive = getDriveClient();
        await drive.files.delete({ fileId: String(fileId) });
        res.json({ ok: true });
    } catch (e) {
        res.status(500).json({ error: String(e?.message || e) });
    }
});

export default router;
