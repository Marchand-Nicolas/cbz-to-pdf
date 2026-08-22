import { Converter } from "@/components/converter";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/seo";

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: SITE_NAME,
      url: SITE_URL,
      description: SITE_DESCRIPTION,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any",
      browserRequirements: "Requires JavaScript",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      featureList: [
        "Convert CBZ comic archives to PDF",
        "Runs entirely in the browser",
        "No file uploads",
        "Batch conversion",
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "What is a CBZ file?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "A CBZ file is a comic book archive: a ZIP file of page images, usually JPEG or PNG, named in reading order.",
          },
        },
        {
          "@type": "Question",
          name: "Do my files get uploaded?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "No. Conversion happens in your browser. Archives never leave your device.",
          },
        },
        {
          "@type": "Question",
          name: "Is this CBZ to PDF converter free?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes. You can convert one or many CBZ files to PDF at no cost and without an account.",
          },
        },
      ],
    },
  ],
};

export default function Home() {
  return (
    <div className="flex flex-1 flex-col items-center px-6 py-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <main className="flex w-full flex-col items-center gap-10">
        <header className="flex max-w-2xl flex-col items-center gap-3 text-center">
          <h1 className="text-4xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            Convert CBZ to PDF
          </h1>
          <p className="text-base leading-7 text-zinc-600 dark:text-zinc-400">
            Free in-browser CBZ to PDF converter. Drop comic book archives and
            download PDFs. No uploads, no server, no API.
          </p>
        </header>
        <Converter />
        <section className="flex w-full max-w-2xl flex-col gap-6 text-sm leading-7 text-zinc-600 dark:text-zinc-400">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            How to convert a CBZ file to PDF
          </h2>
          <ol className="list-decimal space-y-2 pl-5">
            <li>Drop one or more <strong>.cbz</strong> files onto the converter.</li>
            <li>Wait while pages are extracted and written into a PDF.</li>
            <li>Download each PDF. Nothing is stored on a server.</li>
          </ol>
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            Private comic archive conversion
          </h2>
          <p>
            CBZ files are ZIP archives of comic pages. This tool unzips them in
            your browser and builds a PDF page by page, so scans and downloads
            never leave your computer.
          </p>
        </section>
      </main>
    </div>
  );
}
