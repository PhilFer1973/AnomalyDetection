export default function ValidationReport() {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Validation report</p>
        <h2 className="mt-1 text-2xl font-semibold">Correct the file and upload again if validation fails</h2>
      </div>
      <section className="panel">
        <div className="panel-header">
          <h3 className="text-base font-semibold">Latest validation status</h3>
        </div>
        <div className="panel-body">
          <p className="text-sm text-slate-700">
            Once upload history is connected to Supabase, this page will show file summary, row count, period range,
            entities found, validation status and detailed error rows.
          </p>
        </div>
      </section>
    </div>
  );
}
