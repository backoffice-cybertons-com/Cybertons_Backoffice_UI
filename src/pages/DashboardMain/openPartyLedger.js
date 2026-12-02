export const openPartyLedger = ({ partyId, partyName, fromDate, toDate }) => {
    if (!partyId) return;

    const params = new URLSearchParams({
        accountId: String(partyId),
        accountName: partyName || '',
    });

    if (fromDate) params.set('fromDate', fromDate);
    if (toDate) params.set('toDate', toDate);

    const base = process.env.PUBLIC_URL || '';
    window.open(
        `${base}/reports/ledger?${params.toString().replace(/\+/g, '%20')}`,
        '_blank',
        'noopener,noreferrer'
    );
};
