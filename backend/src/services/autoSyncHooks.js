import { getDBStatus } from '../config/db.js';
import BlogPost from '../models/BlogPost.js';
import Doctor from '../models/Doctor.js';
import FAQ from '../models/FAQ.js';
import Location from '../models/Location.js';
import MasterData from '../models/MasterData.js';
import Page from '../models/Page.js';
import Specialty from '../models/Specialty.js';
import WebsiteSettings from '../models/WebsiteSettings.js';
import {
  removeSourceRecord,
  syncAllWebsiteContent,
  syncSourceRecord,
} from './knowledgeIngestionService.js';

let hooksAttached = false;
let syncTimer = null;

function registerModelHooks(Model, sourceType, idResolver = (doc) => doc?._id) {
  const triggerSync = (doc) => {
    const id = idResolver(doc);
    if (!id || !getDBStatus().connected) return;
    setImmediate(() => {
      syncSourceRecord(sourceType, String(id)).catch(() => {});
    });
  };

  const triggerRemove = (doc) => {
    const id = idResolver(doc);
    if (!id || !getDBStatus().connected) return;
    setImmediate(() => {
      removeSourceRecord(sourceType, String(id)).catch(() => {});
    });
  };

  Model.schema.post('save', triggerSync);
  Model.schema.post('findOneAndUpdate', triggerSync);
  Model.schema.post('findOneAndDelete', triggerRemove);
}

export function attachKnowledgeSyncHooks() {
  if (hooksAttached) return;
  hooksAttached = true;

  registerModelHooks(Page, 'page');
  registerModelHooks(Doctor, 'doctor');
  registerModelHooks(Specialty, 'specialty');
  registerModelHooks(Location, 'location');
  registerModelHooks(BlogPost, 'blog');
  registerModelHooks(FAQ, 'faq');
  registerModelHooks(MasterData, 'condition');

  // Settings uses 'global' as sourceId; syncAllWebsiteContent updates aiLastSyncedAt via findOneAndUpdate
  // so only sync settings on save() to avoid any recursion.
  WebsiteSettings.schema.post('save', () => {
    if (!getDBStatus().connected) return;
    setImmediate(() => {
      syncSourceRecord('settings', 'global').catch(() => {});
    });
  });
}

export function startScheduledKnowledgeSync() {
  if (syncTimer) return;
  // Initial background check 15s after startup if knowledge base is empty
  const initTimer = setTimeout(async () => {
    if (!getDBStatus().connected) return;
    try {
      const KnowledgeChunk = (await import('../models/KnowledgeChunk.js')).default;
      const count = await KnowledgeChunk.countDocuments();
      if (count === 0) {
        await syncAllWebsiteContent();
      }
    } catch {
      // Non-fatal
    }
  }, 15000);
  initTimer.unref();

  // Scheduled full backup sync every 6 hours
  syncTimer = setInterval(() => {
    if (!getDBStatus().connected) return;
    syncAllWebsiteContent().catch(() => {});
  }, 6 * 60 * 60 * 1000);
  syncTimer.unref();
}
