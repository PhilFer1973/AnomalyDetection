from sqlalchemy import text
from sqlalchemy.orm import Session


class ComparisonService:
    """Compares staged rows with permanent GL history before ingestion."""

    def compare_upload(self, upload_id: str, db: Session) -> dict[str, int | str]:
        db.execute(text("delete from ingestion_comparison where upload_batch_id = :upload_id"), {"upload_id": upload_id})

        db.execute(
            text(
                """
                insert into ingestion_comparison (
                    upload_batch_id,
                    staging_line_id,
                    business_key,
                    comparison_status,
                    existing_gl_line_id,
                    existing_content_hash,
                    new_content_hash
                )
                select
                    s.upload_batch_id,
                    s.id,
                    s.business_key,
                    case
                        when g.id is null then 'new'
                        when g.content_hash = s.content_hash then 'unchanged'
                        else 'amended'
                    end as comparison_status,
                    g.id,
                    g.content_hash,
                    s.content_hash
                from gl_line_staging s
                left join gl_line g
                    on g.business_key = s.business_key
                    and g.is_active_version = true
                where s.upload_batch_id = :upload_id
                """
            ),
            {"upload_id": upload_id},
        )

        db.execute(
            text(
                """
                insert into ingestion_comparison (
                    upload_batch_id,
                    staging_line_id,
                    business_key,
                    comparison_status,
                    existing_gl_line_id,
                    existing_content_hash,
                    new_content_hash
                )
                select
                    :upload_id,
                    null,
                    g.business_key,
                    'missing_from_latest_extract',
                    g.id,
                    g.content_hash,
                    null
                from gl_line g
                where g.is_active_version = true
                    and g.present_in_latest_extract = true
                    and not exists (
                        select 1
                        from gl_line_staging s
                        where s.upload_batch_id = :upload_id
                            and s.business_key = g.business_key
                    )
                """
            ),
            {"upload_id": upload_id},
        )

        db.execute(
            text("update upload_batch set status = 'compared' where id = :upload_id"),
            {"upload_id": upload_id},
        )
        db.commit()
        return self.comparison_summary(upload_id, db)

    def comparison_summary(self, upload_id: str, db: Session) -> dict[str, int | str]:
        rows = db.execute(
            text(
                """
                select comparison_status, count(*) as line_count
                from ingestion_comparison
                where upload_batch_id = :upload_id
                group by comparison_status
                """
            ),
            {"upload_id": upload_id},
        ).mappings()
        summary = {
            "upload_id": upload_id,
            "new_lines": 0,
            "amended_lines": 0,
            "unchanged_lines": 0,
            "missing_from_latest_extract": 0,
        }
        label_map = {
            "new": "new_lines",
            "amended": "amended_lines",
            "unchanged": "unchanged_lines",
            "missing_from_latest_extract": "missing_from_latest_extract",
        }
        for row in rows:
            summary[label_map[row["comparison_status"]]] = int(row["line_count"])
        return summary
