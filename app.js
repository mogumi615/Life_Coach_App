
const curriculum = document.getElementById('curriculum');
const dailyMsg = document.getElementById('dailyMsg');
const d1 = document.getElementById('d1');
const d2 = document.getElementById('d2');
const d3 = document.getElementById('d3');
const mood = document.getElementById('mood');
const trackerMsg = document.getElementById('trackerMsg');
const tDate = document.getElementById('tDate');
const water = document.getElementById('water');
const sleep = document.getElementById('sleep');
const steps = document.getElementById('steps');
const exercise = document.getElementById('exercise');
const weight = document.getElementById('weight');
const waist = document.getElementById('waist');
const note = document.getElementById('note');
const coachReply = document.getElementById('coachReply');
const coachInput = document.getElementById('coachInput');
const coachReflection = document.getElementById('coachReflection');
const coachMsg = document.getElementById('coachMsg');
const w1 = document.getElementById('w1');
const w2 = document.getElementById('w2');
const w3 = document.getElementById('w3');
const weeklyMsg = document.getElementById('weeklyMsg');
const daysCount = document.getElementById('daysCount');
const weeklyCount = document.getElementById('weeklyCount');
const habitCount = document.getElementById('habitCount');
const progressText = document.getElementById('progressText');
const progressBar = document.getElementById('progressBar');
const records = document.getElementById('records');
const weeklyHistory = document.getElementById('weeklyHistory');
const trackerList = document.getElementById('trackerList');
const backupMsg = document.getElementById('backupMsg');
const dateLabel = document.getElementById('dateLabel');
const todayQ = document.getElementById('todayQ');
const KEY='mycoach_v2';
const SECURE_KEY='mycoach_secure_v1';
let appData={daily:{},weekly:{},tracker:{},coach:[]};
let cryptoKey=null, saveTimer=null, isUnlocked=false;
const months=[
['認識自己，啟動改變','觀察生活型態、改變動機與個人優勢',['認識現在的自己','找到改變的動機','發現自己的優勢','設定一個小目標']],
['飲食覺察','了解飲食模式與進食情境',['我的飲食日常','辨識飢餓與飽足','留意進食情境與線索','不批判地記錄飲食']],
['建立健康飲食','練習可持續的均衡飲食選擇',['認識食物多樣性','餐盤與份量概念','外食情境的選擇','規劃容易做到的一餐']],
['增加身體活動','找到適合自己的活動方式',['認識目前活動量','活動的好處與障礙','從小量開始累積','設計每週活動計畫']],
['自我監測','用紀錄了解趨勢與回饋',['選擇要追蹤的指標','練習規律紀錄','讀懂自己的趨勢','用資料調整行動']],
['目標設定與行動計畫','把意願轉成具體可執行的步驟',['SMART 目標','拆解行動步驟','安排提示與支持','檢視並調整目標']],
['情緒、壓力與進食','理解情緒和環境如何影響選擇',['辨識壓力訊號','情緒與進食的關係','建立替代照顧方式','練習自我接納']],
['問題解決','面對障礙時找到可行方案',['辨識障礙','腦力激盪解法','評估可行性','實驗並修正方案']],
['支持系統與環境','讓環境與人際支持健康選擇',['盤點支持資源','提出具體請求','調整生活環境','建立支持提醒']],
['維持動機','在忙碌與變化中持續前進',['回顧已累積的改變','辨識動機起伏','慶祝非體重成果','更新個人理由']],
['預防中斷與重新開始','把中斷視為學習而非失敗',['辨識高風險情境','預先準備應對策略','偏離計畫後重新開始','建立自己的備案']],
['長期自我管理','整合方法，成為自己的健康教練',['回顧一年的學習','整理有效策略','設計長期維持計畫','寫給未來自己的信']]
];
let coachMode='explore';

