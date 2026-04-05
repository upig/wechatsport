const WEEK_DAYS_CN = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
const WEEK_DAYS_SHORT = ['日', '一', '二', '三', '四', '五', '六'];

/**
 * Format a Date to YYYY-MM-DD
 */
function formatDate(date) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Get today's date string YYYY-MM-DD
 */
function getToday() {
  return formatDate(new Date());
}

/**
 * Get Monday of the week containing the given date (week: Mon–Sun)
 */
function getWeekMonday(date) {
  const d = new Date(date);
  const day = d.getDay(); // 0=Sun, 1=Mon...
  const diff = day === 0 ? -6 : 1 - day;
  const monday = new Date(d);
  monday.setDate(d.getDate() + diff);
  monday.setHours(0, 0, 0, 0);
  return monday;
}

/**
 * Get the full 7-day array (Mon–Sun) for the week of a given date.
 * weekOffset: 0 = this week, -1 = last week
 */
function getWeekDays(weekOffset = 0) {
  const today = new Date();
  const monday = getWeekMonday(today);
  monday.setDate(monday.getDate() + weekOffset * 7);
  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    days.push({
      date: formatDate(d),
      label: ['一', '二', '三', '四', '五', '六', '日'][i],
      isToday: formatDate(d) === getToday(),
      isFuture: d > new Date() && formatDate(d) !== getToday()
    });
  }
  return days;
}

/**
 * Get week start (Monday) date string for a given weekOffset
 */
function getWeekStart(weekOffset = 0) {
  const today = new Date();
  const monday = getWeekMonday(today);
  monday.setDate(monday.getDate() + weekOffset * 7);
  return formatDate(monday);
}

/**
 * Format display date: "2026年4月5日 周日"
 */
function formatDisplayDate(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  const year = d.getFullYear();
  const month = d.getMonth() + 1;
  const day = d.getDate();
  const weekDay = WEEK_DAYS_CN[d.getDay()];
  return `${year}年${month}月${day}日 ${weekDay}`;
}

/**
 * Format week range display: "4月7日–4月13日"
 */
function formatWeekRange(weekStart) {
  const start = new Date(weekStart + 'T00:00:00');
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  const sm = start.getMonth() + 1;
  const sd = start.getDate();
  const em = end.getMonth() + 1;
  const ed = end.getDate();
  if (sm === em) {
    return `${sm}月${sd}日–${ed}日`;
  }
  return `${sm}月${sd}日–${em}月${ed}日`;
}

module.exports = {
  formatDate,
  getToday,
  getWeekMonday,
  getWeekDays,
  getWeekStart,
  formatDisplayDate,
  formatWeekRange
};
