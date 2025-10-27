/***** script.js — NetWise (Gemini-only, Vercel Safe) *****/
document.addEventListener('DOMContentLoaded', () => {
  const LOADER_FADE_MS = 1200;
  const ANIMATION_DELAY_MS = 300;
  let soundOn = true;

  const loader = document.getElementById('loader');
  const app = document.getElementById('app');
  const connDot = document.getElementById('conn-dot');
  const connText = document.getElementById('conn-text');
  const messages = document.getElementById('messages');
  const form = document.getElementById('form');
  const input = document.getElementById('input');
  const topicChips = document.getElementById('topic-chips');
  const clearBtn = document.getElementById('clearBtn');
  const toggleSound = document.getElementById('toggleSound');
  const particles = document.getElementById('particles');

  if (!app || !messages || !form || !input) {
    console.error("Missing essential DOM nodes (app, messages, form, input)");
    return;
  }

  const SUGGESTED = ['TCP', 'Routing', 'DNS', 'Congestion Control', 'Socket programming', 'ARP', 'DHCP'];
  if (topicChips) {
    SUGGESTED.forEach(t => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'text-xs px-3 py-1 rounded-full bg-slate-700/50 text-slate-200 hover:bg-slate-700 hover:text-sky-400 transition';
      btn.innerText = t;
      btn.onclick = () => { input.value = t; input.focus(); };
      topicChips.appendChild(btn);
    });
  }

  function playPing() {
    if (!soundOn) return;
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = 880;
      g.gain.value = 0.02;
      o.connect(g);
      g.connect(ctx.destination);
      o.start();
      o.stop(ctx.currentTime + 0.06);
    } catch (err) {}
  }

  function setConn(status, text) {
    if (!connDot || !connText) return;
    const style =
      status === "connected"
        ? "bg-green-500 shadow-green-500/50"
        : status === "connecting"
        ? "bg-yellow-400 shadow-yellow-400/30 animate-pulse"
        : "bg-red-500 shadow-red-500/50";
    connDot.className = `w-3 h-3 rounded-full ${style}`;
    connText.textContent = text;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g,"&amp;")
      .replace(/</g,"&lt;")
      .replace(/>/g,"&gt;");
  }

  function appendMessage(text, who = "bot") {
    const welcome = document.getElementById("welcome");
    if (welcome) welcome.remove();

    const wrapper = document.createElement("div");
    wrapper.className = "flex " + (who === "user" ? "justify-end" : "justify-start");

    const bubble = document.createElement("div");
    bubble.className =
      (who === "user" ? "bubble-user" : "bubble-bot")
      + " px-4 py-2 rounded-2xl max-w-[80%] whitespace-pre-wrap";

    if (who === "bot") {
      bubble.innerHTML = `<span class="text-violet-500 text-lg mr-2">⚡</span>` +
        escapeHtml(text).replace(/\n/g,"<br>");
      playPing();
    } else {
      bubble.textContent = text;
    }

    wrapper.appendChild(bubble);
    messages.appendChild(wrapper);
    messages.scrollTo({ top: messages.scrollHeight, behavior:"smooth" });
  }

  function showTyping(){
    hideTyping();
    const el = document.createElement("div");
    el.id = "typing";
    el.innerHTML = `
    <div class="flex items-center gap-2">
      <div class="w-3 h-3 rounded-full bg-sky-400 animate-pulse"></div>
      <span class="text-slate-300 text-sm">NetWise typing…</span>
    </div>`;
    messages.appendChild(el);
    messages.scrollTo({top:messages.scrollHeight});
  }

  function hideTyping(){
    const t=document.getElementById("typing");
    if(t) t.remove();
  }

  setTimeout(() => {
    loader.style.opacity = 0;
    setTimeout(() => loader.style.display="none", 600);
    app.style.opacity = 1;
    app.style.pointerEvents="auto";
    setConn("connected","Connected to Gemini");
  }, LOADER_FADE_MS + ANIMATION_DELAY_MS);

  if(particles){
    for(let i=0;i<25;i++){
      const p=document.createElement("div");
      p.className="particle";
      p.style.left=Math.random()*100+"vw";
      p.style.top=Math.random()*100+"vh";
      particles.appendChild(p);
    }
  }

  if(clearBtn){
    clearBtn.onclick = () => {
      messages.innerHTML = `
      <div id="welcome" class="text-center text-slate-400 pt-12">
        <div class="text-2xl text-sky-400 font-bold">NETWORK YOUR KNOWLEDGE</div>
        <div class="mt-2">Ask any Computer Networking question.</div>
      </div>`;
    };
  }
  if(toggleSound) toggleSound.onclick = () => {
    soundOn=!soundOn;
    toggleSound.textContent = soundOn ? "🔔" : "🔕";
  };

  /******** GEMINI SECTION ********/
  
  const GEMINI_KEY = "";  // <--- Replace!
  const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_KEY}`;

  const systemInstruction =
`You are NetWise — AI that answers ONLY Computer Networking: OSI, TCP/IP, routing, switching, DNS, DHCP, ARP, network security, IoT protocols.
If asked anything else, politely refuse.
Tone: short, technical, helpful.`;

  async function sendToGemini(message){
    appendMessage(message,"user");
    showTyping();

    const body = {
      systemInstruction: { parts:[{text:systemInstruction}] },
      contents:[ { role:"user", parts:[{text: message}] } ]
    };

    try{
      const res = await fetch(API_URL,{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify(body)
      });

      hideTyping();

      if(!res.ok){
        const errText = await res.text();
        appendMessage("⚠️ API Error "+res.status+"\n"+errText,"bot");
        return;
      }

      const data = await res.json();
      const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text ||
                    "No response. Ask CN topic!";

      appendMessage(reply,"bot");
    }
    catch(err){
      hideTyping();
      appendMessage("Network error: "+err,"bot");
      console.error(err);
    }
  }

  form.addEventListener("submit",e=>{
    e.preventDefault();
    const msg=input.value.trim();
    if(!msg) return;
    input.value="";
    sendToGemini(msg);
  });

  input.addEventListener("keydown",e=>{
    if(e.key==="Enter" && !e.shiftKey){
      e.preventDefault();
      form.dispatchEvent(new Event("submit"));
    }
  });

  setTimeout(()=>appendMessage("⚡Connection established. Ask a CN question.","bot"),2000);
});
