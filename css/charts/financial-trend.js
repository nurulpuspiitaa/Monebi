
/* Monetra — Financial Trend */

.financial-trend-panel {
  min-width: 0;
}

.financial-trend-types {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.financial-trend-ranges {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 16px;
}

.financial-trend-panel .chart-wrap {
  position: relative;
  width: 100%;
  min-width: 0;
  height: 280px;
}

.financial-trend-panel canvas {
  width: 100% !important;
  max-width: 100%;
}

@media (max-width: 480px) {
  .financial-trend-types {
    gap: 6px;
  }

  .financial-trend-ranges {
    gap: 4px;
    margin-bottom: 12px;
  }

  .financial-trend-panel .chart-wrap {
    height: 240px;
  }
}
