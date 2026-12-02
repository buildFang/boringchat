import type { FontKey, StyleId } from "../shared/protocol";

export type AppKind = "timer" | "memory" | "sequencer" | "board";

export interface KitTokens {
  bg: string;
  surface: string;
  fg: string;
  muted: string;
  accent: string;
  accent2: string;
  line: string;
  radius: string;
  radiusInner: string;
  border: string;
  shadow: string;
  display: string;
  body: string;
  mono: string;
  displayWeight: number;
  displayTracking: string;
  displayCase: string;
  dur: string;
  ease: string;
  fontKeys: FontKey[];
  extra: string;
}

const CJK = '"PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif';
const ARCHIVO = `"Archivo Black",${CJK}`;
const SERIF = `"Instrument Serif",${CJK}`;
const GROTESK = `"Space Grotesk",${CJK}`;
const DM = `"DM Sans",${CJK}`;
const MONO = `"JetBrains Mono",${CJK}`;

export const KIT_TOKENS: Record<StyleId, KitTokens> = {
  "swiss-industrial": {
    bg: "#F4F4F0",
    surface: "#F4F4F0",
    fg: "#0A0A0A",
    muted: "#6B6B66",
    accent: "#E61919",
    accent2: "#0A0A0A",
    line: "#0A0A0A",
    radius: "0px",
    radiusInner: "0px",
    border: "2px solid #0A0A0A",
    shadow: "none",
    display: ARCHIVO,
    body: MONO,
    mono: MONO,
    displayWeight: 400,
    displayTracking: "-0.045em",
    displayCase: "uppercase",
    dur: "120ms",
    ease: "cubic-bezier(.2,0,0,1)",
    fontKeys: ["display-heavy", "mono"],
    extra: `.kit-card{border:0;background:var(--surface)}
.kit-grid{gap:2px;background:var(--line)}
.kit-grid>*{background:var(--surface)}
.kit-label{letter-spacing:.14em;text-transform:uppercase;font-size:10px}
.kit-btn{border:0;border-radius:0;text-transform:uppercase;letter-spacing:.12em;font-size:11px}
.kit-btn:hover{background:var(--fg);color:var(--bg)}`,
  },
  "editorial-serif": {
    bg: "#FDFBF7",
    surface: "#FFFFFF",
    fg: "#2F3437",
    muted: "#787774",
    accent: "#346538",
    accent2: "#9F2F2D",
    line: "rgba(0,0,0,.09)",
    radius: "4px",
    radiusInner: "3px",
    border: "1px solid rgba(0,0,0,.09)",
    shadow: "0 1px 2px rgba(0,0,0,.03)",
    display: SERIF,
    body: DM,
    mono: MONO,
    displayWeight: 400,
    displayTracking: "-0.03em",
    displayCase: "none",
    dur: "600ms",
    ease: "cubic-bezier(.16,1,.3,1)",
    fontKeys: ["editorial-serif", "body-sans"],
    extra: `body::after{content:"";position:fixed;inset:0;pointer-events:none;z-index:60;opacity:.035;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)'/%3E%3C/svg%3E")}
.kit-title{font-size:clamp(2.4rem,5vw,4rem);line-height:1.04}
.kit-card{padding:26px}`,
  },
  "neo-brutalist": {
    bg: "#FFFDF5",
    surface: "#FFFFFF",
    fg: "#111111",
    muted: "#5A5A55",
    accent: "#FF5C00",
    accent2: "#0B5FFF",
    line: "#111111",
    radius: "0px",
    radiusInner: "0px",
    border: "3px solid #111111",
    shadow: "6px 6px 0 #111111",
    display: GROTESK,
    body: DM,
    mono: MONO,
    displayWeight: 700,
    displayTracking: "-0.02em",
    displayCase: "uppercase",
    dur: "110ms",
    ease: "cubic-bezier(.2,0,0,1)",
    fontKeys: ["grotesk", "body-sans"],
    extra: `.kit-card{transform:rotate(-.6deg)}
.kit-card:nth-child(even){transform:rotate(.7deg)}
.kit-btn{font-weight:700;text-transform:uppercase;letter-spacing:.08em}
.kit-btn:active{transform:translate(4px,4px);box-shadow:2px 2px 0 #111111}
@media (max-width:768px){.kit-card,.kit-card:nth-child(even){transform:none}}`,
  },
  "quiet-luxury": {
    bg: "#0B0B0C",
    surface: "#141416",
    fg: "#EDEDEA",
    muted: "#8C8C85",
    accent: "#C8A96A",
    accent2: "#8E9B8A",
    line: "rgba(255,255,255,.09)",
    radius: "28px",
    radiusInner: "22px",
    border: "1px solid rgba(255,255,255,.09)",
    shadow: "0 24px 60px rgba(0,0,0,.45)",
    display: SERIF,
    body: DM,
    mono: MONO,
    displayWeight: 400,
    displayTracking: "-0.025em",
    displayCase: "none",
    dur: "700ms",
    ease: "cubic-bezier(.32,.72,0,1)",
    fontKeys: ["editorial-serif", "body-sans"],
    extra: `.kit-card{padding:6px;background:rgba(255,255,255,.04)}
.kit-card>.kit-inner{background:var(--surface);border-radius:var(--radius-inner);padding:26px;box-shadow:inset 0 1px 1px rgba(255,255,255,.1)}
.kit-btn{border-radius:999px;padding:12px 24px}
.kit-btn:active{transform:scale(.98)}`,
  },
  "terminal-crt": {
    bg: "#0A0A0A",
    surface: "#0A0A0A",
    fg: "#EAEAEA",
    muted: "#8A8A8A",
    accent: "#E61919",
    accent2: "#4AF626",
    line: "rgba(234,234,234,.18)",
    radius: "0px",
    radiusInner: "0px",
    border: "1px solid rgba(234,234,234,.18)",
    shadow: "none",
    display: MONO,
    body: MONO,
    mono: MONO,
    displayWeight: 700,
    displayTracking: ".1em",
    displayCase: "uppercase",
    dur: "90ms",
    ease: "linear",
    fontKeys: ["mono"],
    extra: `body::after{content:"";position:fixed;inset:0;pointer-events:none;z-index:60;background:repeating-linear-gradient(0deg,transparent,transparent 2px,rgba(0,0,0,.16) 2px,rgba(0,0,0,.16) 4px)}
.kit-title{font-size:clamp(1.4rem,3vw,2rem)}
.kit-label{letter-spacing:.14em;text-transform:uppercase;font-size:10px}
.kit-btn{text-transform:uppercase;letter-spacing:.1em;font-size:11px}
.kit-btn:hover{background:var(--fg);color:var(--bg)}`,
  },
  "soft-tactile": {
    bg: "#EEF0F4",
    surface: "#FFFFFF",
    fg: "#3A3F47",
    muted: "#8A9099",
    accent: "#5B7CFA",
    accent2: "#E08A5B",
    line: "rgba(20,24,32,.06)",
    radius: "28px",
    radiusInner: "22px",
    border: "1px solid rgba(20,24,32,.05)",
    shadow: "0 1px 2px rgba(20,24,32,.04),0 12px 32px rgba(20,24,32,.07)",
    display: GROTESK,
    body: DM,
    mono: MONO,
    displayWeight: 700,
    displayTracking: "-0.02em",
    displayCase: "none",
    dur: "240ms",
    ease: "cubic-bezier(.34,1.56,.64,1)",
    fontKeys: ["grotesk", "body-sans"],
    extra: `.kit-card{padding:6px;background:rgba(255,255,255,.6)}
.kit-card>.kit-inner{background:var(--surface);border-radius:var(--radius-inner);padding:24px;box-shadow:inset 0 1px 0 rgba(255,255,255,.9)}
.kit-btn{border-radius:999px}
.kit-btn:active{transform:scale(.97)}`,
  },
};

