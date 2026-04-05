// Cloud function: checkin
// Submits or updates today's check-in record for the current user.

const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const checkins = db.collection('checkins');

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext();
  const { status, photoUrl, userName, avatarUrl, date, weekStart } = event;

  if (!OPENID) {
    return { success: false, error: '未登录' };
  }

  if (!['completed', 'not_completed'].includes(status)) {
    return { success: false, error: '无效的打卡状态' };
  }

  try {
    // Check for an existing record today
    const existing = await checkins
      .where({ _openid: OPENID, date })
      .get();

    const now = db.serverDate();

    if (existing.data.length > 0) {
      // Update existing record
      const docId = existing.data[0]._id;
      const updateData = { status, updatedAt: now };
      if (photoUrl !== undefined) updateData.photoUrl = photoUrl;

      await checkins.doc(docId).update({ data: updateData });
      return { success: true, action: 'updated' };
    } else {
      // Create new record
      await checkins.add({
        data: {
          _openid: OPENID,
          userName,
          avatarUrl,
          date,
          weekStart,
          status,
          photoUrl: photoUrl || '',
          createdAt: now,
          updatedAt: now
        }
      });
      return { success: true, action: 'created' };
    }
  } catch (err) {
    console.error('checkin error', err);
    return { success: false, error: err.message };
  }
};
