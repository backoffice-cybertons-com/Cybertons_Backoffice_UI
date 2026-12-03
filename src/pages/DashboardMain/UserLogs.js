import React, { useEffect, useMemo, useState } from 'react';
import {
    Badge,
    Button,
    Card,
    CardBody,
    CardHeader,
    Col,
    Dropdown,
    DropdownItem,
    DropdownMenu,
    DropdownToggle,
    Input,
    Modal,
    ModalBody,
    ModalHeader,
    Pagination,
    PaginationItem,
    PaginationLink,
    Spinner,
    Table,
} from 'reactstrap';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { getSystemLogDatewise, getSystemLogUserDetails } from '../../helpers/fakebackend_helper';
import { isAdminUser } from '../../utils/isAdminUser';

const PAGE_SIZE = 15;

const normalizeRow = (row) => ({
    userId: row.userId ?? row.UserId,
    username: row.username ?? row.Username ?? '',
    loginCount: Number(row.loginCount ?? row.LoginCount ?? 0),
    logoutCount: Number(row.logoutCount ?? row.LogoutCount ?? 0),
    addCount: Number(row.addCount ?? row.AddCount ?? 0),
    editCount: Number(row.editCount ?? row.EditCount ?? 0),
    deleteCount: Number(row.deleteCount ?? row.DeleteCount ?? 0),
});

const normalizeDetail = (row) => ({
    username: row.username ?? row.Username ?? '',
    invNo: row.invNo ?? row.InvNo ?? row.inv_no ?? '',
    invDate: row.invDate ?? row.InvDate ?? row.inv_date ?? null,
    logId: row.logId ?? row.LogId ?? row.log_id,
    logTime: row.logTime ?? row.LogTime ?? row.log_time ?? null,
    moduleName: row.moduleName ?? row.ModuleName ?? row.module_name ?? '',
    message: row.message ?? row.Message ?? '',
    userId: row.userId ?? row.UserId ?? row.user_id,
    actionType: row.actionType ?? row.ActionType ?? row.action_type ?? '',
    companyId: row.companyId ?? row.CompanyId ?? row.company_id,
    spUniqueCode: row.spUniqueCode ?? row.SpUniqueCode ?? row.sp_unique_code ?? null,
    totalRecords: Number(row.totalRecords ?? row.TotalRecords ?? row.total_records ?? 0),
});

const formatDate = (value) => {
    if (!value) return '—';
    const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
    const date = match
        ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
        : new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
};

const formatDateTime = (value) => {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};

const CountCell = ({ value, toneClass, onClick, disabled }) => {
    const count = Number(value) || 0;
    if (count <= 0 || disabled) {
        return <td className={`text-center ${toneClass || ''}`}>{count}</td>;
    }

    return (
        <td className={`text-center ${toneClass || ''}`}>
            <button
                type="button"
                className={`btn btn-link p-0 ${toneClass || ''} text-decoration-underline fw-semibold`}
                style={{ fontSize: 'inherit', lineHeight: 1 }}
                onClick={onClick}
                title="View details"
            >
                {count}
            </button>
        </td>
    );
};

