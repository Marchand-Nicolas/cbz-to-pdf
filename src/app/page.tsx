import { Converter } from "@/components/converter";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col items-center px-6 py-16">
      <main className="flex w-full flex-col items-center gap-10">
        <header className="flex max-w-2xl flex-col items-center gap-3 text-center">
          <h1 className="text-4xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            CBZ to PDF
          </h1>
          <p className="text-base leading-7 text-zinc-600 dark:text-zinc-400">
            Convert comic book archives to PDF in your browser. No uploads, no
            server, no API.
          </p>
        </header>
        <Converter />
      </main>
    </div>
  );
}
