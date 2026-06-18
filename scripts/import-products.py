#!/usr/bin/env python3
"""Import Hettich products from Excel into SQLite database."""

import sqlite3
import sys
import os
import re

try:
    import openpyxl
except ImportError:
    print("Installing openpyxl...")
    os.system("pip3 install openpyxl -q")
    import openpyxl

EXCEL_PATH = sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser(
    "~/Downloads/HCR_Data_EN_CS_HU_0226-01.xlsx"
)

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(SCRIPT_DIR, "..", "prisma", "dev.db")

print(f"Excel: {EXCEL_PATH}")
print(f"Database: {DB_PATH}")

wb = openpyxl.load_workbook(EXCEL_PATH, read_only=True, data_only=True)
ws = wb["ExportHCR_2601"]
rows = list(ws.iter_rows(values_only=True))
headers = rows[0]
print(f"Headers: {len(headers)}, Data rows: {len(rows) - 1}")

# Map header names to indices
col = {h: i for i, h in enumerate(headers) if h is not None}

conn = sqlite3.connect(DB_PATH)
cur = conn.cursor()

def safe_str(val):
    if val is None:
        return None
    s = str(val).strip()
    return s if s else None

imported = 0
skipped = 0

for row in rows[1:]:
    order_no_raw = row[col.get("Order no.", 0)]
    try:
        order_no = int(order_no_raw)
    except (TypeError, ValueError):
        skipped += 1
        continue

    def get(key):
        idx = col.get(key)
        if idx is None:
            return None
        return safe_str(row[idx])

    # Check if exists
    cur.execute("SELECT id FROM Product WHERE orderNo = ?", (order_no,))
    existing = cur.fetchone()

    if existing:
        skipped += 1
        continue

    cur.execute("""
        INSERT INTO Product (
            orderNo, articleEn, articleCs,
            descriptionEn, descriptionCs,
            material, finish, color,
            imageFilename,
            installPdf1En, installPdf1Cs,
            installPdf2En, installPdf2Cs,
            cadUrl3d, cadUrl2d,
            status, createdAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
    """, (
        order_no,
        get("Article"),
        get("Typ artiklu"),
        get("Article text online catalogue"),
        get("Popis položky v\xa0online katalogu"),
        get("Material"),
        get("Finish"),
        get("Colour"),
        get("Image"),
        get("Installation instructions 01"),
        get("Montážní návod 01"),
        get("Installation instructions 02"),
        get("Montážní návod 02"),
        get("Article data 2D/3D (DWG/DXF)"),
        get("Drilling pattern 2D (DXF)"),
        get("Status výrobku Produktový manager"),
    ))

    imported += 1
    if imported % 500 == 0:
        conn.commit()
        print(f"  {imported}/{len(rows)-1} imported...")

conn.commit()
conn.close()
print(f"\nDone! Imported: {imported}, Skipped: {skipped}")
