import {state, save, connectStore} from './core/store.js';
import {getSupabase} from './core/supabase.js';
import {render,t} from './core/views.js';
import {modal,toast} from './core/ui.js';
import {start,stop,reset} from './core/timer.js';
import {startOnboarding} from './onboarding.js';
const app=document.querySelector('#app');let view='overview';
const defaults={dark:{background:'#0b0d16',surface:'#111522',accent:'#8067f6',text:'#eef0f7'},light:{background:'#f3f5fa',surface:'#ffffff',accent:'#6b55e7',text:'#202437'}};
const themeDialog=document.querySelector('#theme-dialog'),languageDialog=document.querySelector('#language-dialog');
function mix(a,b){const x=h=>h.replace('#','').match(/.{2}/g).map(v=>parseInt(v,16));const A=x(a),B=x(b);return '#'+A.map((v,i)=>Math.round(v*.82+B[i]*.18).toString(16).padStart(2,'0')).join('');}
function applyPrefs(){const root=document.documentElement;root.lang=state.preferences.language;root.dataset.theme=state.preferences.theme;const custom=state.preferences.adaptability;if(custom.enabled){root.style.setProperty('--bg',custom.colors.background);root.style.setProperty('--surface',custom.colors.surface);root.style.setProperty('--purple',custom.colors.accent);root.style.setProperty('--text',custom.colors.text);root.style.setProperty('--surface2',mix(custom.colors.surface,custom.colors.background));root.style.setProperty('--line',mix(custom.colors.surface,custom.colors.text));}else{['--bg','--surface','--purple','--text','--surface2','--line'].forEach(k=>root.style.removeProperty(k));}document.querySelector('#current-language').textContent=state.preferences.language.toUpperCase();document.querySelector('#profile-avatar').textContent=(state.preferences.profile.name||'S').trim().charAt(0).toUpperCase();document.querySelector('#profile-name').innerHTML='';document.querySelector('#profile-name').append(document.createTextNode(state.preferences.profile.name));const small=document.createElement('small');small.id='profile-role';small.textContent=t('student',state);document.querySelector('#profile-name').append(small);document.querySelector('#streak-value').textContent='✧ '+state.streak+' days';document.querySelectorAll('[data-i18n]').forEach(el=>{const key=el.dataset.i18n;const prefix=el.textContent.match(/^[▦◈✓▤▧◷⚙]\s*/)?.[0]||'';el.textContent=prefix+t(key,state);});}
function draw(){applyPrefs();document.querySelector('#page-name').textContent=t(view,state);document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===view));app.innerHTML=render(view,state);wire();}
function go(v){view=v;draw();document.querySelector('#sidebar').classList.remove('open');}
const fmt=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
function updatePickerLabels(){document.querySelectorAll('[data-picker-text]').forEach(el=>{const k=el.dataset.pickerText;el.textContent=t(k,state);});document.querySelectorAll('[data-top-label="theme"]').forEach(el=>el.textContent=t('theme',state));}
function openTheme(){const p=state.preferences,colors=p.adaptability.colors;for(const k of ['background','surface','accent','text'])document.querySelector('#picker-'+k).value=colors[k]||defaults[p.theme]?.[k]||defaults.dark[k];document.querySelector('#theme-custom-enabled').checked=!!p.adaptability.enabled;document.querySelectorAll('[data-preset]').forEach(b=>b.classList.toggle('selected',b.dataset.preset===(p.adaptability.enabled?'custom':p.theme)));updatePickerLabels();updatePreview();themeDialog.showModal();}
function updatePreview(){const c={};for(const k of ['background','surface','accent','text'])c[k]=document.querySelector('#picker-'+k).value;const p=document.querySelector('#theme-preview');p.style.background=c.surface;p.style.color=c.text;p.querySelector('button').style.background=c.accent;p.querySelector('button').style.color='#fff';}
function wire(){app.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>go(b.dataset.view));app.querySelectorAll('[data-language]').forEach(b=>b.onclick=()=>{state.preferences.language=b.dataset.language;save();draw();});app.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>{const a=b.dataset.action;if(a==='task')modal(t('addTask',state),[['title',t('taskName',state)],['subject',t('subject',state)],['due',t('due',state)]],d=>{state.tasks.push({...d,id:crypto.randomUUID(),done:false});save();draw();toast('✓');});if(a==='subject')modal(t('addSubject',state),[['name',t('subject',state)],['description',t('topics',state)]],d=>{state.subjects.push({...d,id:crypto.randomUUID(),progress:0,color:'#8067f6'});save();draw();});if(a==='note')modal(t('newNote',state),[['title',t('title',state)],['body',t('yourNote',state),'textarea']],d=>{state.notes.push({...d,id:crypto.randomUUID()});save();draw();});if(a==='save-profile'){const name=document.querySelector('#profile-name-input').value.trim(),email=document.querySelector('#profile-email-input').value.trim();if(!name||!email||!document.querySelector('#profile-email-input').checkValidity()){toast('Please enter a valid name and email.');return;}state.preferences.profile={name,email};save();draw();toast(t('saved',state));}if(a==='apply-colors'){for(const k of ['background','surface','accent','text'])state.preferences.adaptability.colors[k]=document.querySelector('#color-'+k)?.value||state.preferences.adaptability.colors[k];state.preferences.adaptability.enabled=document.querySelector('#custom-theme-enabled')?.checked??true;save();draw();toast(t('saved',state));}if(a==='reset-colors'){state.preferences.adaptability={enabled:false,colors:{...defaults.dark}};save();draw();toast(t('saved',state));}if(a==='start')start(v=>{const e=document.querySelector('#timer-value');if(e)e.textContent=fmt(v);});if(a==='stop')stop();if(a==='reset')reset(v=>{const e=document.querySelector('#timer-value');if(e)e.textContent=fmt(v);});});app.querySelectorAll('[data-complete]').forEach(c=>c.onchange=()=>{const task=state.tasks.find(x=>x.id===c.dataset.complete);if(task)task.done=c.checked;save();draw();});app.querySelectorAll('[data-flip]').forEach(c=>c.onclick=()=>{const f=state.cards.find(x=>x.id===c.dataset.flip);f.flipped=!f.flipped;c.querySelector('strong').textContent=f.flipped?f.answer:f.question;save();});app.querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>{state.notes=state.notes.filter(n=>n.id!==b.dataset.delete);save();draw();});const theme=document.querySelector('#theme-select');if(theme)theme.onchange=()=>{state.preferences.theme=theme.value;state.preferences.adaptability.enabled=false;state.preferences.adaptability.colors={...defaults[theme.value]};save();applyPrefs();};}
document.querySelector('#open-theme').onclick=openTheme;document.querySelector('#open-language').onclick=()=>{updatePickerLabels();document.querySelectorAll('[data-set-language]').forEach(b=>b.classList.toggle('active',b.dataset.setLanguage===state.preferences.language));languageDialog.showModal();};
document.querySelectorAll('[data-close-dialog]').forEach(b=>b.onclick=()=>document.querySelector('#'+b.dataset.closeDialog).close());
document.querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>{const preset=b.dataset.preset;if(preset==='custom'){document.querySelector('#theme-custom-enabled').checked=true;}else{document.querySelector('#theme-custom-enabled').checked=false;for(const k of ['background','surface','accent','text'])document.querySelector('#picker-'+k).value=defaults[preset][k];}document.querySelectorAll('[data-preset]').forEach(x=>x.classList.toggle('selected',x===b));updatePreview();});
document.querySelectorAll('.picker-colors input').forEach(el=>el.oninput=updatePreview);
document.querySelector('#apply-theme').onclick=()=>{const custom=document.querySelector('#theme-custom-enabled').checked;state.preferences.adaptability.enabled=custom;if(custom){for(const k of ['background','surface','accent','text'])state.preferences.adaptability.colors[k]=document.querySelector('#picker-'+k).value;state.preferences.theme='dark';}else{const chosen=[...document.querySelectorAll('[data-preset]')].find(x=>x.classList.contains('selected'))?.dataset.preset;state.preferences.theme=chosen==='light'?'light':'dark';state.preferences.adaptability.colors={...defaults[state.preferences.theme]};}save();draw();themeDialog.close();toast(t('saved',state));};
document.querySelector('#reset-theme-colors').onclick=()=>{for(const k of ['background','surface','accent','text'])document.querySelector('#picker-'+k).value=defaults.dark[k];document.querySelector('#theme-custom-enabled').checked=false;document.querySelectorAll('[data-preset]').forEach(b=>b.classList.toggle('selected',b.dataset.preset==='dark'));updatePreview();};
document.querySelectorAll('[data-set-language]').forEach(b=>b.onclick=()=>{state.preferences.language=b.dataset.setLanguage;save();draw();languageDialog.close();});
document.querySelector('#menu').onclick=()=>document.querySelector('#sidebar').classList.toggle('open');
document.querySelector('#date').textContent=new Intl.DateTimeFormat(undefined,{weekday:'short',month:'short',day:'numeric'}).format(new Date());
async function boot(){
  try{
    const client=await getSupabase();
    if(client){
      let {data,error}=await client.auth.getSession();
      if(error) throw error;
      // Create an anonymous Supabase session automatically: no email, password,
      // registration form, or login screen is shown to the user.
      if(!data.session){
        const result=await client.auth.signInAnonymously();
        if(result.error) throw result.error;
        data=result.data;
      }
      await connectStore(client);
    }else{
      console.info('Supabase is not configured; StudyFlow is running with browser-local storage.');
    }
    go('overview');
    startOnboarding();
  }catch(error){
    console.error('StudyFlow initialization failed; starting in local-only mode:',error);
    go('overview');
    startOnboarding();
    toast('Cloud sync is unavailable. Your changes will stay in this browser.');
  }
}
boot();

// A failed initial cloud read leaves the app usable with its per-user local cache.
// Retry the cloud connection when the browser reports that connectivity has returned.
window.addEventListener('online', async () => {
  try {
    const client = await getSupabase();
    if (!client) return;
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    if (!data.session) {
      const result = await client.auth.signInAnonymously();
      if (result.error) throw result.error;
    }
    await connectStore(client);
    draw();
  } catch (error) {
    console.warn('StudyFlow cloud reconnection failed; local changes remain cached:', error);
  }
});
