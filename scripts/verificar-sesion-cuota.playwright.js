async (page) => {
  const browser=page.context().browser();
  const context=await browser.newContext();
  let refreshes=0;
  const id='22222222-2222-2222-2222-222222222222';
  const url=new URL('catalogo.html', page.url()).href;
  const auth=n=>({access_token:'test-access-'+n,refresh_token:'test-refresh-'+n,expires_at:Math.floor(Date.now()/1000)+3600,token_type:'bearer'});
  await context.addInitScript(()=>window.__SMARTFIT_AUTOMATED_TEST__=true);
  await context.route('**/*.sentry.io/**',route=>route.abort());
  await context.route('https://acmcksmiqrfrxopceies.supabase.co/**',route=>{
    const u=route.request().url();let body=[];
    if(u.includes('/functions/v1/login-by-username'))body={user:{authId:id,active:true,role:'Supervisor'},auth:{...auth(1),user:{metadata:'x'.repeat(50000)}}};
    else if(u.includes('/auth/v1/user'))body={id};
    else if(u.includes('/rest/v1/profiles?'))body=[{id,full_name:'Prueba de cuota',username:'prueba',role:'Supervisor',active:true}];
    else if(u.includes('/auth/v1/token')){refreshes++;body=auth(2);}
    return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(body)});
  });
  try {
    const test=await context.newPage();await test.goto(url);
    const filled=await test.evaluate(()=>{
      localStorage.setItem('quota-test-existing-data',JSON.stringify({name:'Nombre conservado',photo:'foto conservada'}));
      const fill=storage=>{let n=0,quota;try{for(;n<160;n++)storage.setItem('quota-test-fill-'+n,'x'.repeat(128*1024));}catch(error){quota=error.name;}
        if(!quota)throw Error('No se alcanzó la cuota');
        let low=0,high=131072;while(low<high){const mid=Math.ceil((low+high)/2);try{storage.setItem('quota-test-last','x'.repeat(mid));low=mid;}catch{high=mid-1;}}
        storage.setItem('quota-test-last','x'.repeat(low));return {keys:n,quota};};
      const filled={local:fill(localStorage),session:fill(sessionStorage)};
      try{localStorage.setItem(window.SmartFitSupabaseAuth.SESSION_KEY,JSON.stringify({access_token:'probe',refresh_token:'probe'}));throw Error('La clave de sesión todavía cabe');}catch(error){if(error.name!=='QuotaExceededError')throw error;}
      return filled;
    });
    await test.locator('#catalogUsername').fill('prueba');await test.locator('#catalogPassword').fill('clave-de-prueba');
    await test.locator('#catalogLoginSubmit').click();
    await test.waitForFunction(()=>!document.getElementById('catalogApp').hidden);
    const login=await test.evaluate(async()=>{const auth=await window.SmartFitSupabaseAuth.readSession();return {persisted:!!auth?.access_token,compact:!auth?.user,legacyRemoved:localStorage.getItem(window.SmartFitSupabaseAuth.SESSION_KEY)===null,preserved:JSON.parse(localStorage.getItem('quota-test-existing-data')).name==='Nombre conservado'};});
    if(!Object.values(login).every(Boolean))throw Error('Falló login: '+JSON.stringify(login));
    await test.evaluate(async()=>{const auth=await window.SmartFitSupabaseAuth.readSession();auth.expires_at=1;await window.SmartFitSupabaseAuth.saveSession(auth);});
    await test.reload();await test.waitForFunction(()=>!document.getElementById('catalogApp').hidden);
    const renewed=await test.evaluate(async()=> (await window.SmartFitSupabaseAuth.readSession())?.refresh_token==='test-refresh-2');
    if(!renewed||refreshes!==1)throw Error('No se renovó correctamente');
    const second=await context.newPage();await second.goto(url);await second.waitForFunction(()=>!document.getElementById('catalogApp').hidden);
    await test.locator('#catalogLogout').click();
    await second.waitForFunction(()=>document.getElementById('catalogApp').hidden);
    await test.reload();await test.waitForFunction(()=>!document.getElementById('catalogAccess').hidden);
    const logout=await test.evaluate(async()=>({session:await window.SmartFitSupabaseAuth.readSession(),preserved:JSON.parse(localStorage.getItem('quota-test-existing-data')).photo==='foto conservada'}));
    if(logout.session!==null||!logout.preserved)throw Error('Falló cierre de sesión');
    return {filled,login,renewed,restoredAfterReload:true,logoutAcrossTabs:true,preservedAfterLogout:logout.preserved};
  } finally {await context.close();}
}
