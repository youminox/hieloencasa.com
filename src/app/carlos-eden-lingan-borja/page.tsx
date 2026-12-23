import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import ClientEffects from "@/components/ClientEffects";
import { LEGAL_LOCATION, SITE_NAME, SITE_URL } from "@/lib/content";

const PAGE_PATH = "/carlos-eden-lingan-borja/";
const CANONICAL_URL = `${SITE_URL}${PAGE_PATH}`;

export const metadata: Metadata = {
  title: "Carlos Eden Lingan Borja (Charlie Lingan) — Propietario de HieloEnCasa.com",
  description:
    "Página oficial de titularidad de HieloEnCasa.com: Carlos Eden Lingan Borja (Charlie Lingan), propósito editorial en máquinas de hielo de sobremesa, trayectoria empresarial y contacto directo.",
  alternates: {
    canonical: CANONICAL_URL,
  },
  openGraph: {
    type: "profile",
    locale: "es_US",
    url: CANONICAL_URL,
    siteName: SITE_NAME,
    title: "Carlos Eden Lingan Borja (Charlie Lingan) — Propietario de HieloEnCasa.com",
    description:
      "Conoce al fundador, propietario legal y director editorial de HieloEnCasa.com, guía especializada en máquinas de hielo de cubitos y tipo nugget.",
  },
};

