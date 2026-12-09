import React, { useEffect, useMemo, useState, useRef } from "react";
import { Card, CardBody, Col, Container, Row, Input, Label, Button } from "reactstrap";
import Select, { components } from "react-select";
import { APIClient } from "../../helpers/api_helper";
import * as url from "../../helpers/url_helper";
import ExportButton from "../../Components/Common/ExportButton";
import SalePurInvWiseRpt from "./SalePurInvWiseRpt";
import SalePurchaseRegisterItemwise from "./SalePurchaseRegisterItemwise";
import SalePurchaseRegisterPartywise from "./SalePurchaseRegisterPartywise";
import SalePurchaseRegisterDatewise from "./SalePurchaseRegisterDatewise";
import SalePurchaseRegisterMonthwise from "./SalePurchaseRegisterMonthWise";
import SalePurTransactionWiseRpt from "./SalePurTransactionWiseRpt";
import { sqlEqualsOrIn, appendSalespersonTransporterClauses } from "./registerFilterSql";

const BASE_REPORT_TYPE_OPTIONS = [
  { value: "date", label: "Date Wise" },
  { value: "inv", label: "Invoice Wise" },
  { value: "item", label: "Item Wise" },
  { value: "party", label: "Party Wise" },
  { value: "month", label: "Month Wise" },
  { value: "transaction", label: "Transaction Wise" }
];

const SALE_REPORT_TYPE_OPTIONS = [
  { value: "salesperson", label: "Sales Person Wise" },
  { value: "transporter", label: "Transporter Wise" },
];

const REPORT_ENDPOINTS = {
  inv: url.GET_SALE_PUR_INVWISE,
  item: url.GET_SALE_PURCHASE_REGISTER_ITEMWISE,
  party: url.GET_SALE_PURCHASE_REGISTER_PARTYWISE,
  salesperson: url.GET_SALE_PURCHASE_REGISTER_PARTYWISE,
  transporter: url.GET_SALE_PURCHASE_REGISTER_PARTYWISE,
  date: url.GET_SALE_PURCHASE_REGISTER_DATEWISE,
  month: url.GET_SALE_PURCHASE_REGISTER_MONTHWISE,
  transaction: url.GET_SALE_PURCHASE_REGISTER_TRANSACTIONWISE,
};

const SUMMARY_AMOUNT_COLUMNS = [
  { accessor: "taxableAmount", label: "Taxable Amt" },
  { accessor: "igstAmount", label: "IGST" },
  { accessor: "cgstAmount", label: "CGST" },
  { accessor: "sgstAmount", label: "SGST" },
  { accessor: "taxAmount", label: "Tax Amount" },
  { accessor: "totalAmount", label: "Total Amount" },
  { accessor: "totDiscount", label: "Exp Discount" },
  { accessor: "roundOff", label: "Round Off" },
  { accessor: "finalAmount", label: "Final Amount" },
  { accessor: "addPrice", label: "Add Price" },
  { accessor: "addAmount", label: "Add Amount" },
];

const EXPORT_COLUMNS = {
  inv: [
    { accessor: "invDate", label: "Date" },
    { accessor: "invNo", label: "Invoice No" },
    { accessor: "invType", label: "Type" },
    { accessor: "partyName", label: "Customer" },
    { accessor: "qty", label: "Qty" },
    { accessor: "avgPrice", label: "Avg Price" },
    { accessor: "taxableAmount", label: "Taxable" },
    { accessor: "igstAmount", label: "IGST" },
    { accessor: "cgstAmount", label: "CGST" },
    { accessor: "sgstAmount", label: "SGST" },
    { accessor: "taxAmount", label: "Tax Amt" },
    { accessor: "totalAmount", label: "Total Amt" },
    { accessor: "totDiscount", label: "Discount" },
    { accessor: "roundOff", label: "Round Off" },
    { accessor: "finalAmount", label: "Final Amt" },
    { accessor: "addPrice", label: "Add Price" },
    { accessor: "addAmount", label: "Add Amt" },
  ],
  party: [
    { accessor: "partyName", label: "Customer" },
    { accessor: "invType", label: "Type" },
    { accessor: "qty", label: "Total Qty" },
    { accessor: "avgPrice", label: "Avg Price" },
    ...SUMMARY_AMOUNT_COLUMNS,
  ],
  salesperson: [
    { accessor: "partyName", label: "Sales Person" },
    { accessor: "invType", label: "Type" },
    { accessor: "qty", label: "Total Qty" },
    { accessor: "avgPrice", label: "Avg Price" },
    ...SUMMARY_AMOUNT_COLUMNS,
  ],
  transporter: [
    { accessor: "partyName", label: "Transporter" },
    { accessor: "invType", label: "Type" },
    { accessor: "qty", label: "Total Qty" },
    { accessor: "avgPrice", label: "Avg Price" },
    ...SUMMARY_AMOUNT_COLUMNS,
  ],
  date: [
    { accessor: "invDate", label: "Date" },
    { accessor: "invType", label: "Type" },
    { accessor: "qty", label: "Total Qty" },
    { accessor: "avgPrice", label: "Avg Price" },
    ...SUMMARY_AMOUNT_COLUMNS,
  ],
  month: [
    { accessor: "invNo", label: "Month" },
    { accessor: "invType", label: "Type" },
    { accessor: "qty", label: "Total Qty" },
    { accessor: "avgPrice", label: "Avg Price" },
    ...SUMMARY_AMOUNT_COLUMNS,
  ],
};

