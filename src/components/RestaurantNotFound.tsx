import Link from "next/link";

export function RestaurantNotFound({
  slug,
  detail,
}: {
  slug?: string;
  detail?: string;
}) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#0b1210] px-6 text-white">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-white/5 p-8 text-center shadow-2xl backdrop-blur-xl">
        <p className="text-xs font-semibold uppercase tracking-[0.35em] text-[#8fd0c2]">
          404
        </p>
        <div className="mx-auto mt-6 flex h-16 w-16 items-center justify-center rounded-full border border-[#4c7a70]/40 bg-[#4c7a70]/15 text-2xl font-bold text-[#8fd0c2]">
          ?
        </div>
        <h1 className="mt-6 text-2xl font-bold">Restoran Bulunamadı</h1>
        <p className="mt-3 text-sm leading-relaxed text-white/65">
          {slug
            ? `“${slug}” adresiyle eşleşen bir işletme yapılandırması yok.`
            : "Geçerli bir menü adresi bulunamadı."}
        </p>
        {detail ? (
          <p className="mt-4 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-left text-xs leading-relaxed text-amber-100/90">
            {detail}
          </p>
        ) : null}
        <Link
          href="/"
          className="mt-8 inline-flex w-full items-center justify-center rounded-2xl bg-[#4c7a70] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#3f675f]"
        >
          Ana sayfaya dön
        </Link>
      </div>
    </main>
  );
}