function db(){ return appData; }
function put(x){
  appData=x;
  clearTimeout(saveTimer);
  saveTimer=setTimeout(()=>saveEncrypted().catch(()=>showSaveError()),250);
}
function showSaveError(){
  const el=document.getElementById('backupMsg');
  if(el) el.textContent='加密儲存失敗。請確認使用 HTTPS 網址，並先匯出備份。';
}
function bytesToB64(bytes){return btoa(String.fromCharCode(...new Uint8Array(bytes)));}
function b64ToBytes(value){return Uint8Array.from(atob(value),c=>c.charCodeAt(0));}
async function deriveKey(password,salt){
  const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:310000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
async function saveEncrypted(){
  if(!isUnlocked || !cryptoKey) return;
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const plaintext=new TextEncoder().encode(JSON.stringify(appData));
  const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv},cryptoKey,plaintext);
  const old=JSON.parse(localStorage.getItem(SECURE_KEY)||'null');
  localStorage.setItem(SECURE_KEY,JSON.stringify({version:1,salt:old.salt,iv:bytesToB64(iv),ciphertext:bytesToB64(ciphertext)}));
}
async function setupOrUnlock(){
  const screen=document.getElementById('lockScreen');
  const title=document.getElementById('lockTitle');
  const desc=document.getElementById('lockDescription');
  const confirmWrap=document.getElementById('confirmWrap');
  const button=document.getElementById('unlockButton');
  const existing=localStorage.getItem(SECURE_KEY);
  if(existing){
    title.textContent='歡迎回來';
    desc.textContent='輸入你的私人密碼，解鎖 My Coach 紀錄。';
    confirmWrap.hidden=true;
    button.textContent='解鎖 My Coach';
    document.getElementById('lockPassword').autocomplete='current-password';
  }else{
    title.textContent='設定私人密碼';
    desc.textContent='首次使用請設定至少 8 個字元的密碼。';
    confirmWrap.hidden=false;
    button.textContent='建立私人密碼';
  }
  button.addEventListener('click',async()=>{
    const password=document.getElementById('lockPassword').value;
    const error=document.getElementById('lockError');
    error.textContent='';
    if(!existing){
      const confirm=document.getElementById('lockConfirm').value;
      if(password.length<8){error.textContent='密碼至少需要 8 個字元。';return;}
      if(password!==confirm){error.textContent='兩次輸入的密碼不一致。';return;}
      const salt=crypto.getRandomValues(new Uint8Array(16));
      cryptoKey=await deriveKey(password,salt);
      // Migrate existing v2 local data into encrypted storage, if present.
      try{
        const legacy=localStorage.getItem(KEY);
        if(legacy){
          const parsed=JSON.parse(legacy);
          appData=validateData(parsed);
        }
      }catch(e){appData={daily:{},weekly:{},tracker:{},coach:[]};}
      localStorage.setItem(SECURE_KEY,JSON.stringify({version:1,salt:bytesToB64(salt),iv:'',ciphertext:''}));
      isUnlocked=true;
      await saveEncrypted();
      localStorage.removeItem(KEY);
      unlockApp();
    }else{
      if(!password){error.textContent='請輸入密碼。';return;}
      try{
        const box=JSON.parse(existing);
        cryptoKey=await deriveKey(password,b64ToBytes(box.salt));
        const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64ToBytes(box.iv)},cryptoKey,b64ToBytes(box.ciphertext));
        appData=validateData(JSON.parse(new TextDecoder().decode(plain)));
        isUnlocked=true;
        unlockApp();
      }catch(e){cryptoKey=null;error.textContent='密碼不正確，或加密資料無法讀取。';}
    }
  });
  document.getElementById('lockPassword').addEventListener('keydown',e=>{if(e.key==='Enter')button.click();});
  document.getElementById('lockConfirm').addEventListener('keydown',e=>{if(e.key==='Enter')button.click();});
}
function unlockApp(){
  document.getElementById('lockScreen').hidden=true;
  document.getElementById('appRoot').hidden=false;
  initializeApp();
}
function lockApp(){
  if(!isUnlocked)return;
  isUnlocked=false;cryptoKey=null;
  appData={daily:{},weekly:{},tracker:{},coach:[]};
  document.getElementById('appRoot').hidden=true;
  document.getElementById('lockScreen').hidden=false;
  document.getElementById('lockTitle').textContent='已鎖定';
  document.getElementById('lockDescription').textContent='輸入私人密碼以重新開啟紀錄。';
  document.getElementById('confirmWrap').hidden=true;
  document.getElementById('unlockButton').textContent='解鎖 My Coach';
  document.getElementById('lockPassword').value='';
}
function validateData(value){
  const clean={daily:{},weekly:{},tracker:{},coach:[]};
  const safeText=v=>typeof v==='string'?v.slice(0,5000):'';
  const validDate=k=>/^\\d{4}-\\d{2}-\\d{2}$/.test(k);
  for(const [k,v] of Object.entries(value.daily||{})){
    if(validDate(k)&&v&&typeof v==='object')clean.daily[k]={a1:safeText(v.a1),a2:safeText(v.a2),a3:safeText(v.a3),mood:safeText(v.mood)};
  }
  for(const [k,v] of Object.entries(value.weekly||{})){
    if(validDate(k)&&v&&typeof v==='object')clean.weekly[k]={w1:safeText(v.w1),w2:safeText(v.w2),w3:safeText(v.w3)};
  }
  for(const [k,v] of Object.entries(value.tracker||{})){
    if(validDate(k)&&v&&typeof v==='object')clean.tracker[k]={water:safeText(v.water),sleep:safeText(v.sleep),steps:safeText(v.steps),exercise:safeText(v.exercise),weight:safeText(v.weight),waist:safeText(v.waist),note:safeText(v.note)};
  }
  if(Array.isArray(value.coach))clean.coach=value.coach.slice(0,1000).filter(v=>v&&typeof v==='object').map(v=>({date:safeText(v.date),topic:safeText(v.topic),reflection:safeText(v.reflection)}));
  return clean;
}
function today(){let d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function esc(s){return String(s||'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function show(id){document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));document.getElementById(id).classList.add('active');document.querySelectorAll('.nav button').forEach(b=>b.classList.toggle('active',b.dataset.page===id));if(id==='growth'||id==='tracker')render()}
document.addEventListener('click', function(event){
  const button = event.target.closest('[data-page]');
  if (!button) return;
  const page = button.getAttribute('data-page');
  if (document.getElementById(page)) {
    show(page);
    window.scrollTo(0, 0);
  }
});

function buildCourses(){curriculum.innerHTML=months.map((m,i)=>`<details class="month" ${i===0?'open':''}><summary><span class="tag">MONTH ${String(i+1).padStart(2,'0')}</span><h3>${m[0]}</h3><div class="muted">${m[1]}</div></summary>${m[2].map((w,j)=>`<div class="week"><b>Week ${j+1}｜${w}</b><p class="muted">${weekDesc(i,j)}</p><button class="btn light small" data-week="${i},${j}">查看本週練習</button></div>`).join('')}</details>`).join('')}
function weekDesc(i,j){let a=[['先觀察日常，不急著改變。','探索自己想改變的真正理由。','找出曾經做得到的事與個人資源。','把方向化成一個可行的小行動。']];return (a[0][j]&&i===0)?a[0][j]:'閱讀主題後，完成一項小練習，並在每週回顧中記下觀察與下一步。'}
function openWeek(i,j){alert('MONTH '+(i+1)+'｜Week '+(j+1)+'\\n'+months[i][2][j]+'\\n\\n本週建議：\\n1. 留意自己在這個主題上的日常經驗。\\n2. 記錄一個具體例子。\\n3. 選擇一個小而可行的練習。\\n\\n請到「每日」及「成長」頁面留下紀錄。')}
function saveDaily(){let x=db();x.daily[today()]={a1:d1.value,a2:d2.value,a3:d3.value,mood:mood.value};put(x);dailyMsg.textContent='已儲存今天的練習。謝謝你願意停下來照顧自己。';render()}
function saveTracker(){let x=db(),date=tDate.value||today();x.tracker[date]={water:water.value,sleep:sleep.value,steps:steps.value,exercise:exercise.value,weight:weight.value,waist:waist.value,note:note.value};put(x);trackerMsg.textContent='健康紀錄已儲存。數字是觀察工具，不是對自己的評價。';render()}
function saveWeekly(){let x=db();x.weekly[today()]={w1:w1.value,w2:w2.value,w3:w3.value};put(x);weeklyMsg.textContent='本週回顧已儲存。';render()}
function setMode(m,b){coachMode=m;document.querySelectorAll('.tabs button').forEach(x=>x.classList.remove('active'));b.classList.add('active')}
function askCoach(){let p={explore:'你覺得目前最主要的困難是什麼？什麼情境下最容易發生？',strength:'過去有沒有一次你成功面對類似情況？當時你運用了哪些能力或資源？',action:'如果把下一步縮小到 10 分鐘內能完成，你願意嘗試什麼？'};coachReply.style.display='block';coachReply.textContent=(coachInput.value.trim()?'謝謝你願意分享。':'我們可以從任何一個小地方開始。')+' '+p[coachMode]}
function saveCoach(){let x=db();x.coach.unshift({date:today(),topic:coachInput.value,reflection:coachReflection.value});put(x);coachMsg.textContent='這次反思已儲存。'}
function render(){let x=db(),ds=Object.entries(x.daily).sort((a,b)=>b[0].localeCompare(a[0])),ts=Object.entries(x.tracker).sort((a,b)=>b[0].localeCompare(a[0]));daysCount.textContent=ds.length;weeklyCount.textContent=Object.keys(x.weekly).length;habitCount.textContent=ts.length;progressText.textContent='已完成 '+ds.length+' 天每日練習';progressBar.style.width=Math.min(100,ds.length/30*100)+'%';records.innerHTML=ds.length?ds.map(([date,v])=>`<div class="record"><b>${date}</b>${v.mood?' · '+esc(v.mood):''}<br>照顧自己：${esc(v.a1)}<br>值得肯定：${esc(v.a2)}<br>想持續：${esc(v.a3)}</div>`).join(''):'完成每日練習後，紀錄會出現在這裡。';weeklyHistory.innerHTML=Object.entries(x.weekly).sort((a,b)=>b[0].localeCompare(a[0])).map(([d,v])=>`<div class="record"><b>${d}</b><br>做得好的事：${esc(v.w1)}<br>遇到的困難：${esc(v.w2)}<br>下週保持：${esc(v.w3)}</div>`).join('')||'尚無週回顧。';trackerList.innerHTML=ts.slice(0,10).map(([d,v])=>`<div class="record"><b>${d}</b><br>飲水 ${esc(v.water||'—')} ml · 睡眠 ${esc(v.sleep||'—')} 小時<br>步數 ${esc(v.steps||'—')} · 運動 ${esc(v.exercise||'—')} 分鐘<br>體重 ${esc(v.weight||'—')} kg · 腰圍 ${esc(v.waist||'—')} cm<br>${esc(v.note)}</div>`).join('')||'尚無健康紀錄。'}
function exportData(){let blob=new Blob([JSON.stringify(db(),null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='my-coach-backup-'+today()+'.json';a.click();URL.revokeObjectURL(a.href);backupMsg.textContent='備份檔已準備下載。'}
function importData(e){
  let f=e.target.files[0];if(!f)return;
  if(f.size>2*1024*1024){backupMsg.textContent='備份檔太大（上限 2MB）。';e.target.value='';return;}
  let r=new FileReader();
  r.onload=async()=>{
    try{
      let parsed=JSON.parse(r.result);
      if(!parsed||typeof parsed!=='object'||Array.isArray(parsed)||!parsed.daily||!parsed.weekly||!parsed.tracker)throw new Error('schema');
      appData=validateData(parsed);
      await saveEncrypted();
      backupMsg.textContent='匯入成功，資料已加密保存。';
      render();
    }catch(err){backupMsg.textContent='檔案格式不正確，或不是 My Coach 備份檔。';}
    e.target.value='';
  };
  r.readAsText(f);
}
function initializeApp(){
dateLabel.textContent='日期：'+today();tDate.value=today();todayQ.textContent=['今天，做了什麼照顧自己的事情？','今天的自己，有什麼值得肯定的地方？','今天保持了什麼好的行為？','今天有什麼小小的進步？'][new Date().getDate()%4];
let saved=db().daily[today()];if(saved){d1.value=saved.a1||'';d2.value=saved.a2||'';d3.value=saved.a3||'';mood.value=saved.mood||''}
const tr=db().tracker[today()];if(tr){water.value=tr.water||'';sleep.value=tr.sleep||'';steps.value=tr.steps||'';exercise.value=tr.exercise||'';weight.value=tr.weight||'';waist.value=tr.waist||'';note.value=tr.note||''}
buildCourses();render();
}
function autosaveDaily(){const x=db();x.daily[today()]={a1:d1.value,a2:d2.value,a3:d3.value,mood:mood.value};put(x);dailyMsg.textContent='已自動保存';}
function autosaveTracker(){const x=db(),date=tDate.value||today();x.tracker[date]={water:water.value,sleep:sleep.value,steps:steps.value,exercise:exercise.value,weight:weight.value,waist:waist.value,note:note.value};put(x);trackerMsg.textContent='已自動保存';}
function autosaveWeekly(){const x=db();x.weekly[today()]={w1:w1.value,w2:w2.value,w3:w3.value};put(x);weeklyMsg.textContent='已自動保存';}
[d1,d2,d3,mood].forEach(el=>el.addEventListener('input',()=>{clearTimeout(window.dailyAutoTimer);window.dailyAutoTimer=setTimeout(autosaveDaily,500);}));
[water,sleep,steps,exercise,weight,waist,note,tDate].forEach(el=>el.addEventListener('input',()=>{clearTimeout(window.trackerAutoTimer);window.trackerAutoTimer=setTimeout(autosaveTracker,500);}));
[w1,w2,w3].forEach(el=>el.addEventListener('input',()=>{clearTimeout(window.weeklyAutoTimer);window.weeklyAutoTimer=setTimeout(autosaveWeekly,500);}));


document.addEventListener('click',function(event){
  const el=event.target.closest('[data-action],[data-mode],[data-week]');
  if(!el)return;
  if(el.dataset.action==='save-daily')saveDaily();
  else if(el.dataset.action==='save-tracker')saveTracker();
  else if(el.dataset.action==='save-weekly')saveWeekly();
  else if(el.dataset.action==='ask-coach')askCoach();
  else if(el.dataset.action==='save-coach')saveCoach();
  else if(el.dataset.action==='export-data')exportData();
  else if(el.dataset.mode)setMode(el.dataset.mode,el);
  else if(el.dataset.week){const [i,j]=el.dataset.week.split(',').map(Number);openWeek(i,j);}
});
document.getElementById('importFile').addEventListener('change',importData);
document.addEventListener('click',function(event){
  if(event.target.closest('#lockButton'))lockApp();
});

if(!window.crypto || !crypto.subtle){
  document.getElementById('lockError').textContent='此瀏覽器不支援安全加密。請使用最新版 Chrome、Safari 或 Edge，並透過 HTTPS 開啟。';
}else{
  setupOrUnlock().catch((err)=>{
    document.getElementById('lockError').textContent='啟動失敗：請重新整理頁面；若仍無法使用，請回報此畫面。';
    console.error('My Coach startup error:',err);
  });
}
