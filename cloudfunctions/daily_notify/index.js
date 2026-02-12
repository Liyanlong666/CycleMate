const cloud = require('wx-server-sdk');

cloud.init({
    env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

exports.main = async (event, context) => {
    const now = new Date();
    // Calculate tomorrow's date
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const year = tomorrow.getFullYear();
    const month = (tomorrow.getMonth() + 1).toString().padStart(2, '0');
    const day = tomorrow.getDate().toString().padStart(2, '0');
    const targetDateStr = `${year}-${month}-${day}`;

    try {
        // Determine which items are due tomorrow
        const { data } = await db.collection('cycles')
            .where({
                next_due_date: targetDateStr,
                status: 1
            })
            .get();

        if (!data.length) {
            return { result: 'No tasks due tomorrow' };
        }

        const sendPromises = data.map(async item => {
            try {
                await cloud.openapi.subscribeMessage.send({
                    touser: item._openid,
                    page: 'pages/index/index',
                    lang: 'zh_CN',
                    data: {
                        thing1: { value: item.project_name.substring(0, 20) }, // Limit length
                        time2: { value: item.next_due_date },
                        thing3: { value: (item.remark || '该进行下一阶段任务了').substring(0, 20) }
                    },
                    // IMPORTANT: Replace with your actual Template ID from WeChat MP Admin
                    templateId: '30p1QaO9dhlH-U52ZiOPDwG47ZVpzi-cysc9aR9O91o'
                });
                return { _id: item._id, result: 'success' };
            } catch (err) {
                console.error(`Failed to send to ${item._id}:`, err);
                return { _id: item._id, result: 'fail', error: err };
            }
        });

        return await Promise.all(sendPromises);
    } catch (err) {
        console.error(err);
        return err;
    }
};
