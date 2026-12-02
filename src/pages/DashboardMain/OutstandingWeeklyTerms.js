import React, { useEffect, useMemo, useState } from 'react';
import { getWeeklyTermsDetails } from '../../helpers/fakebackend_helper';
import { exportToExcelFrontend } from '../../utils/export/excelExport';
import { openPartyLedger } from './openPartyLedger';
import {
    Badge,
    Button,
    Card,
    CardBody,
    CardHeader,
    Col,
    Input,
    Modal,
    ModalBody,
    ModalHeader,
    Pagination,
    PaginationItem,
    PaginationLink,
    Spinner,
    Table
} from 'reactstrap';

const RANGE_ORDER = [
    '0-3',
    '3-5',
    '5-7',
    '7-10',
    '10+',
    'No Sales',
    'Credit Balance'
];

const RANGE_TONE = {
    '0-3': 'fresh',
    '3-5': 'steady',
    '5-7': 'watch',
    '7-10': 'late',
    '10+': 'overdue',
    'No Sales': 'none',
    'Credit Balance': 'credit'
};

const formatAmount = (value) =>
    new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 2
    }).format(Number(value) || 0);

const formatWeekly = (value) => {
    if (value === null || value === undefined || value === '') return '—';
    const numeric = Number(value);
    if (Number.isFinite(numeric) && String(value).trim() !== '') {
        return numeric.toLocaleString('en-IN', { maximumFractionDigits: 2 });
    }
    return String(value);
};

const formatAsOfDate = (value) => {
    if (!value) return '';
    const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
    const date = match
        ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
        : new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    });
};

