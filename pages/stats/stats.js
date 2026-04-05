const { getWeekDays, getWeekStart, formatWeekRange, getToday } = require('../../utils/util');

Page({
  data: {
    activeTab: 0,       // 0 = 本周, 1 = 上周
    tabs: ['本周', '上周'],
    weekRange: '',
    weekDays: [],       // [{date, label, isToday, isFuture}]
    members: [],        // [{userName, avatarUrl, days: [{status}], completedCount, totalDays}]
    summary: {
      totalMembers: 0,
      completedToday: 0,
      avgRate: 0
    },
    loading: true,
    today: ''
  },

  onLoad() {
    this.setData({ today: getToday() });
    this.loadStats(0);
  },

  onShow() {
    this.loadStats(this.data.activeTab === 0 ? 0 : -1);
  },

  // ── Tab switch ──────────────────────────────────────────────────────────────

  onTabChange(e) {
    const idx = parseInt(e.currentTarget.dataset.idx);
    if (idx === this.data.activeTab) return;
    this.setData({ activeTab: idx });
    this.loadStats(idx === 0 ? 0 : -1);
  },

  // ── Data loading ────────────────────────────────────────────────────────────

  loadStats(weekOffset) {
    this.setData({ loading: true });
    const weekDays = getWeekDays(weekOffset);
    const weekStart = getWeekStart(weekOffset);
    const weekRange = formatWeekRange(weekStart);

    this.setData({ weekDays, weekRange });

    wx.cloud.callFunction({
      name: 'getStats',
      data: { weekStart }
    }).then(res => {
      const { checkins } = res.result;
      this.processStats(checkins, weekDays);
    }).catch(err => {
      console.error('加载统计数据失败', err);
      this.setData({ loading: false });
      wx.showToast({ title: '加载失败', icon: 'none' });
    });
  },

  processStats(checkins, weekDays) {
    // Build a map: openid -> member data
    const memberMap = {};
    checkins.forEach(record => {
      const key = record._openid;
      if (!memberMap[key]) {
        memberMap[key] = {
          _openid: key,
          userName: record.userName,
          avatarUrl: record.avatarUrl,
          dayMap: {}
        };
      }
      // Keep only the latest record per day per user
      const existing = memberMap[key].dayMap[record.date];
      if (!existing || record.createdAt > existing.createdAt) {
        memberMap[key].dayMap[record.date] = record;
      }
    });

    // Build members array with per-day status
    const today = this.data.today;
    const members = Object.values(memberMap).map(member => {
      let completedCount = 0;
      let totalDays = 0;
      const days = weekDays.map(dayInfo => {
        const record = member.dayMap[dayInfo.date];
        if (!dayInfo.isFuture) totalDays++;
        if (record && record.status === 'completed') completedCount++;
        return {
          date: dayInfo.date,
          label: dayInfo.label,
          status: record ? record.status : (dayInfo.isFuture ? 'future' : 'none'),
          photoUrl: record ? record.photoUrl : '',
          isToday: dayInfo.isToday
        };
      });
      const rate = totalDays > 0 ? Math.round((completedCount / totalDays) * 100) : 0;
      return {
        _openid: member._openid,
        userName: member.userName,
        avatarUrl: member.avatarUrl,
        days,
        completedCount,
        totalDays,
        rate
      };
    });

    // Sort by completion count descending
    members.sort((a, b) => b.completedCount - a.completedCount);

    // Summary for today (only in this week tab)
    const todayCheckins = checkins.filter(c => c.date === today && c.status === 'completed');
    const uniqueTodayDone = new Set(todayCheckins.map(c => c._openid)).size;
    const totalMembers = members.length;
    const avgRate = totalMembers > 0
      ? Math.round(members.reduce((s, m) => s + m.rate, 0) / totalMembers)
      : 0;

    this.setData({
      members,
      summary: { totalMembers, completedToday: uniqueTodayDone, avgRate },
      loading: false
    });
  },

  // ── Photo preview ────────────────────────────────────────────────────────────

  onPreviewPhoto(e) {
    const url = e.currentTarget.dataset.url;
    if (!url) return;
    wx.previewImage({ urls: [url], current: url });
  },

  // ── Pull-to-refresh ──────────────────────────────────────────────────────────

  onPullDownRefresh() {
    this.loadStats(this.data.activeTab === 0 ? 0 : -1);
    wx.stopPullDownRefresh();
  }
});
