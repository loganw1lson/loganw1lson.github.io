(function(){
  // silent clips: play only while on screen, and each has its own button
  document.querySelectorAll('.clip').forEach(function(c){
    var v=c.querySelector('video'),b=c.querySelector('button'),held=false;
    function show(){var p=v.paused;b.textContent=p?'Play':'Pause';b.setAttribute('aria-label',(p?'Play: ':'Pause: ')+v.getAttribute('aria-label'))}
    function go(){var p=v.play();if(p)p.catch(function(){})}
    v.muted=true;v.addEventListener('play',show);v.addEventListener('pause',show);show();
    b.addEventListener('click',function(){if(v.paused){held=false;go()}else{held=true;v.pause()}});
    new IntersectionObserver(function(e){if(e[0].isIntersecting){if(!held)go()}else v.pause()},{threshold:.35}).observe(v);
  });
  // things rise in once, as they reach the screen
  var seen=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('on');seen.unobserve(e.target)}})},{threshold:.12,rootMargin:'0px 0px -6% 0px'});
  var kit=new IntersectionObserver(function(es){es.forEach(function(e){if(e.intersectionRatio>=.45)e.target.parentNode.classList.add('go');else if(!e.isIntersecting)e.target.parentNode.classList.remove('go')})},{threshold:[0,.45]});
  document.querySelectorAll('.asm .sk').forEach(function(e){kit.observe(e)});
  document.querySelectorAll('.rv').forEach(function(e){var k=[].indexOf.call(e.parentNode.children,e);if(e.matches('.box,.client'))e.style.setProperty('--w',(k%5)*.09+'s');seen.observe(e)});
  // numbers count up from 0
  var cnt=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;cnt.unobserve(e.target);
    var t=e.target,n=+t.dataset.n,d=+t.dataset.d,f=t.dataset.s,t0=0;
    function tick(now){t0=t0||now;var k=Math.min((now-t0)/1900,1),v=n*(1-Math.pow(1-k,4));t.textContent=(d?v.toFixed(d):Math.round(v).toLocaleString('en-US'))+f;if(k<1)requestAnimationFrame(tick)}
    requestAnimationFrame(tick)})},{threshold:.5});
  document.querySelectorAll('[data-n]').forEach(function(e){e.style.display='inline-block';e.textContent=(+e.dataset.d?'0.0':'0')+e.dataset.s;cnt.observe(e)});
  // the process line fills as you scroll
  var st=document.querySelector('.steps');
  if(st){var steps=st.querySelectorAll('.step'),q=0;
    var fill=function(){q=0;var r=st.getBoundingClientRect(),mid=innerHeight*.62;st.style.setProperty('--p',Math.max(0,Math.min(1,(mid-r.top)/r.height)));
      steps.forEach(function(x){var b=x.getBoundingClientRect();x.classList.toggle('lit',b.top+b.height/2<mid)})};
    addEventListener('scroll',function(){if(!q)q=requestAnimationFrame(fill)},{passive:true});addEventListener('resize',fill);fill()}
  // Work menu: closes on a click outside, on Escape, or when focus leaves it
  var dr=document.querySelector('.drop');
  if(dr){document.addEventListener('click',function(e){if(!dr.contains(e.target))dr.open=false});
    dr.addEventListener('focusout',function(e){if(e.relatedTarget&&!dr.contains(e.relatedTarget))dr.open=false});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&dr.open){dr.open=false;dr.querySelector('summary').focus()}})}
  // click a piece to see it larger
  var z=document.querySelectorAll('.zoom');
  if(z.length&&window.HTMLDialogElement){
    var d=document.createElement('dialog');d.setAttribute('aria-label','Larger image');d.innerHTML='<form method="dialog"><button class="small">Close</button></form><img alt="">';document.body.appendChild(d);
    var im=d.querySelector('img');
    z.forEach(function(b){b.addEventListener('click',function(){var i=b.querySelector('img');im.src=i.src;im.alt=i.alt;d.classList.toggle('long',i.naturalHeight/i.naturalWidth>2);d.showModal();d.scrollTop=0})});
    d.addEventListener('click',function(e){if(e.target===d)d.close()});
  }
  var hero=document.getElementById('hero'),c=document.getElementById('g');if(!hero)return;
  var gl=c.getContext('webgl',{antialias:false,alpha:false});if(!gl)return;
  var vs='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  var fs=[
  'precision highp float;uniform vec2 r,m;uniform float t;',
  'float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
  'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
  'void main(){vec2 u=gl_FragCoord.xy/r;float a=r.x/r.y;vec2 q=vec2(u.x*a,u.y);vec2 d=(m-.5);',
  // a slanted band of light, bent by slow noise and pulled by the cursor
  'float w=n(q*1.15+d*vec2(2.6,2.2)+3.1+vec2(t*.16,-t*.11));float w2=n(q*2.1-d*vec2(2.,2.6)+9.7+vec2(-t*.13,t*.17));',
  'float s=u.x*.95+(u.y-.5)*.42+(w-.5)*.62+(w2-.5)*.22-d.x*.34+sin(t*.35)*.05;',
  'float b=smoothstep(.52,1.12,s);float edge=smoothstep(1.02,1.42,s+(w2-.5)*.25);',
  'float near=exp(-3.2*length(vec2((u.x-m.x)*a,u.y-m.y)));b+=near*.34*smoothstep(.3,.75,u.x);',
  'b*=mix(.5,1.,smoothstep(.7,1.4,a));',
  'vec3 ink=vec3(.043,.051,.071),blue=vec3(.141,.337,.902),hi=vec3(.42,.60,1.);',
  'vec3 col=mix(ink,blue,clamp(b,0.,1.));col=mix(col,hi,edge*.4);float s2=u.x*1.05-(u.y-.5)*.6+(w2-.5)*.45-d.x*.25+d.y*.25-(1.-smoothstep(.6,1.4,a))*.3;float y1=smoothstep(1.,1.2,s2),y2=smoothstep(1.06,1.34,s2);col=mix(col,vec3(.98,.86,.68),y1);col=mix(col,vec3(1.,.78,.17),y2);',
  'col+=(h(gl_FragCoord.xy)-.5)*.045;gl_FragColor=vec4(col,1.);}'].join('\n');
  function sh(k,s){var o=gl.createShader(k);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));return o}
  var P=gl.createProgram();gl.attachShader(P,sh(gl.VERTEX_SHADER,vs));gl.attachShader(P,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(P);
  if(!gl.getProgramParameter(P,gl.LINK_STATUS))return;
  gl.useProgram(P);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  var l=gl.getAttribLocation(P,'p');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);
  var R=gl.getUniformLocation(P,'r'),M=gl.getUniformLocation(P,'m'),T=gl.getUniformLocation(P,'t');
  var x=.62,y=.55,tx=x,ty=y,raf=0,shown=true;
  function draw(){gl.uniform2f(R,c.width,c.height);gl.uniform2f(M,x,y);gl.uniform1f(T,performance.now()/1000%3600);gl.drawArrays(gl.TRIANGLES,0,3)}
  function size(){var d=Math.min(devicePixelRatio||1,1.5);c.width=hero.clientWidth*d;c.height=hero.clientHeight*d;gl.viewport(0,0,c.width,c.height);draw()}
  // always moving while it is on screen, and it leans toward the cursor
  function step(){raf=0;if(!shown||document.hidden)return;x+=(tx-x)*.05;y+=(ty-y)*.05;draw();raf=requestAnimationFrame(step)}
  function wake(){if(!raf)raf=requestAnimationFrame(step)}
  hero.addEventListener('pointermove',function(e){var b=hero.getBoundingClientRect();tx=(e.clientX-b.left)/b.width;ty=1-(e.clientY-b.top)/b.height});
  new IntersectionObserver(function(e){shown=e[0].isIntersecting;wake()}).observe(hero);document.addEventListener('visibilitychange',wake);
  addEventListener('resize',size);c.addEventListener('webglcontextlost',function(){c.classList.remove('on');shown=false});size();wake();c.classList.add('on');
})();
