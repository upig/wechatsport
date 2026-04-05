// Cloud function: getCheckins
// Returns all check-in records for a specific date, plus the current user's record.

const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const checkins = db.collection('checkins');
const _ = db.command;

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext();
  const { date } = event;

  if (!date) {
    return { success: false, error: '缺少日期参数' };
  }

  try {
    // Fetch all check-ins for the given date
    // Limit 100 — sufficient for a fitness group
    const result = await checkins
      .where({ date })
      .orderBy('updatedAt', 'desc')
      .limit(100)
      .get();

    const all = result.data;

    // Deduplicate: keep latest record per user
    const userMap = {};
    all.forEach(record => {
      const key = record._openid;
      if (!userMap[key]) {
        userMap[key] = record;
      }
    });

    const groupCheckins = Object.values(userMap).map(r => ({
      _id: r._id,
      _openid: r._openid,
      userName: r.userName,
      avatarUrl: r.avatarUrl,
      status: r.status,
      photoUrl: r.photoUrl || '',
      timeDisplay: formatTime(r.updatedAt || r.createdAt)
    }));

    // Current user's record
    const myRecord = userMap[OPENID] || null;
    const myCheckin = myRecord ? {
      _id: myRecord._id,
      status: myRecord.status,
      photoUrl: myRecord.photoUrl || '',
      timeDisplay: formatTime(myRecord.updatedAt || myRecord.createdAt)
    } : null;

    return {
      success: true,
      myCheckin,
      groupCheckins
    };
  } catch (err) {
    console.error('getCheckins error', err);
    return { success: false, error: err.message };
  }
};

function formatTime(date) {
  if (!date) return '';
  const d = new Date(date);
  const h = String(d.getHours()).padStart(2, '0');
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}
