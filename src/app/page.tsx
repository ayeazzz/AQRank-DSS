import Link from "next/link";

const WHY_POINTS = [
  {
    title: "Kondisi udara yang berbeda",
    desc: "Setiap wilayah memiliki tingkat pencemaran dan karakteristik lingkungan yang berbeda, sehingga dibutuhkan pengetahuan lebih mengenai kondisi udara di daerah yang ditinggali.",
  },
  {
    title: "Berdampak besar bagi kesehatan",
    desc: "Paparan polutan udara dapat meningkatkan risiko gangguan kesehatan, terutama pada sistem pernapasan, serta memengaruhi kualitas hidup masyarakat dalam jangka panjang.",
  },
  {
    title: "Perlu penanganan yang tepat",
    desc: "Diperlukan penentuan prioritas yang tepat agar upaya penanganan pencemaran udara dapat lebih terarah, efektif, dan berfokus pada wilayah yang paling membutuhkan perhatian.",
  },
];

const HOW_STEPS = [
  {
    num: 1,
    title: "Input Data",
    desc: "Masukkan wilayah atau alternatif, kriteria, dan nilai data yang akan dianalisis.",
  },
  {
    num: 2,
    title: "Pembobotan Kriteria",
    desc: "Tentukan tingkat kepentingan setiap kriteria menggunakan metode Rank Sum.",
  },
  {
    num: 3,
    title: "Proses Perhitungan",
    desc: "Sistem mengolah dan membandingkan data menggunakan metode TOPSIS.",
  },
  {
    num: 4,
    title: "Hasil Prioritas",
    desc: "Dapatkan hasil pemeringkatan wilayah sebagai dasar pertimbangan penanganan.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8F5] text-[#17221D]">
      {/* Header — proporsional dengan halaman lainnya */}
      <header className="sticky top-0 z-20 bg-white border-b border-[#E4E8E2]">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="font-display font-extrabold text-xl tracking-tight text-[#0F2A20]"
          >
            AQ-Rank
          </Link>

          <div className="flex items-center gap-6 sm:gap-8">
            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#4F6258]">
              <a href="#tentang" className="hover:text-[#174F3B] transition">
                Tentang
              </a>
              <a href="#mengapa" className="hover:text-[#174F3B] transition">
                Mengapa dibutuhkan
              </a>
              <a href="#cara-pakai" className="hover:text-[#174F3B] transition">
                Cara pakai
              </a>
            </nav>

            <Link
              href="/login"
              className="inline-flex items-center justify-center rounded-lg bg-[#174F3B] text-white px-4 h-9 text-sm font-bold hover:bg-[#103D2E] transition"
            >
              Mulai Analisis
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Section 1: About AQ-RANK */}
        <section
          id="tentang"
          className="max-w-6xl mx-auto px-4 sm:px-8 pt-12 sm:pt-16 pb-10 space-y-5"
        >
          <div className="flex items-center gap-3">
            <span className="w-1 h-8 rounded-[2px] bg-[#174F3B] shrink-0" />
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-[#113827]">
              About AQ-RANK
            </h1>
          </div>

          <p className="text-sm sm:text-base leading-7 text-[#17221D] text-justify">
            AQ-RANK merupakan aplikasi berbasis Decision Support System (DSS)
            yang dirancang untuk membantu pengguna menganalisis kualitas udara
            dan menentukan wilayah yang menjadi prioritas penanganan pencemaran
            udara. Melalui pengolahan berbagai indikator lingkungan, seperti
            parameter kualitas udara, kepadatan penduduk, intensitas lalu
            lintas, dan ruang terbuka hijau, aplikasi ini membantu mengubah data
            menjadi informasi yang lebih terstruktur dan mudah dipahami. Dengan
            metode Rank Sum (RS) dan TOPSIS, pengguna dapat melakukan pembobotan
            kriteria, membandingkan beberapa wilayah, serta memperoleh hasil
            pemeringkatan berdasarkan data yang dimasukkan.
          </p>
        </section>

        {/* Section 2: Mengapa AQ-RANK Dibutuhkan? */}
        <section
          id="mengapa"
          className="max-w-6xl mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-6"
        >
          <div className="flex items-center gap-3">
            <span className="w-1 h-8 rounded-[2px] bg-[#174F3B] shrink-0" />
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-[#113827]">
              Mengapa AQ-RANK Dibutuhkan?
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {WHY_POINTS.map((point) => (
              <div
                key={point.title}
                className="rounded-xl bg-white border border-[#E4E8E2] p-6 space-y-3 flex flex-col justify-between"
              >
                <h3 className="font-display font-bold text-lg sm:text-xl leading-snug text-[#17231D]">
                  {point.title}
                </h3>
                <p className="text-sm leading-relaxed text-[#5F7168]">
                  {point.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Section 3: Bagaimana AQ-RANK Bekerja? */}
        <section
          id="cara-pakai"
          className="max-w-6xl mx-auto px-4 sm:px-8 py-8 sm:py-12 space-y-6"
        >
          <div className="flex items-center gap-3">
            <span className="w-1 h-8 rounded-[2px] bg-[#174F3B] shrink-0" />
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-[#113827]">
              Bagaimana AQ-RANK Bekerja?
            </h2>
          </div>

          <div className="space-y-3">
            {HOW_STEPS.map((step) => (
              <div
                key={step.num}
                className="rounded-xl bg-white border border-[#E4E8E2] px-5 py-4 flex items-center gap-4"
              >
                <div className="w-9 h-9 rounded-lg bg-[#F3E5BE] text-[#9B721D] font-display font-bold text-lg flex items-center justify-center shrink-0">
                  {step.num}
                </div>
                <div className="space-y-0.5">
                  <h3 className="font-display font-bold text-base sm:text-lg text-[#17231D]">
                    {step.title}
                  </h3>
                  <p className="text-sm text-[#5F7168]">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Bottom CTA Banner */}
      <footer className="bg-[#103D2E] text-[#F4F8F5] mt-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-xl">
            <h2 className="font-display font-extrabold text-xl sm:text-2xl tracking-tight text-[#F4F8F5]">
              Mulai Analisis Kualitas Udara Anda
            </h2>
            <p className="text-sm sm:text-base text-[#F4F8F5]/80">
              Gunakan data untuk memahami kondisi lingkungan dan menentukan
              prioritas penanganan yang lebih tepat.
            </p>
          </div>

          <Link
            href="/login"
            className="inline-flex items-center justify-center rounded-lg bg-[#F0CF80] text-[#17221D] px-5 py-2.5 text-sm font-bold hover:brightness-95 transition shrink-0 w-fit"
          >
            Mulai Analisis
          </Link>
        </div>
      </footer>
    </div>
  );
}