function baseCss(tokens: KitTokens): string {
  return `:root{
--bg:${tokens.bg};--surface:${tokens.surface};--fg:${tokens.fg};--muted:${tokens.muted};
--accent:${tokens.accent};--accent2:${tokens.accent2};--line:${tokens.line};
--radius:${tokens.radius};--radius-inner:${tokens.radiusInner};--border:${tokens.border};--shadow:${tokens.shadow};
--display:${tokens.display};--body:${tokens.body};--mono:${tokens.mono};
--dur:${tokens.dur};--ease:${tokens.ease};
}
*{box-sizing:border-box;margin:0;padding:0}
html,body{min-height:100dvh}
body{background:var(--bg);color:var(--fg);font-family:var(--body);font-size:15px;line-height:1.6;padding:24px 16px 48px}
.kit-wrap{max-width:960px;margin:0 auto;display:grid;gap:18px}
.kit-head{display:flex;flex-wrap:wrap;gap:12px 24px;align-items:flex-end;justify-content:space-between}
.kit-title{font-family:var(--display);font-weight:${tokens.displayWeight};letter-spacing:${tokens.displayTracking};text-transform:${tokens.displayCase};font-size:clamp(2rem,4.6vw,3.2rem);line-height:1.05}
.kit-label{font-family:var(--mono);font-size:11px;color:var(--muted);letter-spacing:.08em}
.kit-card{background:var(--surface);border:var(--border);border-radius:var(--radius);box-shadow:var(--shadow);padding:22px}
.kit-card>.kit-inner{display:block}
.kit-grid{display:grid;gap:14px}
.kit-row{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.kit-btn{font-family:var(--body);font-size:14px;background:var(--surface);color:var(--fg);border:var(--border);border-radius:var(--radius-inner);padding:11px 18px;cursor:pointer;box-shadow:var(--shadow);transition:transform var(--dur) var(--ease),background var(--dur) var(--ease),color var(--dur) var(--ease)}
.kit-btn:focus-visible{outline:3px solid var(--accent);outline-offset:3px}
.kit-btn.solid{background:var(--accent);color:var(--bg);border-color:var(--accent)}
.kit-btn[aria-pressed="true"]{background:var(--fg);color:var(--bg)}
.kit-stat{display:grid;gap:2px}
.kit-stat b{font-family:var(--display);font-weight:${tokens.displayWeight};font-size:26px;letter-spacing:${tokens.displayTracking}}
.kit-muted{color:var(--muted)}
.kit-mono{font-family:var(--mono)}
input,select{font-family:var(--body);font-size:14px;background:var(--bg);color:var(--fg);border:var(--border);border-radius:var(--radius-inner);padding:10px 14px}
input:focus-visible,select:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
input[type=range]{accent-color:var(--accent);padding:0;border:0;background:transparent}
@media (max-width:768px){body{padding:16px 16px 40px}.kit-card{padding:18px}}
@media (prefers-reduced-motion:reduce){*{animation-duration:.01ms!important;transition-duration:.01ms!important}}
${tokens.extra}`;
}

