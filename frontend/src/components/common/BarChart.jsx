'use client';

import EmptyState from './EmptyState';
import './BarChart.css';

function BarChart({
  data = [],
  valueFormatter = (val) => String(val),
  barColor = 'var(--color-admin)',
  ariaLabel = 'Bar chart',
}) {
  if (!data.length) {
    return <EmptyState title="No chart data" description="Adjust filters to view chart metrics." />;
  }

  const maxValue = Math.max(...data.map((d) => Number(d.value) || 0), 1);

  return (
    <div className="bar-chart" role="img" aria-label={ariaLabel}>
      {data.map((item) => {
        const numeric = Number(item.value) || 0;
        const widthPercent = Math.max(4, Math.round((numeric / maxValue) * 100));

        return (
          <div key={item.label} className="bar-chart-row">
            <span className="bar-chart-label" title={item.label}>
              {item.label}
            </span>
            <div className="bar-chart-track">
              <div
                className="bar-chart-fill"
                style={{ width: `${widthPercent}%`, backgroundColor: item.color || barColor }}
              />
            </div>
            <span className="bar-chart-value">{valueFormatter(numeric)}</span>
          </div>
        );
      })}
    </div>
  );
}

export default BarChart;