const UserLogs = ({ fromDate, toDate, periodLabel, loading: parentLoading }) => {
    const { permissions } = useSelector((state) => state.auth || {});
    const isAdmin = useMemo(() => isAdminUser(permissions), [permissions]);

    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const [detailOpen, setDetailOpen] = useState(false);
    const [detailUser, setDetailUser] = useState(null);
    const [detailAction, setDetailAction] = useState('');
    const [detailRows, setDetailRows] = useState([]);
    const [detailTotal, setDetailTotal] = useState(0);
    const [detailPage, setDetailPage] = useState(1);
    const [detailLoading, setDetailLoading] = useState(false);
    const [detailError, setDetailError] = useState('');

    const [isDropdownOpen, setDropdownOpen] = useState(false);
    const [isListModalOpen, setListModalOpen] = useState(false);
    const [selectedLimit, setSelectedLimit] = useState('all');
    const [searchTerm, setSearchTerm] = useState('');

    const previewLimit = 5;

    useEffect(() => {
        if (!isAdmin || !fromDate || !toDate) return;

        let cancelled = false;
        const fetchLog = async () => {
            setLoading(true);
            setError('');
            try {
                const response = await getSystemLogDatewise(fromDate, toDate);
                const data = Array.isArray(response) ? response : (response?.data || []);
                if (!cancelled) {
                    setRows(data.map(normalizeRow));
                }
            } catch (err) {
                if (!cancelled) {
                    console.warn('User logs failed:', err);
                    setError('Failed to load user logs.');
                    setRows([]);
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        fetchLog();
        return () => { cancelled = true; };
    }, [isAdmin, fromDate, toDate]);

    useEffect(() => {
        if (!detailOpen || !detailUser?.userId || !detailAction || !fromDate || !toDate) return undefined;

        let cancelled = false;
        const fetchDetails = async () => {
            setDetailLoading(true);
            setDetailError('');
            try {
                const response = await getSystemLogUserDetails({
                    userId: detailUser.userId,
                    actionType: detailAction,
                    fromDate,
                    toDate,
                    pageNumber: detailPage,
                    pageSize: PAGE_SIZE,
                });
                const data = Array.isArray(response) ? response : (response?.data || []);
                const normalized = (Array.isArray(data) ? data : []).map(normalizeDetail);
                if (!cancelled) {
                    setDetailRows(normalized);
                    setDetailTotal(normalized[0]?.totalRecords ?? 0);
                }
            } catch (err) {
                if (!cancelled) {
                    console.warn('User log details failed:', err);
                    setDetailRows([]);
                    setDetailTotal(0);
                    setDetailError('Failed to load log details.');
                }
            } finally {
                if (!cancelled) {
                    setDetailLoading(false);
                }
            }
        };

        fetchDetails();
        return () => { cancelled = true; };
    }, [detailOpen, detailUser, detailAction, fromDate, toDate, detailPage]);

    const openDetails = (user, actionType) => {
        setDetailUser(user);
        setDetailAction(actionType);
        setDetailPage(1);
        setDetailRows([]);
        setDetailTotal(0);
        setDetailError('');
        setDetailOpen(true);
    };

    const closeDetails = () => {
        setDetailOpen(false);
        setDetailUser(null);
        setDetailAction('');
        setDetailRows([]);
        setDetailTotal(0);
        setDetailPage(1);
        setDetailError('');
    };

    const totalPages = Math.max(1, Math.ceil(detailTotal / PAGE_SIZE));

    const previewRows = useMemo(() => rows.slice(0, previewLimit), [rows]);

    const modalRows = useMemo(() => {
        const data = selectedLimit === 'all'
            ? rows
            : rows.slice(0, Number(selectedLimit));

        if (!searchTerm.trim()) return data;

        const search = searchTerm.toLowerCase();
        return data.filter((row) =>
            String(row.username || '').toLowerCase().includes(search)
        );
    }, [rows, selectedLimit, searchTerm]);

    const toggleDropdown = () => setDropdownOpen((prev) => !prev);

    const toggleListModal = () => {
        setListModalOpen((prev) => !prev);
        if (isListModalOpen) {
            setSearchTerm('');
        }
    };

    const handleLimitClick = (limit) => {
        setSelectedLimit(limit);
        setSearchTerm('');
        setDropdownOpen(false);
        setListModalOpen(true);
    };

    const limitLabel = selectedLimit === 'all'
        ? 'All Users'
        : `Top ${selectedLimit} Users`;

    if (!isAdmin) {
        return null;
    }

    const showOverlay = parentLoading || loading;
    const emptyMessage = loading ? 'Loading...' : 'No activity logged for this period.';

    const renderUserRows = (list, emptyText, withIndex) => {
        if (!list.length) {
            return (
                <tr>
                    <td colSpan={withIndex ? 7 : 6} className="text-center py-5 text-muted fs-12">
                        {emptyText}
                    </td>
                </tr>
            );
        }

        return list.map((row, index) => (
            <tr key={row.userId ?? index}>
                {withIndex && <td className="text-muted">{index + 1}</td>}
                <td className="fw-medium">{row.username || '—'}</td>
                <td className="text-center">{row.loginCount}</td>
                <td className="text-center">{row.logoutCount}</td>
                <CountCell
                    value={row.addCount}
                    toneClass="text-success"
                    onClick={() => openDetails(row, 'Add')}
                />
                <CountCell
                    value={row.editCount}
                    toneClass="text-primary"
                    onClick={() => openDetails(row, 'Edit')}
                />
                <CountCell
                    value={row.deleteCount}
                    toneClass="text-danger"
                    onClick={() => openDetails(row, 'Delete')}
                />
            </tr>
        ));
    };

    return (
        <>
        <Col xl={3}>
            <Card className="card-height-100 overflow-hidden">
            <CardHeader className="align-items-center d-flex">
    <div className="flex-grow-1 min-w-0">
        <h4 className="card-title mb-0 d-flex align-items-center gap-2">
            <span className="top-clients-title-icon">
                <i className="ri-history-line"></i>
            </span>
            User Logs
        </h4>

        <p className="text-muted fs-13 mb-0 mt-1 ms-1">
            Sales/Purchase & Login History  
        </p>
    </div>

    <div className="d-flex align-items-center gap-2">
        <Badge color="primary" className="bg-primary-subtle text-primary fs-11">
            {Math.min(previewLimit, rows.length)} of {rows.length}
        </Badge>

        <Dropdown
            isOpen={isDropdownOpen}
            toggle={toggleDropdown}
            className="card-header-dropdown"
        >
            <DropdownToggle
                tag="button"
                type="button"
                className="btn btn-link text-muted p-0 border-0 shadow-none"
            >
                <i className="mdi mdi-dots-vertical fs-16" />
            </DropdownToggle>

            <DropdownMenu end>
                <DropdownItem onClick={() => handleLimitClick(5)}>Top 5</DropdownItem>
                <DropdownItem onClick={() => handleLimitClick(50)}>Top 50</DropdownItem>
                <DropdownItem onClick={() => handleLimitClick(100)}>Top 100</DropdownItem>
                <DropdownItem divider />
                <DropdownItem onClick={() => handleLimitClick('all')}>Show All</DropdownItem>
            </DropdownMenu>
        </Dropdown>
    </div>
</CardHeader>

                <CardBody>
                    
                    {error && (
                        <div className="alert alert-danger py-2 mb-3 fs-12">{error}</div>
                    )}

                    <div className="table-responsive table-card" style={{ position: 'relative' }}>
                        {showOverlay && (
                            <div
                                className="position-absolute top-0 start-0 w-100 h-100 d-flex justify-content-center align-items-center bg-white bg-opacity-75"
                                style={{ zIndex: 10 }}
                            >
                                <Spinner color="primary" size="sm" />
                            </div>
                        )}

                        <Table className="table align-middle table-nowrap mb-0">
                            <thead className="table-light text-muted">
                                <tr>
                                    <th>User</th>
                                    <th className="text-center">Login</th>
                                    <th className="text-center">Logout</th>
                                    <th className="text-center">Add</th>
                                    <th className="text-center">Edit</th>
                                    <th className="text-center">Delete</th>
                                </tr>
                            </thead>
                            <tbody>
                                {renderUserRows(previewRows, emptyMessage, false)}
                            </tbody>
                        </Table>
                    </div>
                </CardBody>
            </Card>
        </Col>

          
<Modal
    isOpen={detailOpen}
    toggle={closeDetails}
    className="audit-log-modal"
    modalClassName="audit-log-modal-wrap"
    backdrop="static"
    scrollable={false}
>
    <div className="audit-drawer">

        {/* Header */}
        <div className="audit-drawer-header">
            <div className={`audit-action-icon ${detailAction?.toLowerCase()}`}>
                <i className={
                    detailAction?.toLowerCase() === 'add'
                        ? 'ri-add-circle-line'
                        : detailAction?.toLowerCase() === 'delete'
                            ? 'ri-delete-bin-line'
                            : 'ri-edit-line'
                } />
            </div>

            <div className="flex-grow-1">
                <h5 className="audit-drawer-title">
                    {detailAction} Activity – {detailUser?.username || 'User'}
                </h5>
                <div className="audit-drawer-subtitle">
                    Sales/Purchase & Login History <span>•</span> {periodLabel}
                </div>
            </div>

            <button
                type="button"
                className="audit-close-btn"
                onClick={closeDetails}
            >
                <i className="ri-close-line" />
            </button>
        </div>

        <ModalBody className="audit-drawer-body">

            {/* Summary Cards */}
            <div className="audit-summary-grid">
                <div className="audit-summary-card primary">
                    <div className="audit-summary-icon">
                        <i className="ri-file-list-3-line" />
                    </div>
                    <div>
                        <h4>{detailTotal}</h4>
                        <span>Total {detailAction} Records</span>
                    </div>
                </div>

                <div className="audit-summary-card">
                    <div className="audit-summary-icon calendar">
                        <i className="ri-calendar-line" />
                    </div>
                    <div>
                        <h6>{periodLabel || 'Selected Period'}</h6>
                        <span>Selected Period</span>
                    </div>
                </div>
            </div>

            {/* Activity Table */}
            <div className="audit-table-wrapper">

                <div className="audit-table-responsive">
                    <Table className="audit-activity-table mb-0">
                        <thead>
                            <tr>
                                <th>Date & Time</th>
                                <th>Invoice No.</th>
                                <th className="text-center">Action</th>
                            </tr>
                        </thead>

                        <tbody>
                            {detailLoading ? (
                                <tr>
                                    <td colSpan="3" className="text-center py-5">
                                        <Spinner color="primary" size="sm" />
                                        <div className="text-muted mt-2 fs-12">
                                            Loading activity...
                                        </div>
                                    </td>
                                </tr>
                            ) : detailError ? (
                                <tr>
                                    <td colSpan="3" className="text-center text-danger py-5">
                                        {detailError}
                                    </td>
                                </tr>
                            ) : detailRows.length > 0 ? (
                                detailRows.map((row) => (
                                    <tr key={row.logId}>
                                        <td className="audit-date-cell">
                                            <div>{formatDateTime(row.logTime)}</div>
                                        </td>

                                        <td>
                                            {row.spUniqueCode ? (
                                                <Link
                                                    to={`/sales-order/edit/${row.spUniqueCode}?view=true`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="audit-invoice-link"
                                                    title="Open invoice in view mode"
                                                >
                                                    {row.invNo || 'View'}
                                                    <i className="ri-external-link-line" />
                                                </Link>
                                            ) : row.invNo ? (
                                                <span className="text-muted">{row.invNo}</span>
                                            ) : (
                                                <span className="text-muted">Invoice unavailable</span>
                                            )}
                                        </td>

                                        <td className="text-center">
                                            <span className={`audit-action-badge ${row.actionType?.toLowerCase()}`}>
                                                {row.actionType}
                                            </span>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="3" className="text-center py-5">
                                        <i className="ri-file-search-line audit-empty-icon" />
                                        <div className="fw-medium mt-2">
                                            No activity found
                                        </div>
                                        <div className="text-muted fs-12">
                                            No {detailAction?.toLowerCase()} records for this user.
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </Table>
                </div>
            </div>

            {/* Pagination */}
            {!detailLoading && !detailError && detailTotal > PAGE_SIZE && (
                <div className="audit-pagination">
                    <div className="audit-pagination-info">
                        Showing{' '}
                        <strong>{(detailPage - 1) * PAGE_SIZE + 1}</strong>
                        {' – '}
                        <strong>
                            {Math.min(detailPage * PAGE_SIZE, detailTotal)}
                        </strong>
                        {' '}of <strong>{detailTotal}</strong>
                    </div>

                    <Pagination size="sm" className="mb-0">
                        <PaginationItem disabled={detailPage === 1}>
                            <PaginationLink
                                previous
                                onClick={() => setDetailPage(p => Math.max(1, p - 1))}
                            />
                        </PaginationItem>

                        {Array.from(
                            { length: totalPages },
                            (_, i) => i + 1
                        )
                            .filter(item =>
                                item === 1 ||
                                item === totalPages ||
                                Math.abs(item - detailPage) <= 1
                            )
                            .map((item, index, list) => (
                                <React.Fragment key={item}>
                                    {index > 0 && list[index - 1] !== item - 1 && (
                                        <PaginationItem disabled>
                                            <PaginationLink>...</PaginationLink>
                                        </PaginationItem>
                                    )}

                                    <PaginationItem active={item === detailPage}>
                                        <PaginationLink
                                            onClick={() => setDetailPage(item)}
                                        >
                                            {item}
                                        </PaginationLink>
                                    </PaginationItem>
                                </React.Fragment>
                            ))}

                        <PaginationItem disabled={detailPage === totalPages}>
                            <PaginationLink
                                next
                                onClick={() =>
                                    setDetailPage(p => Math.min(totalPages, p + 1))
                                }
                            />
                        </PaginationItem>
                    </Pagination>
                </div>
            )}
        </ModalBody>
    </div>
</Modal>

        <Modal
            isOpen={isListModalOpen}
            toggle={toggleListModal}
            centered
            size="lg"
            scrollable
            modalClassName="top-clients-modal"
            contentClassName="border-0 shadow-lg"
        >
            <ModalHeader toggle={toggleListModal} className="top-clients-modal-header">
                <div className="top-clients-modal-header-inner">
                    <div className="d-flex align-items-center gap-2 flex-shrink-0">
                        <div className="top-clients-modal-icon">
                            <i className="ri-history-line" />
                        </div>
                        <div>
                            <div className="fw-semibold">User Logs</div>
                            <div className="d-flex align-items-center gap-2">
                                <span className="text-muted fs-12">{limitLabel}</span>
                                <Badge color="success" className="fs-11">
                                    {modalRows.length} Records
                                </Badge>
                            </div>
                        </div>
                    </div>
                    <div className="top-clients-header-actions">
                        <div className="text-muted fs-12 flex-shrink-0">
                            {modalRows.length} of {rows.length} users
                        </div>
                        <div className="top-clients-search">
                            <i className="ri-search-line text-muted" />
                            <Input
                                type="text"
                                bsSize="sm"
                                placeholder="Search user..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                            {searchTerm && (
                                <button
                                    type="button"
                                    className="btn btn-link text-muted p-0"
                                    onClick={() => setSearchTerm('')}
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
                    <Table
                        hover
                        responsive
                        className="table align-middle table-nowrap mb-0 top-clients-table"
                    >
                        <thead>
                            <tr>
                                <th style={{ width: '55px' }}>#</th>
                                <th>User</th>
                                <th className="text-center">Login</th>
                                <th className="text-center">Logout</th>
                                <th className="text-center">Add</th>
                                <th className="text-center">Edit</th>
                                <th className="text-center">Delete</th>
                            </tr>
                        </thead>
                        <tbody>
                            {renderUserRows(
                                modalRows,
                                searchTerm ? 'No users found' : emptyMessage,
                                true
                            )}
                        </tbody>
                    </Table>
                </div>
                <div className="top-clients-modal-footer d-flex justify-content-between align-items-center mt-3 pt-3">
                    <span className="text-muted fs-12">
                        Showing {modalRows.length} records
                    </span>
                    <Button color="light" size="sm" onClick={toggleListModal}>
                        Close
                    </Button>
                </div>
            </ModalBody>
        </Modal>
        </>
    );
};

export default UserLogs;
