import 'dotenv/config';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import { connectDB, getDBStatus } from './config/db.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { securitySanitizeMiddleware } from './middleware/security.js';
import { UPLOAD_DIR } from './middleware/upload.js';
import Redirect from './models/Redirect.js';
import adminDashboardRouter from './routes/adminDashboard.js';
import adminDoctorsRouter from './routes/adminDoctors.js';
import adminMediaRouter from './routes/adminMedia.js';
import {
  adminBlogsRouter,
  adminFaqsRouter,
  adminLocationsRouter,
  adminMasterDataRouter,
  adminRedirectsRouter,
  adminSeoRouter,
  adminSettingsRouter,
  adminSpecialtiesRouter,
  adminUsersRouter,
} from './routes/adminModules.js';
import adminPagesRouter from './routes/adminPages.js';
import adminTrackingScriptsRouter from './routes/adminTrackingScripts.js';
import aiRoutes, { adminAiKnowledgeRouter, adminAiLogsRouter } from './routes/ai.js';
import { attachKnowledgeSyncHooks, startScheduledKnowledgeSync } from './services/autoSyncHooks.js';
import { startCrmOutboxWorker, stopCrmOutboxWorker } from './services/crmSyncService.js';
import { adminAppointmentsRouter, publicAppointmentsRouter } from './routes/appointments.js';
import authRoutes from './routes/auth.js';
import healthRoutes from './routes/health.js';
import { adminInquiriesRouter, publicInquiriesRouter } from './routes/inquiries.js';
import publicApiRouter from './routes/publicApi.js';
import seoFilesRouter from './routes/seoFiles.js';
import { renderFrontendSsr } from './ssr/renderFrontend.js';

const app = express();
const PORT = Number(process.env.PORT) || 5200;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
const ADMIN_ORIGIN = process.env.ADMIN_ORIGIN || 'http://localhost:5174';
const EXTRA_ORIGINS = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const ALLOWED_ORIGINS = Array.from(
  new Set([
    CLIENT_ORIGIN,
    ADMIN_ORIGIN,
    process.env.SITE_URL,
    'https://chiropractornyc.co',
    'https://www.chiropractornyc.co',
    'https://admin.chiropractornyc.co',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:5174',
    ...EXTRA_ORIGINS,
  ].filter(Boolean))
);

app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
    frameguard: { action: 'deny' },
    noSniff: true,
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    hsts: process.env.NODE_ENV === 'production' ? { maxAge: 31536000, includeSubDomains: true } : false,
  })
);
app.use(
  cors({
    origin: ALLOWED_ORIGINS,
    credentials: true,
  })
);
app.use(cookieParser());
app.use(express.json({ limit: '4mb' }));
app.use(securitySanitizeMiddleware);
app.use(morgan('dev'));

// Serve uploaded media files
app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d' }));

// Dynamic SEO files (/sitemap.xml, /sitemap-*.xml, /robots.txt, /llms.txt)
app.use('/', seoFilesRouter);

// Rate limit API requests
app.use('/api', apiLimiter);

// Auth & Public APIs
app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/public', publicApiRouter);
app.use('/api/appointments', publicAppointmentsRouter);
app.use('/api/inquiries', publicInquiriesRouter);
app.use('/api/ai', aiRoutes);

// Protected Admin CMS APIs
app.use('/api/admin/dashboard', adminDashboardRouter);
app.use('/api/admin/pages', adminPagesRouter);
app.use('/api/admin/media', adminMediaRouter);
app.use('/api/admin/doctors', adminDoctorsRouter);
app.use('/api/admin/appointments', adminAppointmentsRouter);
app.use('/api/admin/inquiries', adminInquiriesRouter);
app.use('/api/admin/blogs', adminBlogsRouter);
app.use('/api/admin/locations', adminLocationsRouter);
app.use('/api/admin/faqs', adminFaqsRouter);
app.use('/api/admin/specialties', adminSpecialtiesRouter);
app.use('/api/admin/master-data', adminMasterDataRouter);
app.use('/api/admin/seo', adminSeoRouter);
app.use('/api/admin/tracking-scripts', adminTrackingScriptsRouter);
app.use('/api/admin/redirects', adminRedirectsRouter);
app.use('/api/admin/settings', adminSettingsRouter);
app.use('/api/admin/ai-logs', adminAiLogsRouter);
app.use('/api/admin/ai', adminAiKnowledgeRouter);
app.use('/api/admin/users', adminUsersRouter);

// Server-side Redirect Middleware (runs before SSR / frontend routes)
app.use(async (req, res, next) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/uploads') || !getDBStatus().connected) {
    return next();
  }
  try {
    const rule = await Redirect.findOne({ sourceUrl: req.path, isActive: true });
    if (rule) {
      Redirect.updateOne({ _id: rule._id }, { $inc: { hits: 1 } }).catch(() => {});
      return res.redirect(rule.type || 301, rule.destinationUrl);
    }
  } catch {
    // Non-fatal if DB unavailable
  }
  return next();
});

app.get('/api', (_req, res) => {
  res.json({
    ok: true,
    name: 'Chiropractor NYC Enterprise CMS & SSR API',
    version: '2.0.0',
  });
});

// 404 for unknown API routes
app.use('/api', (_req, res) => {
  res.status(404).json({ ok: false, error: 'API route not found.' });
});

// Serve built frontend static assets (JS/CSS/images) + SSR catch-all
const frontendDist = path.resolve(process.cwd(), '..', 'frontend', 'dist');
app.use(express.static(frontendDist, { index: false }));

app.get('*', renderFrontendSsr);

app.use((err, _req, res, _next) => {
  console.error('[Server Error]', err);
  const status = err.status || (err.name === 'ValidationError' ? 400 : 500);
  const message =
    process.env.NODE_ENV === 'production' && status === 500
      ? 'Internal server error.'
      : err.message || 'Internal server error.';
  res.status(status).json({ ok: false, error: message });
});

attachKnowledgeSyncHooks();
connectDB();
startScheduledKnowledgeSync();
startCrmOutboxWorker();

const server = app.listen(PORT, () => {
  console.log(`[Express] Server listening on http://localhost:${PORT}`);
});

function shutdown(signal) {
  console.log(`[Express] ${signal} received, closing server...`);
  stopCrmOutboxWorker();
  server.close(() => process.exit(0));
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
