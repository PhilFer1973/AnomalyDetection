import { Download } from "lucide-react";
import { useState } from "react";

import { apiClient, errorMessage } from "../api/client";
import StatusMessage from "../components/StatusMessage";

export default function Exports() {
  const [message, setMessage] = useState("Download the Excel control pack after anomalies and reviews exist.");
  const [isBusy, setIsBusy] = useState(false);

  async function downloadReviewPack() {
    setIsBusy(true);
    try {
      const response = await apiClient.get<Blob>("/exports/review-pack", { responseType: "blob" });
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = "GL_Anomaly_Review_Pack.xlsx";
      link.click();
      URL.revokeObjectURL(url);
      setMessage("Review pack downloaded.");
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Exports</p>
        <h2 className="mt-1 text-2xl font-semibold">Excel control pack</h2>
      </div>
      <section className="panel">
        <div className="panel-body space-y-4">
          <p className="text-sm text-slate-700">
            The V1 export includes open anomalies, reviewed anomalies, review decisions, manual flags, dashboard summary,
            rule list and ingestion comparison summary.
          </p>
          <button className="primary-button" type="button" onClick={downloadReviewPack} disabled={isBusy}>
            <Download size={18} aria-hidden="true" />
            Download review pack
          </button>
          <StatusMessage>{message}</StatusMessage>
        </div>
      </section>
    </div>
  );
}
