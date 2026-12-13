// 텐동이(TENDONG) 버전: src/app.jsx를 그대로 가져와서 이름·색·시작 화면만 바꿔 tendong/index.html 한 파일로 만들어요.
// SSTC 사이트(index.html)는 건드리지 않아요.  사용: node tools/build-tendong.js
// - 시작 화면: tendong/logo-anim.js (TENDONG 로고 모션 아티팩트의 캔버스 애니메이션)
// - 색: 로고 그림 색 (그릇 파랑 #3A52A2, 글자 남색 #212946, 공 연두 #EDED63, 크림 #FDF8EE)
// - 파이어베이스 없이 빌드해서, 데모 로그인 + 이 기기(localStorage)에만 저장돼요. SSTC 회원·모임 데이터와 섞이지 않아요.
const fs=require('fs'), path=require('path'), crypto=require('crypto');
const ROOT=path.join(__dirname,'..'), TD=path.join(ROOT,'tendong');
const Babel=require('@babel/standalone');
let src=fs.readFileSync(path.join(ROOT,'src/app.jsx'),'utf8');
const must=(s,a,b)=>{ if(!s.includes(a)) throw new Error('못 찾음: '+a.slice(0,60)); return s.split(a).join(b); };
const cut=(s,from,to,rep)=>{ const i=s.indexOf(from), j=s.indexOf(to,i); if(i<0||j<0) throw new Error('구간 못 찾음: '+from); return s.slice(0,i)+rep+s.slice(j); };

// ── 1) 마스코트: 테니스공 캐릭터 대신 텐동이 그릇 그림 ──
src=cut(src,'function MascotSvg({size}) {','// ── 스플래시 화면',
`function MascotSvg({size}) {
  return <img src={window.TENDONG_CHAR} alt="TENDONG" draggable={false} style={{width:size,height:size,objectFit:"contain",display:"block",flexShrink:0}}/>;
}

`);

// ── 2) 시작 화면: 로고 모션 + 시작하기 ──
src=cut(src,'function SplashScreen({onStart}) {','export default function App()',
`// 일본 느낌은 글꼴만 은은하게: 'Dela Gothic One'(필요한 글자만 넣음). 도장 같은 장식은 안 써요.
const JP_FONT="'Dela Gothic One',"+FONT;
function SplashScreen({onStart}) {
  const cv=useRef(null), st=useRef(null), fl=useRef(null);
  // 공이 화면에 맞는 순간: 화면 전체를 공 색으로 덮었다가 사라져요 (로고 모션의 글로우 세기를 그대로 받아요)
  const glow=a=>{ const el=fl.current; if(el) el.style.opacity=String(Math.max(0,Math.min(1,a*1.3))); };
  useEffect(()=>{ try{ return window.mountTendongLogo&&window.mountTendongLogo(cv.current,st.current,glow); }catch(e){} },[]);
  return(
    <div style={{position:"fixed",inset:0,background:"#FFFFFF",$keep:true,display:"flex",flexDirection:"column",alignItems:"center",overflow:"hidden",zIndex:100,fontFamily:FONT,padding:"24px 24px calc(34px + env(safe-area-inset-bottom))",boxSizing:"border-box"}}>
      <div style={{flex:1,minHeight:0,width:"100%",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:10}}>
        <div ref={st} style={{width:"min(94vw,62vh,520px)",aspectRatio:"1/1",maxWidth:"100%",cursor:"pointer",flexShrink:1}}>
          <canvas ref={cv} aria-label="TENDONG 로고 애니메이션" style={{width:"100%",height:"100%",display:"block"}}/>
        </div>
        <p style={{margin:"-6px 0 0",fontFamily:JP_FONT,fontSize:15,color:"#212946",$keep:true,letterSpacing:"0.12em"}}>TENNIS CLUB</p>
        <div aria-hidden="true" style={{display:"flex",gap:10,marginTop:16}}>
          {["","b","c"].map(k=><div key={k} className={"sp-dot "+k} style={{width:10,height:10,borderRadius:"50%",background:"#EDED63",boxShadow:"inset 0 0 0 1.5px #3F1C11",$keep:true}}/>)}
        </div>
      </div>
      <button className="sp-cta" type="button" onClick={onStart} lang="ko" style={{width:"100%",maxWidth:340,height:58,flexShrink:0,border:0,borderRadius:18,background:"#212946",color:"#FFFFFF",fontFamily:FONT,fontSize:19,fontWeight:800,cursor:"pointer",$keep:true}}>시작하기</button>
      <div ref={fl} aria-hidden="true" style={{position:"absolute",inset:0,background:"radial-gradient(circle at 50% 46%, #F3F78A 0%, #EDED63 55%, #DCE650 100%)",opacity:0,pointerEvents:"none",zIndex:5,$keep:true}}/>
    </div>
  );
}

`);

