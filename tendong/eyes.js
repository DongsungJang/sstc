// 텐동이 눈 (SSTC '쏘리 낫쏘리' 마스코트 눈매). 그릇 그림(char) 픽셀 좌표 기준.
// mode 0: 치기 전 '쏘리' (울먹이는 동그란 눈 + 걱정 눈썹 + 땀방울), 1: 치고 나서 '낫쏘리' (반쯤 감은 능글맞은 눈 + 한쪽 눈썹 올림)
function tendongEyes(ctx,mode){
  const INKC='#3F1C11', S=4.2, TILT=4.5*Math.PI/180;
  const EYES=[[500,459,43],[718,476,77]];   // [픽셀 x, 픽셀 y, 마스코트 그림 속 눈 x]
  const P=s=>new Path2D(s);
  EYES.forEach(([cx,cy,mx],i)=>{
    ctx.save(); ctx.translate(cx,cy); ctx.rotate(TILT); ctx.scale(S,S); ctx.translate(-mx,-60);
    ctx.lineCap='round'; ctx.lineJoin='round'; ctx.strokeStyle=INKC; ctx.fillStyle=INKC;
    if(mode===0){
      ctx.lineWidth=3;
      ctx.stroke(P(i===0?'M34 51.5 Q 42 51 49.5 46.5':'M70.5 46.5 Q 78 51 86 51.5'));
      ctx.beginPath(); ctx.ellipse(mx,60,6.5,7.5,0,0,Math.PI*2); ctx.fill();
      ctx.fillStyle='#FFFFFF';
      ctx.beginPath(); ctx.arc(mx+2.5,57,2.6,0,Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(mx-2,63.5,1.3,0,Math.PI*2); ctx.fill();
      if(i===1){ ctx.fillStyle='#9CD3FF'; ctx.fill(P('M92 44 Q 96 51 92 54 Q 88 51 92 44 Z')); }
    }else{
      ctx.lineWidth=3;
      ctx.stroke(P(i===0?'M35 48 Q 43 45.5 51 48':'M68 47.5 Q 76 41.5 86 45.5'));
      ctx.fillStyle='#FFFFFF';
      ctx.fill(P(i===0?'M33.5 51.8 L53 58 Q 51 64.5 44 65 Q 37 64 33.5 51.8 Z':'M86 54.5 L67 58 Q 69 64.5 76 65 Q 83 64.5 86 54.5 Z'));
      ctx.fillStyle=INKC;
      const px=i===0?46:78; ctx.beginPath(); ctx.arc(px,60.2,4.8,0,Math.PI*2); ctx.fill();
      ctx.fillStyle='#FFFFFF'; ctx.beginPath(); ctx.arc(px+1.6,58.9,1.3,0,Math.PI*2); ctx.fill();
      ctx.lineWidth=1.6;
      ctx.stroke(P(i===0?'M35 55 Q 38 64.3 44.5 64.8 Q 50 64.5 52.5 59.5':'M84.5 57.5 Q 82 64.5 75.5 64.8 Q 70 64.5 67.5 59.5'));
      ctx.lineWidth=3.4;
      ctx.stroke(P(i===0?'M32.6 51.5 L53.5 58':'M87 54.2 L66.5 58'));
    }
    ctx.restore();
  });
}