const OutstandingWeeklyTerms = ({
    outstandingWeeklyTermsData = [],
    asOfDate,
    fromDate,
    companyId,
    loading = false
}) => {
    const [selectedRange, setSelectedRange] = useState(null);
    const [detailRows, setDetailRows] = useState([]);
    const [detailLoading, setDetailLoading] = useState(false);
    const [detailError, setDetailError] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    const asOfLabel = formatAsOfDate(asOfDate);
    const source = Array.isArray(outstandingWeeklyTermsData) ? outstandingWeeklyTermsData : [];

    const data = RANGE_ORDER.map((range) =>
        source.find((item) => item.terms_range === range)
    ).filter(Boolean);

    const primaryRanges = data.filter(
        (item) => !['No Sales', 'Credit Balance'].includes(item.terms_range)
    );

    const additionalRanges = data.filter(
        (item) => ['No Sales', 'Credit Balance'].includes(item.terms_range)
    );

    const totalCustomers = data.reduce(
        (sum, item) => sum + Number(item.customer_count || 0),
        0
    );

    const totalOutstanding = data.reduce(
        (sum, item) => sum + Number(item.outstanding_amount || 0),
        0
    );

    const distributionBase = data.reduce(
        (sum, item) => sum + Math.abs(Number(item.outstanding_amount) || 0),
        0
    );

    const maxAmount = Math.max(
        ...data.map((item) => Math.abs(Number(item.outstanding_amount) || 0)),
        1
    );

    useEffect(() => {
        if (!selectedRange || !companyId || !asOfDate) return undefined;

        let cancelled = false;
        const loadDetails = async () => {
            setDetailLoading(true);
            setDetailError('');
            try {
                const response = await getWeeklyTermsDetails({
                    companyId: parseInt(companyId, 10),
                    asOfDate,
                    partyType: 'Customer',
                    termsRange: selectedRange
                });
                const rows = Array.isArray(response) ? response : (response?.data ?? []);
                if (!cancelled) setDetailRows(Array.isArray(rows) ? rows : []);
            } catch (error) {
                if (!cancelled) {
                    setDetailRows([]);
                    setDetailError(typeof error === 'string' ? error : 'Unable to load weekly terms details.');
                }
            } finally {
                if (!cancelled) setDetailLoading(false);
            }
        };

        loadDetails();
        return () => {
            cancelled = true;
        };
    }, [selectedRange, companyId, asOfDate]);

    const normalizedRows = useMemo(() => (
        detailRows.map((row) => ({
            partyId: row.party_id ?? row.partyId,
            displayName: row.display_name ?? row.displayName ?? '',
            contact: row.contact ?? row.Contact ?? '—',
            outstanding: Number(row.outstanding ?? row.Outstanding ?? 0),
            weekly: row.weekly ?? row.Weekly,
            terms: row.terms ?? row.Terms ?? '—'
        }))
    ), [detailRows]);

    const filteredRows = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        if (!query) return normalizedRows;
        return normalizedRows.filter((row) =>
            row.displayName.toLowerCase().includes(query) ||
            String(row.contact || '').toLowerCase().includes(query)
        );
    }, [normalizedRows, searchQuery]);

    const totalPages = Math.max(1, Math.ceil(filteredRows.length / itemsPerPage));
    const page = Math.min(currentPage, totalPages);
    const paginatedRows = filteredRows.slice((page - 1) * itemsPerPage, page * itemsPerPage);
    const filteredOutstanding = filteredRows.reduce((sum, row) => sum + row.outstanding, 0);

    const handleExport = () => {
        if (!filteredRows.length) return;

        const exportRows = filteredRows.map((row) => {
            const weeklyNumber = Number(row.weekly);
            const weeklyIsNumber = row.weekly !== null && row.weekly !== undefined && row.weekly !== '' && Number.isFinite(weeklyNumber);
            return {
                displayName: row.displayName || '',
                contact: row.contact && row.contact !== '—' ? row.contact : '',
                outstanding: row.outstanding,
                weekly: weeklyIsNumber ? weeklyNumber : (row.weekly || ''),
                terms: row.terms && row.terms !== '—' ? row.terms : ''
            };
        });

        const rangeLabel = String(selectedRange || 'range').replace(/[^\w+-]+/g, '_');

        exportToExcelFrontend({
            data: exportRows,
            columns: [
                { label: 'Party', accessor: 'displayName' },
                { label: 'Contact', accessor: 'contact' },
                { label: 'Outstanding', accessor: 'outstanding', numFmt: '#,##0.00' },
                { label: 'Weekly', accessor: 'weekly', numFmt: '#,##0.00' },
                { label: 'Terms', accessor: 'terms' }
            ],
            fileName: `Outstanding_Weekly_Terms_${rangeLabel}`,
            sheetName: 'Weekly Terms',
            headerRows: [[`Outstanding by Weekly Terms — ${selectedRange}${asOfLabel ? ` — ${asOfLabel}` : ''}`]],
            footerRows: [[
                'Total',
                '',
                exportRows.reduce((sum, row) => sum + row.outstanding, 0),
                '',
                ''
            ]]
        });
    };

    const closeModal = () => {
        setSelectedRange(null);
        setDetailRows([]);
        setDetailError('');
        setSearchQuery('');
        setCurrentPage(1);
    };

    const openRange = (termsRange) => {
        setSearchQuery('');
        setCurrentPage(1);
        setDetailRows([]);
        setDetailError('');
        setSelectedRange(termsRange);
    };

    const renderRange = (item) => {
        const amount = Number(item.outstanding_amount) || 0;
        const count = Number(item.customer_count) || 0;
        const tone = RANGE_TONE[item.terms_range] || 'steady';
        const share = distributionBase > 0 ? (Math.abs(amount) / distributionBase) * 100 : 0;
        const width = Math.min((Math.abs(amount) / maxAmount) * 100, 100);

        return (
            <button
                type="button"
                className={`owt-compact-row owt-tone-${tone}`}
                key={item.terms_range}
                title={`View ${item.terms_range} customers`}
                onClick={() => openRange(item.terms_range)}
            >
                <div className="owt-compact-label">
                    <span className="owt-range-chip">{item.terms_range}</span>
                </div>

                <div className="owt-compact-bar">
                    <div className="owt-bar-track">
                        <div className="owt-bar-fill" style={{ width: `${width}%` }} />
                    </div>
                    <span className="owt-percentage">{share.toFixed(1)}%</span>
                </div>

                <div className="owt-compact-count">
                    <span>{count.toLocaleString('en-IN')}</span>
                </div>

                <div className={`owt-compact-amount ${amount < 0 ? 'is-negative' : ''}`}>
                    {formatAmount(amount)}
                </div>
            </button>
        );
    };

    const selectedTone = RANGE_TONE[selectedRange] || 'steady';

    return (
        <>
        <Col xl={4}>
            <Card className="card-height-100 owt-card overflow-hidden">
                <CardHeader className="owt-header d-flex align-items-center justify-content-between gap-2 border-bottom-dashed py-2">
                    <div className="min-w-0">
                        <h4 className="card-title mb-0 fs-14 d-flex align-items-center gap-2">
                            <span className="top-clients-title-icon">
                                <i className="ri-bar-chart-grouped-line"></i>
                            </span>
                            Outstanding by Weekly Terms
                        </h4>
                    </div>
                    <div className="d-flex align-items-center gap-2 flex-shrink-0">
                        {asOfLabel && (
                            <Badge color="primary" className="fs-11">
                                As of date: {asOfLabel}
                            </Badge>
                        )}
                    </div>
                </CardHeader>

                <CardBody className="owt-body d-flex flex-column">
                    {loading ? (
                        <div className="owt-loading">
                            {[1, 2, 3, 4, 5].map((item) => (
                                <div className="owt-skeleton" key={item}>
                                    <div className="owt-skeleton-line" />
                                    <div className="owt-skeleton-bar" />
                                </div>
                            ))}
                        </div>
                    ) : data.length === 0 ? (
                        <div className="owt-empty">
                            <i className="ri-bar-chart-box-line" />
                            <p className="mb-0">No outstanding data available</p>
                        </div>
                    ) : (
                        <>
                            <div className="owt-summary">
                                <div className="owt-summary-tile">
                                    <span>Total Customers</span>
                                    <strong>{totalCustomers.toLocaleString('en-IN')}</strong>
                                </div>
                                <div className="owt-summary-tile owt-summary-amount">
                                    <span>Net Outstanding</span>
                                    <strong className={totalOutstanding < 0 ? 'is-negative' : ''}>
                                        {formatAmount(totalOutstanding)}
                                    </strong>
                                </div>
                            </div>

                            <div className="owt-table-heading">
                                <span>Terms</span>
                                <span>Share of outstanding</span>
                                <span className="text-end">Customers</span>
                                <span className="text-end">Amount</span>
                            </div>

                            <div className="owt-ranges">
                                {primaryRanges.map(renderRange)}
                            </div>

                            {additionalRanges.length > 0 && (
                                <div className="owt-additional">
                                    <div className="owt-additional-heading">Other categories</div>
                                    <div className="owt-ranges">
                                        {additionalRanges.map(renderRange)}
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </CardBody>
            </Card>
        </Col>

            <Modal
                isOpen={Boolean(selectedRange)}
                toggle={closeModal}
                centered
                size="lg"
                scrollable
                modalClassName="top-clients-modal"
                contentClassName="border-0 shadow-lg"
            >
                <ModalHeader toggle={closeModal} className="top-clients-modal-header">
                    <div className="top-clients-modal-header-inner">
                        <div className="d-flex align-items-center gap-2 flex-shrink-0">
                            <div className="top-clients-modal-icon">
                                <i className="ri-bar-chart-grouped-line" />
                            </div>
                            <div>
                                <div className="fw-semibold">Outstanding by Weekly Terms</div>
                                <div className="d-flex align-items-center gap-2 flex-wrap">
                                    <span className={`owt-tone-${selectedTone}`}>
                                        <span className="owt-range-chip">{selectedRange}</span>
                                    </span>
                                    {asOfLabel && (
                                        <span className="text-muted fs-12">As of {asOfLabel}</span>
                                    )}
                                    <Badge color="success" className="fs-11">
                                        {filteredRows.length} Parties
                                    </Badge>
                                    <Badge color="primary" className="fs-11">
                                        {formatAmount(filteredOutstanding)}
                                    </Badge>
                                </div>
                            </div>
                        </div>

                        <div className="top-clients-header-actions">
                            <button
                                type="button"
                                className="below-price-excel-btn"
                                title="Export this range to Excel"
                                onClick={handleExport}
                                disabled={detailLoading || !filteredRows.length}
                            >
                                <i className="ri-file-excel-2-fill" />
                            </button>
                            <div className="top-clients-search">
                                <i className="ri-search-line text-muted" />
                                <Input
                                    type="search"
                                    bsSize="sm"
                                    placeholder="Search name or contact..."
                                    value={searchQuery}
                                    onChange={(event) => {
                                        setSearchQuery(event.target.value);
                                        setCurrentPage(1);
                                    }}
                                />
                                {searchQuery && (
                                    <button
                                        type="button"
                                        className="btn btn-link text-muted p-0"
                                        onClick={() => {
                                            setSearchQuery('');
                                            setCurrentPage(1);
                                        }}
                                    >
                                        <i className="ri-close-line" />
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </ModalHeader>
                <ModalBody>
                    <div className="top-clients-table-wrapper">
                        {detailLoading ? (
                            <div className="text-center py-5">
                                <Spinner color="primary" size="sm" />
                                <div className="text-muted mt-2 fs-12">Loading parties...</div>
                            </div>
                        ) : detailError ? (
                            <div className="text-center text-danger py-5">
                                <i className="ri-error-warning-line fs-2 d-block mb-2" />
                                {detailError}
                            </div>
                        ) : (
                            <Table
                                hover
                                responsive
                                className="table align-middle table-nowrap mb-0 top-clients-table"
                            >
                                <thead>
                                    <tr>
                                        <th style={{ width: '55px' }}>#</th>
                                        <th>Party</th>
                                        <th>Contact</th>
                                        <th className="text-end">Outstanding</th>
                                        <th className="text-end">Weekly</th>
                                        <th>Terms</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {paginatedRows.length > 0 ? paginatedRows.map((row, index) => (
                                        <tr key={row.partyId || row.displayName}>
                                            <td className="text-muted">
                                                {(page - 1) * itemsPerPage + index + 1}
                                            </td>
                                            <td className="fw-medium">
                                                {row.partyId ? (
                                                    <button
                                                        type="button"
                                                        className="btn btn-link p-0 fw-medium text-start"
                                                        onClick={() => openPartyLedger({
                                                            partyId: row.partyId,
                                                            partyName: row.displayName,
                                                            fromDate,
                                                            toDate: asOfDate,
                                                        })}
                                                        title="Open ledger"
                                                    >
                                                        {row.displayName || '—'}
                                                    </button>
                                                ) : (
                                                    row.displayName || '—'
                                                )}
                                            </td>
                                            <td>{row.contact || '—'}</td>
                                            <td className={`text-end fw-semibold ${row.outstanding < 0 ? 'text-danger' : ''}`}>
                                                {formatAmount(row.outstanding)}
                                            </td>
                                            <td className="text-end">{formatWeekly(row.weekly)}</td>
                                            <td>
                                                <span className="badge bg-light text-muted fw-medium">
                                                    {row.terms || '—'}
                                                </span>
                                            </td>
                                        </tr>
                                    )) : (
                                        <tr>
                                            <td colSpan="6" className="text-center py-5">
                                                <div className="text-muted">
                                                    <i className="ri-search-line fs-2 d-block mb-2" />
                                                    {searchQuery
                                                        ? 'No parties match this search.'
                                                        : 'No customers in this terms range.'}
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </Table>
                        )}
                    </div>

                    <div className="top-clients-modal-footer d-flex justify-content-between align-items-center mt-3 pt-3 flex-wrap gap-2">
                        <span className="text-muted fs-12">
                            Showing {paginatedRows.length} of {filteredRows.length} records
                        </span>
                        <div className="d-flex align-items-center gap-2">
                            {!detailLoading && !detailError && filteredRows.length > itemsPerPage && (
                                <Pagination size="sm" className="mb-0">
                                    <PaginationItem disabled={page === 1}>
                                        <PaginationLink previous onClick={() => setCurrentPage((prev) => prev - 1)} />
                                    </PaginationItem>
                                    {Array.from({ length: totalPages }, (_, index) => index + 1)
                                        .filter((item) => item === 1 || item === totalPages || Math.abs(item - page) <= 1)
                                        .map((item, index, list) => (
                                            <React.Fragment key={item}>
                                                {index > 0 && list[index - 1] !== item - 1 && (
                                                    <PaginationItem disabled>
                                                        <PaginationLink>...</PaginationLink>
                                                    </PaginationItem>
                                                )}
                                                <PaginationItem active={item === page}>
                                                    <PaginationLink onClick={() => setCurrentPage(item)}>
                                                        {item}
                                                    </PaginationLink>
                                                </PaginationItem>
                                            </React.Fragment>
                                        ))}
                                    <PaginationItem disabled={page === totalPages}>
                                        <PaginationLink next onClick={() => setCurrentPage((prev) => prev + 1)} />
                                    </PaginationItem>
                                </Pagination>
                            )}
                            <Button color="light" size="sm" onClick={closeModal}>
                                Close
                            </Button>
                        </div>
                    </div>
                </ModalBody>
            </Modal>
        </>
    );
};

export default OutstandingWeeklyTerms;
