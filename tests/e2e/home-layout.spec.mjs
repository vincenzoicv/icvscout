import {test, expect} from '@playwright/test';

test.beforeEach(async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.route('https://**',route=>route.abort());
  await page.route('**/api/**',route=>route.fulfill({json:{}}));
  await page.route('**/api/public/home',route=>route.fulfill({json:{
    news:[{id:1,title:'Dal campo',category:'juventus',source:'Juventus.com'}],
    market:[{note:'Mercato Juventus',source_name:'Sky Sport'}],
    live_desk:[{title:'La conferenza',source:'Juventus.com',label:'Campo',occurred_at:new Date().toISOString()}],
    social:[{post_url:'https://www.instagram.com/reel/TEST/',cover:'/api/public/instagram-thumbnail?id=13',caption:'Un anno allo Stadium'}]
  }}));
  await page.route('**/api/public/instagram-thumbnail?id=13',route=>route.fulfill({path:'assets/icv-logo-160.jpg'}));
  await page.goto('/',{waitUntil:'domcontentloaded'});
  await page.evaluate(()=>document.fonts.ready);
  const reject=page.getByRole('button',{name:'Rifiuta tutti',exact:true});
  if(await reject.isVisible())await reject.click();
  await expect(page.locator('#homeInstagram')).toBeVisible();
});

test('editorial grid, mobile controls and footer remain usable across breakpoints',async({page})=>{
  for(const width of [1920,1440,1024,768,430,390,360]){
    await page.setViewportSize({width,height:900});
    const result=await page.evaluate(()=>{
      window.scrollTo(0,document.documentElement.scrollHeight);
      const links=[...document.querySelectorAll('.site-footer a')];
      const floating=[...document.querySelectorAll('.mob-nav,.icv-privacy-reopen')].filter(el=>el.offsetWidth);
      const overlaps=(a,b)=>a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom;
      const nav=[...document.querySelectorAll('header .hlogo,header nav,header .hsocial,.icv-privacy-reopen')].filter(el=>el.offsetWidth);
      const cover=document.querySelector('.home-ig-cover').getBoundingClientRect();
      const hub=document.querySelector('#homeMatchHub').getBoundingClientRect();
      return {
        overflow:document.documentElement.scrollWidth>innerWidth,
        navClipped:[...document.querySelectorAll('.mob-btn,.vince-top')].some(el=>el.scrollWidth>el.clientWidth+1),
        headerOverlap:nav.some((el,i)=>nav.slice(i+1).some(other=>overlaps(el.getBoundingClientRect(),other.getBoundingClientRect()))),
        footerOverlap:links.some(link=>floating.some(el=>overlaps(link.getBoundingClientRect(),el.getBoundingClientRect()))),
        gridAligned:['#homeInstagram','#homeLiveDeskPanel','#storieBianconere'].every(selector=>{
          const box=document.querySelector(selector).getBoundingClientRect();
          return Math.abs(hub.left-box.left)<1&&Math.abs(hub.width-box.width)<1;
        }),
        coverRatio:cover.width/cover.height,
        controls:[...document.querySelectorAll('.match-hub-form-dot,.mob-btn,header button')].filter(el=>el.offsetWidth).every(el=>el.offsetWidth>=44&&el.offsetHeight>=44)
      };
    });
    expect(result,'viewport '+width).toMatchObject({overflow:false,navClipped:false,headerOverlap:false,footerOverlap:false,gridAligned:true,controls:true});
    expect(result.coverRatio).toBeCloseTo(.8,2);
  }
});

test('the homepage uses the article date and hides stale desk items',async({page})=>{
  const result=await page.evaluate(()=>{
    const headline=window.homeMarketHeadline({note:'Contatti per Bernasconi (oggi 31 dicembre 2026)',updated_at:'2027-01-01T12:31:40Z'});
    window.renderLiveDesk([{title:'Interviste',kind:'match',occurred_at:new Date(Date.now()-3*86400000).toISOString()},{title:'Verso la partita',status:'pre_match',occurred_at:new Date().toISOString()}]);
    return {headline,hidden:document.getElementById('homeLiveDeskPanel').hidden};
  });
  expect(result).toEqual({headline:{title:'Contatti per Bernasconi',date:'31 dic'},hidden:true});
  await expect(page.locator('[data-copyright-year]')).toHaveText(new Date().toLocaleDateString('it-IT',{year:'numeric',timeZone:'Europe/Rome'}));
});

test('Instagram keeps full captions but aligns the three cards',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  const caption='Un anno allo Stadium. '.repeat(12).trim();
  await page.evaluate(text=>window.renderHomeInstagram(['Juventus','Una serata allo Stadium',text].map((caption,i)=>({
    post_url:'https://www.instagram.com/p/TEST'+i+'/',cover:'/api/public/instagram-thumbnail?id=13',caption
  }))),caption);
  const titles=page.locator('.home-ig-post strong');
  await expect(titles).toHaveCount(3);
  await expect(titles.last()).toHaveText(caption);
  await expect(titles.last()).toHaveCSS('-webkit-line-clamp','2');
  const bases=await titles.evaluateAll(items=>items.map(el=>el.getBoundingClientRect().bottom));
  expect(new Set(bases).size).toBe(1);
});

