import { Router } from 'express';
import Appointment from '../models/Appointment.js';
import AuditLog from '../models/AuditLog.js';
import BlogPost from '../models/BlogPost.js';
import ContactInquiry from '../models/ContactInquiry.js';
import Doctor from '../models/Doctor.js';
import Location from '../models/Location.js';
import Media from '../models/Media.js';
import Page from '../models/Page.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function buildMonthBuckets(monthsCount) {
  const now = new Date();
  const buckets = [];
  for (let i = monthsCount - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const year = d.getFullYear();
    const month = d.getMonth() + 1;
    const key = `${year}-${String(month).padStart(2, '0')}`;
    buckets.push({
      key,
      year,
      month,
      shortLabel: MONTH_NAMES[d.getMonth()],
      label: `${MONTH_NAMES[d.getMonth()]} ${year}`,
      appointments: 0,
      confirmed: 0,
      pending: 0,
      completed: 0,
      inquiries: 0,
      blogs: 0,
    });
  }
  return buckets;
}

router.get('/', async (req, res, next) => {
  try {
    const months = Math.min(12, Math.max(3, Number(req.query.months) || 6));
    const now = new Date();
    const startDate = new Date(now.getFullYear(), now.getMonth() - (months - 1), 1);

    const [
      totalPages,
      publishedPages,
      draftPages,
      totalDoctors,
      totalAppointments,
      pendingAppointments,
      totalInquiries,
      totalBlogs,
      totalLocations,
      totalMedia,
      recentActivities,
      recentAppointments,
      apptMonthlyAgg,
      inqMonthlyAgg,
      blogMonthlyAgg,
      statusAgg,
      locationAgg,
      conditionAgg,
    ] = await Promise.all([
      Page.countDocuments(),
      Page.countDocuments({ status: 'published' }),
      Page.countDocuments({ status: 'draft' }),
      Doctor.countDocuments({ isActive: true }),
      Appointment.countDocuments(),
      Appointment.countDocuments({ status: 'pending' }),
      ContactInquiry.countDocuments(),
      BlogPost.countDocuments(),
      Location.countDocuments({ isActive: true }),
      Media.countDocuments(),
      AuditLog.find().sort({ createdAt: -1 }).limit(8).lean(),
      Appointment.find().sort({ createdAt: -1 }).limit(6).lean(),
      Appointment.aggregate([
        { $match: { createdAt: { $gte: startDate } } },
        {
          $group: {
            _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
            total: { $sum: 1 },
            confirmed: { $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, 1, 0] } },
            pending: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
            completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
          },
        },
      ]),
      ContactInquiry.aggregate([
        { $match: { createdAt: { $gte: startDate } } },
        {
          $group: {
            _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
            total: { $sum: 1 },
          },
        },
      ]),
      BlogPost.aggregate([
        { $match: { createdAt: { $gte: startDate } } },
        {
          $group: {
            _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
            total: { $sum: 1 },
          },
        },
      ]),
      Appointment.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Appointment.aggregate([
        { $match: { locationName: { $nin: ['', null] } } },
        { $group: { _id: '$locationName', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 5 },
      ]),
      Appointment.aggregate([
        { $unwind: '$conditions' },
        { $match: { conditions: { $nin: ['', null] } } },
        { $group: { _id: '$conditions', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 5 },
      ]),
    ]);

    const buckets = buildMonthBuckets(months);
    const bucketMap = Object.fromEntries(buckets.map((b) => [b.key, b]));

    apptMonthlyAgg.forEach((row) => {
      const k = `${row._id.year}-${String(row._id.month).padStart(2, '0')}`;
      if (bucketMap[k]) {
        bucketMap[k].appointments = row.total;
        bucketMap[k].confirmed = row.confirmed;
        bucketMap[k].pending = row.pending;
        bucketMap[k].completed = row.completed;
      }
    });

    inqMonthlyAgg.forEach((row) => {
      const k = `${row._id.year}-${String(row._id.month).padStart(2, '0')}`;
      if (bucketMap[k]) bucketMap[k].inquiries = row.total;
    });

    blogMonthlyAgg.forEach((row) => {
      const k = `${row._id.year}-${String(row._id.month).padStart(2, '0')}`;
      if (bucketMap[k]) bucketMap[k].blogs = row.total;
    });

    const statusBreakdown = {
      pending: 0,
      confirmed: 0,
      completed: 0,
      cancelled: 0,
      'no-show': 0,
    };
    statusAgg.forEach((s) => {
      if (s._id && Object.prototype.hasOwnProperty.call(statusBreakdown, s._id)) {
        statusBreakdown[s._id] = s.count;
      }
    });

    return res.json({
      ok: true,
      months,
      stats: {
        totalPages,
        publishedPages,
        draftPages,
        totalDoctors,
        totalAppointments,
        pendingAppointments,
        totalInquiries,
        totalBlogs,
        totalLocations,
        totalMedia,
      },
      monthlyReport: buckets,
      statusBreakdown,
      topLocations: locationAgg.map((l) => ({ name: l._id, count: l.count })),
      topConditions: conditionAgg.map((c) => ({ name: c._id, count: c.count })),
      recentActivities,
      recentAppointments,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
