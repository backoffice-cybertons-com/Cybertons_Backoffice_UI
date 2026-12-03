import React, { useMemo, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import CommonTable from '../../Components/Common/CommonTable';
import '../../Components/Common/CommonTable.css';
import { exportToExcelFrontend } from '../../utils/export/excelExport';
import { openPartyLedger } from './openPartyLedger';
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
    Spinner,
    Table
} from 'reactstrap';

const formatAmt = (v) =>
    Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const OutstandingNoInvoice = ({ outstandingData, periodLabel, loading, fromDate, toDate }) => {
    const tableRef = useRef(null);
    const isDark = useSelector((state) => state.Layout?.layoutModeType) === 'dark';
    const [isDropdownOpen, setDropdownOpen] = useState(false);
    const [isModalOpen, setModalOpen] = useState(false);
    const [selectedLimit, setSelectedLimit] = useState('all');
    const [searchTerm, setSearchTerm] = useState('');

    const previewLimit = 5;

    const rows = useMemo(() => {
        return (outstandingData?.parties ?? outstandingData?.Parties ?? [])
            .map((row) => ({
                partyId: row.party_id ?? row.partyId,
                partyName: row.party_name ?? row.partyName ?? '',
                phone: row.phone ?? row.Phone ?? '—',
                outstanding: Number(row.outstanding ?? row.Outstanding ?? 0),
            }))
            .filter((row) => Math.round(row.outstanding * 100) > 0);
    }, [outstandingData]);

    const partyCount = rows.length;
    const totalOutstanding = rows.reduce((sum, row) => sum + row.outstanding, 0);
    const previewData = useMemo(() => rows.slice(0, previewLimit), [rows]);

    const modalData = useMemo(() => {
        const data = selectedLimit === 'all'
            ? rows
            : rows.slice(0, Number(selectedLimit));

        if (!searchTerm.trim()) return data;

        const search = searchTerm.toLowerCase();
        return data.filter((row) =>
            row.partyName.toLowerCase().includes(search) ||
            String(row.phone || '').toLowerCase().includes(search)
        );
    }, [rows, selectedLimit, searchTerm]);

    const toggleDropdown = () => setDropdownOpen((prev) => !prev);

    const toggleModal = () => {
        setModalOpen((prev) => !prev);
        if (isModalOpen) {
            setSearchTerm('');
        }
    };

    const handleLimitClick = (limit) => {
        setSelectedLimit(limit);
        setSearchTerm('');
        setDropdownOpen(false);
        setModalOpen(true);
    };

    const renderPartyName = (row) => {
        const name = row.partyName || '—';
        if (!row.partyId) return name;
        return (
            <button
                type="button"
                className="btn btn-link p-0 fw-medium text-start"
                onClick={() => openPartyLedger({
                    partyId: row.partyId,
                    partyName: row.partyName,
                    fromDate,
                    toDate,
                })}
                title="Open ledger"
            >
                {name}
            </button>
        );
    };

    const columns = useMemo(() => [
        {
            key: 'partyName',
            label: 'Party Name',
            width: '46%',
            sortType: 'string',
            totalType: 'none',
            cell: (row) => renderPartyName(row),
        },
        {
            key: 'phone',
            label: 'Phone',
            width: '24%',
            sortType: 'string',
            totalType: 'none',
            cell: (row) => row.phone || '—',
        },
        {
            key: 'outstanding',
            label: 'Outstanding',
            width: '30%',
            align: 'right',
            sortType: 'number',
            decimals: 2,
            cell: (row) => (
                <span className="fw-semibold text-danger">₹{formatAmt(row.outstanding)}</span>
            ),
        },
    ], [fromDate, toDate]);

    const handleExport = () => {
        const exportSource = isModalOpen
            ? (tableRef.current?.getSortedData?.() ?? modalData)
            : rows;
        if (!exportSource.length) return;

        const exportRows = exportSource.map((row) => ({
            partyName: row.partyName || '',
            phone: row.phone && row.phone !== '—' ? row.phone : '',
            outstanding: row.outstanding,
        }));

        exportToExcelFrontend({
            data: exportRows,
            columns: [
                { label: 'Party Name', accessor: 'partyName' },
                { label: 'Phone', accessor: 'phone' },
                { label: 'Outstanding', accessor: 'outstanding', numFmt: '#,##0.00' },
            ],
            fileName: 'Outstanding_No_Sales_Invoice',
            sheetName: 'Outstanding No Invoice',
            headerRows: [[`Outstanding — No Sales Invoice${periodLabel ? ` — ${periodLabel}` : ''}`]],
            footerRows: [[
                'Total',
                '',
                exportRows.reduce((sum, row) => sum + row.outstanding, 0),
            ]],
        });
    };

    const limitLabel = selectedLimit === 'all'
        ? 'All Parties'
        : `Top ${selectedLimit} Parties`;

    const renderPreviewRows = () => {
        if (loading) {
            return (
                <tr>
                    <td colSpan="3" className="text-center p-4 text-muted">
                        Fetching data...
                    </td>
                </tr>
            );
        }

        if (!previewData.length) {
            return (
                <tr>
                    <td colSpan="3" className="text-center p-4 text-muted">
                        No customers with receivable outstanding and missing sales invoice for this period.
                    </td>
                </tr>
            );
        }

        return previewData.map((row) => (
            <tr key={row.partyId}>
                <td className="fw-medium">{renderPartyName(row)}</td>
                <td>{row.phone || '—'}</td>
                <td className="text-end fw-semibold text-danger">
                    ₹{formatAmt(row.outstanding)}
                </td>
            </tr>
        ));


        
    };

    return (
        <>
            <Col xl={3}>
                <Card className="card-height-100 overflow-hidden">

                    <CardHeader className="outstanding-header">

                        {/* Row 1: Title */}
                        <div className="d-flex align-items-center gap-2">
                            <span className="top-clients-title-icon">
                                <i className="ri-file-list-3-line"></i>
                            </span>

                            <h4 className="card-title mb-0">
                                Outstanding
                            </h4>
                            <small className="text-muted text-end fs-12">No Sales Invoice</small>
                            <div className="text-end d-flex align-items-center gap-2 ms-auto">
                                <button
                                    type="button"
                                    className="below-price-excel-btn"
                                    title="Export parties"
                                    onClick={handleExport}
                                    disabled={!rows.length}
                                >
                                    <i className="ri-file-excel-2-fill" />
                                </button>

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
                                        <DropdownItem onClick={() => handleLimitClick(5)}>
                                            Top 5
                                        </DropdownItem>
                                        <DropdownItem onClick={() => handleLimitClick(50)}>
                                            Top 50
                                        </DropdownItem>
                                        <DropdownItem onClick={() => handleLimitClick(100)}>
                                            Top 100
                                        </DropdownItem>
                                        <DropdownItem divider />
                                        <DropdownItem onClick={() => handleLimitClick('all')}>
                                            Show All
                                        </DropdownItem>
                                    </DropdownMenu>
                                </Dropdown>
                            </div>
                        </div>

                     {/* Row 2: Details */}
                                {/* Row 2: Details and Actions */}
                                <div className="outstanding-header-bottom d-flex align-items-center justify-content-end gap-3">

                                    <Badge
                                        color="primary"
                                        className="bg-primary-subtle text-primary fs-11"
                                    >
                                        {Math.min(previewLimit, partyCount)} of {partyCount}
                                    </Badge>

                                    <div className="outstanding-total">
                                        <span>Total OS:</span>
                                        <strong>₹{formatAmt(totalOutstanding)}</strong>
                                    </div>

                                </div>

                    </CardHeader>

                    <CardBody>

                        <div className="table-responsive table-card" style={{ position: 'relative' }}>
                            {loading && (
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
                                        <th>Party Name</th>
                                        <th>Phone</th>
                                        <th className="text-end">Outstanding</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {renderPreviewRows()}
                                </tbody>
                            </Table>
                        </div>
                    </CardBody>
                </Card>
            </Col>

            <Modal
                isOpen={isModalOpen}
                toggle={toggleModal}
                centered
                size="lg"
                scrollable
                modalClassName="top-clients-modal"
                contentClassName="border-0 shadow-lg"
            >
                <ModalHeader toggle={toggleModal} className="top-clients-modal-header">
                    <div className="top-clients-modal-header-inner">
                        <div className="d-flex align-items-center gap-2 flex-shrink-0">
                            <div className="top-clients-modal-icon">
                                <i className="ri-file-unknow-line" />
                            </div>
                            <div>
                                <div className="fw-semibold">Outstanding — No Sales Invoice</div>
                                <div className="d-flex align-items-center gap-2">
                                    <span className="text-muted fs-12">{limitLabel}</span>
                                    <Badge color="success" className="fs-11">
                                        {modalData.length} Records
                                    </Badge>
                                </div>
                            </div>
                        </div>

                        <div className="top-clients-header-actions">
                            <div className="text-muted fs-12 flex-shrink-0">
                                {modalData.length} of {partyCount} parties
                            </div>
                            <button
                                type="button"
                                className="below-price-excel-btn"
                                title="Export displayed parties"
                                onClick={handleExport}
                                disabled={!modalData.length}
                            >
                                <i className="ri-file-excel-2-fill" />
                            </button>
                            <div className="top-clients-search">
                                <i className="ri-search-line text-muted" />
                                <Input
                                    type="text"
                                    bsSize="sm"
                                    placeholder="Search party or phone..."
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
                    <CommonTable
                        ref={tableRef}
                        columns={columns}
                        data={modalData}
                        loading={loading}
                        isDark={isDark}
                        maxHeight="50vh"
                        minWidth="100%"
                        showTotals
                    />

                    <div className="top-clients-modal-footer d-flex justify-content-between align-items-center mt-3 pt-3">
                        <span className="text-muted fs-12">
                            Showing {modalData.length} records
                        </span>
                        <Button color="light" size="sm" onClick={toggleModal}>
                            Close
                        </Button>
                    </div>
                </ModalBody>
            </Modal>
        </>
    );
};

export default OutstandingNoInvoice;
