import { Link } from 'react-router-dom';
import { ArrowLeft, FileText, ShieldCheck } from 'lucide-react';
import { Logo } from '../components/Logo';

/**
 * Somali Terms (Shuruudaha) and Privacy (Asturnaanta) pages.
 * DRAFT TEXT: the operator must have these reviewed by a qualified lawyer before public launch.
 */

const TERMS: { title: string; body: string[] }[] = [
  {
    title: '1. Hordhac',
    body: [
      'GURI waa goob online ah oo hantida guryaha, apartment-ka, dhulka, hudheelka iyo qolalka lagu kireeyo ama lagu iibiyo Burco, Togdheer, Soomaaliya.',
      'Adeegsiga GURI waxaa ku xiran shuruudahan. Haddii aadan ogolayn, fadlan ha adeegsan.',
    ],
  },
  {
    title: '2. Akoonka',
    body: [
      'Macluumaadka aad siiso waa inuu noqdaa mid sax ah oo cusub.',
      'Akoonkaaga waa mas’uuliyaddaada. Ha la wadaagin password-kaaga.',
      'Maamulka GURI wuxuu joojin karaa akoon haddii shuruudahan la jebiyo.',
    ],
  },
  {
    title: '3. Hanti iyo wakiilada',
    body: [
      'Wakiil kasta wuxuu hanti soo gelin karaa, laakiin ma muuqato dadweynaha ilaa maamulka GURI uu ansixiyo.',
      'Maamulka wuxuu diidi karaa ama wax ka beddeli karaa xogta hanti kasta.',
      'Badge-ka “La xaqiijiyay” wuxuu u muuqdaa kaliya wakiilada ama hantida maamulku xaqiijiyay.',
      'Hantida lagu calaamadeeyay “La kireeyay” ama “La iibiyay” waa ka dhuumanaysaa liiska dadweynaha degdeg.',
    ],
  },
  {
    title: '4. Xaqiijinta hantida',
    body: [
      'Hanti kasta oo GURI ku jirta waa mid wakiil dhab ah soo geliyay, maamulkuna ansixiyay ka hor inta aan dadweynaha loo muujin.',
      'Si kastaba ha ahaatee, ka hor inta aadan lacag bixin, si toos ah u xaqiiji hantida, qofka kiraynaya ama iibinaya, iyo qandaraaska. Ha u dirin lacag qof aanad xaqiijin.',
      'Haddii macluumaadka hanti uu khaldan yahay, isticmaal badhanka “Ka warbixi” si maamulku u eego.',
    ],
  },
  {
    title: '5. Lacagta',
    body: [
      'GURI ma leh nidaam lacag bixin ah nooca hadda. Lacag u dhexaysa qofka iibiyaha/kiraynaya iyo qofka kale GURI ma ahan mid mas’uul ka ah.',
      'Marka lagu baro qiimaha, fadlan la xaqiiji hantida, dhulka iyo qandaraaska ka hor inta aadan lacag bixin.',
    ],
  },
  {
    title: '6. Ballamaha iyo WhatsApp',
    body: [
      'Codsiga ballanka waa codsi oo kaliya. Wakiilka ama maamulka ayaa xaqiijin doona.',
      'Xiriirka WhatsApp wuxuu furmayaa wakiilka hantida, GURI ma akhrisato ama ma kaydiyo fariimaha WhatsApp.',
    ],
  },
  {
    title: '7. Warbixin iyo ilaalinta',
    body: [
      'Hanti kasta waad warbixin ka dhigi kartaa. Maamulku wuu eegi doonaa warbixinta.',
      'Adeegsiga khaldan, sawirro been ah ama macluumaad khalad ah waa looga mamnuuc yahay.',
    ],
  },
  {
    title: '8. Isbeddelka shuruudaha',
    body: ['GURI wuxuu cusboonaysiin karaa shuruudahan. Isticmaalka sii socda ka dib isbeddelka waxaa loo tixgelin doonaa inaad aqbashay.'],
  },
];

