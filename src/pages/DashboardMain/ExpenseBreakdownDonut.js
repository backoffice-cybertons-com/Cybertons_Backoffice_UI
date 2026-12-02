import React, { useState, useMemo } from 'react';
import ReactApexChart from "react-apexcharts";
import {
    Card,
    CardBody,
    CardHeader,
    Col,
    Row,
    UncontrolledTooltip,
    Modal,
    ModalHeader,
    ModalBody,
    Badge,
    Button,
    Input,
} from 'reactstrap';
import Select from "react-select";
import { useSelector } from "react-redux";
import getChartColorsArray from "../../Components/Common/ChartsDynamicColor";

const formatAmt = (num) =>
    Number(num || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const formatQty = (num) =>
    Number(num || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 4 });

const getItemAmount = (item) =>
    parseFloat(item?.total_amount || item?.Total_Amount || item?.totalAmount || item?.amount || item?.TotalAmount || 0) || 0;

const getSubGroupName = (item) => {
    const raw = item?.sub_group ?? item?.Sub_Group ?? item?.subGroup ?? item?.SubGroup;
    const name = String(raw ?? '').trim();
    return name || 'Ungrouped';
};

const getPartyTypeName = (item) => {
    const raw = item?.party_type ?? item?.PartyType ?? item?.Party_Type ?? item?.partyType;
    const name = String(raw ?? '').trim();
    return name || 'Unknown';
};

const getAccountLabel = (item) =>
    item?.category || item?.Category || item?.party_type || item?.PartyType || 'Unknown';

const sortByAbsAmount = (list) =>
    [...list].sort((a, b) => Math.abs(getItemAmount(b)) - Math.abs(getItemAmount(a)));

const PREVIEW_LIMIT = 6;

