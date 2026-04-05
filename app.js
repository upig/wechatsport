App({
  onLaunch() {
    // Initialize WeChat Cloud Development
    // Replace 'your-env-id' with your actual cloud environment ID
    wx.cloud.init({
      env: 'your-env-id',
      traceUser: true
    });
  },

  globalData: {
    userInfo: null
  }
});
