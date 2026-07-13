import Link from "next/link";

export default function HomePage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#0f1715] px-6 text-white">
      <div className="w-full max-w-lg text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.35em] text-[#8fd0c2]">
          Eniac QR Menü
        </p>
        <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
          Çok kiracılı dijital menü
        </h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-white/65">
          İşletme menüsüne ulaşmak için QR kodunuzdaki adresi kullanın:
          <span className="mt-2 block font-mono text-[#8fd0c2]">
            /[slug]
          </span>
        </p>
        <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-5 text-left text-sm text-white/70">
          <p className="font-semibold text-white">Örnek</p>
          <p className="mt-2 font-mono text-xs text-[#8fd0c2]">
            https://siteniz.com/grandera
          </p>
        </div>
        <Link
          href="/grandera"
          className="mt-8 inline-flex rounded-2xl bg-[#4c7a70] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#3f675f]"
        >
          Demo: /grandera
        </Link>
      </div>
    </main>
  );
}
