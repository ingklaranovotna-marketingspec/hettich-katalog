import * as XLSX from "xlsx";
import path from "path";
import { fileURLToPath } from "url";
import { PrismaClient } from "../app/generated/prisma/client.ts";
import { PrismaLibSQL } from "@prisma/adapter-libsql";
import { createClient } from "@libsql/client";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const EXCEL_PATH =
  process.argv[2] ||
  path.join(
    process.env.HOME || "",
    "Downloads",
    "HCR_Data_EN_CS_HU_0226-01.xlsx"
  );

const libsql = createClient({
  url: `file:${path.join(__dirname, "..", "prisma", "dev.db")}`,
});
const adapter = new PrismaLibSQL(libsql);
const prisma = new PrismaClient({ adapter } as any);

async function main() {
  console.log("Loading Excel file:", EXCEL_PATH);
  const workbook = XLSX.readFile(EXCEL_PATH);
  const sheet = workbook.Sheets["ExportHCR_2601"];
  const rows = XLSX.utils.sheet_to_json(sheet, { defval: null }) as Record<
    string,
    string | number | null
  >[];

  console.log(`Found ${rows.length} rows. Starting import...`);

  let imported = 0;
  let skipped = 0;

  for (const row of rows) {
    const orderNo = Number(row["Order no."]);
    if (!orderNo || isNaN(orderNo)) {
      skipped++;
      continue;
    }

    await (prisma as any).product.upsert({
      where: { orderNo },
      update: {},
      create: {
        orderNo,
        articleEn: String(row["Article"] || ""),
        articleCs: row["Typ artiklu"] ? String(row["Typ artiklu"]) : null,
        descriptionEn: row["Article text online catalogue"]
          ? String(row["Article text online catalogue"])
          : null,
        descriptionCs: row["Popis polo\u017eky v\u00a0online katalogu"]
          ? String(row["Popis polo\u017eky v\u00a0online katalogu"])
          : null,
        material: row["Material"] ? String(row["Material"]) : null,
        finish: row["Finish"] ? String(row["Finish"]) : null,
        color: row["Colour"] ? String(row["Colour"]) : null,
        imageFilename: row["Image"] ? String(row["Image"]) : null,
        installPdf1En: row["Installation instructions 01"]
          ? String(row["Installation instructions 01"])
          : null,
        installPdf1Cs: row["Mont\u00e1\u017en\u00ed n\u00e1vod 01"]
          ? String(row["Mont\u00e1\u017en\u00ed n\u00e1vod 01"])
          : null,
        installPdf2En: row["Installation instructions 02"]
          ? String(row["Installation instructions 02"])
          : null,
        installPdf2Cs: row["Mont\u00e1\u017en\u00ed n\u00e1vod 02"]
          ? String(row["Mont\u00e1\u017en\u00ed n\u00e1vod 02"])
          : null,
        cadUrl3d: row["Article data 2D/3D (DWG/DXF)"]
          ? String(row["Article data 2D/3D (DWG/DXF)"])
          : null,
        cadUrl2d: row["Drilling pattern 2D (DXF)"]
          ? String(row["Drilling pattern 2D (DXF)"])
          : null,
        status: row["Status v\u00fdrobku Produktov\u00fd manager"]
          ? String(row["Status v\u00fdrobku Produktov\u00fd manager"])
          : null,
      },
    });

    imported++;
    if (imported % 500 === 0) {
      console.log(`  ${imported}/${rows.length} imported...`);
    }
  }

  console.log(
    `\nDone! Imported: ${imported}, Skipped (no order no.): ${skipped}`
  );
  await (prisma as any).$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