const TOTAL_ROW_STYLE = {
  font: { bold: true },
  fill: { fgColor: { rgb: "E8E8E8" } },
};

const multiFilterSelectStyles = {
  menuPortal: (base) => ({ ...base, zIndex: 9999 }),
  control: (base) => ({
    ...base,
    alignItems: "flex-start",
    minHeight: 38,
    backgroundColor: "rgba(64, 81, 137, 0.08)",
  }),
  valueContainer: (base) => ({
    ...base,
    maxHeight: 90,
    overflowY: "auto",
  }),
};
const CheckboxOption = (props) => {
  return (
    <components.Option {...props}>
      <div className="d-flex align-items-center gap-2">
        <input
          type="checkbox"
          checked={props.isSelected}
          readOnly
          className="form-check-input mt-0"
        />
        <span>{props.label}</span>
      </div>
    </components.Option>
  );
};

const roundTo = (value, decimals = 2) => {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  const factor = 10 ** decimals;
  return Math.round((n + Number.EPSILON) * factor) / factor;
};

const pick = (item, keys) => {
  if (!item) return undefined;
  for (const key of keys) {
    if (!Object.prototype.hasOwnProperty.call(item, key)) continue;
    const value = item[key];
    if (value !== undefined && value !== null && value !== "") return value;
  }
  return undefined;
};

const pickNum = (item, keys) => {
  const n = Number(pick(item, keys));
  return Number.isFinite(n) ? n : 0;
};

const pickStr = (item, keys) => {
  const value = pick(item, keys);
  return value === undefined || value === null ? "" : String(value);
};

const formatDisplayDate = (value, yearDigits = 2) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  const day = String(date.getDate()).padStart(2, "0");
  const month = date.toLocaleString("en-GB", { month: "short" });
  const year = yearDigits === 4 ? String(date.getFullYear()) : String(date.getFullYear()).slice(-2);
  return `${day} ${month} ${year}`;
};

const mapAmounts = (item) => ({
  taxableAmount: roundTo(pickNum(item, ["taxableAmount", "TaxableAmount", "Taxable_Amount", "taxable_amount"])),
  igstAmount: roundTo(pickNum(item, ["igstAmount", "IgstAmount", "Igst_Amount", "igst_amount"])),
  cgstAmount: roundTo(pickNum(item, ["cgstAmount", "CgstAmount", "Cgst_Amount", "cgst_amount"])),
  sgstAmount: roundTo(pickNum(item, ["sgstAmount", "SgstAmount", "Sgst_Amount", "sgst_amount"])),
  taxAmount: roundTo(pickNum(item, ["taxAmount", "TaxAmount", "Tax_Amount", "tax_amount"])),
  totalAmount: roundTo(pickNum(item, ["totalAmount", "TotalAmount", "Total_Amount", "total_amount"])),
  totDiscount: roundTo(pickNum(item, ["totDiscount", "TotDiscount", "Tot_Discount", "tot_discount", "expDiscount", "exp_discount"])),
  roundOff: roundTo(pickNum(item, ["roundOff", "RoundOff", "Round_Off", "round_off"])),
  finalAmount: roundTo(pickNum(item, ["finalAmount", "FinalAmount", "Final_Amount", "final_amount"])),
  addPrice: roundTo(pickNum(item, ["addPrice", "AddPrice", "Add_Price", "add_price"])),
  addAmount: roundTo(pickNum(item, ["addAmount", "AddAmount", "Add_Amount", "add_amount"])),
});

const mapSummaryRow = (item, { dateYearDigits = 2, qtyDecimals = 2 } = {}) => ({
  invDate: formatDisplayDate(pick(item, ["invDate", "InvDate", "inv_date"]), dateYearDigits),
  invNo: pickStr(item, ["invNo", "InvNo", "inv_no"]),
  invType: pickStr(item, ["invType", "InvType", "inv_type"]),
  partyName: pickStr(item, ["partyName", "PartyName", "customerName", "customer_name", "display_name", "Party_Name", "Party_name"]),
  qty: roundTo(pickNum(item, ["qty", "Qty", "totalQty", "total_qty", "quantity"]), qtyDecimals),
  avgPrice: roundTo(pickNum(item, ["avgPrice", "AvgPrice", "avg_price"])),
  ...mapAmounts(item),
});

const mapItemRow = (item) => {
  const qty = pickNum(item, ["qty", "Qty", "quantity"]);
  const unitCogs = Object.prototype.hasOwnProperty.call(item, "unitCogs")
    ? Number(item.unitCogs) || 0
    : pickNum(item, ["cogs", "Cogs", "COGS", "costPrice", "CostPrice", "itemCogs", "item_cogs"]);

  return {
    productName: pickStr(item, ["productName", "ProductName", "product_name", "itemName", "item_name"]),
    qty: roundTo(qty),
    unitCogs: roundTo(unitCogs),
    avgPrice: roundTo(pickNum(item, ["avgPrice", "AvgPrice", "avg_price", "rate", "Rate"])),
    ...mapAmounts(item),
  };
};

