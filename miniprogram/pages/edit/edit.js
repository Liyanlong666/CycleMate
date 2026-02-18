const db = wx.cloud.database();

const app = getApp();
const TEMPLATE_ID = app.globalData.subscribeTemplateId;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function formatDate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function parseDateString(dateStr) {
    const parts = (dateStr || '').split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) {
        return null;
    }
    return new Date(parts[0], parts[1] - 1, parts[2]);
}

Page({
    data: {
        id: null,
        isEdit: false,
        project_name: '',
        nodeTypeOptions: ['化疗', '血常规', '复查'],
        nodeTypeIndex: 0,
        node_type: '化疗',
        start_date: '',
        interval_days: 21,
        remind_before_days: 1,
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
            return;
        }

        const todayStr = formatDate(new Date());
        this.setData({
            start_date: todayStr
        });
        this.calculateNextDueDate(todayStr, this.data.interval_days);
    },

    loadCycle: function (id) {
        db.collection('cycles').doc(id).get().then(res => {
            const record = res.data || {};
            const nodeType = record.node_type || '化疗';
            const nodeTypeIndex = this.data.nodeTypeOptions.findIndex(item => item === nodeType);

            this.setData({
                project_name: record.project_name || '',
                node_type: nodeType,
                nodeTypeIndex: nodeTypeIndex === -1 ? 0 : nodeTypeIndex,
                start_date: record.start_date || '',
                interval_days: Math.max(1, Number(record.interval_days) || 21),
                remind_before_days: Math.max(0, Number(record.remind_before_days == null ? 1 : record.remind_before_days)),
                next_due_date: record.next_due_date || '',
                remark: record.remark || ''
            });
        }).catch(err => {
            console.error('Load failed', err);
            wx.showToast({ title: '加载失败', icon: 'none' });
        });
    },

    bindNodeTypeChange: function (e) {
        const index = Number(e.detail.value) || 0;
        this.setData({
            nodeTypeIndex: index,
            node_type: this.data.nodeTypeOptions[index]
        });
    },

    bindDateChange: function (e) {
        const startDate = e.detail.value;
        this.setData({
            start_date: startDate
        });
        this.calculateNextDueDate(startDate, this.data.interval_days);
    },

    bindIntervalInput: function (e) {
        const interval = Math.max(1, parseInt(e.detail.value, 10) || 1);
        this.setData({
            interval_days: interval
        });
        this.calculateNextDueDate(this.data.start_date, interval);
    },

    bindRemindBeforeInput: function (e) {
        const remindBefore = Math.max(0, parseInt(e.detail.value, 10) || 0);
        this.setData({
            remind_before_days: remindBefore
        });
    },

    increaseInterval: function () {
        const interval = this.data.interval_days + 1;
        this.setData({ interval_days: interval });
        this.calculateNextDueDate(this.data.start_date, interval);
    },

    decreaseInterval: function () {
        const interval = Math.max(1, this.data.interval_days - 1);
        this.setData({ interval_days: interval });
        this.calculateNextDueDate(this.data.start_date, interval);
    },

    calculateNextDueDate: function (startDateStr, interval) {
        const startDate = parseDateString(startDateStr);
        if (!startDate) return;

        const nextDate = new Date(startDate.getTime() + interval * MS_PER_DAY);
        this.setData({
            next_due_date: formatDate(nextDate)
        });
    },

    saveCycle: function (e) {
        const formData = e.detail.value;
        const projectName = (formData.project_name || '').trim();

        if (!projectName || !this.data.start_date || !this.data.next_due_date) {
            wx.showToast({ title: '请补全必填项', icon: 'none' });
            return;
        }

        const payload = {
            project_name: projectName,
            node_type: this.data.node_type,
            start_date: this.data.start_date,
            interval_days: this.data.interval_days,
            remind_before_days: this.data.remind_before_days,
            next_due_date: this.data.next_due_date,
            remark: formData.remark || '',
            status: 1
        };

        if (!this.data.isEdit) {
            payload.create_time = db.serverDate();
        }

        wx.requestSubscribeMessage({
            tmplIds: [TEMPLATE_ID],
            complete: () => {
                if (this.data.isEdit) {
                    db.collection('cycles').doc(this.data.id).update({
                        data: payload
                    }).then(() => {
                        wx.navigateBack();
                    }).catch(err => {
                        console.error('Update failed', err);
                        wx.showToast({ title: '保存失败', icon: 'none' });
                    });
                } else {
                    db.collection('cycles').add({
                        data: payload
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
                if (!res.confirm) return;
                db.collection('cycles').doc(this.data.id).update({
                    data: { status: 0 }
                }).then(() => {
                    wx.navigateBack();
                });
            }
        });
    }
});
