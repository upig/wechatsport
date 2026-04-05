// Cloud function: getStats
// Returns all check-in records for a given week (identified by weekStart date).

const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const checkins = db.collection('checkins');

exports.main = async (event, context) => {
  const { weekStart } = event;

  if (!weekStart) {
    return { success: false, error: '缺少 weekStart 参数' };
  }

  try {
    // Query by weekStart field (stored at check-in time)
    const result = await checkins
      .where({ weekStart })
      .orderBy('createdAt', 'asc')
      .limit(500)
      .get();

    return {
      success: true,
      checkins: result.data.map(r => ({
        _id: r._id,
        _openid: r._openid,
        userName: r.userName,
        avatarUrl: r.avatarUrl,
        date: r.date,
        weekStart: r.weekStart,
        status: r.status,
        photoUrl: r.photoUrl || '',
        createdAt: r.createdAt,
        updatedAt: r.updatedAt
      }))
    };
  } catch (err) {
    console.error('getStats error', err);
    return { success: false, error: err.message };
  }
};
