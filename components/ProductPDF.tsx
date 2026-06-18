import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Font,
} from "@react-pdf/renderer";
import type { Product } from "@/app/generated/prisma/client";

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontFamily: "Helvetica",
    fontSize: 10,
    color: "#222",
  },
  header: {
    marginBottom: 20,
    borderBottomWidth: 2,
    borderBottomColor: "#1d4ed8",
    paddingBottom: 10,
  },
  brand: {
    fontSize: 18,
    fontFamily: "Helvetica-Bold",
    color: "#1d4ed8",
    marginBottom: 4,
  },
  title: {
    fontSize: 13,
    fontFamily: "Helvetica-Bold",
    color: "#111",
    marginBottom: 4,
  },
  orderNo: {
    fontSize: 9,
    color: "#888",
  },
  section: {
    marginTop: 16,
  },
  sectionTitle: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
    marginBottom: 6,
    color: "#333",
  },
  row: {
    flexDirection: "row",
    marginBottom: 4,
  },
  label: {
    width: 120,
    color: "#666",
  },
  value: {
    flex: 1,
    fontFamily: "Helvetica-Bold",
  },
  bullet: {
    marginBottom: 3,
    flexDirection: "row",
    gap: 4,
  },
  bulletDot: {
    color: "#888",
    width: 8,
  },
  bulletText: {
    flex: 1,
  },
  footer: {
    position: "absolute",
    bottom: 30,
    left: 40,
    right: 40,
    borderTopWidth: 1,
    borderTopColor: "#ddd",
    paddingTop: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 8,
    color: "#aaa",
  },
});

function stripHtml(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .trim();
}

export function ProductPDF({ product }: { product: Product }) {
  const descriptionLines = product.descriptionCs
    ? stripHtml(product.descriptionCs).split("\n").map((l) => l.trim()).filter(Boolean)
    : product.descriptionEn
    ? stripHtml(product.descriptionEn).split("\n").map((l) => l.trim()).filter(Boolean)
    : [];

  const specs = [
    { label: "Číslo artiklu", value: String(product.orderNo) },
    { label: "Materiál", value: product.material },
    { label: "Povrchová úprava", value: product.finish },
    { label: "Barva", value: product.color },
    { label: "Status", value: product.status },
  ].filter((s) => s.value);

  const date = new Date().toLocaleDateString("cs-CZ");

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.brand}>Hettich</Text>
          <Text style={styles.title}>
            {product.articleCs || product.articleEn}
          </Text>
          <Text style={styles.orderNo}>Artikl č. {product.orderNo}</Text>
        </View>

        {/* Specs */}
        {specs.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Technické parametry</Text>
            {specs.map((spec) => (
              <View key={spec.label} style={styles.row}>
                <Text style={styles.label}>{spec.label}:</Text>
                <Text style={styles.value}>{spec.value}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Description */}
        {descriptionLines.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Popis produktu</Text>
            {descriptionLines.slice(0, 20).map((line, i) => (
              <View key={i} style={styles.bullet}>
                <Text style={styles.bulletDot}>•</Text>
                <Text style={styles.bulletText}>{line}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Footer */}
        <View style={styles.footer} fixed>
          <Text>Hettich Configurator</Text>
          <Text>Vygenerováno: {date}</Text>
          <Text>www.hettich.com</Text>
        </View>
      </Page>
    </Document>
  );
}
