// import React, { useState, useMemo } from 'react';
// import { Card, CardBody, CardHeader, Col, Dropdown, DropdownItem, DropdownMenu, DropdownToggle, Table, Pagination, PaginationItem, PaginationLink } from 'reactstrap';

// const TopClients = ({ topClientsData, topLimit, onLimitChange }) => {
//     const [isDropdownOpen, setDropdownOpen] = useState(false);
//     const [isCustomLimit, setIsCustomLimit] = useState(false);
//     const [customValue, setCustomValue] = useState(topLimit);
//     const [currentPage, setCurrentPage] = useState(1);
//     const itemsPerPage = 5;

//     const toggleDropdown = () => setDropdownOpen(!isDropdownOpen);

//     // Pagination logic
//     const totalItems = topClientsData?.length || 0;
//     const totalPages = Math.ceil(totalItems / itemsPerPage);

//     const paginatedData = useMemo(() => {
//         if (!topClientsData) return [];
//         const startIndex = (currentPage - 1) * itemsPerPage;
//         return topClientsData.slice(startIndex, startIndex + itemsPerPage);
//     }, [topClientsData, currentPage, itemsPerPage]);

//     const handlePageChange = (page) => {
//         setCurrentPage(page);
//     };

//     const handleLimitClick = (limit) => {
//         setIsCustomLimit(false);
//         onLimitChange(limit);
//         setCurrentPage(1); 
//     };

//     const handleCustomSubmit = (e) => {
//         e.preventDefault();
//         const val = parseInt(customValue);
//         if (val > 0) {
//             onLimitChange(val);
//             setCurrentPage(1);
//             setIsCustomLimit(false);
//         }
//     };

//     return (
//         <Col xl={4}>
//             <Card className="card-height-100">
//                 <CardHeader className="align-items-center d-flex">
//                     <h4 className="card-title mb-0 flex-grow-1">Top Clients</h4>
//                     <div className="flex-shrink-0 d-flex align-items-center gap-2">
//                         {isCustomLimit ? (
//                             <form onSubmit={handleCustomSubmit} className="d-flex gap-1 align-items-center">
//                                 <input 
//                                     type="number" 
//                                     className="form-control form-control-sm" 
//                                     style={{ width: '60px' }}
//                                     value={customValue}
//                                     onChange={(e) => setCustomValue(e.target.value)}
//                                     autoFocus
//                                 />
//                                 <button type="submit" className="btn btn-sm btn-soft-primary px-1 py-0">
//                                     <i className="ri-check-line"></i>
//                                 </button>
//                                 <button type="button" className="btn btn-sm btn-soft-danger px-1 py-0" onClick={() => setIsCustomLimit(false)}>
//                                     <i className="ri-close-line"></i>
//                                 </button>
//                             </form>
//                         ) : (
//                             <span className="text-muted fs-12">Limit: {topLimit}</span>
//                         )}
//                         <Dropdown isOpen={isDropdownOpen} toggle={toggleDropdown} className="card-header-dropdown">
//                             <DropdownToggle tag="a" className="text-reset dropdown-btn" role="button">
//                                 <span className="text-muted fs-16"><i className="mdi mdi-dots-vertical align-middle"></i></span>
//                             </DropdownToggle>
//                             <DropdownMenu className="dropdown-menu-end">
//                                 <DropdownItem onClick={() => handleLimitClick(5)} active={topLimit === 5}>Top 5</DropdownItem>
//                                 <DropdownItem onClick={() => handleLimitClick(50)} active={topLimit === 50}>Top 50</DropdownItem>
//                                 <DropdownItem onClick={() => handleLimitClick(100)} active={topLimit === 100}>Top 100</DropdownItem>
//                                 <DropdownItem onClick={() => setIsCustomLimit(true)}>Custom...</DropdownItem>
//                                 <DropdownItem divider />
//                                 <DropdownItem onClick={() => handleLimitClick(1000)} active={topLimit === 1000}>Show All</DropdownItem>
//                             </DropdownMenu>
//                         </Dropdown>
//                     </div>
//                 </CardHeader>
//                 <CardBody className="d-flex flex-column">
//                     <div className="table-responsive table-card flex-grow-1" style={{ minHeight: '345px' }}>
//                         <Table className="table align-middle table-nowrap mb-0">
//                             <thead className="table-light text-muted">
//                                 <tr>
//                                     <th scope="col">Client Name</th>
//                                     <th scope="col" className="text-end">Total Sales</th>
//                                     <th scope="col" className="text-end">Contribution</th>
//                                 </tr>
//                             </thead>
//                             <tbody>
//                                 {(paginatedData || []).map((item, index) => (
//                                     <tr key={index}>
//                                         <td className="fw-medium">{item.client_name || item.party_name || 'N/A'}</td>
//                                         <td className="text-end">
//                                             ₹{(item.total_sales || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
//                                         </td>
//                                         <td className="text-end">
//                                             <span className="badge bg-success-subtle text-success">
//                                                 {(item.contribution_percent || 0).toFixed(2)}%
//                                             </span>
//                                         </td>
//                                     </tr>
//                                 ))}
//                                 {(!paginatedData || paginatedData.length === 0) && (
//                                     <tr>
//                                         <td colSpan="3" className="text-center p-4">No data available</td>
//                                     </tr>
//                                 )}
//                             </tbody>
//                         </Table>
//                     </div>

