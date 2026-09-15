import pdfplumber
from docx import Document


def extract_pdf_text(file_path):
    """Extract text from a PDF resume using pdfplumber."""
    text = ""
    with pdfplumber.open(file_path) as pdf:
        for page in pdf.pages:
            page_text = page.extract_text()
            if page_text:
                text += page_text + "\n"
    return text


def extract_docx_text(file_path):
    """Extract text from a .docx resume including paragraphs and tables."""
    doc = Document(file_path)
    parts = []

    for para in doc.paragraphs:
        if para.text.strip():
            parts.append(para.text.strip())

    # Resumes often use tables for layouts — extract those too
    for table in doc.tables:
        for row in table.rows:
            cells = [cell.text.strip() for cell in row.cells]
            row_text = " | ".join(c for c in cells if c)
            if row_text.strip(" |"):
                parts.append(row_text)

    return "\n".join(parts)


def extract_resume_text(file_path):
    """Dispatch based on file extension. Supports .pdf and .docx."""
    lower = file_path.lower()

    if lower.endswith(".pdf"):
        return extract_pdf_text(file_path)

    if lower.endswith(".docx"):
        return extract_docx_text(file_path)

    raise ValueError(
        f"Unsupported file type: {file_path}. "
        "Only .pdf and .docx are supported."
    )