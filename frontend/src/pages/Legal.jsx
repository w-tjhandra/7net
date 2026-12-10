import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { pub } from "@/lib/api";
import { Logo } from "@/components/Logo";

const TITLES = { terms: "Syarat & Ketentuan", privacy: "Kebijakan Privasi" };

export default function Legal({ kind }) {
  const [doc, setDoc] = useState(null);
  useEffect(() => {
    document.title = `${TITLES[kind]} | Seven.net`;
    pub.get(`/legal/${kind}`).then((r) => setDoc(r.data)).catch(() => setDoc({ text: "Dokumen belum tersedia." }));
  }, [kind]);
  return (
    <main className="min-h-screen bg-[#0B0420] px-5 py-10 sm:px-10" data-testid={`legal-page-${kind}`}>
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center justify-between mb-10">
          <Link to="/"><Logo size="sm" /></Link>
          <Link to="/" className="text-sm text-[#C9B8E8] hover:text-white inline-flex items-center gap-2" data-testid="legal-back-link">
            <ArrowLeft className="h-4 w-4" /> Kembali
          </Link>
        </div>
        <h1 className="font-display text-4xl sm:text-5xl text-sunset mb-2">{TITLES[kind]}</h1>
        {doc?.version && <p className="font-hud text-xs text-[#C9B8E8] mb-8">VERSI: {doc.version}</p>}
        <div className="hud-panel p-6 sm:p-8">
          <p className="whitespace-pre-line leading-relaxed text-[#ECE4FF]" data-testid="legal-text">{doc ? doc.text : "Memuat..."}</p>
        </div>
      </div>
    </main>
  );
}
