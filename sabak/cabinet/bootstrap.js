(async()=>{
 try{const roster=JSON.parse(sessionStorage.getItem('pedimed-open-roster')||'null');if(Array.isArray(roster)&&roster.length>0&&roster.length<=8&&roster.every(n=>typeof n==='string'&&n.length<121))window.pedimedOpenRoster=roster;}catch{}
 for(const name of ['gradebook.js','detective-data.js','detective.js'])await new Promise((resolve,reject)=>{
  const s=document.createElement('script');s.src='./'+name;s.onload=resolve;s.onerror=reject;document.body.append(s);
 });
 if(new URLSearchParams(location.search).get('module')==='detective')document.querySelector('#detective-open').click();
})().catch(()=>{document.querySelector('footer')?.append('Ойын жүктелмеді. Бетті жаңартыңыз.');});
