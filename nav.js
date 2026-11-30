(function(){
  var cur=document.currentScript, active=(cur&&cur.dataset.active)||'';
  var items=[
    ['home','/','หน้าแรก','<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>'],
    ['market','/market','ตลาด','<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>'],
    ['chart','/chart','กราฟหุ้น','<path d="M3 3v18h18"/><path d="M7 15l4-5 3 3 5-7"/>'],
    ['levels','/levels','แนวรับ','<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>']
  ];
  var css='.kbnav{position:fixed;left:50%;bottom:calc(14px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:50;display:flex;gap:4px;padding:6px;background:rgba(20,29,45,.92);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid #25344d;border-radius:999px;box-shadow:0 10px 30px rgba(0,0,0,.5)}'+
  '.kbnav a{display:flex;align-items:center;gap:8px;height:44px;padding:0 14px;border-radius:999px;color:#8b9bb4;text-decoration:none;font:500 14px "IBM Plex Sans Thai",system-ui,sans-serif}'+
  '.kbnav a[aria-current="page"]{background:#243452;color:#e6ecf5}.kbnav svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}'+
  '.kbnav a span{display:none;white-space:nowrap}.kbnav a[aria-current="page"] span{display:inline}';
  var st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);
  var nav=document.createElement('nav'); nav.className='kbnav'; nav.setAttribute('aria-label','เมนูหลัก');
  nav.innerHTML=items.map(function(i){return '<a href="'+i[1]+'" aria-label="'+i[2]+'"'+(i[0]===active?' aria-current="page"':'')+'><svg viewBox="0 0 24 24">'+i[3]+'</svg><span>'+i[2]+'</span></a>';}).join('');
  document.body.appendChild(nav);
})();
