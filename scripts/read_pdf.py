import sys
try:
    import fitz  # PyMuPDF
    doc = fitz.open('reference/paper.pdf')
    text = ""
    for page in doc:
        text += page.get_text()
    print(text[:2000])
except Exception as e:
    try:
        from PyPDF2 import PdfReader
        reader = PdfReader('reference/paper.pdf')
        text = ""
        for page in reader.pages:
            text += page.extract_text()
        print(text[:2000])
    except Exception as e2:
        print("FAILED", e, e2)
