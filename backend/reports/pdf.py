"""
FADA Obstetric-style ultrasound report PDF (ReportLab).
"""
from __future__ import annotations

import io
from datetime import datetime

from django.utils import timezone
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_JUSTIFY
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    HRFlowable,
)


DISCLAIMER = (
    "This report is AI-assisted and intended for clinical decision support only. "
    "It is not a final diagnosis. Findings must be confirmed by a qualified clinician "
    "in the context of a full obstetric assessment."
)


def _styles():
    base = getSampleStyleSheet()
    styles = {
        "title": ParagraphStyle(
            "FadaTitle",
            parent=base["Heading1"],
            fontSize=16,
            alignment=TA_CENTER,
            spaceAfter=4,
            textColor=colors.HexColor("#0a1628"),
        ),
        "subtitle": ParagraphStyle(
            "FadaSubtitle",
            parent=base["Normal"],
            fontSize=10,
            alignment=TA_CENTER,
            textColor=colors.HexColor("#334155"),
            spaceAfter=2,
        ),
        "section": ParagraphStyle(
            "FadaSection",
            parent=base["Heading2"],
            fontSize=11,
            spaceBefore=14,
            spaceAfter=6,
            textColor=colors.HexColor("#0a1628"),
        ),
        "body": ParagraphStyle(
            "FadaBody",
            parent=base["Normal"],
            fontSize=10,
            leading=14,
            alignment=TA_JUSTIFY,
            textColor=colors.HexColor("#1e293b"),
        ),
        "muted": ParagraphStyle(
            "FadaMuted",
            parent=base["Normal"],
            fontSize=9,
            textColor=colors.HexColor("#64748b"),
            alignment=TA_CENTER,
        ),
        "label": ParagraphStyle(
            "FadaLabel",
            parent=base["Normal"],
            fontSize=9,
            textColor=colors.HexColor("#475569"),
        ),
        "value": ParagraphStyle(
            "FadaValue",
            parent=base["Normal"],
            fontSize=10,
            textColor=colors.HexColor("#0f172a"),
        ),
        "disclaimer": ParagraphStyle(
            "FadaDisclaimer",
            parent=base["Normal"],
            fontSize=8,
            leading=11,
            textColor=colors.HexColor("#64748b"),
            alignment=TA_CENTER,
        ),
    }
    return styles


