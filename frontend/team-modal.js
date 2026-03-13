function openTeamModal() {
  const existing = document.getElementById('teamModal');
  if (existing) existing.remove();

  const modal = document.createElement('div');
  modal.id = 'teamModal';
  modal.innerHTML = `
    <div id="teamModalInner">
      <button id="teamModalClose">✕</button>

      <div class="tm-banner">
        <div class="tm-built">BUILT DURING 24 HOURS</div>
        <div class="tm-title">AETHERION '26</div>
        <div class="tm-badge">⚡ 24HR HACKATHON</div>
      </div>

      <div class="tm-grid">
        <div class="tm-card" style="--clr:#818cf8">
          <div class="tm-avatar" style="background:linear-gradient(135deg,#818cf8,#c084fc)">👨💻</div>
          <div class="tm-name">VIGHNESH BANDEKAR</div>
          <div class="tm-role">ML & Backend</div>
        </div>
        <div class="tm-card" style="--clr:#a78bfa">
          <div class="tm-avatar" style="background:linear-gradient(135deg,#a78bfa,#e879f9)">🧠</div>
          <div class="tm-name">NAGARAJ HARWADEKAR</div>
          <div class="tm-role">AI & Models</div>
        </div>
        <div class="tm-card" style="--clr:#c4b5fd">
          <div class="tm-avatar" style="background:linear-gradient(135deg,#c4b5fd,#818cf8)">🎨</div>
          <div class="tm-name">BRINDESH POOJARI</div>
          <div class="tm-role">Frontend & UI</div>
        </div>
        <div class="tm-card" style="--clr:#ddd6fe">
          <div class="tm-avatar" style="background:linear-gradient(135deg,#ddd6fe,#a78bfa)">📊</div>
          <div class="tm-name">VISHAKH N</div>
          <div class="tm-role">Data & Research</div>
        </div>
      </div>

      <div class="tm-footer">✦ Made with ❤️ + ☕ + 0 sleep · Team Pixel Perfect ✦</div>
    </div>
  `;

  const style = document.createElement('style');
  style.innerHTML = `
    #teamModal {
      position: fixed;
      inset: 0;
      z-index: 999999;
      background: rgba(30, 20, 60, 0.92);
      backdrop-filter: blur(20px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 2rem;
      animation: tmFadeIn 0.4s cubic-bezier(0.34,1.56,0.64,1);
    }
    @keyframes tmFadeIn {
      from { opacity:0; transform:scale(0.85); }
      to   { opacity:1; transform:scale(1); }
    }
    #teamModalInner {
      background: linear-gradient(160deg, #1e1040 0%, #2d1b69 40%, #1a0f3c 100%);
      border: 1px solid rgba(167,139,250,0.35);
      border-radius: 28px;
      padding: 3rem;
      max-width: 920px;
      width: 100%;
      max-height: 88vh;
      overflow-y: auto;
      position: relative;
      box-shadow: 0 0 80px rgba(139,92,246,0.25), 0 32px 64px rgba(0,0,0,0.5);
    }
    #teamModalClose {
      position: absolute;
      top: 1.2rem; right: 1.5rem;
      background: rgba(255,255,255,0.08);
      border: 1px solid rgba(255,255,255,0.15);
      border-radius: 50%;
      width: 36px; height: 36px;
      color: white;
      font-size: 1rem;
      cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      transition: background 0.2s;
    }
    #teamModalClose:hover { background: rgba(255,255,255,0.18); }
    .tm-banner {
      text-align: center;
      margin-bottom: 2.5rem;
    }
    .tm-built {
      font-size: 0.7rem;
      letter-spacing: 0.35em;
      color: #a78bfa;
      margin-bottom: 0.5rem;
    }
    .tm-title {
      font-size: 3.5rem;
      font-weight: 900;
      background: linear-gradient(135deg, #c4b5fd, #818cf8, #e879f9);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      margin-bottom: 0.75rem;
      letter-spacing: 0.05em;
    }
    .tm-badge {
      display: inline-block;
      background: rgba(139,92,246,0.2);
      border: 1px solid rgba(139,92,246,0.5);
      border-radius: 99px;
      padding: 0.35rem 1.2rem;
      font-size: 0.72rem;
      color: #c4b5fd;
      letter-spacing: 0.15em;
      animation: pulse-badge 2s ease-in-out infinite;
    }
    @keyframes pulse-badge {
      0%,100% { box-shadow: 0 0 0 0 rgba(139,92,246,0); }
      50%      { box-shadow: 0 0 0 6px rgba(139,92,246,0.2); }
    }
    .tm-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 1rem;
      margin-bottom: 2rem;
    }
    @media(max-width:700px) {
      .tm-grid { grid-template-columns: repeat(2,1fr); }
    }
    .tm-card {
      background: rgba(255,255,255,0.04);
      border: 1px solid rgba(var(--clr), 0.3);
      border-color: var(--clr);
      border-radius: 18px;
      padding: 1.5rem 1rem;
      text-align: center;
      transition: transform 0.3s cubic-bezier(0.34,1.56,0.64,1), box-shadow 0.3s;
      cursor: default;
    }
    .tm-card:hover {
      transform: translateY(-8px) scale(1.03);
      box-shadow: 0 16px 40px rgba(139,92,246,0.25);
    }
    .tm-avatar {
      width: 72px; height: 72px;
      border-radius: 50%;
      margin: 0 auto 1rem;
      display: flex; align-items: center; justify-content: center;
      font-size: 2rem;
      box-shadow: 0 8px 24px rgba(0,0,0,0.3);
    }
    .tm-name {
      color: white;
      font-weight: 800;
      font-size: 0.78rem;
      letter-spacing: 0.05em;
      margin-bottom: 0.4rem;
      line-height: 1.3;
    }
    .tm-role {
      color: #a78bfa;
      font-size: 0.68rem;
      letter-spacing: 0.12em;
    }
    .tm-footer {
      text-align: center;
      color: #6d5a9e;
      font-size: 0.75rem;
      letter-spacing: 0.1em;
      padding-top: 1rem;
      border-top: 1px solid rgba(167,139,250,0.15);
    }
  `;

  document.head.appendChild(style);
  document.body.appendChild(modal);

  document.getElementById('teamModalClose').onclick = () => modal.remove();
  modal.addEventListener('click', (e) => { if(e.target === modal) modal.remove(); });
}
