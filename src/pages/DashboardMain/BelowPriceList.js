import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { exportToExcelFrontend } from '../../utils/export/excelExport';
import {
    Badge,
    Card,
    CardBody,
    CardHeader,
    Col,
    Dropdown,
    DropdownItem,
    DropdownMenu,
    DropdownToggle,
    Input,
    Pagination,
    PaginationItem,
    PaginationLink,
    Spinner,
    Table
} from 'reactstrap';

const formatAmt = (v) =>
    Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const formatQty = (v) =>
    Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 4 });

const formatDate = (d) =>
    d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '';

const FILTER_OPTIONS = [
    { value: 'all', label: 'All Alerts' },
    { value: 'below_cost', label: 'Below Cost Price' },
    { value: 'below_sale_price', label: 'Below Sale Price' },
];

const getAlertLabel = (row) => {
    if (row.isBelowCost && row.isBelowSellingPrice) return 'Below Cost & Sale Price';
    if (row.isBelowCost) return 'Below Cost Price';
    if (row.isBelowSellingPrice) return 'Below Sale Price';
    return row.alertType || 'Alert';
};

const getAlertBadge = (row) => {
    const label = getAlertLabel(row);
    if (row.isBelowCost) {
        return <Badge color="danger" className="fs-10">{label}</Badge>;
    }
    if (row.isBelowSellingPrice) {
        return <Badge color="warning" className="fs-10">{label}</Badge>;
    }
    return <Badge color="secondary" className="fs-10">{label}</Badge>;
};