const ExpenseBreakdownDonut = ({ expenseData, totalQtySold, partyTypesList, selectedPartyTypes, onPartyTypesChange, dataColors, loading }) => {
    const [viewMode, setViewMode] = useState("chart");
    const [expandedGroups, setExpandedGroups] = useState({});
    const [isModalOpen, setModalOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const layoutModeType = useSelector((state) => state.Layout?.layoutModeType);
    const isDarkMode = layoutModeType === 'dark';
    const centerLabelColor = isDarkMode ? '#f3f6f9' : '#212529';
    const chartColors = getChartColorsArray(dataColors);

    const { series, labels } = useMemo(() => {
        if (!expenseData || !Array.isArray(expenseData)) {
            return { series: [], labels: [] };
        }

        return {
            series: expenseData.map((item) => getItemAmount(item)),
            labels: expenseData.map((item) => getAccountLabel(item)),
        };
    }, [expenseData]);

    const nestByPartyType = (selectedPartyTypes?.length || 0) > 1;

    const groupedData = useMemo(() => {
        if (!expenseData || !Array.isArray(expenseData)) return [];
        const groups = new Map();
        expenseData.forEach((item) => {
            const key = getSubGroupName(item);
            if (!groups.has(key)) {
                groups.set(key, { category: key, sub_group: key, total_amount: 0, accounts: [] });
            }
            const group = groups.get(key);
            group.total_amount += getItemAmount(item);
            group.accounts.push(item);
        });
        return sortByAbsAmount(
            Array.from(groups.values()).map((group) => ({
                ...group,
                accounts: sortByAbsAmount(group.accounts),
            }))
        );
    }, [expenseData]);

    const groupedByPartyType = useMemo(() => {
        if (!expenseData || !Array.isArray(expenseData)) return [];
        const types = new Map();
        expenseData.forEach((item) => {
            const typeName = getPartyTypeName(item);
            const subName = getSubGroupName(item);
            if (!types.has(typeName)) {
                types.set(typeName, { party_type: typeName, total_amount: 0, groups: new Map() });
            }
            const type = types.get(typeName);
            const amount = getItemAmount(item);
            type.total_amount += amount;
            if (!type.groups.has(subName)) {
                type.groups.set(subName, { category: subName, sub_group: subName, total_amount: 0, accounts: [] });
            }
            const group = type.groups.get(subName);
            group.total_amount += amount;
            group.accounts.push(item);
        });

        const selectedOrder = (selectedPartyTypes || []).map((pt) => String(pt.value || '').toLowerCase());
        return Array.from(types.values())
            .map((type) => ({
                party_type: type.party_type,
                total_amount: type.total_amount,
                groups: sortByAbsAmount(
                    Array.from(type.groups.values()).map((group) => ({
                        ...group,
                        accounts: sortByAbsAmount(group.accounts),
                    }))
                ),
            }))
            .sort((a, b) => {
                const ia = selectedOrder.indexOf(String(a.party_type).toLowerCase());
                const ib = selectedOrder.indexOf(String(b.party_type).toLowerCase());
                if (ia !== -1 && ib !== -1) return ia - ib;
                if (ia !== -1) return -1;
                if (ib !== -1) return 1;
                return Math.abs(b.total_amount) - Math.abs(a.total_amount);
            });
    }, [expenseData, selectedPartyTypes]);

    const legendItems = useMemo(() => {
        if (!expenseData || !Array.isArray(expenseData)) return [];
        const total = expenseData.reduce((sum, item) => sum + Math.abs(getItemAmount(item)), 0);
        return expenseData.map((item, index) => {
            const amount = getItemAmount(item);
            return {
                index,
                label: getAccountLabel(item),
                amount,
                percentage: total > 0 ? ((Math.abs(amount) / total) * 100).toFixed(1) : '0.0',
                color: chartColors[index % chartColors.length],
            };
        });
    }, [expenseData, chartColors]);

    const previewItems = legendItems.slice(0, PREVIEW_LIMIT);
    const remainingCount = Math.max(legendItems.length - PREVIEW_LIMIT, 0);
    const chartTotal = series.reduce((a, b) => a + Math.abs(b), 0);

    const matchesSearch = (text) => {
        if (!searchTerm.trim()) return true;
        return String(text || '').toLowerCase().includes(searchTerm.trim().toLowerCase());
    };

    const filteredList = useMemo(() => {
        if (!searchTerm.trim() || !expenseData) return expenseData || [];
        return expenseData.filter((item) =>
            matchesSearch(getAccountLabel(item)) ||
            matchesSearch(getSubGroupName(item)) ||
            matchesSearch(getPartyTypeName(item))
        );
     }, [expenseData, searchTerm]);

    const filteredLegendItems = useMemo(() => {
        if (!searchTerm.trim()) return legendItems;
        return legendItems.filter((item) => matchesSearch(item.label));
     }, [legendItems, searchTerm]);

    const filteredGroupedData = useMemo(() => {
        if (!searchTerm.trim()) return groupedData;
        return groupedData
            .map((group) => ({
                ...group,
                accounts: (group.accounts || []).filter((account) =>
                    matchesSearch(getAccountLabel(account)) || matchesSearch(getSubGroupName(account))
                ),
            }))
            .filter((group) =>
                matchesSearch(group.category) ||
                matchesSearch(group.sub_group) ||
                (group.accounts && group.accounts.length > 0)
            );
     }, [groupedData, searchTerm]);

    const filteredGroupedByPartyType = useMemo(() => {
        if (!searchTerm.trim()) return groupedByPartyType;
        return groupedByPartyType
            .map((typeItem) => {
                const groups = (typeItem.groups || [])
                    .map((group) => ({
                        ...group,
                        accounts: (group.accounts || []).filter((account) =>
                            matchesSearch(getAccountLabel(account)) ||
                            matchesSearch(getSubGroupName(account)) ||
                            matchesSearch(getPartyTypeName(account))
                        ),
                    }))
                    .filter((group) =>
                        matchesSearch(group.category) ||
                        matchesSearch(group.sub_group) ||
                        (group.accounts && group.accounts.length > 0)
                    );
                return { ...typeItem, groups };
            })
            .filter((typeItem) =>
                matchesSearch(typeItem.party_type) || (typeItem.groups && typeItem.groups.length > 0)
            );
     }, [groupedByPartyType, searchTerm]);

    const toggleGroup = (groupName) => {
        setExpandedGroups((prev) => ({ ...prev, [groupName]: !prev[groupName] }));
    };

    const toggleModal = () => {
        setModalOpen((prev) => !prev);
        if (isModalOpen) {
            setSearchTerm('');
        }
    };

    const openModal = () => {
        setSearchTerm('');
        setModalOpen(true);
    };

    const getChartOptions = (height) => ({
        labels: labels,
        chart: {
            type: "donut",
            height,
            animations: {
                enabled: false,
                animateGradually: { enabled: false },
                dynamicAnimation: { enabled: false },
            },
        },
        plotOptions: {
            pie: {
                donut: {
                    size: "72%",
                    labels: {
                        show: true,
                        name: {
                            show: true,
                            fontSize: '11px',
                            offsetY: -6,
                            color: centerLabelColor,
                        },
                        value: {
                            show: true,
                            fontSize: '13px',
                            fontWeight: 600,
                            offsetY: 6,
                            color: centerLabelColor,
                            formatter: (val) => `₹${formatAmt(val)}`,
                        },
                        total: {
                            show: true,
                            label: 'Total',
                            fontSize: '11px',
                            fontWeight: 700,
                            color: centerLabelColor,
                            formatter: () => `₹${formatAmt(chartTotal)}`,
                        },
                    },
                },
            },
        },
        dataLabels: {
            enabled: false,
        },
        legend: {
            show: false,
        },
        stroke: {
            show: true,
            width: 2,
            colors: ["#fff"],
        },
        colors: chartColors,
        tooltip: {
            enabled: true,
            y: {
                formatter: (val) => {
                    const total = series.reduce((a, b) => a + b, 0);
                    const percentage = total > 0 ? ((val / total) * 100).toFixed(1) : 0;
                    return "₹" + (parseFloat(val) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 }) + " (" + percentage + "%)";
                },
            },
        },
    });

    const viewToggle = (
        <div className="btn-group" role="group">
            <button
                type="button"
                className={`btn btn-sm shadow-none ${viewMode === 'chart' ? 'btn-primary' : 'btn-soft-primary'}`}
                onClick={() => setViewMode('chart')}
                title="Chart View"
            >
                <i className="ri-donut-chart-fill"></i>
            </button>
            <button
                type="button"
                className={`btn btn-sm shadow-none ${viewMode === 'list' ? 'btn-primary' : 'btn-soft-primary'}`}
                onClick={() => setViewMode('list')}
                title="List View"
            >
                <i className="ri-list-check"></i>
            </button>
            <button
                type="button"
                className={`btn btn-sm shadow-none ${viewMode === 'group' ? 'btn-primary' : 'btn-soft-primary'}`}
                onClick={() => setViewMode('group')}
                title="Group Wise"
            >
                <i className="ri-node-tree"></i>
            </button>
        </div>
    );

    const renderLegendList = (items) => (
        <ul className="list-unstyled mb-0 expense-legend-list">
            {items.map((item) => (
                <li key={item.index} className="expense-legend-item">
                    <div className="expense-legend-name">
                        <span className="expense-legend-dot" style={{ backgroundColor: item.color }}></span>
                        <span className="expense-legend-label" title={item.label}>{item.label}</span>
                    </div>
                    <span className="expense-legend-amount">₹{formatAmt(Math.abs(item.amount))}</span>
                    <span className="expense-legend-pct">{item.percentage}%</span>
                </li>
            ))}
        </ul>
    );

    const renderDetailTable = (idPrefix, tableSource) => {
        const tableData = viewMode === 'group'
            ? (nestByPartyType
                ? (tableSource?.groupedByPartyType ?? groupedByPartyType)
                : (tableSource?.groupedData ?? groupedData))
            : (tableSource?.list ?? expenseData);
        if (!tableData || tableData.length === 0) {
            return (
                <tr>
                    <td colSpan="4" className="text-center py-4 text-muted">No data found</td>
                </tr>
            );
        }
        const total = tableData.reduce((sum, item) => sum + Math.abs(getItemAmount(item)), 0);
        const soldQty = Number(totalQtySold || 0);
        const qtyRatio = (amount) =>
            soldQty > 0 ? Math.abs(amount) / soldQty : 0;
        const amountCells = (amount, tipId, muted) => {
            const percentage = total > 0 ? ((Math.abs(amount) / total) * 100).toFixed(1) : 0;
            return [
                <td key={`${tipId}-qty`} className={`text-end ${muted ? 'text-muted' : ''}`} id={tipId}>
                    {soldQty > 0 ? formatQty(qtyRatio(amount)) : '-'}
                    <UncontrolledTooltip placement="top" target={tipId}>
                        {formatAmt(Math.abs(amount))} / {formatQty(soldQty)} (amount ÷ total qty sold)
                    </UncontrolledTooltip>
                </td>,
                <td key={`${tipId}-amt`} className={`text-end ${muted ? 'text-muted' : 'fw-medium'}`}>
                    ₹{formatAmt(Math.abs(amount))}
                    {amount < 0 && <span className="text-danger ms-1">(Dr)</span>}
                </td>,
                <td key={`${tipId}-pct`} className="text-end text-muted">{percentage}%</td>
            ];
        };
        const expandBtn = (expanded, onClick, title) => (
            <button
                type="button"
                className="btn btn-sm btn-soft-secondary p-0 me-1 d-inline-flex align-items-center justify-content-center"
                style={{ width: '18px', height: '18px', minWidth: '18px' }}
                onClick={onClick}
                title={title}
            >
                <i className={expanded ? 'ri-subtract-line' : 'ri-add-line'} style={{ fontSize: '12px' }}></i>
            </button>
        );
        const rows = [];
        const pushAccountRows = (accounts, keyPrefix) => {
            (accounts || []).forEach((account, accIdx) => {
                rows.push(
                    <tr key={`${keyPrefix}-acc-${accIdx}`}>
                        <td>
                            <div className="d-flex align-items-center ps-4">
                                <span className="text-muted">{getAccountLabel(account)}</span>
                            </div>
                        </td>
                        {amountCells(getItemAmount(account), `${keyPrefix}-acc-${accIdx}`, true)}
                    </tr>
                );
            });
        };

        if (viewMode === 'group' && nestByPartyType) {
            tableData.forEach((typeItem, typeIdx) => {
                const typeKey = `type:${typeItem.party_type}`;
                const typeExpanded = expandedGroups[typeKey] !== false;
                rows.push(
                    <tr key={typeKey} className="table-light fw-bold">
                        <td>
                            <div className="d-flex align-items-center">
                                {expandBtn(
                                    typeExpanded,
                                    () => toggleGroup(typeKey),
                                    typeExpanded ? 'Hide groups' : 'Show groups'
                                )}
                                <div className="flex-shrink-0 me-2" style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: chartColors[typeIdx % chartColors.length] }}></div>
                                <span className="flex-grow-1">{typeItem.party_type}</span>
                            </div>
                        </td>
                        {amountCells(getItemAmount(typeItem), `${idPrefix}-qty-type-${typeIdx}`, false)}
                    </tr>
                );
                if (!typeExpanded) return;
                (typeItem.groups || []).forEach((group, groupIdx) => {
                    const groupName = group.sub_group || group.category || 'Ungrouped';
                    const groupKey = `group:${typeItem.party_type}|${groupName}`;
                    const groupExpanded = !!expandedGroups[groupKey];
                    rows.push(
                        <tr key={groupKey} className="fw-medium">
                            <td>
                                <div className="d-flex align-items-center ps-3">
                                    {expandBtn(
                                        groupExpanded,
                                        () => toggleGroup(groupKey),
                                        groupExpanded ? 'Hide accounts' : 'Show accounts'
                                    )}
                                    <div className="flex-shrink-0 me-2" style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: chartColors[(typeIdx + groupIdx + 1) % chartColors.length] }}></div>
                                    <span className="flex-grow-1">{groupName}</span>
                                </div>
                            </td>
                            {amountCells(getItemAmount(group), `${idPrefix}-qty-type-${typeIdx}-grp-${groupIdx}`, false)}
                        </tr>
                    );
                    if (groupExpanded) {
                        pushAccountRows(group.accounts, `${idPrefix}-qty-type-${typeIdx}-grp-${groupIdx}`);
                    }
                });
            });
        } else {
            tableData.forEach((item, index) => {
                const amount = getItemAmount(item);
                const groupName = item.sub_group || item.category || 'Ungrouped';
                const isExpanded = viewMode === 'group' && !!expandedGroups[groupName];
                const label = viewMode === 'group' ? groupName : getAccountLabel(item);
                rows.push(
                    <tr key={index} className={viewMode === 'group' ? 'fw-medium' : ''}>
                        <td>
                            <div className="d-flex align-items-center">
                                {viewMode === 'group' && expandBtn(
                                    isExpanded,
                                    () => toggleGroup(groupName),
                                    isExpanded ? 'Hide accounts' : 'Show accounts'
                                )}
                                <div className="flex-shrink-0 me-2" style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: chartColors[index % chartColors.length] }}></div>
                                <span className="flex-grow-1 text-truncate" title={label}>{label}</span>
                            </div>
                        </td>
                        {amountCells(amount, `${idPrefix}-qty-${viewMode}-${index}`, false)}
                    </tr>
                );
                if (viewMode === 'group' && isExpanded) {
                    pushAccountRows(item.accounts, `${idPrefix}-qty-${viewMode}-${index}`);
                }
            });
        }
        rows.push(
            <tr key="total" className="table-light fw-bold border-top-dashed">
                <td className="ps-4">Total</td>
                <td className="text-end" id={`${idPrefix}-qty-total-${viewMode}`}>
                    {soldQty > 0 ? formatQty(qtyRatio(total)) : '-'}
                    <UncontrolledTooltip placement="top" target={`${idPrefix}-qty-total-${viewMode}`}>
                        {formatAmt(total)} / {formatQty(soldQty)} (amount ÷ total qty sold)
                    </UncontrolledTooltip>
                </td>
                <td className="text-end">
                    ₹{formatAmt(total)}
                </td>
                <td className="text-end"></td>
            </tr>
        );
        return rows;
    };

    const renderTable = (idPrefix, height, tableSource) => (
        <div className="table-responsive top-clients-table-wrapper" style={height ? { height, maxHeight: height } : undefined}>
            <table className="table table-sm table-nowrap align-middle mb-0 top-clients-table">
                <thead className="table-light sticky-top">
                    <tr>
                        <th scope="col">{viewMode === 'group' ? 'Group' : 'Category'}</th>
                        <th scope="col" className="text-end">Qty</th>
                        <th scope="col" className="text-end">Amount</th>
                        <th scope="col" className="text-end">%</th>
                    </tr>
                </thead>
                <tbody>
                    {renderDetailTable(idPrefix, tableSource)}
                </tbody>
            </table>
        </div>
    );

    const fullscreenButton = (
        <button
            type="button"
            className="btn btn-sm btn-soft-primary shadow-none"
            onClick={openModal}
            title="Full Screen"
        >
            <i className="ri-fullscreen-line"></i>
        </button>
    );

    const modalSearch = (
        <div className="top-clients-search">
            <i className="ri-search-line text-muted" />
            <Input
                type="text"
                bsSize="sm"
                placeholder="Search category..."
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
    );

    const modalTableSource = {
        list: filteredList,
        groupedData: filteredGroupedData,
        groupedByPartyType: filteredGroupedByPartyType,
    };

    const emptyState = (
        <div className="d-flex flex-column justify-content-center align-items-center expense-breakdown-split">
            <div className="text-muted">No expense data found for selected filters</div>
        </div>
    );

    return (
        <>
            <Col xl={5}>
                <Card className="card-height-100">
                    <CardHeader className="align-items-center d-flex border-bottom-dashed">
                        <h4 className="card-title mb-0 flex-grow-1 d-flex align-items-center gap-2">
                            <span className="top-clients-title-icon">
                                <i className="ri-pie-chart-2-line"></i>
                            </span>
                            Expense Breakdown
                        </h4>
                        <div className="flex-shrink-0 d-flex gap-2 align-items-center">
                            {viewToggle}
                            {fullscreenButton}
                            <div style={{ minWidth: '130px' }}>
                                <Select
                                    isMulti
                                    name="partyTypes"
                                    options={partyTypesList?.map(pt => ({
                                        label: pt.partyTypeName || pt.PartyTypeName,
                                        value: pt.partyTypeName || pt.PartyTypeName
                                    })) || []}
                                    value={selectedPartyTypes}
                                    onChange={onPartyTypesChange}
                                    placeholder="Party Types"
                                    classNamePrefix="react-select"
                                    styles={{
                                        control: (base) => ({
                                            ...base,
                                            minHeight: '30px',
                                            fontSize: '11px',
                                            borderColor: '#e9ebec'
                                        }),
                                        multiValue: (base) => ({
                                            ...base,
                                            backgroundColor: '#eff2f7',
                                        }),
                                        menu: (base) => ({
                                            ...base,
                                            zIndex: 9999
                                        })
                                    }}
                                />
                            </div>
                        </div>
                    </CardHeader>
                    <CardBody className="expense-breakdown-body">
                        <div id="expense-breakdown-charts" dir="ltr">
                            {loading ? (
                                <div className="d-flex justify-content-center align-items-center expense-breakdown-split">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                </div>
                            ) : series.length === 0 ? (
                                emptyState
                            ) : viewMode === 'chart' ? (
                                <Row className="align-items-center g-2 expense-breakdown-split">
                                    <Col md={6}>
                                        <ReactApexChart
                                            key={`expense-donut-${selectedPartyTypes?.length || 0}`}
                                            options={getChartOptions(232)}
                                            series={series}
                                            type="donut"
                                            height="232"
                                            className="apex-charts expense-donut-wrap"
                                        />
                                    </Col>
                                    <Col md={6}>
                                        <div className="d-flex flex-column h-100">
                                            {renderLegendList(previewItems)}
                                            <button
                                                type="button"
                                                className="btn btn-soft-primary btn-sm w-100 mt-2 expense-view-all-btn"
                                                onClick={openModal}
                                            >
                                                View All{remainingCount > 0 ? ` (+${remainingCount})` : ''}
                                            </button>
                                        </div>
                                    </Col>
                                </Row>
                            ) : (
                                renderTable('exp-card', '248px')
                            )}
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
                modalClassName="top-clients-modal expense-breakdown-modal"
                contentClassName="border-0 shadow-lg"
            >
                <ModalHeader toggle={toggleModal} className="top-clients-modal-header">
                    <div className="top-clients-modal-header-inner">
                        <div className="d-flex align-items-center gap-2 flex-shrink-0">
                            <div className="top-clients-modal-icon">
                                <i className="ri-pie-chart-2-line" />
                            </div>
                            <div>
                                <div className="fw-semibold">Expense Breakdown</div>
                                <div className="d-flex align-items-center gap-2">
                                    <span className="text-muted fs-12">All categories</span>
                                    <Badge color="success" className="fs-11">
                                        {(expenseData || []).length} Records
                                    </Badge>
                                </div>
                            </div>
                        </div>
                        <div className="top-clients-header-actions">
                            {modalSearch}
                            {viewToggle}
                        </div>
                    </div>
                </ModalHeader>
                <ModalBody>
                    {viewMode === 'chart' ? (
                        <Row className="g-3 align-items-start">
                            <Col md={5}>
                                <ReactApexChart
                                    key={`expense-donut-modal-${selectedPartyTypes?.length || 0}`}
                                    options={getChartOptions(280)}
                                    series={series}
                                    type="donut"
                                    height="280"
                                    className="apex-charts expense-donut-wrap"
                                />
                            </Col>
                            <Col md={7}>
                                <div className="expense-modal-chart-pane">
                                    {filteredLegendItems.length > 0 ? (
                                        renderLegendList(filteredLegendItems)
                                    ) : (
                                        <div className="text-center text-muted py-5">
                                            <i className="ri-search-line fs-2 d-block mb-2" />
                                            No categories found
                                        </div>
                                    )}
                                </div>
                            </Col>
                        </Row>
                    ) : (
                        renderTable('exp-modal', undefined, modalTableSource)
                    )}
                    <div className="top-clients-modal-footer d-flex justify-content-between align-items-center mt-3 pt-3">
                        <span className="text-muted fs-12">
                            Showing {filteredList.length} of {(expenseData || []).length} records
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

export default ExpenseBreakdownDonut;
