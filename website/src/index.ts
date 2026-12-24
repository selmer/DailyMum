import { style } from "./style";

const home = `
  <section class="intro">
    <div>
      <h1>Vandaag in één <em>oogopslag.</em></h1>
      <p>Wie komt er op bezoek? Hoe laat is de koffie? DailyMum zet de dag op één rustig scherm, met ruimte voor een foto en een berichtje van thuis.</p>
      <a class="action" href="#werking">Hoe het werkt <span aria-hidden="true">↓</span></a>
    </div>
    <figure>
      <div class="device">
        <div class="paper">
          <div class="day">Dinsdag <span>1 december</span></div>
          <div class="schedule">
            <div class="events">
              <strong>Vandaag</strong>
              <p><b>10:30</b> Koffie met Eva</p>
              <p><b>14:00</b> Samen wandelen</p>
            </div>
            <div class="landscape" aria-hidden="true"><i></i></div>
          </div>
          <div class="message">Ik neem iets lekkers mee!</div>
        </div>
      </div>
      <figcaption>Voorbeeld met verzonnen afspraken</figcaption>
    </figure>
  </section>
  <section id="werking" aria-labelledby="werking-kop">
    <h2 id="werking-kop">Hoe het werkt</h2>
    <div class="columns">
      <div>
        <h3>De familie vult de dag in</h3>
        <p>Een familielid zet afspraken en berichtjes in een gedeelde Google Agenda. Via Google Drive kan de familie een foto voor die dag kiezen.</p>
      </div>
      <div>
        <h3>Het scherm werkt zichzelf bij</h3>
        <p>DailyMum maakt een afbeelding van de dag. Het e-inkscherm haalt die via wifi op. Wie kijkt, hoeft niets aan te raken of in te loggen.</p>
      </div>
      <div>
        <h3>Jij kiest wat je deelt</h3>
        <p>Iedereen met de aparte schermlink kan de afbeelding bekijken. Kies daarom bewust welke tekst en foto’s je toevoegt.</p>
        <a href="/privacy">Hoe DailyMum met gegevens omgaat</a>
      </div>
    </div>
  </section>`;

const privacy = `
  <p class="lead">DailyMum maakt voor één familie een dagoverzicht. Deze website laat een verzonnen voorbeeld zien. Het echte overzicht heeft een eigen schermlink.</p>
  <h2>Wat de app uit Google haalt</h2>
  <p>De beheerder geeft DailyMum leesrechten voor agenda-afspraken. Met die toestemming kan de app afspraken lezen in agenda’s die het account kan zien. DailyMum vraagt voor vandaag de ingestelde gedeelde agenda op. Het gebruikt titels, tijden en berichtjes en slaat geannuleerde, privé- en vertrouwelijke afspraken over.</p>
  <p>De toestemming voor het lezen van Google Drive geldt voor alle bestanden die het account kan bekijken. Voor foto’s gebruikt DailyMum de aangewezen fotomappen en goedgekeurde bestanden. De app controleert bestandskenmerken en kan een foto bij een agenda-afspraak ophalen, verkleinen en uitsnijden. De originele foto blijft in Drive.</p>
  <h2>Wie de afbeelding kan zien</h2>
  <p>Een computer van de familie maakt het overzicht. Met een aparte Google Drive-machtiging maakt DailyMum een schermbestand aan en werkt dat bij. <strong>Iedereen met de schermlink kan het bestand downloaden en de inhoud bekijken, ook zonder Google-account.</strong> Deel die link alleen met mensen die de informatie mogen zien.</p>
  <p>DailyMum gebruikt de gegevens alleen voor dit dagoverzicht. De beheerder verkoopt ze niet en gebruikt ze ook niet voor advertenties of het trainen van AI-modellen. Het gebruik en doorgeven van Google-gegevens volgt de <a href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</a>, inclusief de regels voor beperkt gebruik (Limited Use).</p>
  <h2>Bewaren en verwijderen</h2>
  <p>De computer bewaart de Google-machtigingen en gegevens over de laatste publicatie, waaronder de gekozen fotoversie. Het scherm bewaart een lokale kopie. Bij een geslaagde update vervangt de app het vorige overzicht. Verlopen informatie kan nog in het bestand staan en bij stroomuitval kan het laatste beeld zichtbaar blijven.</p>
  <p>Wijzig of verwijder een afspraak of foto bij de bron. Na een geslaagde verversing verschijnt de wijziging op het scherm. Wil je direct de toegang stoppen? Vraag de beheerder de schermlink te sluiten en het bestand te verwijderen. Eerder gedownloade kopieën blijven bij de ontvangers.</p>
  <p>Je kunt de toestemming voor de app intrekken via <a href="https://myaccount.google.com/connections">je Google-account</a>. Daarmee stopt de toegang tot nieuwe gegevens. Vraag de beheerder ook de opgeslagen machtigingen, publicatiegegevens en lokale kopieën te wissen.</p>
  <h2>Als je deze website bezoekt</h2>
  <p>Cloudflare verzorgt de verbinding en verwerkt daarvoor technische gegevens zoals je IP-adres en het opgevraagde webadres. DailyMum plaatst op deze website geen meetcookies. Lees meer in het <a href="https://www.cloudflare.com/privacypolicy/">privacybeleid van Cloudflare</a>.</p>
  <h2>Contact</h2>
  <p>Voor inzage, correctie of verwijdering kun je terecht bij de familiebeheerder die je toegang gaf tot de gedeelde agenda. Het ondersteuningsadres staat ook op het toestemmingsscherm van Google.</p>`;