def _kv_table(rows, col_widths=None):
    """rows: list of (label, value)"""
    data = [
        [
            Paragraph(str(k), ParagraphStyle("k", fontSize=9, textColor=colors.HexColor("#475569"))),
            Paragraph(str(v if v not in (None, "") else "—"), ParagraphStyle("v", fontSize=10, textColor=colors.HexColor("#0f172a"))),
        ]
        for k, v in rows
    ]
    table = Table(data, colWidths=col_widths or [55 * mm, 120 * mm])
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#f1f5f9")),
                ("BOX", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                ("INNERGRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#e2e8f0")),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (-1, -1), 6),
                ("RIGHTPADDING", (0, 0), (-1, -1), 6),
                ("TOPPADDING", (0, 0), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    return table


def _fmt_dt(dt):
    if not dt:
        return "—"
    if timezone.is_aware(dt):
        dt = timezone.localtime(dt)
    return dt.strftime("%d %b %Y %H:%M")


def build_report_pdf(report) -> bytes:
    """
    Build an obstetric e-file style PDF for a Report instance.
    Returns PDF bytes.
    """
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=18 * mm,
        rightMargin=18 * mm,
        topMargin=16 * mm,
        bottomMargin=16 * mm,
        title=report.title or "FADA Ultrasound Report",
        author="FADA Clinical Platform",
    )
    styles = _styles()
    story = []

    # Header
    story.append(Paragraph("OBSTETRIC PATIENT E-FILE", styles["title"]))
    story.append(Paragraph("FADA Ultrasound Analysis Report", styles["subtitle"]))
    reg = report.registration_number or (report.mother.registration_number if report.mother else "") or "—"
    story.append(Paragraph(f"Registration No: <b>{reg}</b>", styles["subtitle"]))
    story.append(Paragraph(f"Generated: {_fmt_dt(timezone.now())}", styles["muted"]))
    story.append(Spacer(1, 6))
    story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#0ea5e9")))
    story.append(Spacer(1, 8))

    # 1. Patient demographics
    story.append(Paragraph("1. Patient Demographics", styles["section"]))
    mother = report.mother
    full_name = report.patient_full_name or (mother.get_full_name() if mother else "") or "—"
    phone = report.patient_phone or (getattr(mother, "phone_number", None) if mother else "") or "—"
    email = report.patient_email or (mother.email if mother else "") or "—"
    residence = report.patient_residence or "—"
    due = "—"
    if mother and getattr(mother, "expected_due_date", None):
        due = mother.expected_due_date.strftime("%d %b %Y")
    gest = "—"
    if mother and getattr(mother, "gestation_weeks", None):
        gest = f"{mother.gestation_weeks} weeks"

    story.append(
        _kv_table(
            [
                ("Full Name", full_name),
                ("Registration Number", reg),
                ("Phone", phone),
                ("Email", email),
                ("Place of Residence", residence),
                ("Expected Due Date", due),
                ("Gestation (recorded)", gest),
            ]
        )
    )

    # 2. Clinician / scan meta
    story.append(Paragraph("2. Examination Details", styles["section"]))
    clinician = report.clinician
    clin_name = clinician.get_full_name() if clinician else "—"
    hospital = getattr(clinician, "hospital_clinic", None) or "—"
    license_no = getattr(clinician, "license_number", None) or "—"
    scan = getattr(report, "scan", None)
    scan_type = report.scan_type or (scan.get_scan_type_display() if scan else "—")
    analyzed_at = _fmt_dt(getattr(scan, "analyzed_at", None) or report.created_at)

    story.append(
        _kv_table(
            [
                ("Clinician", clin_name),
                ("License No.", license_no),
                ("Hospital / Clinic", hospital),
                ("Scan Type", scan_type),
                ("Analysis Date", analyzed_at),
                ("Report Status", report.get_status_display()),
            ]
        )
    )

    # 3. AI analysis summary
    story.append(Paragraph("3. AI Analysis Summary", styles["section"]))
    conf = report.confidence_score
    conf_txt = f"{conf * 100:.1f}%" if conf is not None else "—"
    anomaly_txt = "Yes" if report.anomalies_detected else "No"
    label = report.ai_label or "—"

    story.append(
        _kv_table(
            [
                ("Predicted Label", label),
                ("Anomalies Detected", anomaly_txt),
                ("Confidence / CHD Probability", conf_txt),
            ]
        )
    )

    # Heart extra probs if present
    snap = report.analysis_snapshot or {}
    raw = snap.get("raw") or {}
    if report.scan_type == "heart" or (scan and getattr(scan, "scan_type", "") == "heart"):
        p_chd = raw.get("probability_chd")
        p_non = raw.get("probability_non_chd")
        if p_chd is not None or p_non is not None:
            story.append(Spacer(1, 6))
            story.append(
                _kv_table(
                    [
                        ("CHD Probability", f"{float(p_chd) * 100:.1f}%" if p_chd is not None else "—"),
                        ("Non-CHD Probability", f"{float(p_non) * 100:.1f}%" if p_non is not None else "—"),
                    ]
                )
            )

    # 4. Findings
    story.append(Paragraph("4. Findings", styles["section"]))
    story.append(Paragraph((report.findings or report.summary or "Not recorded.").replace("\n", "<br/>"), styles["body"]))

    # 5. Simple explanation for mother
    story.append(Paragraph("5. Explanation in Simple Terms", styles["section"]))
    simple = report.simple_explanation or "Not recorded."
    story.append(Paragraph(simple.replace("\n", "<br/>"), styles["body"]))

    # 6. Recommendations
    story.append(Paragraph("6. Recommendations", styles["section"]))
    rec = report.recommendations or (
        "Please discuss these results with your clinician. "
        "Further specialist review may be advised depending on clinical context."
    )
    story.append(Paragraph(rec.replace("\n", "<br/>"), styles["body"]))

    # 7. Clinical notes
    story.append(Paragraph("7. Clinician Notes", styles["section"]))
    notes = report.clinical_notes or "No additional notes recorded."
    story.append(Paragraph(notes.replace("\n", "<br/>"), styles["body"]))

    # 8. Summary box
    story.append(Paragraph("8. Report Summary", styles["section"]))
    story.append(Paragraph((report.summary or "—").replace("\n", "<br/>"), styles["body"]))

    # Disclaimer
    story.append(Spacer(1, 16))
    story.append(HRFlowable(width="100%", thickness=0.6, color=colors.HexColor("#94a3b8")))
    story.append(Spacer(1, 8))
    story.append(Paragraph(DISCLAIMER, styles["disclaimer"]))
    story.append(Spacer(1, 6))
    story.append(
        Paragraph(
            "Generated by FADA — Fetal Anomaly Detection Algorithm. For informational purposes only.",
            styles["muted"],
        )
    )

    doc.build(story)
    pdf = buffer.getvalue()
    buffer.close()
    return pdf