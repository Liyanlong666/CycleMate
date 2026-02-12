const app = getApp();
const db = wx.cloud.database();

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
            .where({
                status: 1
            })
            .orderBy('next_due_date', 'asc')
            .get()
            .then(res => {
                const now = new Date();
                const todayStr = now.toISOString().split('T')[0];

                const cycles = res.data.map(item => {
                    const dueDate = new Date(item.next_due_date);
                    const diffTime = dueDate - now;
                    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

                    return {
                        ...item,
                        daysRemaining: diffDays,
                        isOverdue: diffDays < 0
                    };
                });

                this.setData({
                    cycles: cycles,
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

    goToAdd: function () {
        wx.navigateTo({
            url: '/pages/edit/edit',
        });
    },

    goToEdit: function (e) {
        const id = e.currentTarget.dataset.id;
        wx.navigateTo({
            url: '/pages/edit/edit?id=' + id,
        });
    }
});