const mapTransactionLine = (item) => {
  const qty = pickNum(item, ["qty", "Qty", "quantity"]);
  const unitCogs = Object.prototype.hasOwnProperty.call(item, "unitCogs")
    ? Number(item.unitCogs) || 0
    : pickNum(item, ["itemCogs", "ItemCogs", "item_cogs", "cogs", "Cogs", "COGS", "costPrice"]);
  const productName = pickStr(item, ["productName", "ProductName", "product_name", "item_name", "itemName"]);
  const partyName = pickStr(item, ["displayPartyName"])
    || pickStr(item, ["partyName", "PartyName", "customerName", "customer_name", "display_name", "Party_Name", "Party_name"]);

  return {
    invDate: pick(item, ["invDate", "InvDate", "inv_date"]) || "",
    invNo: pickStr(item, ["invNo", "InvNo", "inv_no"]),
    partyName,
    productName,
    qty: roundTo(qty),
    unitCogs: roundTo(unitCogs),
    rate: roundTo(
      Object.prototype.hasOwnProperty.call(item, "rate")
        ? Number(item.rate) || 0
        : pickNum(item, ["avgPrice", "AvgPrice", "avg_price", "Rate"])
    ),
    itemTaxableAmount: roundTo(pickNum(item, ["itemTaxableAmount", "ItemTaxableAmount", "item_taxable_amount", "taxableAmount", "TaxableAmount"])),
    itemIgstAmount: roundTo(pickNum(item, ["itemIgstAmount", "ItemIgstAmount", "item_igst_amount", "igstAmount", "IgstAmount"])),
    itemCgstAmount: roundTo(pickNum(item, ["itemCgstAmount", "ItemCgstAmount", "item_cgst_amount", "cgstAmount", "CgstAmount"])),
    itemSgstAmount: roundTo(pickNum(item, ["itemSgstAmount", "ItemSgstAmount", "item_sgst_amount", "sgstAmount", "SgstAmount"])),
    itemTaxAmount: roundTo(pickNum(item, ["itemTaxAmount", "ItemTaxAmount", "item_tax_amount", "taxAmount", "TaxAmount"])),
    itemTotalAmount: roundTo(pickNum(item, ["itemTotalAmount", "ItemTotalAmount", "item_total_amount", "totalAmount", "TotalAmount"])),
  };
};

const buildSummaryTotal = (rows, labelKey, qtyDecimals = 2) => {
  const sums = rows.reduce((acc, row) => {
    acc.qty += Number(row.qty) || 0;
    acc.taxableAmount += Number(row.taxableAmount) || 0;
    acc.igstAmount += Number(row.igstAmount) || 0;
    acc.cgstAmount += Number(row.cgstAmount) || 0;
    acc.sgstAmount += Number(row.sgstAmount) || 0;
    acc.taxAmount += Number(row.taxAmount) || 0;
    acc.totalAmount += Number(row.totalAmount) || 0;
    acc.totDiscount += Number(row.totDiscount) || 0;
    acc.roundOff += Number(row.roundOff) || 0;
    acc.finalAmount += Number(row.finalAmount) || 0;
    acc.addAmount += Number(row.addAmount) || 0;
    return acc;
  }, {
    qty: 0, taxableAmount: 0, igstAmount: 0, cgstAmount: 0, sgstAmount: 0,
    taxAmount: 0, totalAmount: 0, totDiscount: 0, roundOff: 0, finalAmount: 0, addAmount: 0,
  });

  return {
    [labelKey]: "Overall Total",
    qty: roundTo(sums.qty, qtyDecimals),
    avgPrice: roundTo(sums.qty ? sums.taxableAmount / sums.qty : 0),
    taxableAmount: roundTo(sums.taxableAmount),
    igstAmount: roundTo(sums.igstAmount),
    cgstAmount: roundTo(sums.cgstAmount),
    sgstAmount: roundTo(sums.sgstAmount),
    taxAmount: roundTo(sums.taxAmount),
    totalAmount: roundTo(sums.totalAmount),
    totDiscount: roundTo(sums.totDiscount),
    roundOff: roundTo(sums.roundOff),
    finalAmount: roundTo(sums.finalAmount),
    addPrice: roundTo(sums.qty ? sums.addAmount / sums.qty : 0),
    addAmount: roundTo(sums.addAmount),
    _style: TOTAL_ROW_STYLE,
  };
};

