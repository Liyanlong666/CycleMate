const cloud = require('wx-server-sdk');
const functionConfig = require('./config/function-config.local');

cloud.init({
    env: functionConfig.cloudEnvId
});

const db = cloud.database();
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const PAGE_SIZE = 100;

function formatChinaDate(date) {
    const chinaDate = new Date(date.getTime() + 8 * 60 * 60 * 1000);
    return chinaDate.toISOString().slice(0, 10);
}

function parseDateString(dateStr) {
    const parts = (dateStr || '').split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) {
        return null;
    }
    return new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
}

function dayDiff(fromDateStr, toDateStr) {
    const fromDate = parseDateString(fromDateStr);
    const toDate = parseDateString(toDateStr);
    if (!fromDate || !toDate) {
        return null;
    }
    return Math.round((toDate - fromDate) / MS_PER_DAY);
}

async function loadAllActiveCycles() {
    let all = [];
    let skip = 0;

    while (true) {
        const res = await db.collection('cycles')
            .where({ status: 1 })
            .skip(skip)
            .limit(PAGE_SIZE)
            .get();

        const batch = res.data || [];
        all = all.concat(batch);

        if (batch.length < PAGE_SIZE) {
            break;
        }
        skip += PAGE_SIZE;
    }

    return all;
}

exports.main = async () => {
    const todayStr = formatChinaDate(new Date());

    try {
        const allCycles = await loadAllActiveCycles();
        const dueList = allCycles.filter(item => {
            const remindBeforeDays = item.remind_before_days == null ? 1 : Number(item.remind_before_days);
            const remainDays = dayDiff(todayStr, item.next_due_date);
            return remainDays !== null && remainDays === remindBeforeDays;
        });

        if (!dueList.length) {
            return { result: 'No tasks to notify today', date: todayStr, total: allCycles.length };
        }

        const sendPromises = dueList.map(async item => {
            try {
                const nodeTypeText = (item.node_type || '化疗').substring(0, 20);
                const remarkText = (item.remark || '请按计划执行').substring(0, 20);

                await cloud.openapi.subscribeMessage.send({
                    touser: item._openid,
                    page: 'pages/index/index',
                    lang: 'zh_CN',
                    data: {
                        thing1: { value: (item.project_name || '未命名').substring(0, 20) },
                        time2: { value: item.next_due_date },
                        thing3: { value: nodeTypeText },
                        thing4: { value: remarkText }
                    },
                    templateId: functionConfig.subscribeTemplateId
                });
                return { _id: item._id, result: 'success' };
            } catch (err) {
                console.error(`Failed to send to ${item._id}:`, err);
                return { _id: item._id, result: 'fail', error: err.message || String(err) };
            }
        });

        const details = await Promise.all(sendPromises);
        return {
            result: 'done',
            date: todayStr,
            notifiedCount: dueList.length,
            details
        };
    } catch (err) {
        console.error(err);
        return {
            result: 'error',
            error: err.message || String(err)
        };
    }
};