// ── 3) 이름: SSTC → TENDONG (일본 덮밥집 간판 느낌 글꼴) ──
src=must(src,'const JOIN_CODE = "SSTC2027";','const JOIN_CODE = "TENDONG";');
src=must(src,'{wink?"Sorry, not sorry":"Serve & Smash Tennis Club"}','{wink?"바삭하게 치고, 든든하게 먹자":"TENNIS CLUB"}');
src=must(src,'title="Sorry, not sorry"','title="TENDONG"');
src=must(src,'letterSpacing:"0.04em"}}>SSTC</h1>','fontFamily:JP_FONT,fontWeight:400,letterSpacing:"0.06em",display:"flex",alignItems:"center",justifyContent:"center",gap:10}}>TENDONG</h1>');
src=must(src,'SSTC를','SSTC을');
src=must(src,'<BallMark size={22}/>SSTC</span>','<img src={window.TENDONG_CHAR} alt="" style={{width:30,height:30,objectFit:"contain"}}/><span style={{fontFamily:JP_FONT,fontWeight:400,fontSize:19,letterSpacing:"0.06em"}}>TENDONG</span></span>');
src=must(src,'PRODID:-//SSTC//KO','PRODID:-//TENDONG//KO');
// 화면 모드 기본값은 라이트 (폰이 다크여도). 다크·자동은 내 정보에서 고를 때만
src=must(src,'return v==="light"||v==="dark"?v:"auto"; });','return v==="auto"||v==="dark"?v:"light"; });');
src=must(src,'lsSet(THEME_LS,v==="auto"?null:v);','lsSet(THEME_LS,v==="light"?null:v);');
src=must(src,'color:"#D6DEF7",textAlign:"center"}}>데모: 빈칸으로 로그인</p>','color:"#8A93B2",textAlign:"center"}}>아무것도 입력하지 않고 로그인을 눌러도 들어가져요</p>');
src=must(src,'<img src="icons/icon-192.png"','<img src={window.TENDONG_ICON}');   // 앱처럼 쓰기 팝업 아이콘
// 화면에 보이는 글자 속 SSTC (localStorage 키 sstc-* 같은 소문자는 그대로)
src=src.replace(/SSTC_app_assets/g,'@@ASSETS@@').replace(/SSTC/g,'TENDONG').replace(/@@ASSETS@@/g,'SSTC_app_assets');
// 로그인 화면 원 안: 흰 원 대신 크림 원 (그릇 그림이 잘 보이게)
src=must(src,'background:"rgba(255,255,255,0.12)",cursor:"pointer",userSelect:"none"}} onClick={()=>setWink(w=>!w)}>',
             'background:"transparent",cursor:"pointer",userSelect:"none"}} onClick={()=>setWink(w=>!w)}>');
// 로그인 화면: 동그라미 없이 캐릭터만 가운데 크게
src=must(src,'width:screen==="login"?120:76,height:screen==="login"?120:76,margin:"0 auto 18px",borderRadius:"50%",border:"2px solid rgba(255,255,255,0.85)",',
             'width:screen==="login"?250:150,height:screen==="login"?183:110,margin:"0 auto 14px",');
src=must(src,'<div className="sp-hop"><div className="sp-bounce"><MascotSvg size={screen==="login"?80:54}/></div></div>',
             '<div className="sp-hop"><img src={window.TENDONG_CHAR_L} alt="TENDONG" draggable={false} style={{width:screen==="login"?250:150,height:"auto",display:"block"}}/></div>');