export default function CarlosEdenLinganBorjaPage() {
  const profileSchema = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "@id": `${CANONICAL_URL}#profilepage`,
    url: CANONICAL_URL,
    name: "Carlos Eden Lingan Borja (Charlie Lingan) — Titular de HieloEnCasa.com",
    inLanguage: "es",
    isPartOf: {
      "@type": "WebSite",
      name: SITE_NAME,
      url: `${SITE_URL}/`,
    },
    mainEntity: {
      "@type": "Person",
      "@id": `${CANONICAL_URL}#person`,
      name: "Carlos Eden Lingan Borja",
      alternateName: "Charlie Lingan",
      email: "info@charlielingan.com",
      url: "https://charlielingan.com",
      sameAs: ["https://charlielingan.com"],
      jobTitle: "Fundador, Propietario Legal y Director Editorial",
      worksFor: {
        "@type": "Organization",
        name: SITE_NAME,
        url: `${SITE_URL}/`,
      },
      knowsAbout: [
        "Máquinas de hielo de sobremesa",
        "Hielo tipo nugget masticable y cubitos rápidos",
        "Comparativas de electrodomésticos compactos en Amazon Estados Unidos",
        "Construcción de marcas digitales y publicación editorial",
      ],
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(profileSchema) }}
      />
      <Header />
      <main className="pt-[68px]">
        {/* Hero Band — Variant 3 Centered Arctic Editorial Header */}
        <section className="hero py-14 sm:py-16">
          <div className="hero-grid" />
          <div className="wrap relative max-w-4xl text-center">
            <div className="flex justify-center [&_nav]:text-white/75 [&_span]:text-white [&_a:hover]:text-fxlime">
              <Breadcrumbs
                items={[{ name: "Carlos Eden Lingan Borja", href: PAGE_PATH }]}
              />
            </div>

            <div className="mt-6 flex justify-center">
              <span className="chip text-sky-100">
                Titularidad Oficial · Transparencia E-E-A-T · {SITE_NAME}
              </span>
            </div>

            <h1 className="mt-5 font-display text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
              CARLOS EDEN LINGAN BORJA
            </h1>

            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-sky-100/85 sm:text-lg">
              Más conocido como <strong className="text-white">Charlie Lingan</strong>,
              es el fundador, propietario legal y director editorial de{" "}
              <strong className="text-white">HieloEnCasa.com</strong>, la guía en español
              para comparar máquinas de hielo de sobremesa en Amazon Estados Unidos.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3 text-xs sm:text-sm">
              <span className="chip text-white/90">Sede: {LEGAL_LOCATION}</span>
              <span className="chip text-white/90">
                Dirección Editorial y Propiedad Legal
              </span>
              <a
                href="mailto:info@charlielingan.com"
                className="chip text-amber-200 transition-colors hover:bg-white/20"
              >
                info@charlielingan.com
              </a>
            </div>
          </div>
        </section>

        {/* Bento Row 1: Identity & Direct Contact side by side */}
        <section className="wrap max-w-5xl py-12">
          <div className="grid gap-6 md:grid-cols-2">
            <article className="card card-static p-7 sm:p-8">
              <span className="eyebrow">Identidad y Cumplimiento</span>
              <h2 className="mt-3 font-display text-2xl font-extrabold text-fxink">
                Titularidad legal y criterios de transparencia en HieloEnCasa.com
              </h2>
              <p className="mt-4 text-[0.98rem] leading-relaxed text-slate-700">
                El dominio <strong>hieloencasa.com</strong> es propiedad exclusiva de{" "}
                <strong>CARLOS EDEN LINGAN BORJA, más conocido como Charlie Lingan</strong>,
                quien ejerce como fundador, propietario legal y responsable editorial de
                cada comparativa, ficha técnica y herramienta publicada en el portal.
              </p>
              <p className="mt-3.5 text-[0.98rem] leading-relaxed text-slate-700">
                Todo el ecosistema editorial de HieloEnCasa.com está estructurado bajo
                los estándares de calidad y confiabilidad de{" "}
                <strong>Google E-E-A-T</strong>, las directrices de{" "}
                <strong>Google AdSense</strong> y el{" "}
                <strong>Acuerdo Operativo de Amazon Afiliados</strong>, garantizando
                divulgación clara y recomendaciones independientes pensadas para el
                comprador doméstico.
              </p>
              <div className="mt-5 flex flex-wrap gap-2 text-xs font-semibold">
                <Link
                  href="/politica-editorial/"
                  className="rounded-full border border-[var(--line)] bg-fxsky px-3.5 py-1.5 text-fxbluedeep hover:border-fxblue"
                >
                  Política Editorial
                </Link>
                <Link
                  href="/divulgacion-de-afiliados/"
                  className="rounded-full border border-[var(--line)] bg-fxsky px-3.5 py-1.5 text-fxbluedeep hover:border-fxblue"
                >
                  Divulgación de Afiliados
                </Link>
                <Link
                  href="/aviso-legal/"
                  className="rounded-full border border-[var(--line)] bg-fxsky px-3.5 py-1.5 text-fxbluedeep hover:border-fxblue"
                >
                  Aviso Legal
                </Link>
              </div>
            </article>

            <article className="card card-static flex flex-col justify-between bg-gradient-to-br from-fxsky via-white to-amber-50/50 p-7 sm:p-8">
              <div>
                <span className="eyebrow">Atención Directa</span>
                <h2 className="mt-3 font-display text-2xl font-extrabold text-fxink">
                  Contacto directo con la dirección editorial de HieloEnCasa.com
                </h2>
                <p className="mt-4 text-[0.98rem] leading-relaxed text-slate-700">
                  ¿Tienes preguntas sobre capacidad real en libras por día, quieres
                  proponer una corrección técnica en alguna reseña de máquinas nugget o
                  cubitos, o deseas plantear una consulta comercial o legal vinculada a
                  HieloEnCasa.com?
                </p>
                <p className="mt-3 text-[0.98rem] leading-relaxed text-slate-700">
                  Puedes escribir directamente al buzón oficial atendido por el equipo
                  del propietario:
                </p>
              </div>

              <div className="mt-6 rounded-2xl border border-sky-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Correo electrónico oficial
                </p>
                <a
                  href="mailto:info@charlielingan.com"
                  className="mt-1 inline-block font-display text-xl font-extrabold text-fxbluedeep underline decoration-fxlime decoration-2 underline-offset-4 hover:text-fxblue"
                >
                  info@charlielingan.com
                </a>
                <p className="mt-2 text-xs text-slate-500">
                  También puedes visitar nuestra{" "}
                  <Link href="/contacto/" className="font-semibold text-fxbluedeep underline">
                    sección de contacto
                  </Link>{" "}
                  para abrir el asesor interactivo de modelos.
                </p>
              </div>
            </article>
          </div>
        </section>

        {/* Full-Width Niche Purpose Band */}
        <section className="border-y border-[var(--line)] bg-fxsky/60 py-12">
          <div className="wrap max-w-5xl">
            <span className="eyebrow">Propósito Real del Portal</span>
            <h2 className="mt-3 max-w-3xl font-display text-2xl font-extrabold text-fxink sm:text-3xl">
              Por qué creamos las comparativas de máquinas de hielo de sobremesa en
              HieloEnCasa.com
            </h2>

            <div className="mt-6 grid gap-6 md:grid-cols-2">
              <p className="text-[1.01rem] leading-relaxed text-slate-700">
                Al buscar una máquina de hielo de sobremesa en Amazon Estados Unidos en
                español, muchas familias se encuentran con traducciones automáticas
                incompletas y cifras infladas que no explican si el equipo realmente cabe
                bajo un gabinete estándar de 18 pulgadas o cuánto ruido produce un
                compresor de hielo nugget en una cocina abierta. HieloEnCasa.com fue
                creado para poner orden y rigor práctico en esa decisión de compra.
              </p>
              <p className="text-[1.01rem] leading-relaxed text-slate-700">
                Analizamos modelos de cubitos bala, cubos cristalinos y hielo masticable
                tipo nugget cruzando cuatro variables clave —precio, producción real en
                lb/24h, dimensiones de encimera y nivel acústico en decibelios— para que
                sepas con certeza qué equipo funciona para tu café frío diario y cuál
                responde sin quedarse corto durante reuniones en casa, ahorrando dinero y
                evitando devoluciones innecesarias.
              </p>
            </div>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/mejores-maquinas-hielo-nugget/"
                className="btn btn-buy text-sm"
              >
                Guías de Hielo Nugget
              </Link>
              <Link
                href="/mejores-maquinas-cubitos-de-hielo/"
                className="btn btn-ghost text-sm"
              >
                Guías de Cubitos Rápidos
              </Link>
            </div>
          </div>
        </section>

        {/* Business Trajectory Credential Showcase */}
        <section className="wrap max-w-5xl py-12">
          <div className="rounded-3xl bg-[#07111e] p-8 text-white shadow-lg sm:p-10">
            <span className="inline-flex items-center rounded-full border border-amber-400/35 bg-amber-400/10 px-3.5 py-1 font-display text-xs font-bold uppercase tracking-wider text-amber-300">
              Trayectoria Empresarial
            </span>
            <h2 className="mt-4 max-w-3xl font-display text-2xl font-extrabold text-white sm:text-3xl">
              Experiencia empresarial que sostiene la independencia de HieloEnCasa.com
            </h2>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-sky-100/80 sm:text-base">
              Detrás del enfoque práctico y medible de HieloEnCasa.com existe una carrera
              consolidada como emprendedor digital y constructor de marcas propias.
              Charlie Lingan respalda su criterio editorial con experiencia real creando
              y escalando marcas reconocidas en distintos rubros:
            </p>

            <div className="mt-7 grid gap-5 md:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-white/[0.05] p-5">
                <p className="font-display text-lg font-extrabold text-drinklight">
                  You Minox
                </p>
                <p className="mt-2 text-xs leading-relaxed text-white/75">
                  Marca digital consolidada que refleja una gestión rigurosa de catálogo,
                  comercio electrónico y satisfacción real del consumidor final.
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.05] p-5">
                <p className="font-display text-lg font-extrabold text-amber-300">
                  Venzzio
                </p>
                <p className="mt-2 text-xs leading-relaxed text-white/75">
                  Referencia empresarial enfocada en construcción de marca, experiencia
                  de usuario y propuestas de valor diferenciadas en mercados competitivos.
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.05] p-5">
                <p className="font-display text-lg font-extrabold text-teal-300">
                  Proflimsa
                </p>
                <p className="mt-2 text-xs leading-relaxed text-white/75">
                  Trayectoria en soluciones profesionales de limpieza e higiene que aporta
                  criterio práctico a nuestras guías de descalcificación y mantenimiento de
                  máquinas de hielo.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Official Founder Website Reference Strip — SINGLE External Dofollow Link */}
        <section className="wrap max-w-5xl pb-8">
          <div className="rounded-3xl border border-amber-200 bg-gradient-to-r from-amber-50/80 via-white to-fxsky p-7 sm:p-9">
            <span className="eyebrow">Referencia Profesional</span>
            <h2 className="mt-3 font-display text-2xl font-extrabold text-fxink">
              Trayectoria profesional y proyectos del creador de HieloEnCasa.com
            </h2>
            <p className="mt-3.5 text-[1.01rem] leading-relaxed text-slate-700">
              Si te interesa explorar el recorrido completo de Carlos Eden Lingan Borja
              como fundador de medios independientes, sus líneas de negocio y otros
              proyectos editoriales en marcha más allá de los electrodomésticos de cocina,
              puedes{" "}
              <a
                href="https://charlielingan.com"
                target="_blank"
                rel="noopener"
                className="font-bold text-fxbluedeep underline decoration-fxblue/60 underline-offset-4 hover:text-fxblue"
              >
                conocer más sobre Charlie Lingan
              </a>{" "}
              directamente en su portal personal oficial.
            </p>
          </div>
        </section>
      </main>
      <Footer />
      <ClientEffects stickyBar={false} />
    </>
  );
}