const BelowPriceList = ({ belowPriceData, periodLabel, loading }) => {
    const [filterType, setFilterType] = useState('all');
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);
    const [activeFilters, setActiveFilters] = useState([
        'below_cost',
        'below_sale_price'
    ]);
    const [searchQuery, setSearchQuery] = useState('');

    const toggleDropdown = () => setDropdownOpen((prev) => !prev);




    const rows = useMemo(() => {
        const items = belowPriceData?.items ?? belowPriceData?.Items ?? [];
        return (items || []).map((row) => ({
            spUniqueCode: row.sp_unique_code ?? row.spUniqueCode,
            invDate: row.inv_date ?? row.invDate,
            invNo: row.inv_no ?? row.invNo ?? '',
            partyName: row.party_name ?? row.partyName ?? '',
            productName: row.product_name ?? row.productName ?? '',
            qty: Number(row.qty ?? row.Qty ?? 0),
            invoiceRate: Number(row.invoice_rate ?? row.invoiceRate ?? row.InvoiceRate ?? 0),
            costPrice: Number(row.cost_price ?? row.costPrice ?? row.CostPrice ?? 0),
            sellingPrice: Number(row.selling_price ?? row.sellingPrice ?? row.SellingPrice ?? 0),
            lossVsCost: Number(row.loss_vs_cost ?? row.lossVsCost ?? row.LossVsCost ?? 0),
            diffVsSellingPrice: Number(row.diff_vs_selling_price ?? row.diffVsSellingPrice ?? row.DiffVsSellingPrice ?? 0),
            isBelowCost: row.is_below_cost ?? row.isBelowCost ?? row.IsBelowCost ?? false,
            isBelowSellingPrice: row.is_below_selling_price ?? row.isBelowSellingPrice ?? row.IsBelowSellingPrice ?? false,
            alertType: row.alert_type ?? row.alertType ?? row.AlertType ?? '',
        }));
    }, [belowPriceData]);

    const summary = useMemo(() => {
        const apiSummary = belowPriceData?.summary ?? belowPriceData;

        return {
            belowCostCount: Number(
                apiSummary?.below_cost_count ??
                apiSummary?.belowCostCount ??
                rows.filter(r => r.isBelowCost).length
            ),
            belowSalePriceCount: Number(
                apiSummary?.below_sale_price_count ??
                apiSummary?.belowSalePriceCount ??
                rows.filter(r => r.isBelowSellingPrice).length
            ),
            totalCount: Number(
                apiSummary?.total_count ??
                apiSummary?.totalCount ??
                rows.length
            )
        };
    }, [belowPriceData, rows]);
    const filteredRows = useMemo(() => {
        let data = [...rows];

        const costOn = activeFilters.includes('below_cost');
        const saleOn = activeFilters.includes('below_sale_price');

        if (costOn && saleOn) {
            data = data.filter((row) => row.isBelowCost && row.isBelowSellingPrice);
        } else if (costOn) {
            data = data.filter((row) => row.isBelowCost);
        } else if (saleOn) {
            data = data.filter((row) => row.isBelowSellingPrice);
        }

        const q = searchQuery.trim().toLowerCase();

        if (q) {
            data = data.filter(row =>
                row.invNo.toLowerCase().includes(q) ||
                row.partyName.toLowerCase().includes(q) ||
                row.productName.toLowerCase().includes(q)
            );
        }

        return data;
    }, [rows, activeFilters, searchQuery]);

    const totalPages = Math.max(1, Math.ceil(filteredRows.length / itemsPerPage));
    const paginatedRows = filteredRows.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    const activeFilterLabel = FILTER_OPTIONS.find((f) => f.value === filterType)?.label || 'All Alerts';

    const handleFilterChange = (value) => {
        setActiveFilters((prev) => (
            prev.includes(value)
                ? prev.filter((item) => item !== value)
                : [...prev, value]
        ));
        setCurrentPage(1);
    };
    const handleSearchChange = (e) => {
        setSearchQuery(e.target.value);
        setCurrentPage(1);
    };

    const handleExport = () => {
        if (!filteredRows.length) return;

        const exportRows = filteredRows.map((row) => ({
            date: formatDate(row.invDate),
            invNo: row.invNo || '',
            partyName: row.partyName || '',
            productName: row.productName || '',
            qty: row.qty,
            invoiceRate: row.invoiceRate,
            costPrice: row.costPrice,
            sellingPrice: row.sellingPrice,
            alert: getAlertLabel(row),
        }));

        exportToExcelFrontend({
            data: exportRows,
            columns: [
                { label: 'Date', accessor: 'date' },
                { label: 'Invoice No', accessor: 'invNo' },
                { label: 'Customer', accessor: 'partyName' },
                { label: 'Product', accessor: 'productName' },
                { label: 'Qty', accessor: 'qty', numFmt: '#,##0.00' },
                { label: 'Invoice Rate', accessor: 'invoiceRate', numFmt: '#,##0.00' },
                { label: 'Cost Price', accessor: 'costPrice', numFmt: '#,##0.00' },
                { label: 'Sale Price', accessor: 'sellingPrice', numFmt: '#,##0.00' },
                { label: 'Alert', accessor: 'alert' },
            ],
            fileName: 'Below_Price_Sales_Invoices',
            sheetName: 'Below Price Sales',
            headerRows: [[`Below Price Sales Invoices${periodLabel ? ` — ${periodLabel}` : ''}`]],
        });
    };

    return (
        <Col xl={12}>
            <Card className="card-height-100 overflow-hidden">




                <CardHeader className="d-flex align-items-center justify-content-between gap-2 flex-wrap py-2 border-bottom-dashed">

                    <div className="flex-grow-1">
                        <h4 className="card-title mb-0 fs-14">
                            Below Price Sales Invoices
                        </h4>
                      
                    </div>

                    <div className="d-flex align-items-center gap-2 flex-wrap">
                        <button
                            type="button"
                            className="below-price-excel-btn"
                            title="Export filtered invoices"
                            onClick={handleExport}
                            disabled={!filteredRows.length}
                        >
                            <i className="ri-file-excel-2-fill" />
                        </button>

                        <button
                            type="button"
                            className={`price-filter-pill danger ${activeFilters.includes('below_cost') ? 'active' : ''}`}
                            onClick={() => handleFilterChange('below_cost')}
                        >
                            <span className="price-pill-dot"></span>
                            <span>Below Cost Price</span>
                            <strong>{summary.belowCostCount}</strong>
                        </button>

                        <button
                            type="button"
                            className={`price-filter-pill warning ${activeFilters.includes('below_sale_price') ? 'active' : ''}`}
                            onClick={() => handleFilterChange('below_sale_price')}
                        >
                            <span className="price-pill-dot"></span>
                            <span>Below Sale Price</span>
                            <strong>{summary.belowSalePriceCount}</strong>
                        </button>
                        <div className="search-box" style={{ width: '230px' }}>
                            <Input
                                type="text"
                                className="form-control form-control-sm"
                                placeholder="Search invoice, customer..."
                                value={searchQuery}
                                onChange={handleSearchChange}
                                style={{ borderRadius: '25px' }}
                            />
                            <i className="ri-search-line search-icon"></i>
                        </div>


                    </div>
                </CardHeader>

                <CardBody className="p-3 d-flex flex-column">

                    <div className="table-responsive table-card flex-grow-1" style={{ position: 'relative' }}>
                        {loading && (
                            <div className="position-absolute top-0 start-0 w-100 h-100 d-flex justify-content-center align-items-center bg-white bg-opacity-75" style={{ zIndex: 10 }}>
                                <Spinner color="primary" size="sm" />
                            </div>
                        )}

                        <div className="table-responsive below-price-table-wrapper">
                            <Table className="table align-middle mb-0 below-price-table">
                                <thead>
                                    <tr>
                                        <th>Date</th>
                                        <th>Invoice No</th>
                                        <th>Customer</th>
                                        <th>Product</th>
                                        <th className="text-end">Qty</th>
                                        <th className="text-end">Invoice Rate</th>
                                        <th className="text-end">Cost Price</th>
                                        <th className="text-end">Sale Price</th>
                                        <th>Alert</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {paginatedRows.length > 0 ? (
                                        paginatedRows.map((row, idx) => (
                                            <tr key={`${row.spUniqueCode}-${idx}`}>
                                                <td className="text-nowrap text-muted">
                                                    {formatDate(row.invDate)}
                                                </td>

                                                <td className="text-nowrap">
                                                    {row.spUniqueCode ? (
                                                        <Link
                                                            to={`/sales-order/edit/${row.spUniqueCode}?view=true`}
                                                            target="_blank"
                                                            className="invoice-link"
                                                        >
                                                            {row.invNo || 'View'}
                                                            <i className="ri-external-link-line ms-1 invoice-external-icon" />
                                                        </Link>
                                                    ) : (
                                                        <span className="text-muted">
                                                            {row.invNo || '—'}
                                                        </span>
                                                    )}
                                                </td>

                                                <td>
                                                    <span
                                                        className="table-primary-text text-truncate d-inline-block"
                                                        style={{ maxWidth: '150px' }}
                                                        title={row.partyName}
                                                    >
                                                        {row.partyName || '—'}
                                                    </span>
                                                </td>

                                                <td>
                                                    <span
                                                        className="product-name text-truncate d-inline-block"
                                                        style={{ maxWidth: '230px' }}
                                                        title={row.productName}
                                                    >
                                                        {row.productName || '—'}
                                                    </span>
                                                </td>

                                                <td className="text-end text-nowrap">
                                                    {formatQty(row.qty)}
                                                </td>

                                                <td className="text-end text-nowrap">
                                                    <span className="invoice-rate">
                                                        {formatAmt(row.invoiceRate)}
                                                    </span>
                                                </td>

                                                <td className="text-end text-nowrap">
                                                    <span className={row.isBelowCost
                                                        ? 'price-cost-alert'
                                                        : 'price-normal'}>
                                                        {formatAmt(row.costPrice)}
                                                    </span>
                                                </td>

                                                <td className="text-end text-nowrap">
                                                    <span className={row.isBelowSellingPrice
                                                        ? 'price-sale-alert'
                                                        : 'price-normal'}>
                                                        {formatAmt(row.sellingPrice)}
                                                    </span>
                                                </td>

                                                <td className="text-nowrap">
                                                    {getAlertBadge(row)}
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="9" className="text-center py-5">
                                                <div className="empty-table-state">
                                                    <i className="ri-file-search-line fs-2 text-muted mb-2" />
                                                    <div className="fw-medium text-muted">
                                                        {loading
                                                            ? 'Fetching data...'
                                                            : 'No price alerts found'}
                                                    </div>
                                                    <small className="text-muted">
                                                        No invoices found where sale rate is below
                                                        cost or standard sale price.
                                                    </small>
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </Table>
                        </div>

                        {/* <Table className="table-sm table-nowrap align-middle mb-0" style={{ fontSize: '12px' }}>
                            <thead className="table-light text-muted fs-11">
                                <tr>
                                    <th>Date</th>
                                    <th>Invoice No</th>
                                    <th>Customer</th>
                                    <th>Product</th>
                                    <th className="text-end">Qty</th>
                                    <th className="text-end">Invoice Rate</th>
                                    <th className="text-end">Cost Price</th>
                                    <th className="text-end">Sale Price</th>
                                    <th>Alert</th>
                                </tr>
                            </thead>
                            <tbody>
                                {paginatedRows.length > 0 ? paginatedRows.map((row, idx) => (
                                    <tr key={`${row.spUniqueCode}-${idx}`}>
                                        <td>{formatDate(row.invDate)}</td>
                                        <td>
                                            {row.spUniqueCode ? (
                                                <Link
                                                    to={`/sales-order/edit/${row.spUniqueCode}?view=true`}
                                                    target="_blank"
                                                    className="text-primary fw-medium"
                                                >
                                                    {row.invNo || 'View'}
                                                </Link>
                                            ) : (
                                                row.invNo || '—'
                                            )}
                                        </td>
                                        <td className="text-truncate" style={{ maxWidth: '140px' }} title={row.partyName}>
                                            {row.partyName || '—'}
                                        </td>
                                        <td className="text-truncate" style={{ maxWidth: '160px' }} title={row.productName}>
                                            {row.productName || '—'}
                                        </td>
                                        <td className="text-end">{formatQty(row.qty)}</td>
                                        <td className="text-end fw-semibold">{formatAmt(row.invoiceRate)}</td>
                                        <td className={`text-end ${row.isBelowCost ? 'text-danger fw-semibold' : ''}`}>
                                            {formatAmt(row.costPrice)}
                                        </td>
                                        <td className={`text-end ${row.isBelowSellingPrice ? 'text-warning fw-semibold' : ''}`}>
                                            {formatAmt(row.sellingPrice)}
                                        </td>
                                        <td>{getAlertBadge(row)}</td>
                                    </tr>
                                )) : (
                                    <tr>
                                        <td colSpan="9" className="text-center py-5 text-muted fs-12">
                                            {loading ? 'Fetching data...' : 'No invoices found where sale rate is below cost or standard sale price.'}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </Table> */}
                    </div>

                    {filteredRows.length > 0 && (
                        <div className="below-price-footer">
                            <div className="text-muted fs-11">
                                Showing <span className="fw-semibold">{paginatedRows.length}</span> of{' '}
                                <span className="fw-semibold">{filteredRows.length}</span> line items
                                {summary.totalCount > filteredRows.length && filterType === 'all' && !searchQuery && (
                                    <span> ({summary.totalCount} total)</span>
                                )}
                            </div>
                            <div className="d-flex align-items-center gap-2 flex-wrap justify-content-end">
                                <Link to="/reports/below-price-sales" className="text-primary fs-11 text-decoration-underline">
                                    View Full Report
                                </Link>
                                <Pagination className="pagination-separated pagination-sm mb-0">
                                    <PaginationItem disabled={currentPage === 1}>
                                        <PaginationLink previous onClick={() => setCurrentPage((prev) => prev - 1)} />
                                    </PaginationItem>
                                    {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                                        const start = Math.max(1, Math.min(currentPage - 2, totalPages - 4));
                                        const page = start + i;
                                        if (page > totalPages) return null;
                                        return (
                                            <PaginationItem key={page} active={currentPage === page}>
                                                <PaginationLink onClick={() => setCurrentPage(page)}>
                                                    {page}
                                                </PaginationLink>
                                            </PaginationItem>
                                        );
                                    })}
                                    <PaginationItem disabled={currentPage === totalPages}>
                                        <PaginationLink next onClick={() => setCurrentPage((prev) => prev + 1)} />
                                    </PaginationItem>
                                </Pagination>
                            </div>
                        </div>
                    )}
                </CardBody>
            </Card>
        </Col>
    );
};

export default BelowPriceList;