function shell(title: string, subtitle: string, body: string, script: string, tokens: KitTokens): string {
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<style>${baseCss(tokens)}</style>
</head>
<body>
<div class="kit-wrap">
<header class="kit-head">
<div><h1 class="kit-title">${title}</h1><p class="kit-label">${subtitle}</p></div>
<div class="kit-label" id="stamp"></div>
</header>
${body}
</div>
<script>
(function(){
var stamp=document.getElementById("stamp");
function tick(){var d=new Date();stamp.textContent=String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0");}
tick();setInterval(tick,20000);
${script}
})();
</script>
</body>
</html>`;
}

function timerApp(title: string, tokens: KitTokens): string {
  const body = `<section class="kit-card"><div class="kit-inner">
<div class="kit-label" id="modeLabel">专注</div>
<div id="clock" role="timer" style="font-family:var(--display);font-weight:${tokens.displayWeight};letter-spacing:${tokens.displayTracking};font-size:clamp(3.4rem,15vw,8rem);line-height:.95;font-variant-numeric:tabular-nums">25:00</div>
<div style="height:8px;background:var(--line);margin-top:12px"><i id="fill" style="display:block;height:100%;background:var(--accent);transform-origin:left;transform:scaleX(0);transition:transform .25s linear"></i></div>
</div></section>
<section class="kit-card"><div class="kit-inner kit-row">
<button class="kit-btn solid" id="toggle">开始</button>
<button class="kit-btn" id="reset">复位</button>
<button class="kit-btn" id="focus" aria-pressed="true">专注</button>
<button class="kit-btn" id="rest" aria-pressed="false">休息</button>
<label class="kit-label" for="len">时长</label>
<input id="len" type="range" min="1" max="60" value="25" style="flex:1;min-width:140px">
<span class="kit-mono" id="lenOut">25</span>
</div></section>
<section class="kit-card"><div class="kit-inner kit-grid" style="grid-template-columns:repeat(auto-fit,minmax(120px,1fr))">
<div class="kit-stat"><span class="kit-label">完成轮次</span><b id="rounds">0</b></div>
<div class="kit-stat"><span class="kit-label">累计分钟</span><b id="total">0</b></div>
<div class="kit-stat"><span class="kit-label">状态</span><b id="state">待命</b></div>
</div></section>
<p class="kit-label" id="log" aria-live="polite"></p>`;
  const script = `var len=25,left=1500,running=false,mode="focus",rounds=0,total=0;
var el=function(i){return document.getElementById(i)};
function render(){var m=Math.floor(left/60),s=left%60;
el("clock").textContent=m+":"+String(s).padStart(2,"0");
el("fill").style.transform="scaleX("+(1-left/(len*60))+")";
el("lenOut").textContent=len;el("rounds").textContent=rounds;el("total").textContent=total;
el("toggle").textContent=running?"暂停":"开始";el("state").textContent=running?"计时中":"待命";
el("modeLabel").textContent=mode==="focus"?"专注":"休息";
el("focus").setAttribute("aria-pressed",String(mode==="focus"));
el("rest").setAttribute("aria-pressed",String(mode==="rest"));}
function say(t){el("log").textContent=t}
setInterval(function(){if(!running)return;left--;
if(left<=0){running=false;left=0;render();
if(mode==="focus"){rounds++;total+=len;say("专注完成，进入休息");mode="rest";len=5}else{say("休息结束，回到专注");mode="focus";len=25}
left=len*60;render();return}render()},1000);
el("toggle").onclick=function(){running=!running;say(running?"计时启动":"已暂停");render()};
el("reset").onclick=function(){left=len*60;running=false;say("已复位");render()};
el("focus").onclick=function(){mode="focus";len=25;left=1500;running=false;el("len").value=25;render()};
el("rest").onclick=function(){mode="rest";len=5;left=300;running=false;el("len").value=5;render()};
el("len").oninput=function(e){len=Number(e.target.value);left=len*60;render()};
addEventListener("keydown",function(e){if(e.code==="Space"&&e.target.tagName!=="INPUT"){e.preventDefault();el("toggle").click()}});
render();`;
  return shell(title, "计时单元 · 空格开始或暂停", body, script, tokens);
}

function memoryApp(title: string, tokens: KitTokens): string {
  const body = `<section class="kit-card"><div class="kit-inner kit-row" style="justify-content:space-between">
<div class="kit-stat"><span class="kit-label">步数</span><b id="moves">0</b></div>
<div class="kit-stat"><span class="kit-label">配对</span><b id="found">0</b></div>
<div class="kit-stat"><span class="kit-label">秒</span><b id="time">0</b></div>
</div></section>
<section class="kit-card"><div class="kit-inner"><div id="board" class="kit-grid" style="grid-template-columns:repeat(4,1fr)"></div></div></section>
<section class="kit-card"><div class="kit-inner kit-row">
<button class="kit-btn solid" id="again">重新洗牌</button>
<button class="kit-btn" id="p8" aria-pressed="true">十六张</button>
<button class="kit-btn" id="p6" aria-pressed="false">十二张</button>
<span class="kit-label" id="note" aria-live="polite">按任意一张开始计时。</span>
</div></section>`;
  const script = `var COLORS=["var(--accent)","var(--accent2)","var(--fg)","var(--muted)"];
function glyph(i){var s=['<circle cx="24" cy="24" r="15"/>','<rect x="9" y="9" width="30" height="30" rx="6"/>','<path d="M24 8 40 38H8Z"/>','<path d="M24 7 31 20l14 2-10 10 3 14-14-7-14 7 3-14L3 22l14-2Z"/>','<path d="M24 40C10 30 6 22 12 15c5-6 12-2 12 3 0-5 7-9 12-3 6 7 2 15-12 25Z"/>','<path d="M10 24h28M24 10v28" stroke-width="7" stroke="currentColor" fill="none" stroke-linecap="round"/>','<path d="M8 32c8-20 24-20 32 0" stroke-width="7" stroke="currentColor" fill="none" stroke-linecap="round"/>','<rect x="10" y="10" width="28" height="28" rx="14"/><circle cx="24" cy="24" r="6" fill="var(--surface)"/>'];
var c=COLORS[i%COLORS.length];return '<svg viewBox="0 0 48 48" fill="'+c+'" style="color:'+c+';width:46%;height:46%" aria-hidden="true">'+s[i%s.length]+'</svg>'}
var pairs=8,deck=[],first=null,busy=false,moves=0,found=0,sec=0,timer=null,started=false;
var el=function(i){return document.getElementById(i)};
function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t}return a}
function render(){el("moves").textContent=moves;el("found").textContent=found;el("time").textContent=sec}
function reset(){clearInterval(timer);timer=null;started=false;sec=0;moves=0;found=0;first=null;busy=false;
deck=shuffle(Array.from({length:pairs*2},function(_,i){return i%pairs}));
var b=el("board");b.innerHTML="";
deck.forEach(function(kind,index){var t=document.createElement("button");
t.type="button";t.className="kit-btn";t.dataset.kind=String(kind);
t.style.cssText="aspect-ratio:1;padding:0;display:grid;place-items:center;font-size:20px";
t.setAttribute("aria-label","第 "+(index+1)+" 张，未翻开");t.textContent="·";
t.onclick=function(){flip(t)};b.appendChild(t)});
el("note").textContent="按任意一张开始计时。";render()}
function flip(t){if(busy||t.dataset.open==="1")return;
if(!started){started=true;timer=setInterval(function(){sec++;render()},1000)}
t.dataset.open="1";t.innerHTML=glyph(Number(t.dataset.kind));t.setAttribute("aria-label","已翻开");
if(first===null){first=t;return}
moves++;render();var a=first,b=t;first=null;
if(a.dataset.kind===b.dataset.kind){a.dataset.done="1";b.dataset.done="1";a.style.opacity=b.style.opacity=".55";found++;render();
if(found===pairs){clearInterval(timer);el("note").textContent="全部配对完成："+moves+" 步，"+sec+" 秒。"}return}
busy=true;setTimeout(function(){[a,b].forEach(function(x){x.dataset.open="";x.textContent="·";x.setAttribute("aria-label","未翻开")});busy=false},700)}
el("again").onclick=reset;
el("p8").onclick=function(){pairs=8;el("p8").setAttribute("aria-pressed","true");el("p6").setAttribute("aria-pressed","false");reset()};
el("p6").onclick=function(){pairs=6;el("p6").setAttribute("aria-pressed","true");el("p8").setAttribute("aria-pressed","false");reset()};
reset();`;
  return shell(title, "翻开两张，找出同样的图形", body, script, tokens);
}

function sequencerApp(title: string, tokens: KitTokens): string {
  const body = `<section class="kit-card"><div class="kit-inner">
