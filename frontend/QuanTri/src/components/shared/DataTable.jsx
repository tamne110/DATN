import { useState, useMemo } from 'react';
import { EmptyState } from './EmptyState.jsx';

export function DataTable({ 
  columns, 
  rows, 
  rowKey = 'id', 
  emptyTitle = 'Chưa có dữ liệu', 
  emptyDescription = 'Hãy thêm dữ liệu để bắt đầu.',
  pageSize = 5 
}) {
  const [currentPage, setCurrentPage] = useState(1);

  const paginatedRows = useMemo(() => {
    if (!rows) return [];
    const startIndex = (currentPage - 1) * pageSize;
    return rows.slice(startIndex, startIndex + pageSize);
  }, [rows, currentPage, pageSize]);

  const totalPages = Math.ceil((rows?.length || 0) / pageSize);

  if (!rows?.length) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50">
              <tr>
                {columns.map((column) => (
                  <th key={column.key} className="px-6 py-4 text-left font-black text-slate-400 uppercase tracking-widest text-[10px]">
                    {column.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {paginatedRows.map((row) => (
                <tr key={row[rowKey]} className="align-middle hover:bg-slate-50/50 transition-colors">
                  {columns.map((column) => (
                    <td key={column.key} className="px-6 py-4 text-ink font-medium">
                      {column.render ? column.render(row) : row[column.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between px-6 py-4 bg-slate-50 rounded-[32px] border border-slate-100 shadow-sm">
          <div className="flex items-center gap-4">
            <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
              Trang {currentPage} / {totalPages}
            </p>
            <div className="flex gap-1">
              {Array.from({ length: totalPages }).map((_, i) => (
                <button
                  key={i}
                  onClick={() => setCurrentPage(i + 1)}
                  className={`w-6 h-6 rounded-lg text-[9px] font-black transition-all ${
                    currentPage === i + 1 
                      ? 'bg-ink text-white shadow-lg' 
                      : 'bg-white text-slate-400 hover:bg-slate-200'
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-[10px] font-black uppercase tracking-widest disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-50 transition-colors shadow-sm"
            >
              Trước
            </button>
            <button
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
              className="px-4 py-2 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest disabled:opacity-30 disabled:cursor-not-allowed hover:bg-black transition-colors shadow-lg shadow-slate-200"
            >
              Tiếp theo
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
