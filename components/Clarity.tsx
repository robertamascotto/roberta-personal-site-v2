import Script from "next/script";

// Microsoft Clarity: click maps, scroll maps and visit replays (clarity.microsoft.com, project "Roberta Mascotto").
// It only runs on the real domain, so test sites and this computer never show up in the numbers.
const PROJECT_ID = "zzpef4tdhy";

export default function Clarity() {
  return (
    <Script id="ms-clarity" strategy="afterInteractive">
      {`if (/^(www\\.)?robertamascotto\\.com$/.test(location.hostname)) {
  (function(c,l,a,r,i,t,y){
    c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
    t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
    y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
  })(window, document, "clarity", "script", "${PROJECT_ID}");
}`}
    </Script>
  );
}
