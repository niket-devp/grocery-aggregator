'use client';

import { useMemo, useState } from 'react';
import LoadingIndicator from './LoadingIndicator';
import EmptyState from './EmptyState';
import './DataTable.css';

function DataTable({
  columns = [],
  data = [],
  rowKey = 'id',
  loading = false,
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your search or filter criteria.',
  emptyAction,
  onRowClick,
  ariaLabel = 'Data table',
}) {
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });

  const sortedData = useMemo(() => {
    if (!sortConfig.key) return data;
    return [...data].sort((a, b) => {
      const aVal = a[sortConfig.key];
      const bVal = b[sortConfig.key];
      if (aVal === bVal) return 0;
      const comparison =
        typeof aVal === 'number' && typeof bVal === 'number'
          ? aVal - bVal
          : String(aVal ?? '').localeCompare(String(bVal ?? ''), undefined, {
              numeric: true,
              sensitivity: 'base',
            });
      return sortConfig.direction === 'asc' ? comparison : -comparison;
    });
  }, [data, sortConfig]);

  const handleSort = (key) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  if (loading) {
    return <LoadingIndicator fullWidth label="Loading table data..." />;
  }

  if (!data.length) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  return (
    <div className="datatable-wrap">
      <table className="datatable" aria-label={ariaLabel}>
        <thead>
          <tr>
            {columns.map((col) => {
              const alignClass = col.align ? `datatable-align-${col.align}` : '';
              return (
                <th key={col.key} className={alignClass} scope="col">
                  {col.sortable ? (
                    <button
                      type="button"
                      className="datatable-sort-btn"
                      onClick={() => handleSort(col.key)}
                    >
                      <span>{col.header}</span>
                      {sortConfig.key === col.key && (
                        <span aria-hidden="true">
                          {sortConfig.direction === 'asc' ? '▲' : '▼'}
                        </span>
                      )}
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>

        <tbody>
          {sortedData.map((row, index) => {
            const key = typeof rowKey === 'function' ? rowKey(row) : row[rowKey] ?? index;
            return (
              <tr
                key={key}
                className={onRowClick ? 'datatable-clickable' : undefined}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
              >
                {columns.map((col) => {
                  const alignClass = col.align ? `datatable-align-${col.align}` : '';
                  return (
                    <td key={col.key} className={alignClass}>
                      {col.render ? col.render(row) : row[col.key]}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default DataTable;
