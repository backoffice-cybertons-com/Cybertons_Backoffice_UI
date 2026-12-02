import React, { useEffect, useRef, useState } from "react";
import {
  Container,
  Row,
  Col,
  Dropdown,
  DropdownToggle,
  DropdownMenu,
  DropdownItem,
} from "reactstrap";
import Flatpickr from "react-flatpickr";
import "flatpickr/dist/flatpickr.css";
import BreadCrumb from "../../Components/Common/BreadCrumb";
import Widgets from "./Widgets";
import SalesTrendChart from "./SalesTrendChart";
import BarLineChart from "./BarLineChart";
import TopClients from "./TopClients";
import CashBankSummay from "./CashBankSummay";
import ExpenseBreakdownDonut from "./ExpenseBreakdownDonut";
import InvoiceStatusList from "./InvoiceStatusList";
import ZoneWiseBarChart from "./ZoneWiseBarChart";
import { useSelector, useDispatch } from "react-redux";
import { getDashboardData } from "../../slices/dashboard/thunk";
import { getPartyTypeMaster } from "../../helpers/fakebackend_helper";
import secureStorage from "../../utils/secureStorage";
import { getDashboardDateRange, parseLocalYMD, addDays, formatLocalYMD, getDashboardDateRangeAtOffset } from "../../utils/dashboardDateRange";
import BelowPriceList from "./BelowPriceList";
import OutstandingNoInvoice from "./OutstandingNoInvoice";
import OutstandingWeeklyTerms from "./OutstandingWeeklyTerms";
import UserLogs from "./UserLogs";

