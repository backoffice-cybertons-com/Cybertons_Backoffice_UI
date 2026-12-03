import React, { useState } from "react";
import { Card, CardHeader, Col } from "reactstrap";
import BarLineChart from "./BarLineChart";
import SalesTrendChart from "./SalesTrendChart";

const FinancialChartsPanel = ({
  barLineSeries,
  salesTrendSeries,
  comparisonKpi,
  overviewKpi,
  comparisonColors,
  overviewColors,
  filter,
  loading,
  animateOnLoad,
}) => {
  const [view, setView] = useState("comparison");

  return (
    <Col xl={5}>
      <Card className="card-height-100">
        <CardHeader className="border-0 align-items-center d-flex">
          <h4 className="card-title mb-0 flex-grow-1">
            {view === "comparison" ? "Financial Comparison" : "Financial Overview"}
          </h4>
          <div className="btn-group" role="group" aria-label="Financial chart view">
            <button
              type="button"
              style={{ borderRadius: '20px' }} 
              className={`btn btn-sm shadow-none ${
                view === "comparison" ? "btn-primary" : "btn-soft-primary"
              }`}
              onClick={() => setView("comparison")}
            >
              <i className="ri-bar-chart-grouped-line me-1"></i>
              Comparison
            </button>
            <button
              type="button"
              style={{ borderRadius: '20px' }} 
              className={`btn btn-sm shadow-none ${
                view === "overview" ? "btn-primary" : "btn-soft-primary"
              }`}
              onClick={() => setView("overview")}
            >
              <i className="ri-line-chart-line me-1"></i>
              Overview
            </button>
          </div>
        </CardHeader>

        {view === "comparison" ? (
          <BarLineChart
            embedded
            seriesData={barLineSeries}
            kpiTotals={comparisonKpi}
            dataColors={comparisonColors}
            filter={filter}
            loading={loading}
            animateOnLoad={animateOnLoad}
          />
        ) : (
          <SalesTrendChart
            embedded
            seriesData={salesTrendSeries}
            kpiTotals={overviewKpi}
            dataColors={overviewColors}
            filter={filter}
            loading={loading}
            animateOnLoad={animateOnLoad}
          />
        )}
      </Card>
    </Col>
  );
};

export default FinancialChartsPanel;