const PRIVACY: { title: string; body: string[] }[] = [
  {
    title: '1. Xogta aan ururinno',
    body: [
      'Akoon: magaca, email-ka, lambarka telefoonka iyo WhatsApp (ikhtiyaari).',
      'Ballamo: magaca, telefoonka, taariikhda, waqtiga iyo fariinta ikhtiyaarida ah.',
      'Hanti: cinwaanka, qiimaha, goobta map-ka, sawirrada iyo macluumaadka wakiilka.',
      'Guryaha la kaydiyay iyo ballamaha guest-ka waxaa lagu kaydiyaa browser-kaaga (localStorage) oo kaliya.',
    ],
  },
  {
    title: '2. Sababta aan u isticmaalno',
    body: [
      'Si aan u maamulno akoonada, hantida, ballamaha iyo ilaalinta adeegga.',
      'Si wakiilku uu kuugu soo noqdo ballanka aad codsatay.',
    ],
  },
  {
    title: '3. Meesha xogtu ku kaydsan tahay',
    body: [
      'Xogta waxaa lagu kaydiyaa Supabase (database, login iyo storage). Sawirrada hantida waxaa lagu kaydiyaa Supabase Storage.',
      'Row Level Security wuxuu xakameeyaa cidda arki karta xogta: dadweynuhu wuxuu arki karaa kaliya hanti la ansixiyay.',
    ],
  },
  {
    title: '4. Qeybinta xogta',
    body: [
      'Xogta lama iibiyo ama lama wadaago dhinacyada saddexaad, marka laga reebo adeegyada kaydinta iyo wakiilka hanti aad codsatay.',
      'Lambarka wakiilka waxaa lagu muujiyaa kaliya badhanka WhatsApp si aad u xiriirto.',
    ],
  },
  {
    title: '5. Xuquuqdaada',
    body: [
      'Waxaad cusboonaysiin kartaa macluumaadkaaga akoonka pagega.',
      'Waxaad codsan kartaa in akoonkaaga la tirtiro. Codsiga la xiriir maamulka GURI.',
    ],
  },
  {
    title: '6. Cookies iyo kaydinta browser-ka',
    body: [
      'GURI ma isticmaalo cookies suuqgeyn ah. Waxaan isticmaalnaa localStorage si aad u kaydsato guryaha la jeclaaday iyo ballamaha guest-ka.',
    ],
  },
  {
    title: '7. Ilaalinta',
    body: [
      'Furaha server-ka (service role) ma ku jirto barnaamijka browser-ka. Xogta waxaa lagu ilaaliyaa HTTPS iyo RLS.',
    ],
  },
];

export type LegalKind = 'shuruudaha' | 'asturnaanta';

export default function LegalPage({ kind }: { kind: LegalKind }) {
  const isTerms = kind === 'shuruudaha';
  const sections = isTerms ? TERMS : PRIVACY;
  const Icon = isTerms ? FileText : ShieldCheck;
  return (
    <div className="mx-auto max-w-3xl px-4 pb-12 pt-5 md:px-8 md:pt-10">
      <div className="mb-6 flex items-center justify-between gap-3">
        <Link to="/akoon" className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-3.5 text-sm font-semibold shadow-card ring-1 ring-black/5 hover:ring-brand-200">
          <ArrowLeft className="size-4" aria-hidden /> Akoonka
        </Link>
        <Logo compact />
      </div>

      <article className="card p-6 md:p-10">
        <span className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-600">
          <Icon className="size-6" aria-hidden />
        </span>
        <h1 className="mt-4 text-2xl font-bold md:text-3xl">{isTerms ? 'Shuruudaha Adeegga' : 'Siyaasadda Asturnaanta'}</h1>
        <p className="mt-2 text-sm text-muted">GURI · Burco, Togdheer · Qoraalkan waa mid bilow ah; waa in sharci-yaqaan uu hubiyo ka hor furitaanka dadweynaha.</p>

        <div className="mt-8 space-y-7">
          {sections.map((s) => (
            <section key={s.title}>
              <h2 className="text-base font-bold text-ink">{s.title}</h2>
              <ul className="mt-2 list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-ink/80">
                {s.body.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <nav aria-label="Dokumentiyada" className="mt-10 flex flex-wrap gap-3 border-t border-line pt-6 text-sm font-semibold">
          <Link to="/shuruudaha" className={isTerms ? 'text-brand-700' : 'text-muted hover:text-ink'}>Shuruudaha Adeegga</Link>
          <span className="text-line">•</span>
          <Link to="/asturnaanta" className={!isTerms ? 'text-brand-700' : 'text-muted hover:text-ink'}>Siyaasadda Asturnaanta</Link>
        </nav>
      </article>
    </div>
  );
}
