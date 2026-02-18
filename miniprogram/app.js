const appConfig = require('./config/app-config.local');

App({
  onLaunch: function () {
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力');
    } else {
      wx.cloud.init({
        env: appConfig.cloudEnvId,
        traceUser: true,
      });
    }

    this.globalData = {
      subscribeTemplateId: appConfig.subscribeTemplateId,
    };
  }
});