<div class="kit-label" style="display:grid;grid-template-columns:72px repeat(8,1fr);gap:6px;text-align:center"><span style="text-align:left">STEP</span><span>01</span><span>02</span><span>03</span><span>04</span><span>05</span><span>06</span><span>07</span><span>08</span></div>
<div id="grid" class="kit-grid" style="gap:6px;margin-top:8px"></div>
</div></section>
<section class="kit-card"><div class="kit-inner kit-row">
<button class="kit-btn solid" id="run">运行</button>
<button class="kit-btn" id="rand">随机</button>
<button class="kit-btn" id="clear">清空</button>
<label class="kit-label" for="bpm">BPM</label>
<input id="bpm" type="range" min="60" max="180" value="112" style="flex:1;min-width:150px">
<span class="kit-mono" id="bpmOut">112</span>
</div></section>
<section class="kit-card"><div class="kit-inner kit-grid" style="grid-template-columns:repeat(auto-fit,minmax(110px,1fr))">
<div class="kit-stat"><span class="kit-label">步进</span><b id="stepOut">--</b></div>
<div class="kit-stat"><span class="kit-label">触发数</span><b id="hits">0</b></div>
<div class="kit-stat"><span class="kit-label">循环</span><b id="loops">0</b></div>
<div class="kit-stat"><span class="kit-label">音频</span><b id="ctxOut">待命</b></div>
</div></section>`;
  const script = `var TRACKS=[{n:"KICK",k:"kick"},{n:"SNARE",k:"snare"},{n:"HAT",k:"hat"},{n:"BASS",k:"bass"}];
