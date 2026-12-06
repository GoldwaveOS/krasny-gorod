// Оболочка exe для «КРАСНЫЙ ГОРОД»: показывает игру и по кнопке в меню ставит новую версию с GitHub.
const {app,BrowserWindow,ipcMain}=require('electron');
const fs=require('fs'),path=require('path');

// откуда брать обновления: открытый репозиторий GitHub (файл игры + номер версии); KG_RAW — только для проверки
const RAW=process.env.KG_RAW||'https://raw.githubusercontent.com/GoldwaveOS/krasny-gorod/main/';
if(process.env.KG_DATA)app.setPath('userData',process.env.KG_DATA); // проверка не трогает настоящую установку
const dir=app.getPath('userData'),gameF=path.join(dir,'krasny-gorod.html'),verF=path.join(dir,'version.txt');
const bundledV=+fs.readFileSync(path.join(__dirname,'version.txt'),'utf8');
const localV=()=>{try{return +fs.readFileSync(verF,'utf8')||0}catch{return 0}};

// первая установка или в exe лежит версия новее скачанной — кладём встроенную
function ensureGame(){if(localV()>=bundledV&&fs.existsSync(gameF))return;fs.mkdirSync(dir,{recursive:true});fs.copyFileSync(path.join(__dirname,'game.html'),gameF);fs.writeFileSync(verF,String(bundledV))}

// GitHub API отдаёт свежий файл сразу (raw.githubusercontent кэширует до 5 минут); кончился лимит API — берём через raw
const API='https://api.github.com/repos/GoldwaveOS/krasny-gorod/contents/';
async function getFile(name){if(!process.env.KG_RAW)try{const r=await fetch(API+name+'?ref=main&t='+Date.now(),{headers:{Accept:'application/vnd.github.raw'},cache:'no-store'});if(r.ok)return r}catch(e){}
 const r=await fetch(RAW+name+'?t='+Date.now(),{cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);return r}
async function remoteV(){const r=await getFile('version.json');const v=+(await r.json()).v;if(!v)throw new Error('bad version.json');return v}

let win;
ipcMain.handle('kg-check',async()=>({local:localV(),remote:await remoteV()}));
ipcMain.handle('kg-update',async()=>{
 const v=await remoteV();if(v<=localV())return localV();
 const html=await (await getFile('krasny-gorod.html')).text();
 // недокачанный или чужой файл не ставим — игра осталась бы сломанной
 if(html.length<100000||!html.includes('КРАСНЫЙ ГОРОД')||!html.includes('</script>'))throw new Error('файл обновления повреждён');
 fs.writeFileSync(gameF+'.tmp',html);fs.renameSync(gameF+'.tmp',gameF);fs.writeFileSync(verF,String(v));
 win.reload();return v});

app.whenReady().then(()=>{
 ensureGame();
 win=new BrowserWindow({width:1280,height:800,backgroundColor:'#08040c',autoHideMenuBar:true,webPreferences:{preload:path.join(__dirname,'preload.js')}});
 win.loadFile(gameF);
 // самопроверка: --selftest загружает игру, сверяет версию, при новой — жмёт кнопку обновления, после перезагрузки пишет итог в selftest.json
 if(process.argv.includes('--selftest')){const log=[],runs=[];win.webContents.on('console-message',e=>{if(e.level==='error')log.push('console error: '+e.message)});
  win.webContents.on('did-finish-load',()=>setTimeout(async()=>{let res;try{res=await win.webContents.executeJavaScript('(async()=>({title:document.title,state,kg:!!window.kg,btn:[...document.querySelectorAll("button")].map(b=>b.textContent).join("|"),check:await kg.check().catch(e=>String(e))}))()')}catch(e){res=String(e)}
   const done=()=>{fs.writeFileSync(path.join(dir,'selftest.json'),JSON.stringify({runs,log,local:localV(),gameF},null,1));app.quit()};
   runs.push(res);if(runs.length===1&&res.check&&res.check.remote>res.check.local){win.webContents.executeJavaScript('document.querySelector("button[style*=fixed]").click()');
    setTimeout(async()=>{if(runs.length>1)return;runs.push(await win.webContents.executeJavaScript('[...document.querySelectorAll("button")].map(b=>b.textContent).join("|")'));done()},6000);return}
   done()},3000))}
});
app.on('window-all-closed',()=>app.quit());
