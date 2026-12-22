import React, { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Download, FileSpreadsheet } from 'lucide-react';
import reportService from '../services/reportService';
import { showToast } from '@/utils/toastUtility';
import { getErrorMessage } from '@/utils/apiHelper';
import { downloadBlob } from '@/utils/fileDownload';

/** Exports the active report as CSV (the only format the server produces). */
export const ExportModal = ({ isOpen, onClose, activeReportType = 'revenue', startDate, endDate }) => {
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async (e) => {
    e?.preventDefault();
    setIsExporting(true);
    try {
      const params = { type: activeReportType, reportType: activeReportType, format: 'csv' };
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      // API interceptor resolves blob requests to the Blob itself.
      const blob = await reportService.exportReport(params);
      if (!(blob instanceof Blob) || blob.size === 0) throw new Error('Export returned no data');
      const range = startDate && endDate ? `_${startDate}_to_${endDate}` : '';
      downloadBlob(blob, `Cosmoplanet_${activeReportType}_Report${range}.csv`);
      showToast.success('Report exported as CSV');
      onClose();
    } catch (error) {
      showToast.error(getErrorMessage(error, 'Failed to export report'));
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Modal
      icon={Download}
      confirmDiscard={false}
      isOpen={isOpen}
      onClose={onClose}
      title="Export Report"
      subtitle={`Exporting ${activeReportType.toUpperCase()} report as CSV`}
      maxWidth="max-w-md"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} isDisabled={isExporting}>
            Cancel
          </Button>
          <Button size="sm" onClick={handleExport} isLoading={isExporting} leftIcon={Download}>
            Download CSV
          </Button>
        </>
      }
    >
      <form onSubmit={handleExport} className="space-y-4 text-xs">
        <div className="p-3 rounded-xl border border-primary-200 dark:border-primary-900 bg-primary-50/50 dark:bg-primary-950/40 text-primary-900 dark:text-primary-200 flex items-center gap-3">
          <FileSpreadsheet className="w-5 h-5 text-primary-600 shrink-0" />
          <span>
            CSV export (opens in Excel / Google Sheets)
            {startDate && endDate ? ` for ${startDate} to ${endDate}` : ''}.
          </span>
        </div>
      </form>
    </Modal>
  );
};

export default ExportModal;
