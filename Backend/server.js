import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
// API Modules
import authApi, { authRequired, adminOnly } from './api/Auth.js';
import projectsApi from './api/Projects.js';
import leadsApi from './api/Leads.js';
import teamsApi from './api/Teams.js';
import usersApi from './api/Users.js';
import materialsApi from './api/Materials.js';
import commonApi from './api/Common.js';
import streetLightsApi from './api/StreetLights.js';
import waterHeatersApi from './api/WaterHeaters.js';
import reviewsApi from './api/Reviews.js';
import structuresApi from './api/Structures.js';
import settingsApi from './api/Settings.js';
import miscChargesApi from './api/MiscCharges.js';
import driveApi from './api/Drive.js';
import { getDb, ensureUsersSchema, ensureProjectsSchema, ensureTeamsSchema, ensureTeamMembersSchema, ensureQuotationsSchema, ensureMaterialsSchema } from './db.js';
import { seedDefaultMaterialsAndTemplatesIfEmpty, ensureOffGridDefaultsUpserted } from './seeds.js';

dotenv.config();
dotenv.config({ path: '.env.local' });

const app = express();

app.disable('etag');

const corsOriginsRaw = String(process.env.CORS_ORIGINS || '').trim();
const corsOrigins = corsOriginsRaw
    ? corsOriginsRaw.split(',').map(s => s.trim()).filter(Boolean)
    : [];

app.use(cors({
    origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        const isDev = String(process.env.NODE_ENV || '').toLowerCase() !== 'production';
        const isLocalhost = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(String(origin));
        if (isDev && isLocalhost) return callback(null, true);
        if (corsOrigins.length === 0) return callback(null, true);
        if (corsOrigins.includes(origin)) return callback(null, true);
        return callback(null, false);
    }
}));
app.use(express.json({ limit: '25mb' }));

// Cache control middleware
app.use((req, res, next) => {
    if (req.path.startsWith('/api/materials') || req.path.startsWith('/api/quotation-templates') || req.path.startsWith('/api/plant-types')) {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
        res.setHeader('Surrogate-Control', 'no-store');
        delete req.headers['if-none-match'];
        delete req.headers['if-modified-since'];
    }
    next();
});

// Logging middleware
app.use((req, res, next) => {
    const started = Date.now();
    res.on('finish', () => {
        console.log(`[${new Date().toISOString()}] ${req.method} ${req.url} -> ${res.statusCode} (${Date.now() - started}ms)`);
    });
    next();
});

// Health Check
app.get('/api/health', (req, res) => {
    res.json({ ok: true });
});

// Read-only: team members for authenticated users (used for role dropdowns)
app.get('/api/teams/:id/members', authRequired, async (req, res) => {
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
        console.error('GET /api/teams/:id/members failed', e);
        res.status(500).json({ error: String(e?.message || e) });
    }
});

// Mount API Modules
app.use('/api/auth', authApi);
app.use('/api/projects', projectsApi);
app.use('/api/leads', leadsApi);
app.use('/api', teamsApi); // Teams and Locations are mixed in api/Teams.js
app.use('/', teamsApi); // Legacy support: allow /admin/locations without /api prefix
app.use('/api', usersApi); // Users paths are like /api/admin/users
app.use('/api', materialsApi); // Materials paths are like /api/materials
app.use('/api', commonApi); // Plant Types
app.use('/api', streetLightsApi); // Street Light types
app.use('/api', waterHeatersApi); // Solar water heater table
app.use('/', waterHeatersApi); // Allow legacy /admin/water-heaters paths after /api mounts (fixes PUT/DELETE 404)
app.use('/api', reviewsApi); // Reviews
app.use('/api', structuresApi); // Structures
app.use('/api', settingsApi); // App settings
app.use('/api', miscChargesApi); // Miscellaneous charges
app.use('/api/drive', driveApi); // Drive integration

// Admin Bootstrap (Legacy support/Shared)
app.post('/api/admin/bootstrap', authRequired, adminOnly, async (req, res) => {
    try {
        const db = await getDb();
        await ensureUsersSchema(db);
        await ensureTeamsSchema(db);
        await ensureProjectsSchema(db);
        await ensureQuotationsSchema(db);
        await ensureMaterialsSchema(db);
        // ... other schemas are ensured in their respective modules or db.js
        res.json({ ok: true });
    } catch (e) {
        res.status(500).json({ error: String(e?.message || e) });
    }
});

const port = Number(process.env.PORT || 3002);
app.listen(port, () => {
    console.log(`Server listening on http://localhost:${port}`);
    // Run seeding on startup
    seedDefaultMaterialsAndTemplatesIfEmpty();
    ensureOffGridDefaultsUpserted();
});
