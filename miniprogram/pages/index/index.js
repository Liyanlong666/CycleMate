const db = wx.cloud.database();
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

function normalizeDate(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function diffDays(fromDate, toDate) {
    return Math.round((normalizeDate(toDate) - normalizeDate(fromDate)) / MS_PER_DAY);
}

Page({
    data: {
        cycles: [],
        totalCount: 0
    },

    onShow: function () {
        this.fetchCycles();
    },

    fetchCycles: function () {
        db.collection('cycles')
            .where({ status: 1 })
            .orderBy('next_due_date', 'asc')
            .get()
            .then(res => {
                const today = new Date();
                const cycles = (res.data || []).map(item => {
                    const dueDate = parseDateString(item.next_due_date);
                    const daysRemaining = dueDate ? diffDays(today, dueDate) : 0;

                    return {
                        ...item,
                        node_type: item.node_type || '化疗',
                        remind_before_days: item.remind_before_days == null ? 1 : Number(item.remind_before_days),
                        daysRemaining,
                        isOverdue: daysRemaining < 0
                    };
                });

                this.setData({
                    cycles,
                    totalCount: cycles.length
                });
            })
            .catch(err => {
                console.error(err);
                wx.showToast({
                    title: '加载失败',
                    icon: 'none'
                });
            });
    },

    markDone: function (e) {
        const id = e.currentTarget.dataset.id;
        const intervalDays = Math.max(1, Number(e.currentTarget.dataset.interval) || 1);
        const currentDueDate = parseDateString(e.currentTarget.dataset.nextDate);

        if (!id || !currentDueDate) {
            wx.showToast({ title: '数据异常，无法推进', icon: 'none' });
            return;
        }

        const nextDueDate = new Date(currentDueDate.getTime() + intervalDays * MS_PER_DAY);

        db.collection('cycles').doc(id).update({
            data: {
                start_date: formatDate(currentDueDate),
                next_due_date: formatDate(nextDueDate)
            }
        }).then(() => {
            wx.showToast({ title: '已推进到下一次', icon: 'success' });
            this.fetchCycles();
        }).catch(err => {
            console.error('Mark done failed', err);
            wx.showToast({ title: '操作失败', icon: 'none' });
        });
    },

    goToAdd: function () {
        wx.navigateTo({
            url: '/pages/edit/edit'
        });
    },

    goToEdit: function (e) {
        const id = e.currentTarget.dataset.id;
        wx.navigateTo({
            url: '/pages/edit/edit?id=' + id
        });
    }
});