test('Highlights keeps the artwork unobstructed and loads the player on request',async({page})=>{
  await page.route('**/api/public/highlights-thumbnail?*',route=>route.fulfill({path:'assets/icv-logo-160.jpg'}));
  await page.route('https://www.youtube-nocookie.com/embed/**',route=>route.fulfill({contentType:'text/html',body:'<title>Player</title>'}));
  await page.evaluate(()=>window.ICVHighlights.render({video_id:'lBJZ-dcb0yk',title:'Roma 0 Juventus 3'}));
  const poster=page.locator('#highlightsPoster');
  const play=page.locator('#highlightsPlay');
  const frame=page.locator('#highlightsEmbed iframe');
  await expect(poster).toHaveCSS('object-fit','contain');
  await expect(poster).toHaveCSS('transform','none');
  for(const width of [1920,1440,1024,768,430,390,360]){
    await page.setViewportSize({width,height:900});
    await page.locator('#featuredHighlights').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
    const box=await poster.boundingBox();
    const button=await play.boundingBox();
    expect(box.width/box.height).toBeCloseTo(16/9,2);
    expect(button.y+button.height).toBeLessThanOrEqual(box.y);
    expect(box.y+box.height).toBeLessThanOrEqual(900);
  }
  await expect(frame).toHaveCount(0);
  await play.click();
  await expect(frame).toBeVisible();
  await page.locator('#highlightsStop').click();
  await expect(frame).toHaveCount(0);
  await expect(play).toBeFocused();
});

test('a missing conference poster never collapses the active Instagram player',async({page})=>{
  await page.route('**/api/public/conference-thumbnail?*',route=>route.fulfill({path:'assets/icv-logo-160.jpg'}));
  await page.route('https://www.instagram.com/reel/**',route=>route.fulfill({contentType:'text/html',body:'<title>Player</title>'}));
  await page.evaluate(()=>{
    const first={id:1,title:'Conferenza 1',published_at:'2026-12-20',post_url:'https://www.instagram.com/reel/FIRST/',thumbnail_url:'/api/public/conference-thumbnail?id=1&v=1'};
    window.ICVConference.render(first,[{...first,id:2,title:'Conferenza 2',post_url:'https://www.instagram.com/reel/SECOND/',thumbnail_url:''}]);
  });
  const poster=page.locator('#conferencePoster');
  const frame=page.locator('#conferenceEmbed iframe');
  await expect(page.locator('#featuredConference button[aria-describedby="conferencePrivacy"]')).toHaveCount(1);
  await expect(poster).toBeVisible();
  for(const id of [1,2]){
    await page.locator('.conference-choice[data-id="'+id+'"]').click();
    if(id===2)await expect(poster).toBeHidden();
    await page.locator('#conferenceLoad').click();
    await expect(frame).toBeVisible();
    for(const width of [1440,390,360]){
      await page.setViewportSize({width,height:900});
      const box=await frame.boundingBox();
      expect(box.height).toBeGreaterThan(420);
      expect(box.width/box.height).toBeCloseTo(9/16,2);
      expect(box.right ?? box.x+box.width).toBeLessThanOrEqual(width);
    }
    await page.locator('#conferenceStop').click();
    await expect(frame).toHaveCount(0);
    await expect(page.locator('#conferenceLoad')).toBeFocused();
  }
});

test('theme switch supports short drags, full slides, keyboard and persistence',async({page})=>{
  const toggle=page.getByRole('button',{name:'Tema chiaro'});
  const thumb=toggle.locator('.theme-toggle-knob');
  await expect(thumb).toHaveCSS('transition-duration','0s');
  const slide=async distance=>{
    const box=await thumb.boundingBox();
    const x=box.x+box.width/2,y=box.y+box.height/2;
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(x+distance,y,{steps:5});
    await page.mouse.up();
  };
  await slide(10);
  await expect(toggle).toHaveAttribute('aria-pressed','false');
  await slide(48);
  await expect(toggle).toHaveAttribute('aria-pressed','true');
  await page.reload({waitUntil:'domcontentloaded'});
  await expect(toggle).toHaveAttribute('aria-pressed','true');
  await slide(-48);
  await expect(toggle).toHaveAttribute('aria-pressed','false');
  await toggle.press('Space');
  await expect(toggle).toHaveAttribute('aria-pressed','true');
  await expect(toggle).toHaveCSS('outline-style','solid');
  await page.setViewportSize({width:390,height:844});
  await slide(-23);
  await expect(toggle).toHaveAttribute('aria-pressed','false');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed','true');
});

test('keyboard focus and the standings menu remain visible in both themes',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  for(const light of [false,true]){
    if(light)await page.locator('#themeBtn').click();
    const menu=page.locator('header .classifica-menu summary');
    await menu.focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    const link=page.locator('header .classifica-menu a').first();
    await expect(link).toBeFocused();
    await expect(link).toHaveCSS('outline-style','solid');
    await page.keyboard.press('Escape');
    await expect(menu).toBeFocused();
    await expect(page.locator('header .classifica-menu')).not.toHaveAttribute('open');
  }
});
