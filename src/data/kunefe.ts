export type KunefeItem = {
  id: string;
  name: string;
  tagline: string;
  description: string;
  price: string;
  /** Arka plan dev yazısının Tailwind renk class'ı */
  bgTextColor: string;
  /** Yumuşak geçiş için hex renk (Framer Motion ile interpolate edilir) */
  bgHex: string;
  /** 1:1 üstten çekilmiş şeffaf PNG için yol (placeholder verildi) */
  imagePath: string;
  /** Tabağın altındaki gölgenin tonu */
  shadowHex: string;
};

export const KUNEFE_DATA: readonly KunefeItem[] = [
  {
    id: "hatay-klasik",
    name: "Hatay Klasik",
    tagline: "Tel tel, asırlık tarif",
    description:
      "Hatay'ın taş fırınlarında kıtır kıtır kavrulan tel kadayıf, eritilmiş tuzsuz peynir ve sıcak şerbetle buluşuyor. Sade, gerçek, kusursuz.",
    price: "₺180",
    bgTextColor: "text-emerald-300/15",
    bgHex: "#064e3b",
    imagePath: "/plates/hatay-klasik.jpeg",
    shadowHex: "#022c22",
  },
  {
    id: "fistikzade",
    name: "Fıstıkzade",
    tagline: "Antep fıstığı yağmuru",
    description:
      "Bol Antep fıstığı kırığıyla taçlandırılan özel künefe. Her lokmada çıtırtı ve yoğun fıstık aroması. Tatlı tutkunlarının baş tacı.",
    price: "₺240",
    bgTextColor: "text-lime-300/15",
    bgHex: "#3f6212",
    imagePath: "/plates/fistikzade.jpeg",
    shadowHex: "#1a2e05",
  },
  {
    id: "hasir-kunefe",
    name: "Hasır Künefe",
    tagline: "Kaymaklı, fırın kokulu",
    description:
      "İnce hasır kadayıfla sarılan, üzeri taze kaymakla servis edilen imza lezzetimiz. Karamelize kenarları ve dengeli şerbetiyle bir başyapıt.",
    price: "₺210",
    bgTextColor: "text-amber-300/15",
    bgHex: "#7c2d12",
    imagePath: "/plates/hasir-kunefe.jpeg",
    shadowHex: "#431407",
  },
];