const terms = `
  <p class="lead">DailyMum helpt een familie om afspraken, korte berichten en een foto op een e-inkscherm te delen. Deze afspraken gelden voor iedereen die het scherm beheert of er iets op zet.</p>
  <h2>Gebruik binnen de familie</h2>
  <p>De beheerder kiest wie toegang krijgt tot de gedeelde agenda en de fotomappen. Gebruik alleen je eigen account en voeg alleen informatie toe die je mag delen. Vraag toestemming aan de mensen die herkenbaar op een foto staan.</p>
  <h2>Kies wat op het scherm komt</h2>
  <p>Een foto in een aangewezen map kan op het scherm verschijnen. Ook een titel of bericht kan letterlijk in beeld komen. Iedereen met de schermlink kan de afbeelding downloaden. Houd die link binnen de afgesproken kring en laat gevoelige informatie weg.</p>
  <h2>Controleer belangrijke afspraken</h2>
  <p>Er passen maximaal drie afspraken tegelijk op het scherm. Een update kan uitblijven bij stroomuitval, een verbroken verbinding of verlopen toegang. Controleer belangrijke tijden daarom in de gedeelde agenda of bel een familielid. Gebruik voor spoed een rechtstreeks contactmiddel.</p>
  <h2>Stoppen of iets laten aanpassen</h2>
  <p>Vraag de familiebeheerder om toegang in te trekken of een bericht of foto te verwijderen. Hoe je zelf Google-toegang intrekt en welke kopieën kunnen achterblijven, lees je in het <a href="/privacy">privacybeleid</a>.</p>`;

const pages = new Map([
  ["/", { label: "Home", title: "Vandaag in één oogopslag", content: home }],
  ["/privacy", { label: "Privacy", title: "Privacybeleid", content: privacy }],
  ["/voorwaarden", { label: "Voorwaarden", title: "Gebruiksvoorwaarden", content: terms }],
]);

const headers = {
  "Content-Type": "text/html; charset=utf-8",
  "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "Strict-Transport-Security": "max-age=31536000",
};

export default {
  fetch(request: Request) {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
    }
    const path = new URL(request.url).pathname;
    const page = pages.get(path);
    const title = page?.title ?? "Pagina niet gevonden";
    const links = Array.from(pages, ([url, item]) =>
      `<a href="${url}"${url === path ? ' aria-current="page"' : ""}>${item.label}</a>`
    ).join("");
    const content = page?.content ?? '<p><a href="/">Terug naar DailyMum</a></p>';
    const html = `<!doctype html>
<html lang="nl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>DailyMum · ${title}</title>
  ${page ? `<meta property="og:title" content="DailyMum · ${title}">
  <meta property="og:description" content="Afspraken, een foto en een berichtje van thuis op één rustig e-inkscherm.">
  <meta property="og:type" content="website">
  <meta property="og:url" content="https://dailymum.vanalten.net${path}">
  <meta property="og:image" content="https://dailymum.vanalten.net/dailymum.png">
  <meta property="og:image:alt" content="DailyMum met een fictieve dagagenda en een bericht van thuis.">
  <meta name="twitter:card" content="summary_large_image">` : ""}
  <style>${style}</style>
</head>
<body>
  <header>
    <a class="brand" href="/"><span aria-hidden="true"></span>DailyMum</a>
    <nav aria-label="Hoofdnavigatie">${links}</nav>
  </header>
  <main>${path === "/" ? content : `<article><h1>${title}</h1>${content}</article>`}</main>
  <footer>
    <a href="/">DailyMum</a>
    <a href="/privacy">Privacybeleid</a>
    <a href="/voorwaarden">Gebruiksvoorwaarden</a>
  </footer>
</body>
</html>`;
    return new Response(request.method === "HEAD" ? null : html, { status: page ? 200 : 404, headers });
  },
};
