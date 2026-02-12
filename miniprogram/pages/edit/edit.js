const app = getApp();
const db = wx.cloud.database();

Page({
    data: {
        id: null,
        isEdit: false,
        project_name: '',
        gender: '男',
        phone: '',
        start_date: '',
        interval_days: 21,
        next_due_date: '',
        remark: ''
    },

    onLoad: function (options) {
        if (options.id) {
            this.setData({
                id: options.id,
                isEdit: true
            });
            this.loadCycle(options.id);
        } else {
            // Default to today
            const now = new Date();
            const todayStr = now.toISOString().split('T')[0];
            this.setData({
                start_date: todayStr
            });
            this.calculateNextDueDate(todayStr, 21);
        }
    },

    loadCycle: function (id) {
        db.collection('cycles').doc(id).get().then(res => {
            this.setData({
                project_name: res.data.project_name,
                gender: res.data.gender || '男',
                phone: res.data.phone || '',
                start_date: res.data.start_date,
                interval_days: res.data.interval_days,
                next_due_date: res.data.next_due_date,
                remark: res.data.remark
            });
        });
    },

    bindGenderChange: function (e) {
        this.setData({
            gender: e.detail.value
        });
    },

    bindDateChange: function (e) {
        this.setData({
            start_date: e.detail.value
        });
        this.calculateNextDueDate(e.detail.value, this.data.interval_days);
    },

    bindIntervalInput: function (e) {
        const val = parseInt(e.detail.value) || 0;
        this.setData({
            interval_days: val
        });
        this.calculateNextDueDate(this.data.start_date, val);
    },

    increaseInterval: function () {
        const newVal = this.data.interval_days + 1;
        this.setData({
            interval_days: newVal
        });
        this.calculateNextDueDate(this.data.start_date, newVal);
    },

    decreaseInterval: function () {
        const newVal = Math.max(1, this.data.interval_days - 1);
        this.setData({
            interval_days: newVal
        });
        this.calculateNextDueDate(this.data.start_date, newVal);
    },

    calculateNextDueDate: function (startDateStr, interval) {
        if (!startDateStr) return;
        const startDate = new Date(startDateStr);
        const nextDate = new Date(startDate.getTime() + interval * 24 * 60 * 60 * 1000);
        const nextDateStr = nextDate.toISOString().split('T')[0];
        this.setData({
            next_due_date: nextDateStr
        });
    },

    saveCycle: function (e) {
        const formData = e.detail.value;
        const data = {
            project_name: formData.project_name,
            gender: this.data.gender,
            phone: formData.phone,
            start_date: this.data.start_date,
            interval_days: this.data.interval_days,
            next_due_date: this.data.next_due_date,
            remark: formData.remark,
            status: 1
        };

        // Add create_time only for new records to avoid overwriting it
        if (!this.data.isEdit) {
            data.create_time = db.serverDate();
        }

        // Request Subscription
        // IMPORTANT: Replace with your actual Template ID
        const tmplId = '30p1QaO9dhlH-U52ZiOPDwG47ZVpzi-cysc9aR9O91o';

        wx.requestSubscribeMessage({
            tmplIds: [tmplId],
            complete: (res) => {
                console.log('Subscribe result:', res);
                // Proceed to save regardless of subscription result (user might decline)
                if (this.data.isEdit) {
                    db.collection('cycles').doc(this.data.id).update({
                        data: data
                    }).then(() => {
                        wx.navigateBack();
                    }).catch(err => {
                        console.error('Update failed', err);
                        wx.showToast({ title: '保存失败', icon: 'none' });
                    });
                } else {
                    db.collection('cycles').add({
                        data: data
                    }).then(() => {
                        wx.navigateBack();
                    }).catch(err => {
                        console.error('Add failed', err);
                        wx.showToast({ title: '保存失败', icon: 'none' });
                    });
                }
            }
        });
    },

    deleteCycle: function () {
        wx.showModal({
            title: '提示',
            content: '确定要删除吗？',
            success: (res) => {
                if (res.confirm) {
                    db.collection('cycles').doc(this.data.id).update({
                        data: { status: 0 }
                    }).then(() => {
                        wx.navigateBack();
                    });
                }
            }
        });
    }
});
