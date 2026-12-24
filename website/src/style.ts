export const style = `
  :root {
    --ink: #292520;
    --red: #ab3527;
    --line: #ded8cd;
    --body: #514e46;
    --serif: Georgia, "DejaVu Serif", serif;
    background: #fbf9f3;
    color: var(--ink);
    font-family: "Segoe UI", "DejaVu Sans", sans-serif;
    line-height: 1.65;
  }
  * { box-sizing: border-box }
  body { margin: auto; width: min(89%, 1180px) }
  a { color: var(--red); text-underline-offset: .26em }
  a:hover { text-decoration-thickness: 2px }
  :focus-visible { outline: 3px solid var(--red); outline-offset: 5px }
  header, nav, footer, .brand { display: flex; align-items: center }
  header { justify-content: space-between; padding: 26px 0; border-bottom: 1px solid var(--line) }
  header a, footer a { color: inherit; text-decoration: none }
  nav, footer { gap: clamp(18px, 3vw, 40px); font-size: .94rem }
  nav a:hover, footer a:hover, nav [aria-current] { color: var(--red); text-decoration: underline }
  .brand { font: bold 1.7rem var(--serif); letter-spacing: -.06em; gap: 12px }
  .brand span { width: 30px; height: 23px; position: relative }
  .brand span::before, .brand span::after {
    content: ""; position: absolute; bottom: 0; background: var(--red);
    width: 14px; height: 21px; border-radius: 0 15px 0 15px;
  }
  .brand span::after { right: 0; height: 26px; transform: scaleX(-1) }
  .intro { display: grid; grid-template-columns: 1fr 1.08fr; align-items: center; gap: 5%; padding: 8% 0 }
  h1, h2 { font: normal clamp(2.2rem, 5vw, 4.5rem)/1.08 var(--serif); letter-spacing: -.055em; margin: 0 }
  .intro h1 { font-size: clamp(3rem, 5.85vw, 5.4rem); line-height: 1.03 }
  em { color: var(--red) }
  .intro p, article .lead { font-size: clamp(1.05rem, 1.45vw, 1.27rem); max-width: 39ch; margin: 1.4em 0 }
  p { color: var(--body) }
  .action { font-weight: 600; display: inline-flex; gap: 14px; align-items: center; text-decoration: none }
  .action span { font-size: 1.4rem }
  .action:hover { text-decoration: underline }
  figure { margin: 0; container-type: inline-size; text-align: center }
  .device {
    padding: 4.4%; border-radius: 4cqw; background: linear-gradient(150deg,#fffefa,#edeae2);
    box-shadow: inset 0 0 0 1px #d6d1c7, inset 0 -3px 4px #d3cfc5, 0 4px 0 #bab4a9,
      0 16px 21px -10px #45301a47, 0 32px 47px -13px #62553838;
  }
  .paper {
    background: #f9f9f4; padding: 4%; border: .65cqw solid #282823; border-radius: 1cqw;
    box-shadow: 0 0 0 2px #c9c6bd, inset 0 1px 5px #29252040;
    color: #242420; font-size: 3.25cqw; line-height: 1.45;
  }
  .day { font-size: 5.8cqw; font-weight: bold; letter-spacing: -.055em }
  .day span { display: block; font-size: 3.4cqw; font-weight: normal; letter-spacing: 0 }
  .schedule {
    text-align: left; display: grid; grid-template-columns: 1.82fr 1fr; align-items: center;
    border-block: .3cqw solid; margin: 3cqw 0 2cqw; padding: 3.2cqw 0;
  }
  .events strong { color: #a3211a }
  .events p { margin: 1.4cqw 0 0; font-size: inherit; color: inherit }
  .events b { margin-right: 1cqw }
  .landscape {
    position: relative; overflow: hidden; aspect-ratio: 1.44;
    background: radial-gradient(circle at 64% 34%, #b02d20 15%, transparent 15.6%), #ecece6;
  }
  .landscape::before, .landscape::after {
    content: ""; position: absolute; border-radius: 50%; width: 150%; height: 100%; top: 45%; left: -60%;
    background: repeating-linear-gradient(45deg, #70716d 0 1px, #d6d6cf 1px 3px);
  }
  .landscape::after { left: 21%; top: 57%; background: #353631; transform: rotate(-14deg) }
  .landscape i { position: absolute; z-index: 1; background: #252621; top: 22%; left: 13%; width: 16%; height: 45%; border-radius: 52% }
  .landscape i::before { content: ""; position: absolute; width: 12%; height: 55%; left: 44%; top: 80%; background: inherit }
  .message { font-weight: bold }
  figcaption { margin-top: 40px; font-size: .82rem; color: #645e54 }
  #werking { padding: clamp(42px, 5vw, 70px) 0 7%; border-top: 1px solid var(--line) }
  h2 { font-size: clamp(2rem, 3.4vw, 3rem) }
  .columns { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5%; margin-top: 36px }
  h3 { margin: 0; font-size: 1.1rem; line-height: 1.4; letter-spacing: -.025em }
  .columns p { margin: .65em 0 }
  article { max-width: 740px; margin: clamp(45px, 7vw, 96px) auto; overflow-wrap: anywhere; font-size: 1.08rem }
  article h1 { font-size: clamp(1.55rem, 6.7vw, 3.65rem) }
  article .lead { max-width: none }
  article h2 { font-size: clamp(1.5rem, 3vw, 2rem); margin: 1.5em 0 .4em; letter-spacing: -.035em }
  footer { padding: 28px 0; border-top: 1px solid var(--line); flex-wrap: wrap; color: var(--body) }
  footer a:first-child { margin-right: auto; font-weight: bold }
  @media (max-width: 850px) {
    body { max-width: 640px }
    .intro, .columns { grid-template-columns: 1fr; gap: 36px }
    .intro { padding: 50px 0 }
    .intro h1 { max-width: 11ch; font-size: clamp(2.5rem, 10.7vw, 4.5rem) }
    .intro p { max-width: none }
    .columns { gap: 20px }
    figcaption { margin-top: 30px }
  }
  @media (max-width: 580px) {
    header { flex-direction: column; gap: 17px; padding: 22px 0 16px }
    nav { font-size: .87rem; gap: 5vw }
    footer { flex-direction: column; gap: 10px }
    footer a:first-child { margin: 0 }
  }
`;
