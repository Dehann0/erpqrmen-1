type Props = {
  restaurantName?: string | null;
  reason: "inactive" | "expired";
};

export function LicenseLockedScreen({ restaurantName, reason }: Props) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#0b1210] px-6 text-white">
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-white/10 bg-white/5 p-8 text-center shadow-2xl backdrop-blur-xl">
        <div className="absolute -left-24 top-10 h-72 w-72 rounded-full bg-[#4c7a70]/20 blur-3xl" />
        <div className="absolute -right-16 bottom-0 h-80 w-80 rounded-full bg-emerald-500/10 blur-3xl" />

        <p className="relative text-xs font-semibold uppercase tracking-[0.35em] text-[#8fd0c2]">
          Lisans
        </p>
        <div className="relative mx-auto mt-6 flex h-16 w-16 items-center justify-center rounded-full border border-[#4c7a70]/40 bg-[#4c7a70]/15">
          <span className="text-2xl font-bold text-[#8fd0c2]">!</span>
        </div>
        <h1 className="relative mt-6 text-2xl font-bold">
          {restaurantName || "İşletme"} menüsü kilitli
        </h1>
        <p className="relative mt-4 text-sm leading-relaxed text-white/70">
          Bu işletmenin lisans süresi dolmuştur. Lütfen sistem yöneticinizle iletişime
          geçiniz.
        </p>
        <p className="relative mt-3 text-xs text-white/40">
          {reason === "expired" ? "Süre aşımı" : "Lisans pasif"}
        </p>
      </div>
    </main>
  );
}
