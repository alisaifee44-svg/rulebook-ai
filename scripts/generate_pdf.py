#!/usr/bin/env python3
"""
scripts/generate_pdf.py
Creates the PDF corpus document using reportlab (if available) or fpdf2.
Run: python scripts/generate_pdf.py
"""
import sys
from pathlib import Path

PDF_CONTENT = """DEMO UNIVERSITY — ACADEMIC PROBATION AND REINSTATEMENT POLICY
Document: DUACPR-2024-06
Status: SYNTHETIC DEMO DATA — NOT OFFICIAL UNIVERSITY POLICY
Last Revised: Academic Year 2024-2025

Section 1 — Introduction and Purpose

Academic Probation is a formal status imposed by Demo University on students
whose academic performance falls below the minimum standards required for
continuation in their programme. The purpose of Academic Probation is not
punitive but corrective: it serves as a structured intervention to help students
identify challenges, access support services, and improve their academic standing
before more serious consequences become necessary.

This policy applies to all enrolled undergraduate, postgraduate, and diploma
students of Demo University. It should be read alongside the Attendance Policy
(DUAP-2024-01), the Examination Rules (DUER-2024-02), and the Scholarship Policy
(DUSC-2024-09).

Section 2 — Grounds for Academic Probation

2.1 CGPA Threshold
A student shall be placed on Academic Probation at the end of any semester in
which their Cumulative Grade Point Average (CGPA) falls below 5.0 on the
10-point scale. Students who were previously on probation and whose CGPA
recovers to 5.0 or above are automatically removed from probation status,
subject to Section 5 of this policy.

2.2 Detention in Multiple Subjects
A student who is detained (declared ineligible for examinations due to
insufficient attendance) in more than 50 percent of their enrolled subjects
in a given semester shall be placed on Academic Probation for the following
semester. Detention in a single subject, while academically consequential, is
not in itself grounds for probation.

2.3 Consecutive Failures
A student who obtains a failing grade (Grade F) in the same subject in three
or more consecutive examination attempts shall be placed on Academic Probation.
This applies whether the attempts are in End-Semester Examinations or
Supplementary Examinations.

2.4 Persistent Attendance Violations
A student who has been detained in one or more subjects in two consecutive
semesters on account of insufficient attendance, and whose attendance in the
current semester falls below 65 percent in any subject by the midpoint of the
semester, may be placed on a Preliminary Probation Notice by the Head of
Department. If attendance does not recover to at least 72 percent by the
end of the semester, the student will be placed on formal Academic Probation.

Section 3 — Notification of Probation

When a student is placed on Academic Probation, the Office of the Registrar
shall notify the student in writing within ten working days of the end of
semester result publication. Notification shall also be sent to:
- The student's parent or legal guardian
- The concerned Head of Department
- The student's faculty advisor
- The Financial Aid Office (if the student holds a scholarship)

The notification shall include: the specific grounds for probation, the
conditions that must be met to be removed from probation, the support services
available, and the consequences of failing to meet probation conditions.

Section 4 — Conditions of Academic Probation

During the semester(s) in which a student is on Academic Probation, the
following conditions apply:

4.1 Reduced Credit Load
Students on Academic Probation may not register for more than 18 credits per
semester. The Head of Department may further reduce this limit where appropriate.

4.2 Mandatory Counselling
Students on Academic Probation must meet with their faculty advisor or the
university's academic counselling service at least once per month during the
probationary period. Failure to attend mandatory counselling sessions may
result in escalation of the probation to a suspension warning.

4.3 Academic Monitoring
The Head of Department shall monitor the academic progress of probationary
students at the midpoint of each semester. If a student is not showing
adequate progress, the Head of Department may recommend early intervention
to the Dean of Academic Affairs.

4.4 Scholarship Implications
Students on Academic Probation who hold merit-based scholarships will have
their scholarships suspended for the duration of the probationary period.
Need-based fee waivers are not affected by probation status. Scholarship
reinstatement conditions are described in the Scholarship Policy (DUSC-2024-09).

Section 5 — Removal from Probation

A student shall be removed from Academic Probation when:
(a) Their semester-end CGPA rises to 5.5 or above (note: the threshold for
    removal is 5.5, which is higher than the threshold of 5.0 that triggered
    probation, to ensure sustained improvement), AND
(b) They have not been detained in any subject in the semester under review, AND
(c) They have met all mandatory counselling requirements.

Removal from probation is not automatic. The student must submit a Probation
Review Application to the Office of the Registrar within ten working days of
the publication of results. The Registrar will confirm removal from probation
within five working days.

Section 6 — Escalation: Academic Suspension

6.1 Grounds for Suspension
If a student on Academic Probation fails to meet the probation conditions within
two consecutive semesters, the Dean of Academic Affairs may recommend academic
suspension. Academic Suspension means the student is required to take a mandatory
break from studies for one full academic year.

6.2 Return from Suspension
A suspended student may apply for reinstatement after the mandatory break period.
The application must be submitted to the Dean of Academic Affairs at least thirty
days before the start of the semester in which the student wishes to return. The
Dean of Academic Affairs, in consultation with the Head of Department, will decide
on reinstatement.

Section 7 — Expulsion

A student who returns from Academic Suspension and fails to maintain satisfactory
academic standing (CGPA below 5.0 or detention in more than 50 percent of subjects)
in the first semester following reinstatement may be recommended for expulsion from
the university by the Dean of Academic Affairs. The recommendation is reviewed by
the Academic Council, and the student has the right to be heard before any
expulsion decision is made final.

Section 8 — Records

Probation and suspension records are maintained in the student's permanent
academic file. Probation status is noted on the student's internal academic
record but is not reflected on the official academic transcript issued to
third parties, unless the student is ultimately expelled.

This document is SYNTHETIC DEMO DATA created for the purpose of demonstrating
an AI evidence-based Q&A system. It does not represent the official academic
probation policy of any real university.
"""