var STEPS=8,pattern=TRACKS.map(function(){return new Array(STEPS).fill(false)});
pattern[0][0]=pattern[0][4]=true;pattern[1][2]=pattern[1][6]=true;
for(var i=0;i<STEPS;i++)pattern[2][i]=i%2===0;pattern[3][0]=pattern[3][3]=pattern[3][6]=true;
var ac=null,running=false,step=0,loops=0,bpm=112,nextTime=0,timerId=null,pads=[];
var el=function(i){return document.getElementById(i)},grid=el("grid");
TRACKS.forEach(function(track,r){var lane=document.createElement("div");
lane.style.cssText="display:grid;grid-template-columns:72px repeat(8,1fr);gap:6px;align-items:center";
var name=document.createElement("span");name.className="kit-label";name.textContent=track.n;lane.appendChild(name);
pads[r]=[];for(var s=0;s<STEPS;s++){(function(r,s){var b=document.createElement("button");
b.type="button";b.className="kit-btn";b.style.cssText="aspect-ratio:1.4;padding:0";
b.setAttribute("aria-pressed",String(pattern[r][s]));b.setAttribute("aria-label",TRACKS[r].n+" 第 "+(s+1)+" 步");
b.onclick=function(){pattern[r][s]=!pattern[r][s];b.setAttribute("aria-pressed",String(pattern[r][s]));count()};
lane.appendChild(b);pads[r][s]=b})(r,s)}grid.appendChild(lane)});
function count(){var n=0;pattern.forEach(function(row){row.forEach(function(v){if(v)n++})});el("hits").textContent=n}
function noise(d){var len=Math.floor(ac.sampleRate*d),buf=ac.createBuffer(1,len,ac.sampleRate),a=buf.getChannelData(0);
for(var i=0;i<len;i++)a[i]=(Math.random()*2-1)*(1-i/len);var s=ac.createBufferSource();s.buffer=buf;return s}
function voice(kind,t){var g=ac.createGain();g.connect(ac.destination);
if(kind==="kick"){var o=ac.createOscillator();o.type="sine";o.frequency.setValueAtTime(140,t);o.frequency.exponentialRampToValueAtTime(42,t+.13);
g.gain.setValueAtTime(.9,t);g.gain.exponentialRampToValueAtTime(.001,t+.28);o.connect(g);o.start(t);o.stop(t+.3)}
else if(kind==="snare"){var n=noise(.2),f=ac.createBiquadFilter();f.type="highpass";f.frequency.value=1400;
g.gain.setValueAtTime(.45,t);g.gain.exponentialRampToValueAtTime(.001,t+.18);n.connect(f);f.connect(g);n.start(t);n.stop(t+.2)}
else if(kind==="hat"){var h=noise(.06),hf=ac.createBiquadFilter();hf.type="highpass";hf.frequency.value=7000;
g.gain.setValueAtTime(.22,t);g.gain.exponentialRampToValueAtTime(.001,t+.05);h.connect(hf);hf.connect(g);h.start(t);h.stop(t+.06)}
else{var b=ac.createOscillator();b.type="sawtooth";var notes=[55,55,73.4,82.4];b.frequency.setValueAtTime(notes[step%4],t);
var lp=ac.createBiquadFilter();lp.type="lowpass";lp.frequency.setValueAtTime(600,t);
g.gain.setValueAtTime(.3,t);g.gain.exponentialRampToValueAtTime(.001,t+.22);b.connect(lp);lp.connect(g);b.start(t);b.stop(t+.24)}}
function paint(){for(var r=0;r<TRACKS.length;r++)for(var s=0;s<STEPS;s++)
pads[r][s].style.outline=running&&s===step?"3px solid var(--accent)":"";
el("stepOut").textContent=running?String(step+1).padStart(2,"0"):"--";el("loops").textContent=loops}
function schedule(){var spb=60/bpm/2;
while(nextTime<ac.currentTime+.12){for(var r=0;r<TRACKS.length;r++)if(pattern[r][step])voice(TRACKS[r].k,nextTime);
var shown=step;setTimeout(function(){step=shown;paint()},Math.max(0,(nextTime-ac.currentTime)*1000));
nextTime+=spb;step=(step+1)%STEPS;if(step===0)loops++}}
function start(){if(ac===null){var C=window.AudioContext||window.webkitAudioContext;ac=new C();el("ctxOut").textContent="运行"}
if(ac.state==="suspended")ac.resume();running=true;step=0;nextTime=ac.currentTime+.06;timerId=setInterval(schedule,25);
el("run").textContent="停止";el("ctxOut").textContent="运行";paint()}
function stop(){running=false;clearInterval(timerId);el("run").textContent="运行";el("ctxOut").textContent="待命";paint()}
el("run").onclick=function(){running?stop():start()};
el("clear").onclick=function(){pattern=TRACKS.map(function(){return new Array(STEPS).fill(false)});
pads.forEach(function(row){row.forEach(function(b){b.setAttribute("aria-pressed","false")})});count()};
el("rand").onclick=function(){pattern=TRACKS.map(function(_,r){return Array.from({length:STEPS},function(){return Math.random()<(r===2?.5:.28)})});
pads.forEach(function(row,r){row.forEach(function(b,s){b.setAttribute("aria-pressed",String(pattern[r][s]))})});count()};
el("bpm").oninput=function(e){bpm=Number(e.target.value);el("bpmOut").textContent=bpm};
addEventListener("keydown",function(e){if(e.code==="Space"&&e.target.tagName!=="INPUT"){e.preventDefault();el("run").click()}});
count();paint();`;
  return shell(title, "四轨八步 · 空格运行或停止", body, script, tokens);
}

function boardApp(title: string, tokens: KitTokens): string {
  const body = `<section class="kit-card"><div class="kit-inner kit-row">
