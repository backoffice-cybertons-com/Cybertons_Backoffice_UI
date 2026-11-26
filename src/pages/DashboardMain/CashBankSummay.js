import React, { useState, useMemo, useEffect } from 'react';
import { Card, CardBody, CardHeader, Col, Dropdown, DropdownItem, DropdownMenu, DropdownToggle, Table, Pagination, PaginationItem, PaginationLink } from 'reactstrap';
import { getCashBankPartyDetails } from '../../helpers/fakebackend_helper';

const formatAmount = (value) =>
    `₹${(Number(value) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;

const CashBankSummay = ({ topClientsData, topLimit, onLimitChange, periodLabel, companyId, fromDate, toDate }) => {
    const [isDropdownOpen, setDropdownOpen] = useState(false);
    const [isCustomLimit, setIsCustomLimit] = useState(false);
    const [customValue, setCustomValue] = useState(topLimit);
    const [currentPage, setCurrentPage] = useState(1);
    const [selectedGroup, setSelectedGroup] = useState(null);
    const [partyRows, setPartyRows] = useState([]);
    const [partyLoading, setPartyLoading] = useState(false);
    const [partyError, setPartyError] = useState('');
    const itemsPerPage = 5;

    const toggleDropdown = () => setDropdownOpen(!isDropdownOpen);

    useEffect(() => {
        setSelectedGroup(null);
        setPartyRows([]);
        setPartyError('');
        setCurrentPage(1);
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

    const handleGroupClick = (item) => {
        const groupName = item.account_group || item.accountGroup || item.party_name;
        if (!groupName) return;
        setCurrentPage(1);
        setSelectedGroup(groupName);
    };

    const handleBackToGroups = () => {
        setSelectedGroup(null);
        setPartyRows([]);
        setPartyError('');
        setCurrentPage(1);
    };

    const listSource = selectedGroup ? partyRows : (topClientsData || []);

    // Pagination logic
    const totalItems = listSource.length;
    const totalPages = Math.ceil(totalItems / itemsPerPage);

    const paginatedData = useMemo(() => {
        const startIndex = (currentPage - 1) * itemsPerPage;
        return listSource.slice(startIndex, startIndex + itemsPerPage);
    }, [listSource, currentPage, itemsPerPage]);

    const handlePageChange = (page) => {
        setCurrentPage(page);
    };

    const handleLimitClick = (limit) => {
        setIsCustomLimit(false);
        onLimitChange(limit);
        setCurrentPage(1); 
    };

    const handleCustomSubmit = (e) => {
        e.preventDefault();
        const val = parseInt(customValue);
        if (val > 0) {
            onLimitChange(val);
            setCurrentPage(1);
            setIsCustomLimit(false);
        }
    };

    return (
        <Col xl={3}>
            <Card className="card-height-100">
                <CardHeader className="align-items-center d-flex">
                    <h4 className="card-title mb-0 flex-grow-1">
                        {selectedGroup ? (
                            <button type="button" className="btn btn-link p-0 me-1 align-baseline" onClick={handleBackToGroups} title="Back to account groups">
                                <i className="ri-arrow-left-line"></i>
                            </button>
                        ) : null}
                        {selectedGroup || 'Cash Bank Summary'}
                        <span className="badge bg-primary-subtle text-primary fs-11 ms-2 align-middle">{periodLabel || "Period"}</span>
                    </h4>
                    <div className="flex-shrink-0 d-flex align-items-center gap-2">
                        {isCustomLimit ? (
                            <form onSubmit={handleCustomSubmit} className="d-flex gap-1 align-items-center">
                                <input 
                                    type="number" 
                                    className="form-control form-control-sm" 
                                    style={{ width: '60px' }}
                                    value={customValue}
                                    onChange={(e) => setCustomValue(e.target.value)}
                                    autoFocus
                                />
                                <button type="submit" className="btn btn-sm btn-soft-primary px-1 py-0">
                                    <i className="ri-check-line"></i>
                                </button>
                                <button type="button" className="btn btn-sm btn-soft-danger px-1 py-0" onClick={() => setIsCustomLimit(false)}>
                                    <i className="ri-close-line"></i>
                                </button>
                            </form>
                        ) : (
                            <span className="text-muted fs-12">Limit: {topLimit}</span>
                        )}
                        <Dropdown isOpen={isDropdownOpen} toggle={toggleDropdown} className="card-header-dropdown">
                            <DropdownToggle tag="a" className="text-reset dropdown-btn" role="button">
                                <span className="text-muted fs-16"><i className="mdi mdi-dots-vertical align-middle"></i></span>
                            </DropdownToggle>
                            <DropdownMenu className="dropdown-menu-end">
                                <DropdownItem onClick={() => handleLimitClick(5)} active={topLimit === 5}>Top 5</DropdownItem>
                                <DropdownItem onClick={() => handleLimitClick(50)} active={topLimit === 50}>Top 50</DropdownItem>
                                <DropdownItem onClick={() => handleLimitClick(100)} active={topLimit === 100}>Top 100</DropdownItem>
                                <DropdownItem onClick={() => setIsCustomLimit(true)}>Custom...</DropdownItem>
                                <DropdownItem divider />
                                <DropdownItem onClick={() => handleLimitClick(1000)} active={topLimit === 1000}>Show All</DropdownItem>
                            </DropdownMenu>
                        </Dropdown>
                    </div>
                </CardHeader>
                <CardBody className="d-flex flex-column">
                    <div className="table-responsive table-card flex-grow-1" style={{ minHeight: '345px' }}>
                        <Table className="table align-middle table-nowrap mb-0">
                            <thead className="table-light text-muted">
                                <tr>
                                    <th scope="col">{selectedGroup ? 'Party Name' : 'Account Group'}</th>
                                    <th scope="col" className="text-end">Debit</th>
                                    <th scope="col" className="text-end">Credit</th>
                                </tr>
                            </thead>
                            <tbody>
                                {selectedGroup && partyLoading && (
                                    <tr>
                                        <td colSpan="3" className="text-center p-4">Loading parties...</td>
                                    </tr>
                                )}
                                {selectedGroup && !partyLoading && partyError && (
                                    <tr>
                                        <td colSpan="3" className="text-center p-4 text-danger">{partyError}</td>
                                    </tr>
                                )}
                                {(!selectedGroup || (!partyLoading && !partyError)) && (paginatedData || []).map((item, index) => {
                                    const name = selectedGroup
                                        ? (item.partyName || item.party_name || 'N/A')
                                        : (item.account_group || item.party_name || 'N/A');
                                    const debit = item.debit || 0;
                                    const credit = item.credit || 0;
                                    return (
                                        <tr key={item.partyId || item.party_id || index}>
                                            <td className="fw-medium">
                                                {selectedGroup ? name : (
                                                    <button
                                                        type="button"
                                                        className="btn btn-link p-0 fw-medium text-start"
                                                        onClick={() => handleGroupClick(item)}
                                                    >
                                                        {name}
                                                    </button>
                                                )}
                                            </td>
                                            <td className="text-end">{formatAmount(debit)}</td>
                                            <td className="text-end">{formatAmount(credit)}</td>
                                        </tr>
                                    );
                                })}
                                {(!selectedGroup || (!partyLoading && !partyError)) && (!paginatedData || paginatedData.length === 0) && (
                                    <tr>
                                        <td colSpan="3" className="text-center p-4">No data available</td>
                                    </tr>
                                )}
                            </tbody>
                        </Table>
                    </div>

                    {totalItems > itemsPerPage && (selectedGroup || topLimit > itemsPerPage) && (
                        <div className="align-items-center mt-3 pt-1 justify-content-between d-flex">
                            <div className="flex-shrink-0">
                                <div className="text-muted fs-12">
                                    Showing <span className="fw-semibold">{paginatedData.length}</span> of <span className="fw-semibold">{totalItems}</span> Results
                                </div>
                            </div>
                            <Pagination className="pagination-separated pagination-sm mb-0">
                                <PaginationItem disabled={currentPage === 1}>
                                    <PaginationLink previous onClick={() => handlePageChange(currentPage - 1)} />
                                </PaginationItem>
                                
                                {(() => {
                                    const maxVisiblePages = 5;
                                    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
                                    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
                                    
                                    if (endPage - startPage + 1 < maxVisiblePages) {
                                        startPage = Math.max(1, endPage - maxVisiblePages + 1);
                                    }

                                    const pages = [];
                                    for (let i = startPage; i <= endPage; i++) {
                                        pages.push(i);
                                    }
                                    return pages.map(page => (
                                        <PaginationItem key={page} active={currentPage === page}>
                                            <PaginationLink onClick={() => handlePageChange(page)}>
                                                {page}
                                            </PaginationLink>
                                        </PaginationItem>
                                    ));
                                })()}

                                <PaginationItem disabled={currentPage === totalPages}>
                                    <PaginationLink next onClick={() => handlePageChange(currentPage + 1)} />
                                </PaginationItem>
                            </Pagination>
                        </div>
                    )}
                </CardBody>
            </Card>
        </Col>
    );
};

export default CashBankSummay;