const formatDateForApi = (date) => {
  if (!date) return null;
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const RegisterReport = ({ type }) => {
  const invTypeValue = type === "SALE" ? "Sales" : "Purchase";
  const isSaleRegister = type === "SALE";
  const REPORT_TYPE_OPTIONS = useMemo(
    () => (isSaleRegister ? [...BASE_REPORT_TYPE_OPTIONS, ...SALE_REPORT_TYPE_OPTIONS] : BASE_REPORT_TYPE_OPTIONS),
    [isSaleRegister]
  );
  const api = useMemo(() => new APIClient(), []);
  const [reportType, setReportType] = useState("date");
  const [searchParty, setSearchParty] = useState("");
  const [searchProduct, setSearchProduct] = useState("");
  const [searchInvoiceNo, setSearchInvoiceNo] = useState("");

  
  const [appliedReportType, setAppliedReportType] = useState("date");
  const [dateRange, setDateRange] = useState(() => {
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return [firstDay, lastDay];
  });
  const [selectedParty, setSelectedParty] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState([]);
  const [invoiceNo, setInvoiceNo] = useState([]);
  const [selectedSalesperson, setSelectedSalesperson] = useState([]);
  const [selectedTransporter, setSelectedTransporter] = useState([]);
  const [searchSalesperson, setSearchSalesperson] = useState("");
  const [searchTransporter, setSearchTransporter] = useState("");
  const [partyOptions, setPartyOptions] = useState([]);
  const [productOptions, setProductOptions] = useState([]);
  const [invoiceOptions, setInvoiceOptions] = useState([]);
  const [salespersonOptions, setSalespersonOptions] = useState([]);
  const [transporterOptions, setTransporterOptions] = useState([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const [companyInfo, setCompanyInfo] = useState(null);
  const [fromDate, setFromDate] = useState("2026-04-01");

  // Lifted Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(1000);
  const [totalEntries, setTotalEntries] = useState(0);


  const fromRef = useRef(null);
  const toRef = useRef(null);
  const tableRef = useRef(null);

  const [toDate, setToDate] = useState("2026-12-31");

  useEffect(() => {
    const loadData = async () => {
      try {
        const toList = (res) => (Array.isArray(res) ? res : res?.data || []);
        const [partiesRes, productsRes, compRes, salesRes, purchaseRes, salespersonRes, transporterRes] = await Promise.all([
          api.get(url.GET_PARTIES),
          api.get(url.GET_PRODUCTS_DETAILS),
          api.get(url.GET_COMPANY_PROFILE),
          api.get(url.GET_SALES_TRANSACTIONS).catch(() => []),
          api.get(url.GET_PURCHASE_TRANSACTIONS).catch(() => []),
          api.get("/api/salesperson").catch(() => []),
          api.get(url.GET_TRANSPORTERS).catch(() => []),
        ]);
        const parties = toList(partiesRes);
        const products = toList(productsRes);
        setCompanyInfo(compRes?.data || compRes);
        const wantedType = invTypeValue.toLowerCase();
        const invoiceNumbers = [...toList(salesRes), ...toList(purchaseRes)]
          .filter((row) => {
            const rowType = String(row.invType || row.InvType || "").trim().toLowerCase();
            if (wantedType === "sales") return !rowType || rowType === "sales";
            return rowType === wantedType;
          })
          .map((row) => String(row.invNo || row.InvNo || "").trim())
          .filter(Boolean);
        setInvoiceOptions(
          [...new Set(invoiceNumbers)]
            .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
            .map((no) => ({ value: no, label: no })),
        );
        setPartyOptions(
          parties.map((p) => {
            const name =
              p.displayName ||
              p.DisplayName ||
              p.partyName ||
              p.PartyName ||
              p.name ||
              p.Name;
            return { value: name, label: name };
          }),
        );
        setProductOptions(
          products.map((p) => {
            const name = p.name || p.Name;
            return { value: name, label: name };
          }),
        );
        setSalespersonOptions(
          toList(salespersonRes).map((s) => ({
            value: s.salespersonId || s.SalespersonId || s.salesperson_id || s.id,
            label: s.salespersonName || s.SalespersonName || s.salesperson_name || s.name || "Salesperson",
          })).filter((s) => s.value),
        );
        setTransporterOptions(
          toList(transporterRes).map((t) => ({
            value: t.transporterId || t.TransporterId || t.transporter_id || t.id,
            label: t.displayName || t.DisplayName || t.transporterName || t.TransporterName || t.name || t.Name || "Transporter",
          })).filter((t) => t.value),
        );
      } catch (error) {
        console.error("Failed loading register filter options", error);
      }
    };
    loadData();
  }, [api]);

  const globalFilters = {
    fromDate: fromRef.current?.value,
    toDate: toRef.current?.value,
    selectedParty,
    selectedProduct,
    invoiceNo,
    selectedSalesperson,
    selectedTransporter,
  };

  const triggerGenerate = () => {
    setAppliedReportType(reportType);
    setRefreshKey((prev) => prev + 1);
  };
  const clearFilters = () => {
    if (fromRef.current) fromRef.current.value = "2026-04-01";
    if (toRef.current) toRef.current.value = "2026-04-30";
    setSelectedParty([]);
    setSelectedProduct([]);
    setInvoiceNo([]);
    setSelectedSalesperson([]);
    setSelectedTransporter([]);
    setRefreshKey((prev) => prev + 1);
  };

  const selectedReportComponent = useMemo(() => {
    const commonProps = {
      forcedInvType: invTypeValue,
      showFilters: false,
      globalFilters,
      refreshKey,
      currentPage,
      setCurrentPage,
      rowsPerPage,
      onTotalChange: setTotalEntries,
      tableRef,
      key: `${appliedReportType}-${invTypeValue}`,
    };
    if (appliedReportType === "item") return <SalePurchaseRegisterItemwise {...commonProps} />;
    if (appliedReportType === "party") return <SalePurchaseRegisterPartywise {...commonProps} />;
    if (appliedReportType === "salesperson") {
      return <SalePurchaseRegisterPartywise {...commonProps} reportType="SALESPERSON" nameLabel="Sales Person" />;
    }
    if (appliedReportType === "transporter") {
      return <SalePurchaseRegisterPartywise {...commonProps} reportType="TRANSPORTER" nameLabel="Transporter" />;
    }
    if (appliedReportType === "date") return <SalePurchaseRegisterDatewise {...commonProps} />;
    if (appliedReportType === "month") return <SalePurchaseRegisterMonthwise {...commonProps} />;
    if (appliedReportType === "transaction") return <SalePurTransactionWiseRpt {...commonProps} />;
    return <SalePurInvWiseRpt {...commonProps} />;
  }, [appliedReportType, invTypeValue, globalFilters, refreshKey, currentPage, rowsPerPage]);

  const titlePrefix = type === "SALE" ? "Sale" : "Purchase";
  const isSale = invTypeValue === "Sales";
  const exportColumns = useMemo(() => {
    if (appliedReportType === "item") {
      const cols = [
        { accessor: "productName", label: "Item" },
        { accessor: "qty", label: "Total Qty" },
      ];
      if (isSale) cols.push({ accessor: "unitCogs", label: "COGS" });
      cols.push(
        { accessor: "avgPrice", label: "Avg Price" },
        { accessor: "taxableAmount", label: "Taxable Amt" },
        { accessor: "igstAmount", label: "IGST" },
        { accessor: "cgstAmount", label: "CGST" },
        { accessor: "sgstAmount", label: "SGST" },
        { accessor: "taxAmount", label: "Tax Amount" },
        { accessor: "totalAmount", label: "Total Amount" },
        { accessor: "addPrice", label: "Add Price" },
        { accessor: "addAmount", label: "Add Amount" },
      );
      return cols;
    }

    if (appliedReportType === "transaction") {
      const cols = [
        { accessor: "invDate", label: "Date" },
        { accessor: "invNo", label: "Inv No" },
        { accessor: "partyName", label: "Party / Product" },
        { accessor: "qty", label: "Qty" },
      ];
      if (isSale) cols.push({ accessor: "unitCogs", label: "COGS" });
      cols.push(
        { accessor: "rate", label: "Rate" },
        { accessor: "itemTaxableAmount", label: "Taxable" },
        { accessor: "itemIgstAmount", label: "IGST" },
        { accessor: "itemCgstAmount", label: "CGST" },
        { accessor: "itemSgstAmount", label: "SGST" },
        { accessor: "itemTaxAmount", label: "Tax" },
        { accessor: "itemTotalAmount", label: "Amount" },
      );
      return cols;
    }

    return EXPORT_COLUMNS[appliedReportType] || [];
  }, [appliedReportType, isSale]);

  const headerRows = useMemo(() => {
    const reportLabel = REPORT_TYPE_OPTIONS.find((opt) => opt.value === appliedReportType)?.label || appliedReportType;
    const excelHeader = `${titlePrefix} Register Report - ${reportLabel}`;
    return [
      [{ v: excelHeader, s: { font: { bold: true, sz: 14 }, alignment: { horizontal: "center" } } }],
      [{ v: companyInfo?.companyName || "SoftBook", s: { font: { bold: true }, alignment: { horizontal: "center" } } }],
      [""] // Spacing
    ];
  }, [titlePrefix, appliedReportType, companyInfo, REPORT_TYPE_OPTIONS]);

  const fetchExportData = async () => {
    let raw = [];
    if (tableRef.current && tableRef.current.getSortedData) {
      raw = tableRef.current.getSortedData();
    } else {
      const endpoint = REPORT_ENDPOINTS[appliedReportType];
      const companyId = localStorage.getItem("companyId");

      const conditions = [];
      const fromD = fromRef.current?.value;
      const toD = toRef.current?.value;

      if (fromD && toD) conditions.push(`tsp.inv_date BETWEEN '${fromD}' AND '${toD}'`);
      const partyClause = sqlEqualsOrIn("pm.display_name", selectedParty);
      const productClause = sqlEqualsOrIn("prod.product_name", selectedProduct);
      const invoiceClause = sqlEqualsOrIn("tsp.inv_no", invoiceNo);
      if (partyClause) conditions.push(partyClause);
      if (productClause) conditions.push(productClause);
      if (invoiceClause) conditions.push(invoiceClause);
      appendSalespersonTransporterClauses(conditions, { selectedSalesperson, selectedTransporter });

      const where = conditions.length ? conditions.join(" AND ") : "1=1";

      const params = {
        companyId: companyId || null,
        invType: invTypeValue,
        reportType: appliedReportType.toUpperCase(),
        where: where
      };

      const response = await api.get(endpoint, { params });
      raw = Array.isArray(response) ? response : response?.data || [];
    }

    if (appliedReportType === "transaction") {
      const lines = (raw || [])
        .filter((item) => item.productName || item.ProductName || item.product_name || item.item_name || item.itemName)
        .map(mapTransactionLine);

      const groupedRows = [];
      let current = null;

      lines.forEach((line) => {
        if (!current || current.invNo !== line.invNo) {
          current = {
            invDate: formatDisplayDate(line.invDate, 2),
            invNo: line.invNo,
            partyName: line.partyName,
            qty: 0,
            cogsSum: 0,
            itemTaxableAmount: 0,
            itemIgstAmount: 0,
            itemCgstAmount: 0,
            itemSgstAmount: 0,
            itemTaxAmount: 0,
            itemTotalAmount: 0,
            items: [],
          };
          groupedRows.push(current);
        }

        current.items.push(line);
        current.qty += line.qty;
        current.cogsSum += line.unitCogs * line.qty;
        current.itemTaxableAmount += line.itemTaxableAmount;
        current.itemIgstAmount += line.itemIgstAmount;
        current.itemCgstAmount += line.itemCgstAmount;
        current.itemSgstAmount += line.itemSgstAmount;
        current.itemTaxAmount += line.itemTaxAmount;
        current.itemTotalAmount += line.itemTotalAmount;
      });

      const excelRows = [];
      groupedRows.forEach((group) => {
        excelRows.push({
          invDate: group.invDate,
          invNo: group.invNo,
          partyName: group.partyName,
          qty: roundTo(group.qty),
          unitCogs: roundTo(group.qty ? group.cogsSum / group.qty : 0),
          rate: roundTo(group.qty ? group.itemTaxableAmount / group.qty : 0),
          itemTaxableAmount: roundTo(group.itemTaxableAmount),
          itemIgstAmount: roundTo(group.itemIgstAmount),
          itemCgstAmount: roundTo(group.itemCgstAmount),
          itemSgstAmount: roundTo(group.itemSgstAmount),
          itemTaxAmount: roundTo(group.itemTaxAmount),
          itemTotalAmount: roundTo(group.itemTotalAmount),
          _style: {
            fill: { fgColor: { rgb: "F8F9FA" } },
            font: { bold: true },
            border: { bottom: { style: "thin", color: { rgb: "CCCCCC" } } },
          },
        });

        group.items.forEach((line) => {
          excelRows.push({
            invDate: "",
            invNo: "",
            partyName: line.productName,
            qty: line.qty,
            unitCogs: line.unitCogs,
            rate: line.rate,
            itemTaxableAmount: line.itemTaxableAmount,
            itemIgstAmount: line.itemIgstAmount,
            itemCgstAmount: line.itemCgstAmount,
            itemSgstAmount: line.itemSgstAmount,
            itemTaxAmount: line.itemTaxAmount,
            itemTotalAmount: line.itemTotalAmount,
            _cellStyles: isSale && line.rate < line.unitCogs
              ? {
                rate: {
                  font: { color: { rgb: "FF0000" }, bold: true },
                  fill: { fgColor: { rgb: "F8D7DA" } },
                },
              }
              : {},
          });
        });
      });

      const overall = lines.reduce((acc, line) => {
        acc.qty += line.qty;
        acc.cogsSum += line.unitCogs * line.qty;
        acc.itemTaxableAmount += line.itemTaxableAmount;
        acc.itemIgstAmount += line.itemIgstAmount;
        acc.itemCgstAmount += line.itemCgstAmount;
        acc.itemSgstAmount += line.itemSgstAmount;
        acc.itemTaxAmount += line.itemTaxAmount;
        acc.itemTotalAmount += line.itemTotalAmount;
        return acc;
      }, {
        qty: 0, cogsSum: 0, itemTaxableAmount: 0, itemIgstAmount: 0,
        itemCgstAmount: 0, itemSgstAmount: 0, itemTaxAmount: 0, itemTotalAmount: 0,
      });

      excelRows.push({
        invDate: "Overall Total",
        qty: roundTo(overall.qty),
        unitCogs: roundTo(overall.qty ? overall.cogsSum / overall.qty : 0),
        rate: roundTo(overall.qty ? overall.itemTaxableAmount / overall.qty : 0),
        itemTaxableAmount: roundTo(overall.itemTaxableAmount),
        itemIgstAmount: roundTo(overall.itemIgstAmount),
        itemCgstAmount: roundTo(overall.itemCgstAmount),
        itemSgstAmount: roundTo(overall.itemSgstAmount),
        itemTaxAmount: roundTo(overall.itemTaxAmount),
        itemTotalAmount: roundTo(overall.itemTotalAmount),
        _style: TOTAL_ROW_STYLE,
      });

      return excelRows;
    }

    if (appliedReportType === "item") {
      const itemData = (raw || []).map((item) => {
        const row = mapItemRow(item);
        return {
          ...row,
          _cellStyles: isSale && row.unitCogs > row.avgPrice
            ? {
              avgPrice: {
                font: { color: { rgb: "FF0000" }, bold: true },
                fill: { fgColor: { rgb: "F8D7DA" } },
              },
            }
            : {},
        };
      });

      const sums = itemData.reduce((acc, row) => {
        acc.qty += row.qty;
        acc.cogsSum += row.unitCogs * row.qty;
        acc.taxableAmount += row.taxableAmount;
        acc.igstAmount += row.igstAmount;
        acc.cgstAmount += row.cgstAmount;
        acc.sgstAmount += row.sgstAmount;
        acc.taxAmount += row.taxAmount;
        acc.totalAmount += row.totalAmount;
        acc.addAmount += row.addAmount;
        return acc;
      }, {
        qty: 0, cogsSum: 0, taxableAmount: 0, igstAmount: 0, cgstAmount: 0, sgstAmount: 0,
        taxAmount: 0, totalAmount: 0, addAmount: 0,
      });

      itemData.push({
        productName: "Overall Total",
        qty: roundTo(sums.qty),
        unitCogs: roundTo(sums.qty ? sums.cogsSum / sums.qty : 0),
        avgPrice: roundTo(sums.qty ? sums.taxableAmount / sums.qty : 0),
        taxableAmount: roundTo(sums.taxableAmount),
        igstAmount: roundTo(sums.igstAmount),
        cgstAmount: roundTo(sums.cgstAmount),
        sgstAmount: roundTo(sums.sgstAmount),
        taxAmount: roundTo(sums.taxAmount),
        totalAmount: roundTo(sums.totalAmount),
        addPrice: roundTo(sums.qty ? sums.addAmount / sums.qty : 0),
        addAmount: roundTo(sums.addAmount),
        _style: TOTAL_ROW_STYLE,
      });

      return itemData;
    }

    const qtyDecimals = appliedReportType === "inv" ? 0 : 2;
    const dateYearDigits = appliedReportType === "date" ? 4 : 2;
    const rows = (raw || []).map((item) => mapSummaryRow(item, { dateYearDigits, qtyDecimals }));
    const labelKey = appliedReportType === "party" || appliedReportType === "salesperson" || appliedReportType === "transporter"
      ? "partyName"
      : appliedReportType === "month"
        ? "invNo"
        : "invDate";

    return [...rows, buildSummaryTotal(rows, labelKey, qtyDecimals)];
  };

  return (
    <div className="page-content">
      <Container fluid>
        <Row>
          <Col xs={12}>
            <div className="page-title-box d-sm-flex align-items-center justify-content-between">
              <h4 className="mb-sm-0">{titlePrefix} Register Report</h4>
            </div>
          </Col>
        </Row>

        <Row>
          <Col lg={12}>
            <Card>
              <CardBody>
                <Row className="g-3">
                  <Col md={2}>
                    <Label>Report Type</Label>
                    <Input
                      type="select"
                      value={reportType}
                      onChange={(e) => setReportType(e.target.value)}
                    >
                      {REPORT_TYPE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </Input>
                  </Col>

                  <Col lg={2}>
                    <div className="mb-3 mb-lg-0">
                      <Label>
                        From Date
                      </Label>
                      <Input
                        type="date"
                        defaultValue={fromDate}
                        innerRef={fromRef}
                      />
                    </div>
                  </Col>

                  <Col lg={2}>
                    <div className="mb-3 mb-lg-0">
                      <Label >
                        To Date
                      </Label>

                      <Input
                        type="date"
                        defaultValue={toDate}
                        innerRef={toRef}
                      />
                    </div>
                  </Col>
                  {/* <Col md={2}>
                    <Label>Customer</Label>
                    <Select
                      isMulti
                      closeMenuOnSelect={false}
                      value={selectedParty}
                      onChange={(value) => setSelectedParty(value || [])}
                      options={partyOptions}
                      isClearable
                      placeholder="Select..."
                      menuPlacement="auto" // or "top"
                      menuPortalTarget={document.body}
                      menuPosition="fixed"

                       hideSelectedOptions={false}
                      components={{ Option: CheckboxOption }}                                   
                      styles={multiFilterSelectStyles}
                    />
                  </Col> */}
                  <Col md={2}>
                    <Label>Customer</Label>
                    <Select
                      isMulti
                      closeMenuOnSelect={false}
                      value={selectedParty}
                      onChange={(value) => setSelectedParty(value || [])}
                      options={partyOptions}
                      isClearable
                      placeholder="Select..."
                      menuPlacement="auto"
                      menuPortalTarget={document.body}
                      menuPosition="fixed"
                      hideSelectedOptions={false}
                      components={{ Option: CheckboxOption }}
                      styles={multiFilterSelectStyles}

                      // Maintain search text after selecting an option
                      inputValue={searchParty}
                      onInputChange={(value, actionMeta) => {
                        if (actionMeta.action === "input-change") {
                          setSearchParty(value);
                        }
                      }}
                    />
                  </Col>
                  <Col md={2}>
                    <Label>Product</Label>
                    <Select
                      isMulti
                      closeMenuOnSelect={false}
                      value={selectedProduct}
                      onChange={(value) => setSelectedProduct(value || [])}
                      options={productOptions}
                      isClearable
                      placeholder="Select..."
                      menuPlacement="auto"   // opens up/down automatically
                      menuPortalTarget={document.body}  // renders outside container
                      menuPosition="fixed"
                      styles={multiFilterSelectStyles}

                      hideSelectedOptions={false}
                      components={{ Option: CheckboxOption }}

                      inputValue={searchProduct}
                      onInputChange={(value, actionMeta) => {
                        if (actionMeta.action === "input-change") {
                          setSearchProduct(value);
                        }
                      }}


                    />
                  </Col>
                  <Col md={2}>
                    <Label>Invoice No</Label>
                    <Select
                      isMulti
                      closeMenuOnSelect={false}
                      value={invoiceNo}
                      onChange={(value) => setInvoiceNo(value || [])}
                      options={invoiceOptions}
                      isClearable
                      placeholder="Select..."
                      menuPlacement="auto"
                      menuPortalTarget={document.body}
                      menuPosition="fixed"
                      styles={multiFilterSelectStyles}
                      hideSelectedOptions={false}
                      components={{ Option: CheckboxOption }}

                      inputValue={searchInvoiceNo}
                      onInputChange={(value, actionMeta) => {
                        if (actionMeta.action === "input-change") {
                          setSearchInvoiceNo(value);
                        }
                      }}
                    />
                  </Col>
                  {isSaleRegister && (
                    <>
                      <Col md={2}>
                        <Label>Sales Person</Label>
                        <Select
                          isMulti
                          closeMenuOnSelect={false}
                          value={selectedSalesperson}
                          onChange={(value) => setSelectedSalesperson(value || [])}
                          options={salespersonOptions}
                          isClearable
                          placeholder="Select..."
                          menuPlacement="auto"
                          menuPortalTarget={document.body}
                          menuPosition="fixed"
                          hideSelectedOptions={false}
                          components={{ Option: CheckboxOption }}
                          styles={multiFilterSelectStyles}
                          inputValue={searchSalesperson}
                          onInputChange={(value, actionMeta) => {
                            if (actionMeta.action === "input-change") {
                              setSearchSalesperson(value);
                            }
                          }}
                        />
                      </Col>
                      <Col md={2}>
                        <Label>Transporter</Label>
                        <Select
                          isMulti
                          closeMenuOnSelect={false}
                          value={selectedTransporter}
                          onChange={(value) => setSelectedTransporter(value || [])}
                          options={transporterOptions}
                          isClearable
                          placeholder="Select..."
                          menuPlacement="auto"
                          menuPortalTarget={document.body}
                          menuPosition="fixed"
                          hideSelectedOptions={false}
                          components={{ Option: CheckboxOption }}
                          styles={multiFilterSelectStyles}
                          inputValue={searchTransporter}
                          onInputChange={(value, actionMeta) => {
                            if (actionMeta.action === "input-change") {
                              setSearchTransporter(value);
                            }
                          }}
                        />
                      </Col>
                    </>
                  )}
                </Row>
                <Row className="mt-3 align-items-center">
                  <Col md={8}>
                    <div className="d-flex align-items-center gap-3">
                      <div className="d-flex align-items-center gap-2">
                        <Label className="mb-0 small" style={{ whiteSpace: "nowrap" }}>Rows:</Label>
                        <Input
                          type="select"
                          bsSize="sm"
                          style={{ width: "95px" }}
                          value={rowsPerPage}
                          onChange={(e) => {
                            setRowsPerPage(e.target.value);
                            setCurrentPage(1);
                          }}
                        >
                          <option value="100">100</option>
                          <option value="500">500</option>
                          <option value="1000">1000</option>
                          <option value="all">All</option>
                        </Input>
                      </div>

                      <div className="d-flex align-items-center gap-1">
                        <Button
                          color="light"
                          size="sm"
                          disabled={currentPage <= 1}
                          onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                        >
                          <i className="ri-arrow-left-s-line"></i>
                        </Button>
                        <Button color="primary" size="sm" style={{ minWidth: "30px" }}>
                          {currentPage}
                        </Button>
                        <Button
                          color="light"
                          size="sm"
                          disabled={totalEntries === 0 || (rowsPerPage !== 'all' && currentPage >= Math.ceil(totalEntries / Number(rowsPerPage)))}
                          onClick={() => setCurrentPage(prev => prev + 1)}
                        >
                          <i className="ri-arrow-right-s-line"></i>
                        </Button>
                      </div>

                      {totalEntries > 0 && (
                        <span className="text-muted small">
                          Total: <strong>{totalEntries}</strong> records
                        </span>
                      )}
                    </div>
                  </Col>
                  <Col md={4} className="d-flex justify-content-end gap-2 text-end">
                    <Button color="soft-secondary" onClick={clearFilters}>
                      Clear
                    </Button>
                    <Button color="primary" onClick={triggerGenerate}>
                      Generate
                    </Button>
                    <ExportButton
                      data={fetchExportData}
                      columns={exportColumns}
                      headerRows={headerRows}
                      fileName={`${titlePrefix}_Register_${appliedReportType}`}
                      iconOnly
                    />
                  </Col>
                </Row>
              </CardBody>
            </Card>
          </Col>
        </Row>

        {selectedReportComponent}
      </Container>
    </div>
  );
};

export default RegisterReport;