<label class="kit-label" for="task">新任务</label>
<input id="task" type="text" placeholder="写点什么，回车加入" style="flex:1;min-width:180px" aria-label="新任务">
<button class="kit-btn solid" id="add">加入</button>
<button class="kit-btn" id="clearDone">清除已完成</button>
</div></section>
<div class="kit-grid" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr))">
<section class="kit-card"><div class="kit-inner"><p class="kit-label">待办 <span id="c0">0</span></p><div id="col0" class="kit-grid" style="margin-top:10px"></div></div></section>
<section class="kit-card"><div class="kit-inner"><p class="kit-label">进行中 <span id="c1">0</span></p><div id="col1" class="kit-grid" style="margin-top:10px"></div></div></section>
<section class="kit-card"><div class="kit-inner"><p class="kit-label">已完成 <span id="c2">0</span></p><div id="col2" class="kit-grid" style="margin-top:10px"></div></div></section>
</div>
<p class="kit-label" id="note" aria-live="polite">点卡片上的箭头推进一列。</p>`;
  const script = `var items=[{id:1,text:"整理这周的需求",col:0},{id:2,text:"把看板配色定下来",col:1},{id:3,text:"写第一版原型",col:2}];
var next=4,el=function(i){return document.getElementById(i)};
function save(){try{location.hash=encodeURIComponent(JSON.stringify(items))}catch(e){}}
try{var h=JSON.parse(decodeURIComponent(location.hash.slice(1)||"null"));if(Array.isArray(h)&&h.length)items=h}catch(e){}
next=items.reduce(function(m,i){return Math.max(m,i.id)},0)+1;
function render(){for(var c=0;c<3;c++){var box=el("col"+c);box.innerHTML="";
var list=items.filter(function(i){return i.col===c});el("c"+c).textContent=list.length;
list.forEach(function(item){var card=document.createElement("div");
card.style.cssText="border:var(--border);border-radius:var(--radius-inner);padding:12px;display:grid;gap:8px;background:var(--bg)";
var p=document.createElement("p");p.textContent=item.text;p.style.cssText="font-size:14px;line-height:1.5";
if(c===2)p.style.cssText+=";text-decoration:line-through;opacity:.6";
var row=document.createElement("div");row.className="kit-row";
var back=document.createElement("button");back.className="kit-btn";back.textContent="←";back.style.padding="6px 12px";
back.disabled=c===0;back.setAttribute("aria-label","退回一列");
back.onclick=function(){item.col=Math.max(0,item.col-1);save();render()};
var fwd=document.createElement("button");fwd.className="kit-btn";fwd.textContent="→";fwd.style.padding="6px 12px";
fwd.disabled=c===2;fwd.setAttribute("aria-label","推进一列");
fwd.onclick=function(){item.col=Math.min(2,item.col+1);save();render()};
var del=document.createElement("button");del.className="kit-btn";del.textContent="删除";del.style.cssText="padding:6px 12px;font-size:12px";
del.onclick=function(){items=items.filter(function(i){return i.id!==item.id});save();render()};
row.appendChild(back);row.appendChild(fwd);row.appendChild(del);
card.appendChild(p);card.appendChild(row);box.appendChild(card)})}}
function add(){var v=el("task").value.trim();if(!v)return;items.push({id:next++,text:v,col:0});el("task").value="";save();render();
el("note").textContent="已加入「"+v+"」"}
el("add").onclick=add;
el("task").addEventListener("keydown",function(e){if(e.key==="Enter")add()});
el("clearDone").onclick=function(){items=items.filter(function(i){return i.col!==2});save();render();el("note").textContent="已清除完成项"};
render();`;
  return shell(title, "三列看板 · 状态存在地址栏里", body, script, tokens);
}

export function detectKind(prompt: string): AppKind {
  const text = prompt.toLowerCase();
  if (/鼓机|音序|节拍|sequencer|drum|beat|音乐|节奏/.test(text)) return "sequencer";
  if (/看板|任务|todo|kanban|清单|待办|board/.test(text)) return "board";
  if (/记忆|翻牌|卡片|配对|memory|单词|match/.test(text)) return "memory";
  return "timer";
}

export const KIND_TITLES: Record<AppKind, string> = {
  timer: "计时单元",
  memory: "记忆配对",
  sequencer: "步进音序器",
  board: "三列看板",
};

export function renderApp(kind: AppKind, style: StyleId, title: string): string {
  const tokens = KIT_TOKENS[style];
  switch (kind) {
    case "timer":
      return timerApp(title, tokens);
    case "memory":
      return memoryApp(title, tokens);
    case "sequencer":
      return sequencerApp(title, tokens);
    case "board":
      return boardApp(title, tokens);
  }
}

export const KIND_BRIEFS: Record<AppKind, string[]> = {
  timer: [
    "页面打开显示 25:00 的倒计时，数字用 tabular-nums，秒数变化不抖动。",
    "点「开始」秒数每秒减一，按钮文字变成「暂停」；再点一次停在当前秒数。",
    "点「复位」把剩余时间恢复到当前时长，并停止计时。",
    "「专注」与「休息」两个模式互斥切换，专注默认 25 分钟，休息默认 5 分钟。",
    "拖动时长滑块在 1 到 60 分钟之间调整，剩余时间立刻跟着变。",
    "倒计时归零时自动切到另一个模式，完成轮次加一，累计分钟加上本轮时长。",
    "进度条随剩余时间从左向右填充，空格键等价于点开始或暂停。",
  ],
  memory: [
    "开局把 8 对图形洗成 16 张背面朝上的牌，每张是一个按钮。",
    "点一张牌翻开显示图形；再点第二张时步数加一。",
    "两张图形相同则保持翻开并变淡，配对数加一；不同则 700 毫秒后一起盖回。",
    "翻开第一张时开始计时，秒数每秒加一。",
    "全部配对完成后停止计时，提示写出总步数与总秒数。",
    "「重新洗牌」重置步数、配对数与秒数并重新发牌。",
    "「十六张」与「十二张」互斥切换牌数，切换即重开一局。",
  ],
  sequencer: [
    "四条轨道 KICK、SNARE、HAT、BASS，每条八个步进按钮，点击切换开关状态。",
    "点「运行」用 WebAudio 按当前 BPM 循环播放已打开的步进，按钮文字变成「停止」。",
    "播放时当前步进的按钮有明显高亮，步进读数显示 01 到 08。",
    "BPM 滑块在 60 到 180 之间调整，播放中改动立即生效。",
    "「随机」按轨道密度重新生成一组步进，「清空」把所有步进关掉。",
    "触发数实时统计打开的步进总数，循环数每跑完一轮加一。",
    "空格键等价于点运行或停止，音频状态读数在待命与运行之间切换。",
  ],
  board: [
    "三列看板：待办、进行中、已完成，每列标题旁显示该列卡片数。",
    "输入框回车或点「加入」把新任务放进待办列，输入框清空。",
    "每张卡片有「←」「→」两个按钮在相邻列之间移动，边界列上的对应按钮禁用。",
    "已完成列的卡片文字加删除线并变淡。",
    "「删除」移除单张卡片，「清除已完成」一次移除已完成列的全部卡片。",
    "任务状态写进 URL hash，刷新页面后看板恢复，读写都包 try / catch。",
    "空输入不会被加入，底部提示写出最近一次操作。",
  ],
};