const { getToday, formatDisplayDate, getWeekStart } = require('../../utils/util');

const db = wx.cloud.database();
const checkins = db.collection('checkins');

Page({
  data: {
    userInfo: null,
    hasUserInfo: false,
    today: '',
    todayDisplay: '',
    myCheckin: null,      // current user's check-in for today
    groupCheckins: [],    // all members' check-ins for today
    loading: true,
    uploading: false,
    tempPhotoPath: ''
  },

  onLoad() {
    const today = getToday();
    this.setData({
      today,
      todayDisplay: formatDisplayDate(today)
    });
    this.initUser();
  },

  onShow() {
    if (this.data.hasUserInfo) {
      this.loadTodayCheckins();
    }
  },

  // ── User auth ─────────────────────────────────────────────────────────────

  initUser() {
    const app = getApp();
    if (app.globalData.userInfo) {
      this.setData({
        userInfo: app.globalData.userInfo,
        hasUserInfo: true
      });
      this.loadTodayCheckins();
    }
  },

  onGetUserInfo() {
    wx.getUserProfile({
      desc: '用于显示您的打卡信息',
      success: (res) => {
        const app = getApp();
        app.globalData.userInfo = res.userInfo;
        this.setData({
          userInfo: res.userInfo,
          hasUserInfo: true
        });
        this.loadTodayCheckins();
      },
      fail: () => {
        wx.showToast({ title: '需要授权才能使用', icon: 'none' });
      }
    });
  },

  // ── Data loading ───────────────────────────────────────────────────────────

  loadTodayCheckins() {
    this.setData({ loading: true });
    const today = this.data.today;

    wx.cloud.callFunction({
      name: 'getCheckins',
      data: { date: today }
    }).then(res => {
      const { myCheckin, groupCheckins } = res.result;
      this.setData({
        myCheckin: myCheckin || null,
        groupCheckins: groupCheckins || [],
        loading: false
      });
    }).catch(err => {
      console.error('加载打卡记录失败', err);
      this.setData({ loading: false });
      wx.showToast({ title: '加载失败，请重试', icon: 'none' });
    });
  },

  // ── Check-in actions ──────────────────────────────────────────────────────

  // User taps "已完成" — prompt to pick a photo
  onTapCompleted() {
    wx.showActionSheet({
      itemList: ['从相册选择', '拍照'],
      success: (res) => {
        const sourceType = res.tapIndex === 0 ? 'album' : 'camera';
        wx.chooseMedia({
          count: 1,
          mediaType: ['image'],
          sourceType: [sourceType],
          sizeType: ['compressed'],
          success: (mediaRes) => {
            const tempPath = mediaRes.tempFiles[0].tempFilePath;
            this.setData({ tempPhotoPath: tempPath });
            this.submitCheckin('completed', tempPath);
          },
          fail: () => {
            // User cancelled photo — ask if they want to check in without photo
            wx.showModal({
              title: '提示',
              content: '是否不上传照片直接打卡？',
              confirmText: '直接打卡',
              cancelText: '取消',
              success: (modalRes) => {
                if (modalRes.confirm) {
                  this.submitCheckin('completed', '');
                }
              }
            });
          }
        });
      }
    });
  },

  // User taps "未完成"
  onTapNotCompleted() {
    wx.showModal({
      title: '确认',
      content: '确认标记为"未完成"吗？',
      confirmText: '确认',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          this.submitCheckin('not_completed', '');
        }
      }
    });
  },

  // Re-check-in (update existing record)
  onTapReCheckin() {
    wx.showActionSheet({
      itemList: ['已完成', '未完成'],
      success: (res) => {
        if (res.tapIndex === 0) {
          this.onTapCompleted();
        } else {
          this.onTapNotCompleted();
        }
      }
    });
  },

  // ── Submit ─────────────────────────────────────────────────────────────────

  submitCheckin(status, tempPhotoPath) {
    this.setData({ uploading: true });
    wx.showLoading({ title: '正在提交...' });

    const upload = tempPhotoPath
      ? this.uploadPhoto(tempPhotoPath)
      : Promise.resolve('');

    upload.then(photoUrl => {
      const { userInfo, today } = this.data;
      return wx.cloud.callFunction({
        name: 'checkin',
        data: {
          status,
          photoUrl,
          userName: userInfo.nickName,
          avatarUrl: userInfo.avatarUrl,
          date: today,
          weekStart: getWeekStart(0)
        }
      });
    }).then(() => {
      wx.hideLoading();
      this.setData({ uploading: false });
      wx.showToast({
        title: status === 'completed' ? '打卡成功！' : '已记录',
        icon: status === 'completed' ? 'success' : 'none'
      });
      this.loadTodayCheckins();
    }).catch(err => {
      console.error('提交失败', err);
      wx.hideLoading();
      this.setData({ uploading: false });
      wx.showToast({ title: '提交失败，请重试', icon: 'none' });
    });
  },

  uploadPhoto(tempPath) {
    const ext = tempPath.split('.').pop();
    const cloudPath = `checkin-photos/${this.data.today}/${Date.now()}.${ext}`;
    return wx.cloud.uploadFile({
      cloudPath,
      filePath: tempPath
    }).then(res => res.fileID);
  },

  // ── Photo preview ──────────────────────────────────────────────────────────

  onPreviewPhoto(e) {
    const url = e.currentTarget.dataset.url;
    if (!url) return;
    wx.previewImage({ urls: [url], current: url });
  },

  // ── Pull-to-refresh ────────────────────────────────────────────────────────

  onPullDownRefresh() {
    this.loadTodayCheckins();
    wx.stopPullDownRefresh();
  }
});
