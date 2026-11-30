// Arabic page for guests from Egypt and the Arab world: the stay, prices in EGP, why booking direct is best, how to get here.
import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/lib/settings";
import { listExperiences } from "@/lib/data";
import { fmtMoney } from "@/lib/money";
import { waLink } from "@/lib/wa";
import { WaIcon } from "@/components/ui";
import { JsonLd, businessLd, faqLd, crumbsLd, pageMeta } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const st = await getSettings();
  const egp = fmtMoney(st.nightlyUsd, "EGP", st.rates).replace("EGP", "جنيه");
  return pageMeta({ path: "/ar", lang: "ar", absolute: true, title: "شقة مطلة على النيل للإيجار في أسوان — رويال نايل ريزيدنس | احجز مباشرة",
    description: `شقة كاملة ٣ غرف نوم على كورنيش النيل في أسوان، تتسع حتى ${st.maxGuests} أفراد، تبدأ من ${egp} لليلة للشقة كاملة. احجز مباشرة بدون عمولة وادفع عربون بسيط عبر إنستاباي.` });
}

const EXP_AR: Record<string, [string, string]> = {
  "sunset-felucca": ["فلوكة وقت الغروب", "جولة بالفلوكة حول جزيرة إلفنتين وجزيرة النباتات مع شاي على المركب"],
  "philae-temple": ["معبد فيلة بالقارب", "مرشد يستلمك من الشقة ويساعدك في التذاكر والجولة"],
  "abu-simbel": ["رحلة يوم إلى أبو سمبل", "سيارة خاصة مكيفة وانطلاق مبكر قبل الزحام"],
  "nubian-village": ["زيارة القرية النوبية", "عبور النيل بالمركب، بيوت ملونة وشاي مع عائلة نوبية"],
  "airport-pickup": ["استقبال من المطار أو محطة القطار", "سائق في انتظارك باسمك حتى باب الشقة — السعر للسيارة"],
  "nubian-dinner": ["عشاء نوبي في بيت عائلة", "أكل بيتي وخبز طازج وسهرة لا تُنسى"],
  "cruise-dropoff": ["توصيل إلى الباخرة النيلية", "من الشقة إلى مرسى الباخرة بالشنط — السعر للسيارة"],
  "tombs-of-the-nobles": ["مقابر النبلاء والغروب", "أجمل إطلالة على أسوان والنيل من البر الغربي"],
};

const FAQ_AR: [string, string][] = [
  ["هل أحجز الشقة كاملة؟", "نعم. الشقة كلها لك: ٣ غرف نوم والصالة والمطبخ، ولا يقيم معك أحد طوال مدة الحجز."],
  ["كيف أدفع؟", "تدفع عربونًا صغيرًا لتأكيد الحجز عبر إنستاباي أو تحويل بنكي، والباقي عند الوصول. ويمكنك أيضًا التواصل معنا على واتساب أولًا ونحجز لك التاريخ لمدة يوم."],
  ["لماذا الحجز المباشر أفضل من مواقع الحجز؟", "لأنك تحصل على أفضل سعر بدون عمولة أو رسوم خدمة، وتتعامل معنا مباشرة على واتساب، ونرتب لك الرحلات والتنقلات بأسعار أهل أسوان."],
  ["هل الشقة مناسبة للعائلات؟", "جدًا. تتسع حتى ٦ أفراد في ٣ غرف نوم، مع مطبخ وغسالة وتكييف في كل غرفة، وسوبرماركت الراية بجوار العمارة."],
  ["أين تقع الشقة؟", "على كورنيش النيل في أسوان بجوار فندق توليب أسوان، على بعد دقائق من محطة القطار والسوق ومراسي البواخر النيلية."],
  ["هل يوجد استقبال من المطار أو محطة القطار؟", "نعم. أضف الاستقبال عند الحجز وأخبرنا بموعد الطيارة أو القطار، وسيكون السائق في انتظارك باسمك."],
  ["ما مواعيد الدخول والخروج؟", "الدخول من بعد الظهر والخروج قبل الظهر، والمواعيد الدقيقة موجودة في صفحة حجزك. إذا احتجت وصولًا مبكرًا أو خروجًا متأخرًا تواصل معنا."],
];