// ── 4) 색: SSTC 파랑 → 텐동이 로고 색 ──
// 대소문자 상관없이 바꾸고, 원래 표기(대/소문자)를 따라가요. 다크 모드 표(DK_P)의 키도 같이 바뀌어요.
const COLORS={
  "#2152E6":"#3A52A2",  // 메인 파랑 → 그릇 줄무늬 파랑
  "#1A43C9":"#2E4385",  // 진한 파랑
  "#E8EEFF":"#E9EDF8",  // 연한 파랑 바탕
  "#0B1E5B":"#212946",  // 남색 → 로고 글자 남색
  "#D7F24A":"#EDED63",  // 공 형광 → 로고 공 연두
  "#EAF7C2":"#F6F6C8",  // 연한 공색
  "#F2FAD0":"#F8F8D6",
  "#EDF0F6":"#F4EFE6",  // 화면 바탕 → 따뜻한 크림
  "#E9EDFA":"#FBF6EC",  // body 바탕
  "#F1F4FA":"#FAF6EE", "#F4F6FB":"#FBF8F1", "#EEF1FA":"#F8F3EA", "#EEF1F7":"#F7F2E9", "#F1F2F5":"#F5F1EA",
  "#E4E9F7":"#EEE7DA", "#E2E6F0":"#ECE5D9", "#D6DEF7":"#E6DCCB", "#E4E9F4":"#EDE6DA", "#E8ECF4":"#EFE9DE", "#E1E6F2":"#EBE4D7",
  "#CBD6F5":"#C9D1EC",  // 통계 평균 막대 (연한 파랑)
  "#8FA2D9":"#8A9BD0",
  "#DCE8FF":"#E4E9F8",
};
const esc=s=>s.replace(/[#]/g,'\\#');
for(const [from,to] of Object.entries(COLORS)){
  const re=new RegExp(esc(from)+'(?![0-9a-fA-F])','gi');
  src=src.replace(re,m=>m===m.toLowerCase()?to.toLowerCase():to);
}
// 파랑 rgba (그림자 등)
src=src.replace(/rgba\(\s*33\s*,\s*82\s*,\s*230/g,'rgba(58,82,162').replace(/rgba\(\s*11\s*,\s*30\s*,\s*91/g,'rgba(33,41,70');

// ── 5) 빌드 ──
const BUILD_ID='td-'+crypto.createHash('sha1').update(src).digest('hex').slice(0,8);
src=src.replace('const BUILD_ID="dev";','const BUILD_ID='+JSON.stringify(BUILD_ID)+';');
src=src.replace('import { useState, useRef, useEffect } from "react";','const { useState, useRef, useEffect } = React;')
       .replace('export default function App()','function App()');
src+='\nReactDOM.createRoot(document.getElementById("root")).render(React.createElement(App));\n';
const dkPlugin=({types:t})=>({visitor:{JSXAttribute(p){ const v=p.node.value;
  if(p.node.name.name!=='style'||!v||v.type!=='JSXExpressionContainer') return;
  const e=v.expression; if(t.isCallExpression(e)&&t.isIdentifier(e.callee,{name:'__dk'})) return;
  v.expression=t.callExpression(t.identifier('__dk'),[e]); }}});
const out=Babel.transform(src,{compact:true,plugins:[dkPlugin],presets:[['react',{runtime:'classic'}]]}).code;

// 로고 모션: 아티팩트 스크립트를 mountTendongLogo(canvas, stage)로 감싸요 (시작 화면이 열릴 때마다 처음부터)
let anim=fs.readFileSync(path.join(TD,'logo-anim.js'),'utf8');
anim=must(anim,"const canvas=document.getElementById('c')","const canvas=__cv");
anim=must(anim,"window.addEventListener('resize',()=>{fit();render(curT);});","const __onR=()=>{fit();render(curT);}; window.addEventListener('resize',__onR);");
anim=must(anim,"document.getElementById('stage').addEventListener","__st.addEventListener");
anim=must(anim,"window.__setTime=","__api.setTime=");
anim=must(anim,"curT=t;\n","curT=t; __glow(0);\n");
anim=must(anim,"const ga=smooth((q-0.42)/0.5)*(1-smooth((t-TF)/D_GLOW));","const ga=smooth((q-0.42)/0.5)*(1-smooth((t-TF)/D_GLOW)); __glow(ga);");
const LAYERS_END=anim.indexOf('\n',anim.indexOf('const LAYERS'));
const layersDecl=anim.slice(0,LAYERS_END+1); anim=anim.slice(LAYERS_END+1);   // 큰 그림 데이터는 한 번만
// 눈: 그릇 그림에서 >< 눈을 지운 그림(char-noeyes.png)으로 바꾸고, 그 위에 '쏘리 낫쏘리' 눈을 그려요 (tendong/eyes.js).
// 공을 치기 전(T_HIT 전)은 쏘리 눈, 친 뒤는 낫쏘리 눈.
let layersFixed=(()=>{ const i=layersDecl.indexOf('{'), j=layersDecl.lastIndexOf('}'); const L=JSON.parse(layersDecl.slice(i,j+1));
  L.char.src='data:image/png;base64,'+fs.readFileSync(path.join(TD,'char-noeyes.png')).toString('base64');
  return layersDecl.slice(0,i)+JSON.stringify(L)+layersDecl.slice(j+1); })();
anim=must(anim,"sprite('char',{ox:BOWL_OX,oy:BOWL_OY,dy,rot,sx,sy,alpha:a});",
 "sprite('char',{ox:BOWL_OX,oy:BOWL_OY,dy,rot,sx,sy,alpha:a}); charEyes({ox:BOWL_OX,oy:BOWL_OY,dy,rot,sx,sy,alpha:a},t<T_HIT?0:1);");
anim=must(anim,"function steam(","function charEyes(o,mode){ const L=LAYERS.char, ox=o.ox, oy=o.oy;\n  ctx.save(); ctx.globalAlpha=o.alpha; ctx.translate(ox+(o.dx||0),oy+(o.dy||0)); if(o.rot) ctx.rotate(o.rot); ctx.scale(o.sx,o.sy); ctx.translate(-ox,-oy); ctx.translate(L.x,L.y);\n  tendongEyes(ctx,mode); ctx.restore(); }\nfunction steam(");
const logoJs=`${layersFixed}
${fs.readFileSync(path.join(TD,'eyes.js'),'utf8')}
window.mountTendongLogo=function(__cv,__st,__glowCb){ const __glow=a=>{ try{ __glowCb&&__glowCb(a); }catch(e){} }; if(!__cv||!__st) return; const __api={};
${anim}
return ()=>{ frozen=true; cancelAnimationFrame(raf); window.removeEventListener('resize',__onR); };
};`;
const b64=f=>'data:image/png;base64,'+fs.readFileSync(path.join(TD,f)).toString('base64');
const splashCss=fs.readFileSync(path.join(ROOT,'src/splash.css'),'utf8').replace(/@font-face\{[^}]*\}/g,'');
const cdn=p=>`<script src="https://cdnjs.cloudflare.com/ajax/libs/${p}"></script>`;
const html=`<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#3A52A2">
<meta name="color-scheme" content="only light">
<link rel="icon" type="image/png" sizes="32x32" href="${b64('icon-32.png')}">
<link rel="apple-touch-icon" sizes="180x180" href="${b64('icon-180.png')}">
<meta name="apple-mobile-web-app-title" content="TENDONG">
<title>TENDONG Tennis Club</title>
<style>@font-face{font-family:'Dela Gothic One';src:url(data:font/woff2;base64,${fs.readFileSync(path.join(TD,'dela-gothic-sub.woff2')).toString('base64')}) format('woff2');font-display:block}
body{margin:0;background:#FBF6EC;color:#212946}
${splashCss}</style>
</head>
<body>
<div id="root"></div>
<script>window.TENDONG_CHAR=${JSON.stringify(b64('char-180.png'))};window.TENDONG_ICON=${JSON.stringify(b64('icon-192.png'))};window.TENDONG_CHAR_L=${JSON.stringify(b64('char-480.png'))};</script>
<script>
${logoJs}
</script>
${cdn('react/18.3.1/umd/react.production.min.js')}
${cdn('react-dom/18.3.1/umd/react-dom.production.min.js')}
<script>
${out}
</script>
</body>
</html>
`;
fs.writeFileSync(path.join(TD,'index.html'),html);
console.log('built tendong/index.html',fs.statSync(path.join(TD,'index.html')).size);

// ── 6) claude.ai 아티팩트용: 문서 껍데기(<html>·<head>·<body>) 없이 내용만, history 주소 바꾸기가 막혀도 안 멈추게 ──
const art=html.replace(/^<!DOCTYPE html>\n<html lang="ko">\n<head>\n<meta charset="utf-8">\n<meta name="viewport"[^>]*>\n/,'')
  .replace('</head>\n<body>\n',`<script>(function(){['pushState','replaceState'].forEach(function(k){var o=history[k].bind(history);history[k]=function(s,t,u){try{return o(s,t,u)}catch(e){try{return o(s,t)}catch(e2){}}}})})();</script>\n`)
  .replace(/<\/body>\n<\/html>\n?$/,'');
const titleLine='<title>TENDONG Tennis Club</title>\n';
fs.writeFileSync(path.join(TD,'artifact.html'),titleLine+art.replace(titleLine,''));
console.log('built tendong/artifact.html',fs.statSync(path.join(TD,'artifact.html')).size);
