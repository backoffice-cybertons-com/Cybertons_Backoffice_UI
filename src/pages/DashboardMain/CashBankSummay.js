import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import CommonTable from '../../Components/Common/CommonTable';
import '../../Components/Common/CommonTable.css';
import {
    Card,
    CardBody,
    CardHeader,
    Col,
    Dropdown,
    DropdownItem,
    DropdownMenu,
    DropdownToggle,
    Table,
    Badge,
    Modal,
    ModalHeader,
    ModalBody,
    Input,
    Button
} from 'reactstrap';
import { getCashBankPartyDetails } from '../../helpers/fakebackend_helper';
import { exportToExcelFrontend } from '../../utils/export/excelExport';

const formatAmount = (value) =>
    `₹${(Number(value) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const getGroupName = (item) => item?.account_group || item?.accountGroup || item?.party_name || 'N/A';
const getPartyName = (item) => item?.partyName || item?.party_name || 'N/A';
const isNonClickableGroup = (name) =>
    ['total sales', 'total purchase'].includes(name?.trim().toLowerCase());

const CashBankSummay = ({
    topClientsData = [],
    topLimit = 5,
    onLimitChange,
    periodLabel,
    companyId,
    fromDate,
    toDate
}) => {
    const [isDropdownOpen, setDropdownOpen] = useState(false);
    const [isModalOpen, setModalOpen] = useState(false);
    const [isCustomLimit, setIsCustomLimit] = useState(false);
    const [customValue, setCustomValue] = useState('10');
    const [selectedLimit, setSelectedLimit] = useState(topLimit);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedGroup, setSelectedGroup] = useState(null);
    const [partyRows, setPartyRows] = useState([]);
    const [partyLoading, setPartyLoading] = useState(false);
    const [partyError, setPartyError] = useState('');

    const tableRef = useRef(null);
    const isDark = useSelector((state) => state.Layout?.layoutModeType) === 'dark';

    const previewLimit = 5;
    const groupData = topClientsData || [];
    const listSource = selectedGroup ? partyRows : groupData;
    const totalItems = listSource.length;

    useEffect(() => {
        setSelectedLimit(topLimit);
    }, [topLimit]);

    useEffect(() => {
        setSelectedGroup(null);
        setPartyRows([]);
        setPartyError('');
        setSearchTerm('');
    }, [fromDate, toDate, companyId]);

    useEffect(() => {
        if (!selectedGroup || !companyId || !fromDate || !toDate) return;

        let cancelled = false;
        const loadParties = async () => {
            setPartyLoading(true);
            setPartyError('');
            try {
                const response = await getCashBankPartyDetails({
                    companyId: parseInt(companyId, 10),
                    fromDate,
                    toDate,
                    accountGroup: selectedGroup,
                });
                const rows = Array.isArray(response) ? response : [];
                if (!cancelled) setPartyRows(rows);
            } catch (error) {
                if (!cancelled) {
                    setPartyRows([]);
                    setPartyError(typeof error === 'string' ? error : 'Unable to load party details.');
                }
            } finally {
                if (!cancelled) setPartyLoading(false);
            }
        };

        loadParties();
        return () => {
            cancelled = true;
        };
    }, [selectedGroup, companyId, fromDate, toDate]);

    const previewData = useMemo(() => listSource.slice(0, previewLimit), [listSource]);

    const modalData = useMemo(() => {
        const sliced = selectedLimit === 'all'
            ? listSource
            : listSource.slice(0, Number(selectedLimit));

        const mapped = sliced.map((item) => ({
            name: selectedGroup ? getPartyName(item) : getGroupName(item),
            debit: Number(item.debit || 0),
            credit: Number(item.credit || 0),
            partyId: item.partyId || item.party_id,
            partyName: getPartyName(item),
            accountGroup: item.account_group || item.accountGroup || item.party_name,
            isParty: Boolean(selectedGroup),
        }));

        if (!searchTerm.trim()) return mapped;

        const search = searchTerm.toLowerCase();
        return mapped.filter((item) => item.name.toLowerCase().includes(search));
    }, [listSource, selectedLimit, searchTerm, selectedGroup]);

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
        setIsCustomLimit(false);
        setDropdownOpen(false);
        setModalOpen(true);
    };

    const handleCustomSubmit = (e) => {
        e.preventDefault();
        const val = parseInt(customValue, 10);
        if (!val || val <= 0) return;
        handleLimitClick(Math.min(val, totalItems || val));
    };

    const handleGroupClick = (item) => {
        const groupName = item.account_group || item.accountGroup || item.party_name;
        if (!groupName || isNonClickableGroup(groupName)) return;
        setSearchTerm('');
        setSelectedGroup(groupName);
    };

    const handleBackToGroups = () => {
        setSelectedGroup(null);
        setPartyRows([]);
        setPartyError('');
        setSearchTerm('');
    };

    const handleExport = () => {
        const source = isModalOpen
            ? (tableRef.current?.getSortedData?.() ?? modalData)
            : (selectedGroup ? partyRows : groupData);
        if (!source.length) return;

        exportToExcelFrontend({
            data: source.map((item) => ({
                name: item.name ?? (selectedGroup ? getPartyName(item) : getGroupName(item)),
                debit: Number(item.debit || 0),
                credit: Number(item.credit || 0),
            })),
            columns: [
                { label: selectedGroup ? 'Party Name' : 'Account Group', accessor: 'name' },
                { label: 'Debit', accessor: 'debit', numFmt: '#,##0.00' },
                { label: 'Credit', accessor: 'credit', numFmt: '#,##0.00' },
            ],
            fileName: selectedGroup ? `Bank_Cash_${selectedGroup.replace(/[^\w+-]+/g, '_')}` : 'Bank_Cash_Summary',
            sheetName: selectedGroup ? 'Parties' : 'Account Groups',
            headerRows: [[selectedGroup ? `Bank Cash Summary — ${selectedGroup}` : 'Bank Cash Summary — All']],
        });
    };

    const handlePartyClick = (item) => {
        if (!item?.partyId && !item?.party_id) return;

        const partyId = item.partyId || item.party_id;
        const partyName = item.partyName || item.party_name || '';
        const params = new URLSearchParams({
            accountId: String(partyId),
            accountName: partyName,
            fromDate,
            toDate,
        });
        const base = process.env.PUBLIC_URL || '';

        window.open(
            `${base}/reports/ledger?${params.toString().replace(/\+/g, '%20')}`,
            '_blank',
            'noopener,noreferrer'
        );
    };

    const limitLabel = selectedGroup
        ? (selectedLimit === 'all' ? 'All Parties' : `Top ${selectedLimit} Parties`)
        : (selectedLimit === 'all' ? 'All Groups' : `Top ${selectedLimit} Groups`);

    const renderNameCell = (item) => {
        const name = selectedGroup ? getPartyName(item) : getGroupName(item);

        if (selectedGroup) {
            return (
                <button
                    type="button"
                    className="btn btn-link p-0 fw-medium text-start"
                    onClick={() => handlePartyClick(item)}
                >
                    {name}
                </button>
            );
        }

        if (isNonClickableGroup(name)) {
            return <span>{name}</span>;
        }

        return (
            <button
                type="button"
                className="btn btn-link p-0 fw-medium text-start"
                onClick={() => handleGroupClick(item)}
            >
                {name}
            </button>
        );
    };

    const columns = useMemo(() => [
        {
            key: 'name',
            label: selectedGroup ? 'Party Name' : 'Account Group',
            width: '50%',
            sortType: 'string',
            totalType: 'none',
            cell: (row) => {
                if (row.isParty) {
                    return (
                        <button
                            type="button"
                            className="btn btn-link p-0 fw-medium text-start"
                            onClick={() => handlePartyClick(row)}
                        >
                            {row.name}
                        </button>
                    );
                }

                if (isNonClickableGroup(row.name)) {
                    return <span>{row.name}</span>;
                }

                return (
                    <button
                        type="button"
                        className="btn btn-link p-0 fw-medium text-start"
                        onClick={() => handleGroupClick({ account_group: row.accountGroup })}
                    >
                        {row.name}
                    </button>
                );
            },
        },
        {
            key: 'debit',
            label: 'Debit',
            width: '25%',
            align: 'right',
            sortType: 'number',
            decimals: 2,
            cell: (row) => formatAmount(row.debit),
        },
        {
            key: 'credit',
            label: 'Credit',
            width: '25%',
            align: 'right',
            sortType: 'number',
            decimals: 2,
            cell: (row) => formatAmount(row.credit),
        },
    ], [selectedGroup]);

    const renderPreviewRows = () => {
        if (selectedGroup && partyLoading) {
            return (
                <tr>
                    <td colSpan="3" className="text-center p-4 text-muted">Loading parties...</td>
                </tr>
            );
        }

        if (selectedGroup && partyError) {
            return (
                <tr>
                    <td colSpan="3" className="text-center p-4 text-danger">{partyError}</td>
                </tr>
            );
        }

        if (!previewData.length) {
            return (
                <tr>
                    <td colSpan="3" className="text-center p-4 text-muted">No data available</td>
                </tr>
            );
        }

        return previewData.map((item, index) => (
            <tr key={item.partyId || item.party_id || index}>
                <td className="fw-medium">{renderNameCell(item)}</td>
                <td className="text-end">{formatAmount(item.debit)}</td>
                <td className="text-end">{formatAmount(item.credit)}</td>
            </tr>
        ));
    };

    return (
        <>
            <Col xl={3}>
                <Card className="card-height-100">
                    <CardHeader className="align-items-center d-flex">
                        <h4 className="card-title mb-0 flex-grow-1 d-flex align-items-center gap-2">
                            {selectedGroup ? (
                                <button
                                    type="button"
                                    className="btn btn-link p-0 border-0 shadow-none top-clients-title-icon"
                                    onClick={handleBackToGroups}
                                    title="Back to account groups"
                                >
                                    <i className="ri-arrow-left-line" />
                                </button>
                            ) : (
                                <span className="top-clients-title-icon">
                                    <i className="ri-bank-line" />
                                </span>
                            )}
                            {selectedGroup || 'Bank Cash Summary'}
                        </h4>

                        <div className="d-flex align-items-center gap-2">
                            <Badge color="primary" className="bg-primary-subtle text-primary fs-11">
                                {Math.min(previewLimit, totalItems)} of {totalItems}
                            </Badge>
                            <button
                                type="button"
                                className="below-price-excel-btn"
                                title="Export all data"
                                onClick={handleExport}
                                disabled={!(selectedGroup ? partyRows.length : groupData.length) || partyLoading}
                            >
                                <i className="ri-file-excel-2-fill" />
                            </button>

                            {isCustomLimit && (
                                <form
                                    onSubmit={handleCustomSubmit}
                                    className="d-flex align-items-center gap-1"
                                >
                                    <input
                                        type="number"
                                        min="1"
                                        max={totalItems || undefined}
                                        className="form-control form-control-sm"
                                        style={{ width: '65px' }}
                                        value={customValue}
                                        onChange={(e) => setCustomValue(e.target.value)}
                                        autoFocus
                                    />
                                    <button type="submit" className="btn btn-sm btn-soft-primary px-2">
                                        <i className="ri-check-line" />
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn-sm btn-soft-danger px-2"
                                        onClick={() => setIsCustomLimit(false)}
                                    >
                                        <i className="ri-close-line" />
                                    </button>
                                </form>
                            )}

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
                                    <DropdownItem
                                        onClick={() => {
                                            setCustomValue('10');
                                            setIsCustomLimit(true);
                                            setDropdownOpen(false);
                                        }}
                                    >
                                        Custom...
                                    </DropdownItem>
                                    <DropdownItem divider />
                                    <DropdownItem onClick={() => handleLimitClick('all')}>Show All</DropdownItem>
                                </DropdownMenu>
                            </Dropdown>
                        </div>
                    </CardHeader>

                    <CardBody>
                        <div className="table-responsive table-card">
                            <Table className="table align-middle table-nowrap mb-0">
                                <thead className="table-light text-muted">
                                    <tr>
                                        <th>{selectedGroup ? 'Party Name' : 'Account Group'}</th>
                                        <th className="text-end">Debit</th>
                                        <th className="text-end">Credit</th>
                                    </tr>
                                </thead>
                                <tbody>{renderPreviewRows()}</tbody>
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
                            {selectedGroup ? (
                                <button
                                    type="button"
                                    className="btn p-0 border-0 shadow-none top-clients-modal-icon"
                                    onClick={handleBackToGroups}
                                    title="Back to account groups"
                                >
                                    <i className="ri-arrow-left-line" />
                                </button>
                            ) : (
                                <div className="top-clients-modal-icon">
                                    <i className="ri-bank-line" />
                                </div>
                            )}

                            <div>
                                <div className="fw-semibold">{selectedGroup || 'Bank Cash Summary'}</div>
                                <div className="d-flex align-items-center gap-2">
                                    <span className="text-muted fs-12">
                                        {periodLabel ? `${limitLabel} · ${periodLabel}` : limitLabel}
                                    </span>
                                    <Badge color="success" className="fs-11">
                                        {modalData.length} Records
                                    </Badge>
                                </div>
                            </div>
                        </div>

                        <div className="top-clients-header-actions">
                            <div className="text-muted fs-12 flex-shrink-0">
                                {modalData.length} of {totalItems} {selectedGroup ? 'parties' : 'groups'}
                            </div>
                            <button
                                type="button"
                                className="below-price-excel-btn"
                                title="Export all data"
                                onClick={handleExport}
                                disabled={!(selectedGroup ? partyRows.length : groupData.length) || partyLoading}
                            >
                                <i className="ri-file-excel-2-fill" />
                            </button>

                            <div className="top-clients-search">
                                <i className="ri-search-line text-muted" />
                                <Input
                                    type="text"
                                    bsSize="sm"
                                    placeholder={selectedGroup ? 'Search party name...' : 'Search account group...'}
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
                    {partyError ? (
                        <div className="text-center text-danger py-5">
                            <i className="ri-error-warning-line fs-2 d-block mb-2" />
                            {partyError}
                        </div>
                    ) : (
                        <CommonTable
                            ref={tableRef}
                            columns={columns}
                            data={modalData}
                            loading={Boolean(selectedGroup && partyLoading)}
                            isDark={isDark}
                            maxHeight="50vh"
                            minWidth="100%"
                            showTotals
                        />
                    )}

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

export default CashBankSummay;