//                     {topLimit > itemsPerPage && totalItems > itemsPerPage && (
//                         <div className="align-items-center mt-3 pt-1 justify-content-between d-flex">
//                             <div className="flex-shrink-0">
//                                 <div className="text-muted fs-12">
//                                     Showing <span className="fw-semibold">{paginatedData.length}</span> of <span className="fw-semibold">{totalItems}</span> Results
//                                 </div>
//                             </div>
//                             <Pagination className="pagination-separated pagination-sm mb-0">
//                                 <PaginationItem disabled={currentPage === 1}>
//                                     <PaginationLink previous onClick={() => handlePageChange(currentPage - 1)} />
//                                 </PaginationItem>

//                                 {(() => {
//                                     const maxVisiblePages = 5;
//                                     let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
//                                     let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

//                                     if (endPage - startPage + 1 < maxVisiblePages) {
//                                         startPage = Math.max(1, endPage - maxVisiblePages + 1);
//                                     }

//                                     const pages = [];
//                                     for (let i = startPage; i <= endPage; i++) {
//                                         pages.push(i);
//                                     }
//                                     return pages.map(page => (
//                                         <PaginationItem key={page} active={currentPage === page}>
//                                             <PaginationLink onClick={() => handlePageChange(page)}>
//                                                 {page}
//                                             </PaginationLink>
//                                         </PaginationItem>
//                                     ));
//                                 })()}

//                                 <PaginationItem disabled={currentPage === totalPages}>
//                                     <PaginationLink next onClick={() => handlePageChange(currentPage + 1)} />
//                                 </PaginationItem>
//                             </Pagination>
//                         </div>
//                     )}
//                 </CardBody>
//             </Card>
//         </Col>
//     );
// };

// export default TopClients;

import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import { exportToExcelFrontend } from '../../utils/export/excelExport';
import { openPartyLedger } from './openPartyLedger';

