import JSZip from "jszip";
import { jsPDF } from "jspdf";

const IMAGE_EXT = new Set(["jpg", "jpeg", "png", "webp", "gif", "bmp"]);

export type ConvertProgress = {
  stage: "reading" | "extracting" | "building" | "done";
  current: number;
  total: number;
  fileName: string;
};

function extension(name: string): string {
  const i = name.lastIndexOf(".");
  return i === -1 ? "" : name.slice(i + 1).toLowerCase();
}

function naturalCompare(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
}

function isImageEntry(path: string): boolean {
  const base = path.split("/").pop() ?? path;
  if (base.startsWith(".") || base.startsWith("__MACOSX")) return false;
  if (path.includes("__MACOSX/")) return false;
  return IMAGE_EXT.has(extension(base));
}

function loadImage(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Failed to decode image"));
    };
    img.src = url;
  });
}

function imageToJpeg(img: HTMLImageElement, quality = 0.92): string {
  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth || img.width;
  canvas.height = img.naturalHeight || img.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0);
  return canvas.toDataURL("image/jpeg", quality);
}

export async function convertCbzToPdf(
  file: File,
  onProgress?: (progress: ConvertProgress) => void,
): Promise<Blob> {
  onProgress?.({
    stage: "reading",
    current: 0,
    total: 1,
    fileName: file.name,
  });

  const zip = await JSZip.loadAsync(file);
  const entries = Object.values(zip.files)
    .filter((entry) => !entry.dir && isImageEntry(entry.name))
    .sort((a, b) => naturalCompare(a.name, b.name));

  if (entries.length === 0) {
    throw new Error("No images found in this CBZ file.");
  }

  onProgress?.({
    stage: "extracting",
    current: 0,
    total: entries.length,
    fileName: file.name,
  });

  let pdf: jsPDF | null = null;

  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    onProgress?.({
      stage: "building",
      current: i + 1,
      total: entries.length,
      fileName: file.name,
    });

    const blob = await entry.async("blob");
    const img = await loadImage(blob);
    const width = img.naturalWidth || img.width;
    const height = img.naturalHeight || img.height;
    if (!width || !height) continue;

    const dataUrl = imageToJpeg(img);
    const orientation = width >= height ? "landscape" : "portrait";

    if (!pdf) {
      pdf = new jsPDF({
        orientation,
        unit: "px",
        format: [width, height],
        compress: true,
        hotfixes: ["px_scaling"],
      });
    } else {
      pdf.addPage([width, height], orientation);
    }

    pdf.addImage(dataUrl, "JPEG", 0, 0, width, height, undefined, "FAST");
    await new Promise((resolve) => setTimeout(resolve, 0));
  }

  if (!pdf) {
    throw new Error("Could not build a PDF from this CBZ file.");
  }

  onProgress?.({
    stage: "done",
    current: entries.length,
    total: entries.length,
    fileName: file.name,
  });

  return pdf.output("blob");
}

export function pdfNameFromCbz(name: string): string {
  return name.replace(/\.cbz$/i, "") + ".pdf";
}