const DashboardMain = () => {
  document.title = "Dashboard | BookSoft";

  const dispatch = useDispatch();
  const [filter, setFilter] = useState("THIS_YEAR");
  const [periodOffset, setPeriodOffset] = useState(0);
  const [customFromDate, setCustomFromDate] = useState("");
  const [customToDate, setCustomToDate] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [dateError, setDateError] = useState("");
  const dashboardRange = getDashboardDateRangeAtOffset(
    filter,
    periodOffset,
    customFromDate,
    customToDate
  );
  const [draftFromDate, setDraftFromDate] = useState(dashboardRange.fromDate);
  const [draftToDate, setDraftToDate] = useState(dashboardRange.toDate);
  const today = formatLocalYMD(new Date());



  const dashboardListLimit = 1000;
  const [selectedPartyTypes, setSelectedPartyTypes] = useState([
    { label: "Expense", value: "Expense" },
  ]);
  const [invStatusPartyType, setInvStatusPartyType] = useState("Customer");
  const [partyTypesList, setPartyTypesList] = useState([]);
  const [invStatusChanging, setInvStatusChanging] = useState(false);
  const [expenseChanging, setExpenseChanging] = useState(false);



  const toggleDropdown = () => setDropdownOpen((prevState) => !prevState);

  const { dashboardData, loading } = useSelector((state) => state.Dashboard);
  const companyId = secureStorage.getPlain("companyId");
  const hasLoadedOnce = useRef(false);
  const hasDashboardPayload =
    dashboardData && Object.keys(dashboardData).length > 0;
  const animateOnLoad = !hasLoadedOnce.current;
  if (hasDashboardPayload) {
    hasLoadedOnce.current = true;
  }
  const showInitialLoader = loading && !hasDashboardPayload;

  useEffect(() => {
    const fetchPartyTypes = async () => {
      try {
        const response = await getPartyTypeMaster();
        const list = response || [];
        setPartyTypesList(list);

        // Find "Expense" and map it to the format expected by react-select in the child component
        const expenseItem = list.find((pt) => {
          const name = (
            pt.partyTypeName ||
            pt.PartyTypeName ||
            pt.label ||
            pt.PartyType ||
            ""
          ).toLowerCase();
          return name === "expense";
        });

        if (expenseItem) {
          const label =
            expenseItem.partyTypeName ||
            expenseItem.PartyTypeName ||
            expenseItem.label ||
            "Expense";
          setSelectedPartyTypes([{ label: label, value: label }]);
        }
      } catch (error) {
        console.error("Error fetching party types:", error);
      }
    };
    fetchPartyTypes();
  }, []);

  // useEffect(() => {
  //   if (!companyId) return;

  //   const pTypes =
  //     selectedPartyTypes.length > 0
  //       ? selectedPartyTypes.map((pt) => pt.value)
  //       : null;
  //   const requestParams = {
  //     companyId: parseInt(companyId),
  //     topLimit: topLimit,
  //     expensePartyTypes: pTypes,
  //     invStatusPartyType: invStatusPartyType,
  //   };

  //   if (filter === "CUSTOM") {
  //     if (!customFromDate || !customToDate) return;
  //     if (new Date(customFromDate) > new Date(customToDate)) return;
  //   }

  //   const { fromDate, toDate } = getDashboardDateRange(
  //     filter,
  //     customFromDate,
  //     customToDate,
  //   );

  //   dispatch(
  //     getDashboardData({
  //       ...requestParams,
  //       filterType: filter === "CUSTOM" ? null : filter,
  //       fromDate,
  //       toDate,
  //     }),
  //   );
  // }, [
  //   dispatch,
  //   filter,
  //   companyId,
  //   topLimit,
  //   selectedPartyTypes,
  //   customFromDate,
  //   customToDate,
  //   invStatusPartyType,
  // ]);
  useEffect(() => {
    if (!companyId) return;

    const pTypes =
      selectedPartyTypes.length > 0
        ? selectedPartyTypes.map((pt) => pt.value)
        : null;

    const requestParams = {
      companyId: parseInt(companyId),
      topLimit: dashboardListLimit,
      expensePartyTypes: pTypes,
      invStatusPartyType: invStatusPartyType,
    };

    const { fromDate, toDate } = dashboardRange;

    // Validate dates
    if (!fromDate || !toDate) return;
    if (fromDate > toDate) return;

    dispatch(
      getDashboardData({
        ...requestParams,
        filterType: filter === "CUSTOM" ? null : filter,
        fromDate,
        toDate,
      })
    );
    console.log(dashboardData?.kpi_cards);

  }, [
    dispatch,
    filter,
    periodOffset,       // Important: triggers API on previous/next
    dashboardRange.fromDate,
    dashboardRange.toDate,
    companyId,
    selectedPartyTypes,
    invStatusPartyType,
  ]);
  const isIndependentUpdate = invStatusChanging || expenseChanging;

  // Reset invStatusChanging flag when loading finishes
  useEffect(() => {
    if (!loading) {
      setInvStatusChanging(false);
      setExpenseChanging(false);
    }
  }, [loading]);

  // const handleFilterChange = (selectedFilter) => {
  //   setDateError("");
  //   setFilter(selectedFilter);
  //   setInvStatusChanging(false);
  //   setExpenseChanging(false);
  // };

  const handleFilterChange = (key) => {
    setFilter(key);
    setPeriodOffset(0);
    setDateError('');

    if (key === 'CUSTOM') {
      setCustomFromDate(dashboardRange.fromDate || today);
      setCustomToDate(dashboardRange.toDate || today);
    }
  };

  const handleExpensePartyTypesChange = (val) => {
    setExpenseChanging(true);
    setSelectedPartyTypes(val);
  };

  const handleInvStatusPartyTypeChange = (val) => {
    setInvStatusChanging(true);
    setInvStatusPartyType(val);
  };

  // const handleCustomFromDate = (e) => {
  //   const val = e.target.value;
  //   setCustomFromDate(val);
  //   setDateError("");
  //   setInvStatusChanging(false);
  //   setExpenseChanging(false);
  //   if (customToDate && val && new Date(val) > new Date(customToDate)) {
  //     setDateError("From date cannot be after To date.");
  //   }
  // };
  //   const handleCustomFromDate = (e) => {
  //     const value = e.target.value;

  //     setCustomFromDate(value);
  //     setPeriodOffset(0);
  //     setDateError('');

  //     if (customToDate && value > customToDate) {
  //         setDateError('From date cannot be greater than To date');
  //     }
  // };
  useEffect(() => {
    setDraftFromDate(dashboardRange.fromDate || "");
    setDraftToDate(dashboardRange.toDate || "");
    setDateError("");
  }, [dashboardRange.fromDate, dashboardRange.toDate]);

  const handleDraftFromDate = (value) => {
    setDraftFromDate(value);
    setDateError("");
  };

  const handleDraftToDate = (value) => {
    setDraftToDate(value);
    setDateError("");
  };

  const handleApplyDateRange = () => {
    if (!draftFromDate || !draftToDate) {
      setDateError("Please select both From and To dates.");
      return;
    }
    if (draftFromDate > draftToDate) {
      setDateError("From date cannot be greater than To date");
      return;
    }
    if (draftToDate > today) {
      setDateError("To date cannot be after today");
      return;
    }

    setDateError("");
    if (
      draftFromDate === dashboardRange.fromDate &&
      draftToDate === dashboardRange.toDate
    ) {
      return;
    }

    setPeriodOffset(0);
    setCustomFromDate(draftFromDate);
    setCustomToDate(draftToDate);
    setFilter("CUSTOM");
  };
  const formatDisplayDate = (date) => {
    return parseLocalYMD(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  };
  const handlePeriodNavigation = (direction) => {
    if (direction === 1 && !canNavigateNext) return;

    setPeriodOffset(prev => prev + direction);
  };

  const canNavigateNext =
    dashboardRange.toDate !== '' &&
    getDashboardDateRangeAtOffset(
      filter,
      periodOffset + 1,
      customFromDate,
      customToDate
    ).toDate <= today;


  const filterLabels = {
    YESTERDAY: "Yesterday",
    TODAY: "Today",
    THIS_WEEK: "This Week",
    THIS_MONTH: "This Month",
    PREV_MONTH: "Previous Month",
    THIS_YEAR: "Current Year",
    CUSTOM: "Custom Date",
  };

  const filterSubtitles = {
    YESTERDAY: "Here's your business performance for yesterday.",
    TODAY: "Here's what's happening with your business today.",
    THIS_WEEK: "Here's your business performance for this week.",
    THIS_MONTH: "Here's your business performance for this month.",
    PREV_MONTH: "Here's your business performance for the previous month.",
    THIS_YEAR: "Here's your business performance for the current year.",
    CUSTOM: "Here's your business performance for the selected period.",
  };

  const getPeriodLabel = () => {
    if (filter === "CUSTOM" && customFromDate && customToDate) {
      const fmt = (d) =>
        new Date(d).toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        });
      return `${fmt(customFromDate)} – ${fmt(customToDate)}`;
    }
    return filterLabels[filter] || filter;
  };

  // Build label for dropdown toggle button
  const getToggleLabel = () => {
    if (filter === "CUSTOM" && customFromDate && customToDate) {
      const fmt = (d) =>
        new Date(d).toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        });
      return `${fmt(customFromDate)} – ${fmt(customToDate)}`;
    }
    return filterLabels[filter] || filter;
  };

  const datesDirty =
    draftFromDate !== dashboardRange.fromDate ||
    draftToDate !== dashboardRange.toDate;

  const isValidDashboardRange =
    dashboardRange.fromDate &&
    dashboardRange.toDate &&
    dashboardRange.fromDate <= dashboardRange.toDate &&
    !dateError;

  const cashBankFromDate = isValidDashboardRange
    ? dashboardRange.fromDate
    : "";

  const cashBankToDate = isValidDashboardRange
    ? dashboardRange.toDate
    : "";
  //const dashboardRange = getDashboardDateRange(filter, customFromDate, customToDate);

  // const cashBankFromDate =
  //   filter === "CUSTOM" && (!customFromDate || !customToDate)
  //     ? ""
  //     : dashboardRange.fromDate;
  // const cashBankToDate =
  //   filter === "CUSTOM" && (!customFromDate || !customToDate)
  //     ? ""
  //     : dashboardRange.toDate;

  return (
    <React.Fragment>
      <div className="page-content">
        <Container fluid>
          <BreadCrumb title="Dashboard" pageTitle="Dashboards" />

          <Row className="mb-1 pb-1">
            <Col xs={12}>
              <div className="d-flex align-items-lg-center flex-lg-row flex-column">

                {/* Heading */}
                <div className="flex-grow-1">
                  <h4 className="fs-16 mb-1">
                    Overview &amp; Statistics
                  </h4>
                  <p className="text-muted mb-0">
                    {filterSubtitles[filter] || filterSubtitles.CUSTOM}
                  </p>
                </div>

                {/* Period Controls */}

                {/* Period Controls */}
                <div className="mt-3 mt-lg-0 dashboard-period-bar">

                  <style>{`
    .dashboard-period-bar .period-toolbar {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 10px;
      flex-wrap: wrap;
    }

    .dashboard-period-bar .period-heading {
      font-size: 12px;
      font-weight: 600;
      color: var(--vz-secondary-color);
      text-transform: uppercase;
      margin-right: 2px;
    }

    .dashboard-period-bar .dashboard-period-select {
      height: 40px;
      min-width: 145px;
      border: 1px solid var(--vz-border-color);
      border-radius: 8px;
      background: var(--vz-card-bg);
      font-size: 13px;
      font-weight: 600;
      color: var(--vz-body-color);
      box-shadow: none;
    }

    .dashboard-period-bar .period-nav-btn {
      width: 38px;
      height: 40px;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 1px solid var(--vz-border-color);
      border-radius: 8px;
      background: var(--vz-card-bg);
      color: var(--vz-body-color);
      cursor: pointer;
      transition: all .2s ease;
    }

    .dashboard-period-bar .period-nav-btn:hover:not(:disabled) {
      background: var(--vz-tertiary-bg);
      border-color: var(--vz-primary);
      color: var(--vz-primary);
    }

    .dashboard-period-bar .period-nav-btn:disabled {
      opacity: .4;
      cursor: not-allowed;
    }

    .dashboard-period-bar .period-range-box {
      height: 40px;
      min-width: 240px;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 0 12px;
      border: 1px solid var(--vz-border-color);
      border-radius: 8px;
      background: var(--vz-card-bg);
      transition: border-color .2s ease;
    }

    .dashboard-period-bar .period-range-box:focus-within {
      border-color: var(--vz-primary);
    }

    .dashboard-period-bar .period-calendar-icon {
      font-size: 17px;
      color: var(--vz-secondary-color);
      flex-shrink: 0;
    }

    .dashboard-period-bar .period-date-field {
      width: 105px;
      min-width: 0;
    }

    .dashboard-period-bar .period-date-field .flatpickr-input {
      display: none;
    }

    .dashboard-period-bar .period-date-field input.dashboard-range-input {
      width: 100%;
      height: 30px;
      padding: 0 !important;
      border: none !important;
      outline: none !important;
      box-shadow: none !important;
      background: transparent !important;
      color: var(--vz-body-color);
      font-size: 12px;
      font-weight: 500;
      text-align: center;
    }

    .dashboard-period-bar .period-date-separator {
      color: var(--vz-secondary-color);
      font-size: 13px;
      flex-shrink: 0;
    }

    .dashboard-period-bar .period-apply-btn {
      height: 40px;
      min-width: 90px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      padding: 0 15px;
      border: 1px solid var(--vz-primary);
      border-radius: 8px;
      background: var(--vz-primary);
      color: #fff;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: all .2s ease;
      white-space: nowrap;
    }

    .dashboard-period-bar .period-apply-btn:hover:not(:disabled) {
      filter: brightness(.92);
    }

    .dashboard-period-bar .period-apply-btn:disabled {
      opacity: .55;
      cursor: not-allowed;
    }

    @media(max-width: 767px) {
      .dashboard-period-bar .period-toolbar {
        justify-content: flex-start;
      }

      .dashboard-period-bar .period-range-box {
        flex: 1;
        min-width: 220px;
      }
    }
  `}</style>

                  <div className="period-toolbar">

                    {/* Period Label */}
                    <span className="period-heading">
                      Period
                    </span>

                    {/* Period Dropdown */}
                    <Dropdown
                      isOpen={dropdownOpen}
                      toggle={() => setDropdownOpen(!dropdownOpen)}
                    >
                      <DropdownToggle
                        caret
                        color="light"
                        className="dashboard-period-select shadow-none"
                      >
                        <i className="ri-calendar-line me-2"></i>
                        {filterLabels[filter] || filter}
                      </DropdownToggle>

                      <DropdownMenu end>
                        {Object.keys(filterLabels).map((key) => (
                          <DropdownItem
                            key={key}
                            onClick={() => {
                              handleFilterChange(key);
                              setDropdownOpen(false);
                            }}
                            active={filter === key}
                            className="py-2"
                          >
                            {filterLabels[key]}
                          </DropdownItem>
                        ))}
                      </DropdownMenu>
                    </Dropdown>

                    {/* Previous Period */}
                    <button
                      type="button"
                      className="period-nav-btn"
                      onClick={() => handlePeriodNavigation(-1)}
                      title="Previous period"
                    >
                      <i className="ri-arrow-left-s-line fs-18"></i>
                    </button>

                    {/* Next Period */}
                    <button
                      type="button"
                      className="period-nav-btn"
                      onClick={() => handlePeriodNavigation(1)}
                      disabled={!canNavigateNext}
                      title="Next period"
                    >
                      <i className="ri-arrow-right-s-line fs-18"></i>
                    </button>

                    {/* Combined Date Range */}
                    <div className={`period-range-box ${dateError ? "is-invalid" : ""}`}>

                      <i className="ri-calendar-line period-calendar-icon"></i>

                      {/* From Date */}
                      {/* <div className="period-date-field">
        <Flatpickr
          key={`from-${draftFromDate || "empty"}`}
          value={draftFromDate || ""}
          options={{
            dateFormat: "Y-m-d",
            altInput: true,
            altFormat: "d M, Y",
            altInputClass: "dashboard-range-input",
            maxDate: draftToDate || today,
            disableMobile: true,
          }}
          onChange={([date]) => {
            if (!date) return;
            handleDraftFromDate(formatLocalYMD(date));
          }}
        />
      </div> */}
                      {/* From Date */}
                      <div className="period-date-field">
                        <input
                          type="date"
                          className="dashboard-range-input"
                          value={draftFromDate || ""}
                          max={draftToDate || today}
                          onChange={(e) => {
                            handleDraftFromDate(e.target.value);
                          }}
                        />
                      </div>

                      <span className="period-date-separator">–</span>

                      {/* To Date */}
                      {/* <div className="period-date-field">
        <Flatpickr
          key={`to-${draftToDate || "empty"}-${draftFromDate || "empty"}`}
          value={draftToDate || ""}
          options={{
            dateFormat: "Y-m-d",
            altInput: true,
            altFormat: "d M, Y",
            altInputClass: "dashboard-range-input",
            minDate: draftFromDate || undefined,
            maxDate: today,
            disableMobile: true,
          }}
          onChange={([date]) => {
            if (!date) return;
            handleDraftToDate(formatLocalYMD(date));
          }}
        />
      </div> */}
                      {/* To Date */}
                      <div className="period-date-field">
                        <input
                          type="date"
                          className="dashboard-range-input"
                          value={draftToDate || ""}
                          min={draftFromDate || undefined}
                          max={today}
                          onChange={(e) => {
                            handleDraftToDate(e.target.value);
                          }}
                        />
                      </div>

                    </div>

                    {/* Apply Button */}
                    <button
                      type="button"
                      className="period-apply-btn"
                      onClick={handleApplyDateRange}
                      disabled={!!dateError}
                      title="Apply selected date range"
                    >
                      <i className="ri-check-line"></i>
                      Apply
                    </button>

                  </div>

                  {dateError && (
                    <div className="text-danger fs-12 text-lg-end mt-1">
                      {dateError}
                    </div>
                  )}

                </div>





              </div>
            </Col>
            {/* <Col xs={12}>
              <div className="d-flex align-items-lg-center flex-lg-row flex-column">
                <div className="flex-grow-1">
                  <h4 className="fs-16 mb-1">Overview &amp; Statistics</h4>
                  <p className="text-muted mb-0">
                    {filterSubtitles[filter] || filterSubtitles.CUSTOM}
                  </p>
                </div>
                <div className="mt-3 mt-lg-0">
                  <div className="d-flex align-items-center hstack gap-2 flex-wrap">
                    <span className="text-muted fw-bold text-uppercase fs-12">
                      Period:
                    </span>
                    <Dropdown isOpen={dropdownOpen} toggle={toggleDropdown}>
                      <DropdownToggle
                        caret
                        color="soft-primary"
                        className="btn-md fw-bold fs-14 shadow-none"
                      >
                        {getToggleLabel()}
                      </DropdownToggle>
                      <DropdownMenu end>
                        {Object.keys(filterLabels).map((key) => (
                          <DropdownItem
                            key={key}
                            onClick={() => handleFilterChange(key)}
                            active={filter === key}
                            className="py-2 fs-15"
                          >
                            {filterLabels[key]}
                          </DropdownItem>
                        ))}
                      </DropdownMenu>
                    </Dropdown>

                     {filter === "CUSTOM" && (
                      <div className="d-flex align-items-center gap-2 flex-wrap">
                        <div className="d-flex align-items-center gap-1">
                          <label className="text-muted fs-12 mb-0 fw-semibold">
                            From:
                          </label>
                          <input
                            type="date"
                            className={`form-control form-control-sm shadow-none ${dateError && !customFromDate ? "is-invalid" : ""}`}
                            value={customFromDate}
                            onChange={handleCustomFromDate}
                            max={customToDate || undefined}
                            style={{ width: "150px" }}
                          />
                        </div>
                        <div className="d-flex align-items-center gap-1">
                          <label className="text-muted fs-12 mb-0 fw-semibold">
                            To:
                          </label>
                          <input
                            type="date"
                            className={`form-control form-control-sm shadow-none ${dateError && !customToDate ? "is-invalid" : ""}`}
                            value={customToDate}
                            onChange={handleCustomToDate}
                            min={customFromDate || undefined}
                            style={{ width: "150px" }}
                          />
                        </div>
                        {dateError && (
                          <small className="text-danger">{dateError}</small>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </Col> */}
          </Row>

          <Row>
            <Widgets
              kpiData={{
                ...(dashboardData?.kpi_cards || {}),
                total_qty_sold:
                  dashboardData?.kpi_cards?.total_qty_sold ??
                  dashboardData?.total_qty_sold ??
                  dashboardData?.kpi_cards?.totalQtySold ??
                  dashboardData?.totalQtySold,
                total_cogs_amount:
                  dashboardData?.kpi_cards?.total_cogs_amount ??
                  dashboardData?.total_cogs_amount ??
                  dashboardData?.kpi_cards?.totalCogsAmount ??
                  dashboardData?.totalCogsAmount,
                c_other_income:
                  dashboardData?.kpi_cards?.c_other_income ??
                  dashboardData?.kpi_cards?.other_income ??
                  dashboardData?.c_other_income ??
                  dashboardData?.other_income ??
                  dashboardData?.kpi_cards?.cOtherIncome ??
                  dashboardData?.kpi_cards?.otherIncome,
                total_income:
                  dashboardData?.kpi_cards?.total_income ??
                  dashboardData?.total_income ??
                  dashboardData?.kpi_cards?.c_other_income ??
                  dashboardData?.kpi_cards?.other_income ??
                  dashboardData?.c_other_income ??
                  dashboardData?.other_income,
                profit_percentage:
                  dashboardData?.kpi_cards?.profit_percentage ??
                  dashboardData?.kpi_cards?.profit_percent ??
                  dashboardData?.kpi_cards?.profitPercentage ??
                  dashboardData?.kpi_cards?.c_profit_percentage ??
                  dashboardData?.kpi_cards?.c_profit_percent ??
                  dashboardData?.profit_percentage ??
                  dashboardData?.profit_percent ??
                  dashboardData?.profitPercentage,

                total_qty_purchased:
                  dashboardData?.kpi_cards?.total_qty_purchased ??
                  dashboardData?.total_qty_purchased ??
                  dashboardData?.kpi_cards?.totalQtyPurchased ??
                  dashboardData?.totalQtyPurchased,
              }}
              loading={showInitialLoader}
              animateOnLoad={animateOnLoad}
            />
          </Row>

          <Row  >
            <BarLineChart
              seriesData={dashboardData?.bar_line_graph}
              kpiTotals={{
                totalSales:
                  dashboardData?.kpi_cards?.total_sales ??
                  dashboardData?.kpi_cards?.totalSales ??
                  dashboardData?.total_sales,
                totalPurchase:
                  dashboardData?.kpi_cards?.total_purchase ??
                  dashboardData?.kpi_cards?.totalPurchase ??
                  dashboardData?.total_purchase,
                totalExpense:
                  dashboardData?.kpi_cards?.total_expense ??
                  dashboardData?.kpi_cards?.totalExpense ??
                  dashboardData?.total_expense,
                totalPL:
                  dashboardData?.kpi_cards?.net_profit ??
                  dashboardData?.kpi_cards?.netProfit ??
                  dashboardData?.net_profit,
              }}
              dataColors='["--vz-primary", "--vz-info", "--vz-warning", "--vz-success"]'
              filter={filter}
              loading={showInitialLoader}
              animateOnLoad={animateOnLoad}
            />
            <SalesTrendChart
              seriesData={dashboardData?.sales_trend}
              kpiTotals={{
                totalSales:
                  dashboardData?.kpi_cards?.total_sales ??
                  dashboardData?.kpi_cards?.totalSales ??
                  dashboardData?.total_sales,
                totalPurchase:
                  dashboardData?.kpi_cards?.total_purchase ??
                  dashboardData?.kpi_cards?.totalPurchase ??
                  dashboardData?.total_purchase,
                totalExpense:
                  dashboardData?.kpi_cards?.total_expense ??
                  dashboardData?.kpi_cards?.totalExpense ??
                  dashboardData?.total_expense,
              }}
              dataColors='["--vz-success", "--vz-warning", "--vz-danger"]'
              filter={filter}
              loading={showInitialLoader}
              animateOnLoad={animateOnLoad}
            />
          </Row>

          <Row className="mt-4">
            <TopClients
              topClientsData={dashboardData?.top_clients}
              fromDate={dashboardRange.fromDate}
              toDate={dashboardRange.toDate}
              loading={showInitialLoader}
            />

            <CashBankSummay
              topClientsData={dashboardData?.cash_bank_group_summary || []}
              periodLabel={getPeriodLabel()}
              companyId={companyId}
              fromDate={cashBankFromDate}
              toDate={cashBankToDate}
              loading={showInitialLoader}
            />


            <ExpenseBreakdownDonut
              expenseData={dashboardData?.expense_breakdown}
              totalQtySold={
                dashboardData?.kpi_cards?.total_qty_sold ??
                dashboardData?.total_qty_sold ??
                dashboardData?.kpi_cards?.totalQtySold ??
                dashboardData?.totalQtySold ??
                0
              }
              partyTypesList={partyTypesList}
              selectedPartyTypes={selectedPartyTypes}
              onPartyTypesChange={handleExpensePartyTypesChange}
              loading={showInitialLoader || (loading && expenseChanging)}
              dataColors='["--vz-primary", "--vz-success", "--vz-warning", "--vz-danger", "--vz-info", "--vz-secondary"]'
            />
          </Row>

          <Row className="mt-2">
            <InvoiceStatusList
              invoiceStatusData={dashboardData?.invoice_status}
              selectedPartyType={invStatusPartyType}
              onPartyTypeChange={handleInvStatusPartyTypeChange}
              loading={showInitialLoader || (loading && invStatusChanging)}
            />
            <ZoneWiseBarChart
              zoneWiseData={dashboardData?.zone_wise}
              dataColors='["--vz-primary", "--vz-info", "--vz-success", "--vz-warning", "--vz-danger"]'
              loading={showInitialLoader}
            />
          </Row>

          <Row className="mt-1">
            <BelowPriceList
              belowPriceData={dashboardData?.below_price_sales}
              periodLabel={getPeriodLabel()}
              loading={showInitialLoader}
            />
          </Row>

          <Row className="mt-1 mb-3">
            <OutstandingNoInvoice
              outstandingData={dashboardData?.outstanding_no_invoice}
              periodLabel={getPeriodLabel()}
              fromDate={dashboardRange.fromDate}
              toDate={dashboardRange.toDate}
              loading={showInitialLoader}
            />

          <OutstandingWeeklyTerms
              outstandingWeeklyTermsData={dashboardData?.outstanding_weekly_terms}
              asOfDate={dashboardRange.toDate}
              fromDate={dashboardRange.fromDate}
              companyId={companyId}
              loading={showInitialLoader}
            />

 
            <UserLogs
              fromDate={dashboardRange.fromDate}
              toDate={dashboardRange.toDate}
              periodLabel={getPeriodLabel()}
              loading={showInitialLoader}
            />

          </Row>



        </Container>
      </div>
    </React.Fragment>
  );
};

export default DashboardMain;
