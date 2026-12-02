export const formatLocalYMD = (d) => {
    const date = d instanceof Date ? d : new Date(d);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

// Parse YYYY-MM-DD as local date (avoid UTC conversion issues)
export const parseLocalYMD = (value) => {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, month - 1, day);
};

export const addDays = (date, days) => {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
};

// Get date range based on selected filter and navigation offset
export const getDashboardDateRangeAtOffset = (
    filterType,
    offset = 0,
    customFromDate = '',
    customToDate = ''
) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const type = (filterType || 'YESTERDAY').toUpperCase();

    switch (type) {
        case 'TODAY':
        case 'YESTERDAY': {
            const base = new Date(today);

            if (type === 'YESTERDAY') {
                base.setDate(base.getDate() - 1);
            }

            base.setDate(base.getDate() + offset);

            const date = formatLocalYMD(base);
            return { fromDate: date, toDate: date };
        }

        case 'THIS_WEEK': {
            const day = today.getDay();
            const diff = day === 0 ? 6 : day - 1;

            const monday = new Date(today);
            monday.setDate(today.getDate() - diff + offset * 7);

            const sunday = addDays(monday, 6);

            // Current week ends today; previous weeks end Sunday
            const endDate = offset === 0 ? today : sunday;

            return {
                fromDate: formatLocalYMD(monday),
                toDate: formatLocalYMD(endDate)
            };
        }

        case 'THIS_MONTH':
        case 'PREV_MONTH': {
            const baseOffset = type === 'PREV_MONTH' ? -1 : 0;
            const monthOffset = baseOffset + offset;

            const first = new Date(
                today.getFullYear(),
                today.getMonth() + monthOffset,
                1
            );

            const last = new Date(
                first.getFullYear(),
                first.getMonth() + 1,
                0
            );

            // Current month ends today, other months end on the last day
            const endDate =
                monthOffset === 0 && type === 'THIS_MONTH'
                    ? today
                    : last;

            return {
                fromDate: formatLocalYMD(first),
                toDate: formatLocalYMD(endDate)
            };
        }

        case 'THIS_YEAR': {
            const year = today.getFullYear() + offset;

            const first = new Date(year, 0, 1);
            const last = new Date(year, 11, 31);

            return {
                fromDate: formatLocalYMD(first),
                toDate: offset === 0 ? formatLocalYMD(today) : formatLocalYMD(last)
            };
        }

        case 'CUSTOM': {
            if (!customFromDate || !customToDate) {
                return { fromDate: '', toDate: '' };
            }

            const from = parseLocalYMD(customFromDate);
            const to = parseLocalYMD(customToDate);

            const duration = Math.round(
                (to - from) / (1000 * 60 * 60 * 24)
            ) + 1;

            const newFrom = addDays(from, offset * duration);
            const newTo = addDays(to, offset * duration);

            return {
                fromDate: formatLocalYMD(newFrom),
                toDate: formatLocalYMD(newTo)
            };
        }

        default:
            return getDashboardDateRange('YESTERDAY');
    }
};
export const getDashboardDateRange = (filterType, customFromDate, customToDate) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (filterType === 'CUSTOM' && customFromDate && customToDate) {
        return { fromDate: customFromDate, toDate: customToDate };
    }

    switch ((filterType || 'YESTERDAY').toUpperCase()) {
        case 'TODAY':
            return { fromDate: formatLocalYMD(today), toDate: formatLocalYMD(today) };
        case 'YESTERDAY': {
            const yesterday = new Date(today);
            yesterday.setDate(today.getDate() - 1);
            const ymd = formatLocalYMD(yesterday);
            return { fromDate: ymd, toDate: ymd };
        }
        case 'THIS_WEEK': {
            const day = today.getDay();
            const diff = day === 0 ? 6 : day - 1;
            const monday = new Date(today);
            monday.setDate(today.getDate() - diff);
            return { fromDate: formatLocalYMD(monday), toDate: formatLocalYMD(today) };
        }
        case 'THIS_MONTH': {
            const first = new Date(today.getFullYear(), today.getMonth(), 1);
            return { fromDate: formatLocalYMD(first), toDate: formatLocalYMD(today) };
        }
        case 'PREV_MONTH': {
            const first = new Date(today.getFullYear(), today.getMonth() - 1, 1);
            const last = new Date(today.getFullYear(), today.getMonth(), 0);
            return { fromDate: formatLocalYMD(first), toDate: formatLocalYMD(last) };
        }
        case 'THIS_YEAR': {
            const first = new Date(today.getFullYear(), 0, 1);
            return { fromDate: formatLocalYMD(first), toDate: formatLocalYMD(today) };
        }
        default: {
            const yesterday = new Date(today);
            yesterday.setDate(today.getDate() - 1);
            const ymd = formatLocalYMD(yesterday);
            return { fromDate: ymd, toDate: ymd };
        }
    }
};

export default getDashboardDateRange;