const TopClients = ({
    topClientsData = [],
    topLimit = 5,
    onLimitChange,
    totalCount,
    fromDate,
    toDate
}) => {
    const [isDropdownOpen, setDropdownOpen] = useState(false);
    const [isModalOpen, setModalOpen] = useState(false);
    const [isCustomLimit, setIsCustomLimit] = useState(false);
    const [customValue, setCustomValue] = useState('10');
    const [selectedLimit, setSelectedLimit] = useState(topLimit);
    const [searchTerm, setSearchTerm] = useState('');

    const tableRef = useRef(null);
    const isDark = useSelector((state) => state.Layout?.layoutModeType) === 'dark';

    const previewLimit = 5;
    const totalItems = totalCount ?? topClientsData.length;

    useEffect(() => {
        setSelectedLimit(topLimit);
    }, [topLimit]);

    // Dashboard always displays Top 5
    const previewData = useMemo(() => {
        return topClientsData.slice(0, previewLimit);
    }, [topClientsData]);

    // Selected records inside modal (normalized for CommonTable)
    const modalData = useMemo(() => {
        const sliced = selectedLimit === 'all'
            ? topClientsData
            : topClientsData.slice(0, Number(selectedLimit));

        const mapped = sliced.map((item) => ({
            partyId: item.party_id ?? item.partyId ?? item.client_id ?? item.clientId,
            clientName: item.client_name || item.party_name || 'N/A',
            totalSales: Number(item.total_sales || 0),
            contribution: Number(item.contribution_percent || 0),
        }));

        if (!searchTerm.trim()) return mapped;

        const search = searchTerm.toLowerCase();
        return mapped.filter((item) =>
            item.clientName.toLowerCase().includes(search)
        );
    }, [topClientsData, selectedLimit, searchTerm]);

    const toggleDropdown = () => {
        setDropdownOpen(prev => !prev);
    };

    const toggleModal = () => {
        setModalOpen(prev => !prev);

        if (isModalOpen) {
            setSearchTerm('');
        }
    };

    // Select limit and open centered modal
    const handleLimitClick = (limit) => {
        setSelectedLimit(limit);
        setSearchTerm('');
        setIsCustomLimit(false);
        setDropdownOpen(false);
        setModalOpen(true);
    };

    // Custom limit
    const handleCustomSubmit = (e) => {
        e.preventDefault();

        const val = parseInt(customValue, 10);

        if (!val || val <= 0) return;

        handleLimitClick(Math.min(val, totalItems));
    };

    const formatCurrency = (value) => {
        return `₹${Number(value || 0).toLocaleString('en-IN', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })}`;
    };

    const limitLabel = selectedLimit === 'all'
        ? 'All Clients'
        : `Top ${selectedLimit} Clients`;

    const getClientName = (item) => item?.client_name || item?.party_name || 'N/A';
    const getClientId = (item) => item?.party_id ?? item?.partyId ?? item?.client_id ?? item?.clientId;

    const handleClientClick = (item) => {
        openPartyLedger({
            partyId: getClientId(item),
            partyName: getClientName(item),
            fromDate,
            toDate,
        });
    };

    const renderClientName = (item) => {
        const name = getClientName(item);
        if (!getClientId(item)) return name;
        return (
            <button
                type="button"
                className="btn btn-link p-0 fw-medium text-start"
                onClick={() => handleClientClick(item)}
                title="Open ledger"
            >
                {name}
            </button>
        );
    };

    const handleExport = () => {
        const exportSource = isModalOpen
            ? (tableRef.current?.getSortedData?.() ?? modalData)
            : topClientsData;

        if (!exportSource.length) return;

        exportToExcelFrontend({
            data: exportSource.map((item) => ({
                clientName: item.clientName ?? getClientName(item),
                totalSales: Number(item.totalSales ?? item.total_sales ?? 0),
                contribution: Number(item.contribution ?? item.contribution_percent ?? 0),
            })),
            columns: [
                { label: 'Client Name', accessor: 'clientName' },
                { label: 'Total Sales', accessor: 'totalSales', numFmt: '#,##0.00' },
                { label: 'Contribution %', accessor: 'contribution', numFmt: '0.00' },
            ],
            fileName: 'Top_Clients',
            sheetName: 'Top Clients',
            headerRows: [[isModalOpen ? `Top Clients — ${limitLabel}` : 'Top Clients — All']],
        });
    };

    const columns = useMemo(() => [
        {
            key: 'clientName',
            label: 'Client Name',
            width: '50%',
            sortType: 'string',
            totalType: 'none',
            cell: (row) => {
                const name = row.clientName || 'N/A';
                if (!row.partyId) return name;
                return (
                    <button
                        type="button"
                        className="btn btn-link p-0 fw-medium text-start"
                        onClick={() => openPartyLedger({
                            partyId: row.partyId,
                            partyName: row.clientName,
                            fromDate,
                            toDate,
                        })}
                        title="Open ledger"
                    >
                        {name}
                    </button>
                );
            },
        },
        {
            key: 'totalSales',
            label: 'Total Sales',
            width: '25%',
            align: 'right',
            sortType: 'number',
            decimals: 2,
            cell: (row) => formatCurrency(row.totalSales),
        },
        {
            key: 'contribution',
            label: 'Contribution',
            width: '25%',
            align: 'right',
            sortType: 'number',
            totalType: 'none',
            decimals: 2,
            cell: (row) => (
                <span className="badge bg-success-subtle text-success">
                    {Number(row.contribution || 0).toFixed(2)}%
                </span>
            ),
        },
    ], [fromDate, toDate]);

    // Reusable preview table rows
    const renderPreviewRows = () => {
        if (!previewData.length) {
            return (
                <tr>
                    <td colSpan="3" className="text-center p-4 text-muted">
                        No data available
                    </td>
                </tr>
            );
        }

        return previewData.map((item, index) => (
            <tr key={item.party_id ?? item.client_id ?? index}>
                <td className="fw-medium">
                    {renderClientName(item)}
                </td>

                <td className="text-end">
                    {formatCurrency(item.total_sales)}
                </td>

                <td className="text-end">
                    <span className="badge bg-success-subtle text-success">
                        {Number(item.contribution_percent || 0).toFixed(2)}%
                    </span>
                </td>
            </tr>
        ));
    };

    return (
        <>
            <Col xl={4}>
                <Card className="card-height-100">

                    {/* Dashboard Card Header */}
                    <CardHeader className="align-items-center d-flex">
                        <h4 className="card-title mb-0 flex-grow-1 d-flex align-items-center gap-2">
                            <span className="top-clients-title-icon">
                                <i className="ri-vip-crown-2-line"></i>
                            </span>
                            Top Clients
                        </h4>

                        <div className="d-flex align-items-center gap-2">

                            <Badge
                                color="primary"
                                className="bg-primary-subtle text-primary fs-11"
                            >
                                {Math.min(previewLimit, totalItems)} of {totalItems}
                            </Badge>
                            <button
                                type="button"
                                className="below-price-excel-btn"
                                title="Export all clients"
                                onClick={handleExport}
                                disabled={!topClientsData.length}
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
                                        onChange={e => setCustomValue(e.target.value)}
                                        autoFocus
                                    />

                                    <button
                                        type="submit"
                                        className="btn btn-sm btn-soft-primary px-2"
                                    >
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
                                    <DropdownItem onClick={() => handleLimitClick(5)}>
                                        Top 5
                                    </DropdownItem>

                                    <DropdownItem onClick={() => handleLimitClick(50)}>
                                        Top 50
                                    </DropdownItem>

                                    <DropdownItem onClick={() => handleLimitClick(100)}>
                                        Top 100
                                    </DropdownItem>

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

                                    <DropdownItem onClick={() => handleLimitClick('all')}>
                                        Show All
                                    </DropdownItem>
                                </DropdownMenu>
                            </Dropdown>
                        </div>
                    </CardHeader>

                    {/* Dashboard Preview */}
                    <CardBody>
                        <div className="table-responsive table-card">
                            <Table className="table align-middle table-nowrap mb-0">
                                <thead className="table-light text-muted">
                                    <tr>
                                        <th>Client Name</th>
                                        <th className="text-end">Total Sales</th>
                                        <th className="text-end">Contribution</th>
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

            {/* Centered Top Clients Modal */}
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
                                <i className="ri-user-star-line" />
                            </div>

                            <div>
                                <div className="fw-semibold">Top Clients</div>
                                <div className="d-flex align-items-center gap-2">
                                    <span className="text-muted fs-12">
                                        {limitLabel}
                                    </span>
                                    <Badge color="success" className="fs-11">
                                        {modalData.length} Records
                                    </Badge>
                                </div>
                            </div>
                        </div>

                        <div className="top-clients-header-actions">
                            <div className="text-muted fs-12 flex-shrink-0">
                                {modalData.length} of {totalItems} clients
                            </div>
                            <button
                                type="button"
                                className="below-price-excel-btn"
                                title="Export all clients"
                                onClick={handleExport}
                                disabled={!topClientsData.length}
                            >
                                <i className="ri-file-excel-2-fill" />
                            </button>

                            <div className="top-clients-search">
                                <i className="ri-search-line text-muted" />

                                <Input
                                    type="text"
                                    bsSize="sm"
                                    placeholder="Search client name..."
                                    value={searchTerm}
                                    onChange={e => setSearchTerm(e.target.value)}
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
                        isDark={isDark}
                        maxHeight="50vh"
                        minWidth="100%"
                        showTotals
                    />

                    {/* Modal Footer */}
                    <div className="top-clients-modal-footer d-flex justify-content-between align-items-center mt-3 pt-3">
                        <span className="text-muted fs-12">
                            Showing {modalData.length} records
                        </span>

                        <Button
                            color="light"
                            size="sm"
                            onClick={toggleModal}
                        >
                            Close
                        </Button>
                    </div>

                </ModalBody>
            </Modal>
        </>
    );
};

export default TopClients;