def create_pdf_with_reportlab(output_path: Path):
    """Create PDF using reportlab."""
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib.units import cm
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
    from reportlab.lib.enums import TA_LEFT, TA_CENTER

    doc = SimpleDocTemplate(
        str(output_path),
        pagesize=A4,
        rightMargin=2.5 * cm,
        leftMargin=2.5 * cm,
        topMargin=2.5 * cm,
        bottomMargin=2.5 * cm,
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle('Title', parent=styles['Heading1'], fontSize=13, alignment=TA_CENTER)
    body_style = ParagraphStyle('Body', parent=styles['Normal'], fontSize=10, leading=14, spaceAfter=6)
    heading_style = ParagraphStyle('Heading', parent=styles['Heading2'], fontSize=11, spaceBefore=12)

    story = []
    for line in PDF_CONTENT.strip().splitlines():
        stripped = line.strip()
        if not stripped:
            story.append(Spacer(1, 6))
        elif stripped.startswith('DEMO UNIVERSITY') or stripped.startswith('Document:') or stripped.startswith('Status:') or stripped.startswith('Last Revised:'):
            story.append(Paragraph(stripped, title_style))
        elif stripped.startswith('Section ') and stripped[8].isdigit():
            story.append(Paragraph(stripped, heading_style))
        elif stripped.isupper() and len(stripped) > 5 and stripped[0].isalpha():
            story.append(Paragraph(stripped, heading_style))
        else:
            story.append(Paragraph(stripped, body_style))

    doc.build(story)
    print(f"PDF created: {output_path}")


def create_pdf_with_fpdf(output_path: Path):
    """Fallback: create PDF using fpdf2."""
    from fpdf import FPDF

    pdf = FPDF()
    pdf.add_page()
    pdf.set_auto_page_break(auto=True, margin=20)
    pdf.set_font("Helvetica", size=10)

    for line in PDF_CONTENT.strip().splitlines():
        stripped = line.strip()
        if not stripped:
            pdf.ln(3)
        elif stripped.startswith('DEMO UNIVERSITY'):
            pdf.set_font("Helvetica", style='B', size=12)
            pdf.multi_cell(0, 6, stripped)
            pdf.set_font("Helvetica", size=10)
        elif stripped.startswith('Section ') and len(stripped) > 12:
            pdf.set_font("Helvetica", style='B', size=10)
            pdf.ln(4)
            pdf.multi_cell(0, 6, stripped)
            pdf.set_font("Helvetica", size=10)
        elif stripped.isupper() and len(stripped) > 10:
            pdf.set_font("Helvetica", style='B', size=10)
            pdf.multi_cell(0, 6, stripped)
            pdf.set_font("Helvetica", size=10)
        else:
            pdf.multi_cell(0, 5, stripped)

    pdf.output(str(output_path))
    print(f"PDF created (fpdf2): {output_path}")


if __name__ == "__main__":
    output_path = Path(__file__).parent.parent / "data" / "corpus" / "08_academic_probation.pdf"

    if output_path.exists():
        print(f"PDF already exists: {output_path}")
        sys.exit(0)

    # Try reportlab first, then fpdf2
    try:
        create_pdf_with_reportlab(output_path)
    except ImportError:
        try:
            create_pdf_with_fpdf(output_path)
        except ImportError:
            print("Neither reportlab nor fpdf2 installed. Creating text fallback instead.")
            txt_path = output_path.with_suffix('.txt')
            txt_path.write_text(PDF_CONTENT, encoding='utf-8')
            print(f"Text fallback created: {txt_path}")