export default async function ArabicHome() {
  const [st, exps] = await Promise.all([getSettings(), listExperiences()]);
  const egp = (usd: number) => fmtMoney(usd, "EGP", st.rates).replace("EGP", "").trim() + " جنيه";
  const wa = waLink(st.whatsapp, "السلام عليكم، أريد الاستفسار عن حجز شقة رويال نايل ريزيدنس في أسوان.");
  return (
    <div className="ar" lang="ar" dir="rtl">
      <JsonLd data={[businessLd(st, "ar"), faqLd(FAQ_AR), crumbsLd([["الرئيسية", "/ar"]])]} />

      <section className="ar-hero">
        <img src="/photos/panorama.webp" alt="إطلالة الشقة على النيل في أسوان" />
        <div className="wrap ar-hero-in">
          <div className="ar-k">أسوان · كورنيش النيل</div>
          <h1>شقة مطلة على النيل <span>في قلب أسوان</span></h1>
          <p>شقة كاملة ٣ غرف نوم بمساحة ١٢٠ م²، تتسع حتى {st.maxGuests} أفراد — مثالية للعائلات والأصدقاء. احجز مباشرة بأفضل سعر وبدون أي عمولة.</p>
          <div className="ar-price">تبدأ من <b>{egp(st.nightlyUsd)}</b> لليلة للشقة كاملة</div>
          <div className="ar-cta">
            <Link className="btn btn-gold" href="/book">احجز الآن</Link>
            <a className="btn btn-wa" href={wa} target="_blank" rel="noopener"><WaIcon /> احجز عبر واتساب</a>
          </div>
        </div>
      </section>

      <section className="wrap ar-facts">
        {["١٢٠ م² شقة خاصة", "٣ غرف نوم", `حتى ${st.maxGuests} أفراد`, "بلكونة على النيل", "واي فاي سريع", "تكييف في كل غرفة", "مطبخ وغسالة", "مصعد"].map((t) => <span key={t}>{t}</span>)}
      </section>

      <section className="section-sm"><div className="wrap">
        <div className="ar-h"><div className="ar-k">الحجز المباشر</div><h2>لماذا تحجز معنا مباشرة؟</h2></div>
        <div className="ar-why">
          {[["بدون عمولة", "لا رسوم خدمة ولا عمولة مواقع الحجز. أفضل سعر للشقة تجده هنا."], ["عربون بسيط", `ادفع ${st.depositPct}% فقط لتأكيد الحجز عبر إنستاباي أو تحويل بنكي، والباقي عند الوصول.`], ["تواصل مباشر", "تكلمنا على واتساب بالعربي في أي وقت قبل وأثناء الإقامة."], ["أسعار أهل أسوان", "نرتب الفلوكة والرحلات والتنقلات مع ناس نعرفهم وبالسعر المحلي."]].map(([t, d], i) => (
            <div key={t} className="ar-card"><span>{["٠١", "٠٢", "٠٣", "٠٤"][i]}</span><h3>{t}</h3><p>{d}</p></div>
          ))}
        </div>
      </div></section>

      <section className="section-sm"><div className="wrap">
        <div className="ar-h"><div className="ar-k">الشقة</div><h2>مساحة كاملة لك ولعائلتك</h2><p>مناسبة للعائلات ومجموعات الأصدقاء وشهر العسل، وللإقامة قبل أو بعد الرحلة النيلية.</p></div>
        <div className="ar-rooms">
          {[["/photos/king.webp", "الغرفة الأولى", "سرير كينج ودولاب كبير"], ["/photos/twin_window.webp", "الغرفة الثانية", "سريران منفصلان وبلكونة خاصة على النيل"], ["/photos/twin_wide.webp", "الغرفة الثالثة", "سريران منفصلان وبلكونة فرنسية على النيل"]].map(([src, t, d]) => (
            <figure key={t}><img src={src} alt={`${t} — ${d}`} loading="lazy" /><figcaption><b>{t}</b>{d}</figcaption></figure>
          ))}
        </div>
      </div></section>

      <section className="section-sm"><div className="wrap">
        <div className="ar-h"><div className="ar-k">رحلات وتجارب</div><h2>استمتع بأسوان بالسعر المحلي</h2><p>أضف ما تحب عند الحجز ونرتب لك كل شيء.</p></div>
        <div className="ar-exps">
          {exps.map((e) => { const [t, d] = EXP_AR[e.slug] ?? [e.title, e.summary]; return (
            <div key={e.id} className="ar-exp"><img src={e.image} alt={t} loading="lazy" /><div><b>{t}</b><p>{d}</p><span>{egp(e.priceUsd)} {e.unit === "GROUP" ? "للسيارة" : "للفرد"}</span></div></div>
          ); })}
        </div>
      </div></section>

      <section className="section-sm"><div className="wrap ar-arrive">
        <div>
          <div className="ar-k">كيف تصل إلينا</div><h2>على كورنيش النيل بجوار فندق توليب أسوان</h2>
          <ul>
            <li><b>من مطار أسوان:</b> حوالي ٢٠ كم، ٣٠–٤٠ دقيقة بالسيارة. يمكننا ترتيب سائق في انتظارك.</li>
            <li><b>من محطة قطار أسوان:</b> حوالي ١ كم، ٥–١٠ دقائق بالسيارة.</li>
            <li><b>من البواخر النيلية:</b> المراسي على الكورنيش على بعد دقائق.</li>
          </ul>
          <p className="ar-addr">{st.addressArabic}</p>
          <a className="btn btn-navy" href={`https://www.google.com/maps/dir/?api=1&destination=${st.mapLat},${st.mapLng}`} target="_blank" rel="noopener">الاتجاهات على خرائط جوجل</a>
        </div>
        <img src="/brand/aswan-arrival-map.jpg" alt="خريطة توضح موقع الشقة في أسوان" loading="lazy" />
      </div></section>

      <section className="section-sm"><div className="wrap ar-faq">
        <div className="ar-h"><div className="ar-k">أسئلة شائعة</div><h2>كل ما تحتاج معرفته</h2></div>
        {FAQ_AR.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
      </div></section>

      <section className="section-sm"><div className="wrap">
        <div className="ar-final">
          <h2>تواريخك في انتظارك على النيل</h2>
          <p>تبدأ من {egp(st.nightlyUsd)} لليلة للشقة كاملة. احجز أونلاين أو كلمنا على واتساب.</p>
          <div className="ar-cta"><Link className="btn btn-gold" href="/book">احجز الآن</Link><a className="btn btn-wa" href={wa} target="_blank" rel="noopener"><WaIcon /> واتساب</a></div>
          <p className="ar-en"><Link href="/" hrefLang="en" lang="en">English website →</Link></p>
        </div>
      </div></section>
    </div>
  );
}
