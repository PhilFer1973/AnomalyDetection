import { Download } from "lucide-react";
import { useState } from "react";

import { apiClient, errorMessage } from "../api/client";

export default function Exports() {
  const [message, setMessage] = useState("");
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
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-ink">Export Excel Control Pack</h2>
      </div>
      <section className="panel">
        <div className="panel-body space-y-3">
          <p className="text-sm text-slate-700">Export flagged exceptions for follow up and controls assessment</p>
          <button className="primary-button" type="button" onClick={downloadReviewPack} disabled={isBusy}>
            <Download size={18} aria-hidden="true" />
            Download review pack
          </button>
          {message && <p className="text-sm font-medium text-slate-600">{message}</p>}
        </div>
      </section>
    </div>
  );
}
