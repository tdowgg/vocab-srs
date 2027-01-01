/* =========================================================================
   v24 AUTOMATED SELF-TEST SUITE (Lazy-loaded ONLY on ?selftest=1)
   Runs 16 real end-to-end assertions & restores exact user localStorage!
   ========================================================================= */
(function runVocabV24SelfTest() {
  'use strict';

  function assert(cond, msg) {
    if (!cond) throw new Error(msg);
  }

  function showBanner(pass, text) {
    let el = document.getElementById('v24SelfTestBanner');
    if (!el) {
      el = document.createElement('div');
      el.id = 'v24SelfTestBanner';
      el.className = 'v24-selftest-banner';
      document.body.prepend(el);
    }
    el.classList.toggle('is-pass', pass);
    el.classList.toggle('is-fail', !pass);
    el.textContent = text;
  }

  async function executeSuite() {
    // Snapshot real state so self-test NEVER mutates user data
    const backupStateJson = JSON.stringify(state);
    const backupLs = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k) backupLs[k] = localStorage.getItem(k);
    }

    const passed = [];
    const run = (name, fn) => {
      fn();
      passed.push(name);
    };
    const runAsync = async (name, fn) => {
      await fn();
      passed.push(name);
    };

    try {
      // 1. Architecture & Dead-Code Purge Checks
      run('1. Single unified Lightbox (no duplicate #artLightboxModal)', () => {
        assert(!document.getElementById('artLightboxModal'), 'Legacy duplicate #artLightboxModal must be removed');
        assert(Boolean(document.getElementById('csmLightbox')), 'Unified #csmLightbox must exist');
      });

      run('2. SEO, Open Graph & Security Metadata present', () => {
        assert(Boolean(document.querySelector('meta[name="description"]')), 'Missing meta description');
        assert(Boolean(document.querySelector('meta[property="og:title"]')), 'Missing og:title');
        assert(Boolean(document.querySelector('meta[property="og:image"]')), 'Missing og:image');
      });

      run('3. Pre-paint 74-Poster Daily Engine active (16 CSM + 3 Strip + 55 Drive)', () => {
        const imgs = document.querySelectorAll('#punkSideWings img');
        assert(imgs.length === 4, 'Expected 4 side wing poster images');
        assert(Array.isArray(window.CSM_WING_MASTER_POOL) && window.CSM_WING_MASTER_POOL.length === 74,
          `Expected 74 posters in CSM_WING_MASTER_POOL, got ${window.CSM_WING_MASTER_POOL && window.CSM_WING_MASTER_POOL.length}`);
        imgs.forEach(img => {
          assert(img.getAttribute('src') && img.getAttribute('src').includes('./assets/'), 'Wing img must have pre-painted ./assets/ src');
        });
      });

      // 4. FSRS 4.5 Mathematical Scheduling & Monotonicity
      run('4. FSRS 4.5 scheduling Hard < Good < Easy + retention scaling', () => {
        state.srsEngine = 'fsrs';
        state.fsrsRetention = 0.90;
        state.fsrsWeightScale = 1.0;
        const card = createCardObject('测试', 'cèshì', 'kiểm thử', '这是一个测试。', DEFAULT_TAG);
        card.interval = 6;
        card.repetitions = 3;
        card.fsrsS = 6;
        card.fsrsD = 5;
        card.lastReviewedAt = Date.now() - 6 * 86400000;
        const pAgain = previewFsrsSchedule(card, 1, false, new Map());
        const pHard = previewFsrsSchedule(card, 2, false, new Map());
        const pGood = previewFsrsSchedule(card, 3, false, new Map());
        const pEasy = previewFsrsSchedule(card, 4, false, new Map());
        assert(pAgain.interval === 0 && pAgain.lapses === 1, 'FSRS Again must reset interval and increment lapses');
        assert(pHard.interval >= 1 && pHard.interval < pGood.interval && pGood.interval < pEasy.interval,
          `FSRS intervals must be strictly monotonic (got H=${pHard.interval}, G=${pGood.interval}, E=${pEasy.interval})`);
      });

      // 5. FSRS Personal Optimizer Empirical Calibration
      run('5. FSRS Personal Optimizer calibrates weight scale from empirical history', () => {
        const mockCards = [];
        for (let i = 0; i < 20; i++) {
          const c = createCardObject(`词${i}`, 'cí', 'từ', '', DEFAULT_TAG);
          c.repetitions = 4;
          c.lapses = i < 8 ? 2 : 0; // ~83% retention -> should shrink scale < 1.0
          c.interval = 10;
          c.fsrsS = 10;
          mockCards.push(c);
        }
        state.fsrsRetention = 0.90;
        const an = window.computeFsrsEmpiricalAnalysis(mockCards);
        assert(an.enoughData === true, 'Optimizer must recognize 20 reviewed cards as enoughData');
        assert(an.recommendedScale >= 0.75 && an.recommendedScale < 1.0,
          `Expected recommendedScale < 1.0 for 83% retention vs 90% target, got ${an.recommendedScale}`);
        state.fsrsWeightScale = 1.25;
        const ivScaled = fsrsIntervalFromS(10, 0.90);
        state.fsrsWeightScale = 0.80;
        const ivTight = fsrsIntervalFromS(10, 0.90);
        assert(ivScaled > ivTight, `Higher weightScale must yield longer interval (${ivScaled} vs ${ivTight})`);
      });

      // 6. SM-2 Legacy Scheduler Compatibility
      run('6. SM-2 scheduling works when srsEngine = sm2', () => {
        state.srsEngine = 'sm2';
        const card = createCardObject('学习', 'xuéxí', 'học tập', '', DEFAULT_TAG);
        const res = previewAnkiSchedule(card, 3, false, new Map());
        assert(res.interval >= 1 && res.repetitions === 1, 'SM-2 Good on new card must advance repetitions to 1');
      });

      // 7. Vietnamese 3-Pass Level-05 Promotion Logic
      run('7. Vietnamese 3-pass Level-05 promotion (Mastered -> Applied)', () => {
        const card = createCardObject('成功', 'chénggōng', 'thành công', '', DEFAULT_TAG);
        card.interval = 25;
        card.repetitions = 5;
        card.viPassCount = 2;
        assert(getCardStatus(card) === 'mastered', 'Card with iv>=21 and viPassCount=2 must be mastered (03)');
        card.viPassCount = 3;
        assert(getCardStatus(card) === 'applied', 'Card with iv>=21 and viPassCount=3 must promote to applied (05)');
      });

      // 8. Confusable Word Radar Auto-Clear Logic (v27: requires 2 misses to activate)
      run('8. Confusable Radar requires 2 misses and clears cleanly', () => {
        const cA = createCardObject('买', 'mǎi', 'mua', '', DEFAULT_TAG);
        const cB = createCardObject('卖', 'mài', 'bán', '', DEFAULT_TAG);
        state.cards = [cA, cB];
        state.confusablePairs = {};
        recordConfusablePair(cA, cB);
        assert(getConfusablePairCount() === 0, '1st miss must NOT yet enter active Cặp nhầm list');
        recordConfusablePair(cA, cB);
        assert(getConfusablePairCount() === 1, '2nd miss must activate Cặp nhầm pair');
        resolveConfusablePairsOnRating(cA, 3, true, true);
        resolveConfusablePairsOnRating(cB, 3, true, true);
        assert(getConfusablePairCount() === 0, 'Confusable pair must auto-clear after both words pass');
      });

      // 9. Boss Rush (Săn Quỷ) Slay & Requeue Loop
      run('9. Boss Rush slay clears boss and error re-enqueues it', () => {
        const boss = createCardObject('恶魔', 'èmó', 'ác quỷ', '', DEFAULT_TAG);
        boss.lapses = 4;
        boss.bossSlainAt = 0;
        boss.bossBountyAt = 100;
        assert(isCardLeech(boss) === true && isCardBossSlain(boss) === false, 'Card with 4 lapses must qualify for Boss Rush');
        boss.bossSlainAt = 200; // slain!
        assert(isCardBossSlain(boss) === true, 'Slain boss must be marked slain');
        boss.bossBountyAt = 300;
        boss.bossSlainAt = 0; // missed again -> re-enqueued!
        assert(isCardBossSlain(boss) === false, 'Re-missed word must return to Boss Rush pool');
      });

      // 10. Cloud Sync Conflict-Free Merge (incl. v24 fsrsWeightScale & studyReminderTime)
      run('10. Cloud Sync merges cards, confusablePairs, and v24 settings cleanly', () => {
        const now = Date.now();
        const c1 = createCardObject('苹果', 'píngguǒ', 'táo', '', DEFAULT_TAG);
        c1.updatedAt = now - 5000;
        const c1Remote = { ...c1, meaning: 'quả táo', updatedAt: now };
        const localSt = {
          cards: [c1], reviewLogs: {}, deletedCardIds: {}, confusablePairs: {},
          srsEngine: 'fsrs', fsrsRetention: 0.90, fsrsWeightScale: 1.0, studyReminderTime: '20:30',
          settingsUpdatedAt: now - 5000, updatedAt: now - 5000
        };
        const remoteSt = {
          cards: [c1Remote], reviewLogs: {}, deletedCardIds: {}, confusablePairs: {},
          srsEngine: 'fsrs', fsrsRetention: 0.93, fsrsWeightScale: 0.92, studyReminderTime: '21:15',
          settingsUpdatedAt: now, updatedAt: now
        };
        const merged = mergeLocalAndRemoteState(localSt, remoteSt);
        assert(merged.mergedState.cards[0].meaning === 'quả táo', 'Newer remote card must win merge');
        assert(merged.mergedState.fsrsRetention === 0.93, 'Newer remote fsrsRetention must win');
        assert(merged.mergedState.fsrsWeightScale === 0.92, 'Newer remote fsrsWeightScale must sync');
        assert(merged.mergedState.studyReminderTime === '21:15', 'Newer remote studyReminderTime must sync');
      });

      // 11. XSS Sanitization & Multi-Context Cloze Rotator
      run('11. XSS escapeHtml + Multi-Context Cloze rotation', () => {
        const dirty = `<img src=x onerror="alert('xss')">`;
        const clean = escapeHtml(dirty);
        assert(!clean.includes('<img') && clean.includes('&lt;img'), 'escapeHtml must neutralize HTML tags');
        const multiCard = createCardObject('合同', 'hétóng', 'hợp đồng', '请签这份合同。|我们已经审核了新合同。', DEFAULT_TAG);
        const sents = window.splitExampleSentences(multiCard.example);
        assert(sents.length === 2, 'Multi-context splitter must extract 2 sentences');
        const masked = maskTargetInExample(sents[0], multiCard.hanzi);
        assert(masked.includes('[ ______ ]') && !masked.includes('合同'), 'Cloze mask must blank target Hanzi');
      });

      // 12. Smart Study Reminder (.ics RFC-5545 & Google Calendar URL)
      run('12. Smart Study Reminder generates valid RFC-5545 .ics and Google Calendar URL', () => {
        const ics = window.buildStudyReminderIcs('20:45');
        assert(ics.includes('BEGIN:VCALENDAR') && ics.includes('RRULE:FREQ=DAILY') && ics.includes('BEGIN:VALARM') && ics.includes('T204500'),
          'Generated .ics missing required RFC-5545 fields');
        const gUrl = window.buildStudyReminderGoogleCalUrl('20:45');
        assert(gUrl.includes('calendar.google.com/calendar/render') && gUrl.includes('RRULE%3AFREQ%3DDAILY'),
          'Google Calendar URL format invalid');
      });

      // 13. Global Accessible Modal Focus-Trap Active
      run('13. Accessible Modal Focus-Trap installed', () => {
        assert(window.__V24_FOCUS_TRAP_ACTIVE__ === true, 'Focus-trap must be active');
      });

      // 14. Ecosystem Bridge Button to Điểm Danh present
      run('14. 1-Click Điểm Danh bridge button rendered in Masthead', () => {
        const btn = document.getElementById('v24DiemDanhBridgeBtn');
        assert(Boolean(btn), 'Missing #v24DiemDanhBridgeBtn in masthead');
        assert(/^https?:\/\//.test(window.getDiemDanhBridgeUrl()), 'Bridge URL must be valid http(s)');
      });

      // 15. Inline HTML Event Handlers Heavily Reduced + Safe Delegation Wired
      run('15. Safe event delegation active and static inline onclick reduced', () => {
        const delegatedCount = document.querySelectorAll('[data-click], [data-backdrop-close], [data-change]').length;
        assert(delegatedCount >= 80, `Expected >=80 delegated controls, found ${delegatedCount}`);
      });

      // 16. Dead NANA / Midnight Dark CSS & Banner Video Purged
      run('16. Legacy dead banner video and midnight-dark class cleaned', () => {
        assert(!document.querySelector('.masthead-zine-banner video'), 'Dead banner video element must not exist');
        assert(!document.documentElement.classList.contains('theme-midnight-dark'), 'Dead midnight-dark class must not be active');
      });

      // 17. Zero static inline HTML event handlers (verified against raw ./index.html)
      {
        const rawResp = await fetch('./index.html', { cache: 'no-store' });
        const rawText = await rawResp.text();
        const staticOnly = rawText.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '');
        const rawMatches = staticOnly.match(/\son(?:click|change|input|keydown|keyup|submit)\s*=/gi) || [];
        assert(rawMatches.length === 0, `Expected 0 static inline handlers in index.html, found ${rawMatches.length}`);
        passed.push('17. Zero static inline event handlers in index.html (0 found)');
      }

      // 18. IndexedDB Offline Audio Vault (round-trip async test)
      if (typeof window.v26AudioVaultPut === 'function') {
        const testKey = '__selftest_vault_clip__';
        const dummyBlob = new Blob([new Uint8Array(512)], { type: 'audio/mpeg' });
        const saved = await window.v26AudioVaultPut(testKey, dummyBlob);
        assert(saved === true, 'Audio Vault put must succeed');
        const url = await window.v26AudioVaultGet(testKey);
        assert(typeof url === 'string' && url.startsWith('blob:'), 'Audio Vault get must return blob URL');
        const st = await window.v26AudioVaultStats();
        assert(st.count >= 1, 'Audio Vault stats must report stored clip');
        await window.v26AudioVaultDelete(testKey);
        passed.push('18. IndexedDB Offline Audio Vault round-trip PASS');
      } else {
        throw new Error('v26AudioVaultPut missing');
      }

      // 19. Visual 4-Tone Pitch Contour parser & SVG coach
      run('19. Visual 4-Tone Pitch Contour SVG parses all 5 Mandarin tones', () => {
        const tones = window.parsePinyinToneContours('mā má mǎ mà ma');
        assert(JSON.stringify(tones) === '[1,2,3,4,5]', `Expected [1,2,3,4,5], got ${JSON.stringify(tones)}`);
        const svg = window.buildToneContourSvgHtml('zhōngguó');
        assert(svg.includes('<svg') && svg.includes('v26-tone-strip'), 'Tone contour SVG markup missing');
      });

      // 20. Dynamic Multi-Pattern Context Cloze (works on 1-sentence cards too)
      run('20. Dynamic Multi-Pattern Cloze generates structural clue frame', () => {
        const single = createCardObject('合同', 'hétóng', 'hợp đồng', '请签这份合同。', DEFAULT_TAG);
        const f0 = window.getDynamicContextCloze(single);
        assert(f0.mode === 'sentence' && f0.total === 2, 'First pattern must be sentence mode');
        window.cycleCardPatternCloze(single.id);
        const f1 = window.getDynamicContextCloze(single);
        assert(f1.mode === 'structural' && f1.text.includes('Thanh:'), 'Second pattern must provide structural tone clue');
      });

      // 21. 2-Way Interactive Sentence Shadowing Grader
      run('21. 2-Way Podcast Shadowing grader scores exact vs mismatch', () => {
        const ok = window.gradeShadowingTranscript('我们一起学习', '我们一起学习');
        assert(ok.pct === 100 && ok.pass === true, `Expected 100% pass, got ${JSON.stringify(ok)}`);
        const miss = window.gradeShadowingTranscript('明天去吃饭', '我们一起学习');
        assert(miss.pct < 50 && miss.pass === false, `Expected low fail score, got ${JSON.stringify(miss)}`);
      });

      // 22. Live Điểm Danh Bridge URL + 2-Way Shadowing Toggle present
      run('22. Điểm Danh GitHub Pages bridge & 2-Way Shadowing toggle ready', () => {
        assert(window.getDiemDanhBridgeUrl().includes('tdowgg.github.io'), 'Default bridge URL must point to tdowgg.github.io');
        assert(Boolean(document.getElementById('pcTwoWayShadowToggle')), 'Missing #pcTwoWayShadowToggle');
      });

      // 23. v29 Mask BOTH Hanzi AND Pinyin comprehensively (apostrophe, sandhi, compound, example, Vietnamese-safe)
      run('23. maskTargetInMeaning & Example mask Hanzi and Pinyin safely', () => {
        const masked = maskTargetInMeaning('Kể lại (ví dụ: 叙述经过 xùshù jīngguò · 如实叙述 rúshí xùshù)', '叙述', 'xù shù');
        assert(!masked.includes('叙述'), 'Hanzi must be masked in meaning');
        assert(!/xù\s*shù/i.test(masked), 'Tone-marked Pinyin must be masked in meaning');
        assert(masked.includes('<strong style="color:var(--crimson);">[ ___ ]</strong>'), 'Mask placeholder HTML must stay intact');

        const xia1 = maskTargetInMeaning("Hẹp hòi, nhỏ nhen (ví dụ: 心胸狭隘 xīnxiōng xiá'ài – lòng dạ hẹp hòi) Chật hẹp (ví dụ: 眼界狭隘 yǎnjiè xiá'ài – tầm nhìn hạn hẹp)", '狭隘', "xiá'ài");
        assert(!xia1.includes('狭隘') && !/xiá/i.test(xia1) && !/&#39;ài/i.test(xia1), `Apostrophe pinyin leaked (xiá'ài): ${xia1}`);
        assert(xia1.includes('xīnxiōng') && xia1.includes('yǎnjiè'), 'Sibling pinyin must stay visible');

        const xia2 = maskTargetInMeaning("Hẹp hòi (ví dụ: 心胸狭隘 xīnxiōng xiá'ài – hẹp)", '狭隘', 'xiá ài');
        assert(!xia2.includes('狭隘') && !/xiá/i.test(xia2), `Space-split pinyin failed to mask apostrophe variant: ${xia2}`);

        const byey = maskTargetInMeaning("Không nói cũng hiểu (ví dụ: 不言而喻 bùyán'éryù – rõ ràng)", '不言而喻', 'bù yán ér yù');
        assert(!byey.includes('不言而喻') && !/bùyán/i.test(byey) && !/éryù/i.test(byey), `Multi-syllable apostrophe leaked: ${byey}`);

        const sandhi = maskTargetInMeaning('Nhất định (ví dụ: 一定会来 yídìng huì lái – sẽ đến)', '一定', 'yī dìng');
        assert(!sandhi.includes('一定') && !/yídìng/i.test(sandhi) && sandhi.includes('huì lái'), `Tone sandhi leaked: ${sandhi}`);

        const shuan = maskTargetInMeaning('Nhúng lẩu (ví dụ: 涮羊肉 shuànyángròu – lẩu cừu)', '涮', 'shuàn');
        assert(!shuan.includes('涮') && !/shuàn/i.test(shuan) && shuan.includes('yángròu'), `Single-syllable compound leaked: ${shuan}`);

        const viSafe = maskTargetInMeaning('Tài năng vượt trội (ví dụ: 太 tàidà – quá lớn; 才能 cáinéng – tài năng)', '太', 'tài');
        assert(viSafe.includes('Tài năng vượt trội') && viSafe.includes('tài năng') && !/tàidà/i.test(viSafe), `Vietnamese false positive or example leak: ${viSafe}`);

        const exMasked = maskTargetInExample("<img src=x> 心胸狭隘 xīnxiōng xiá'ài", '狭隘', "xiá'ài");
        assert(!exMasked.includes('<img') && !exMasked.includes('狭隘') && !/xiá/i.test(exMasked) && exMasked.includes('[ ______ ]'), `maskTargetInExample failed: ${exMasked}`);
      });

      // 24. v27 Săn Quỷ uncapped (returns true total > 12)
      run('24. Săn Quỷ shows true total count without 12-word cap', () => {
        const savedCards = state.cards;
        const savedTag = reviewTagFilter;
        reviewTagFilter = 'all';
        const mockBosses = [];
        for (let i = 0; i < 15; i++) {
          const b = createCardObject(`鬼${i}`, 'guǐ', `quỷ ${i}`, '', DEFAULT_TAG);
          b.lapses = 4;
          b.bossSlainAt = 0;
          b.bossBountyAt = 100;
          mockBosses.push(b);
        }
        state.cards = mockBosses;
        const found = getBossRushCandidateCards();
        state.cards = savedCards;
        reviewTagFilter = savedTag;
        assert(found.length === 15, `Expected all 15 bosses without 12-cap, got ${found.length}`);
      });

      // 25. v27 Cặp nhầm re-entry also requires 2 fresh misses after clear
      run('25. Confusable pair requires 2 fresh misses to re-enter after clear', () => {
        const cA = createCardObject('已', 'yǐ', 'đã', '', DEFAULT_TAG);
        const cB = createCardObject('己', 'jǐ', 'tự mình', '', DEFAULT_TAG);
        state.cards = [cA, cB];
        state.confusablePairs = {};
        recordConfusablePair(cA, cB);
        recordConfusablePair(cA, cB);
        assert(getConfusablePairCount() === 1, '2 misses -> active');
        resolveConfusablePairsOnRating(cA, 3, true, true);
        resolveConfusablePairsOnRating(cB, 3, true, true);
        assert(getConfusablePairCount() === 0, 'Cleared after both pass');
        recordConfusablePair(cA, cB);
        assert(getConfusablePairCount() === 0, '1 fresh miss after clear must stay 0');
        recordConfusablePair(cA, cB);
        assert(getConfusablePairCount() === 1, '2nd fresh miss after clear re-activates pair');
      });

      // 26. v27 IME-friendly Reaction thresholds + Smart Memory Note builder
      run('26. IME-friendly Reaction thresholds & Smart Note generator work', () => {
        assert(getReactionBadgeMeta(4000).cls === 'is-instinct', '4.0s must be Bản năng (<4.5s)');
        assert(getReactionBadgeMeta(8000).cls === 'is-fast', '8.0s must be Nhanh (4.5–8.5s)');
        assert(getReactionBadgeMeta(12000).cls === 'is-steady', '12.0s must be Ổn (8.5–13s)');
        assert(getReactionBadgeMeta(14000).cls === 'is-slow', '14.0s must be Chậm (>13s)');
        const note = window.buildSmartMemoryNoteForCard(
          createCardObject('叙述', 'xùshù', 'kể lại', '', DEFAULT_TAG),
          [createCardObject('描述', 'miáoshù', 'miêu tả', '', DEFAULT_TAG)]
        );
        assert(note && note.includes('描述') && note.includes('Thanh 4-4'), `Smart note missing links/tones: ${note}`);
      });

      // 27. v30 Selective GPU Noir (only 4 target zones + 16 wings + lightbox) & Daily Random Zine Strip
      await runAsync('27. Selective GPU Noir targets & Daily Random Zine Strip work', async () => {
        assert(!document.getElementById('csmNoirVeil'), '#csmNoirVeil full-page overlay must be removed in v30');
        assert(getComputedStyle(document.body).filter === 'none', 'body must NOT have CSS filter (preserves position:fixed)');

        const wasNoir = document.body.classList.contains('csm-ink-noir');
        if (wasNoir) window.toggleCsmNoirMode();

        // Trigger the real production toggle & wait for the 0.42s CSS transition to finish
        window.toggleCsmNoirMode();
        await new Promise(r => setTimeout(r, 560));
        const btn = document.getElementById('csmNoirBtn');
        assert(
          document.documentElement.classList.contains('csm-ink-noir') &&
          document.body.classList.contains('csm-ink-noir'),
          'html & body must both have csm-ink-noir when Noir is ON'
        );
        assert(btn && btn.classList.contains('is-noir-active') && btn.getAttribute('aria-pressed') === 'true', '#csmNoirBtn active state missing');

        const mustNoirSels = [
          '#centerpieceCard',
          '#porscheGarageDeck',
          '#porscheTelemetryBar',
          '.editorial-block.applied-block',
          '#cultivationRealmCard',
          '.nana-zine-strip .nz-panel',
          '.pw-card',
          '.csm-lb-frame'
        ];
        for (const sel of mustNoirSels) {
          const el = document.querySelector(sel);
          assert(!!el, `Missing selective Noir target: ${sel}`);
          const f = getComputedStyle(el).filter || '';
          assert(f.includes('grayscale(1)') && f.includes('contrast(1.18)'), `${sel} must apply grayscale(1) contrast(1.18), got: ${f}`);
        }

        const mustStayColorSels = [
          '.masthead',
          '.masthead-zine-banner',
          '.nav-btn.active',
          '.dashboard-deck-bar',
          '.editorial-block:not(.applied-block)'
        ];
        for (const sel of mustStayColorSels) {
          const el = document.querySelector(sel);
          assert(!!el, `Missing color-preserved element: ${sel}`);
          const f = getComputedStyle(el).filter || 'none';
          assert(f === 'none', `${sel} must remain full color (filter:none), got: ${f}`);
        }

        // Daily random 3-panel bottom strip (#nzImg1..3) — distinct & disjoint from Tab 01 wings
        const stripSrcs = ['nzImg1', 'nzImg2', 'nzImg3'].map(id => {
          const im = document.getElementById(id);
          assert(!!im, `Missing #${id}`);
          const s = im.getAttribute('src') || '';
          assert(s.startsWith('./assets/'), `#${id} src invalid: ${s}`);
          return s;
        });
        assert(new Set(stripSrcs).size === 3, `Daily strip images must be 3 distinct posters: ${stripSrcs.join(', ')}`);
        const tab1Wings = ['pwImgL1', 'pwImgL2', 'pwImgR1', 'pwImgR2'].map(id => {
          const im = document.getElementById(id);
          return im ? (im.getAttribute('src') || '') : '';
        });
        for (const s of stripSrcs) {
          assert(!tab1Wings.includes(s), `Daily strip poster ${s} must not duplicate Tab 01 side wings`);
        }

        window.toggleCsmNoirMode();
        document.documentElement.classList.remove('csm-noir-boot');
        assert(
          !document.documentElement.classList.contains('csm-ink-noir') &&
          !document.body.classList.contains('csm-ink-noir'),
          'html & body must both remove csm-ink-noir when Noir is OFF'
        );
        if (wasNoir) window.toggleCsmNoirMode();
      });

      // 28. Duplicate Hanzi detection, live import filtering, modal block & file-input delegation
      run('28. Duplicate Hanzi filter blocks existing words in both Excel/WPS import and Add Modal', () => {
        assert(hanziDupKey(' 清蒸\u200B ') === hanziDupKey('清蒸'), 'hanziDupKey must ignore whitespace & zero-width chars');
        assert(hanziDupKey('Ｔ恤') === hanziDupKey('t恤'), 'hanziDupKey must normalize NFKC & case');
        assert(hanziDupKey('盆（子）') === hanziDupKey('盆(子)'), 'hanziDupKey must normalize fullwidth punctuation');
        assert(hanziDupKey('当……时') === hanziDupKey('当...时'), 'hanziDupKey must unify ellipsis variants');
        assert(hanziDupKey('当……时') !== hanziDupKey('当时'), 'hanziDupKey must not collide 当……时 with 当时');

        const baseCard = createCardObject('清蒸', 'qīngzhēng', 'hấp thanh đạm', '', DEFAULT_TAG);
        const secondCard = createCardObject('白灼', 'báizhuó', 'luộc sơ', '', DEFAULT_TAG);
        state.cards = [baseCard, secondCard];

        // A. Excel/WPS live preview + confirm skips existing & in-batch duplicates
        const skipChk = document.getElementById('skipDuplicatesCheck');
        const confirmBtn = document.getElementById('btnConfirmExcelImport');
        const previewCnt = document.getElementById('excelPreviewCount');
        const previewBody = document.getElementById('excelPreviewBody');
        skipChk.checked = true;

        // Case 1: All pasted rows already exist -> confirm button disabled, 0 imported
        processImportMatrix([
          ['汉字', 'PINYIN', '越南语'],
          ['清蒸\u200B', 'qīngzhēng', 'hấp lại'],
          [' 白灼 ', 'báizhuó', 'luộc lại']
        ], 'TestAllDup');
        assert(confirmBtn.disabled === true, 'Confirm button must disable when all pasted rows already exist');
        assert(previewCnt.textContent.includes('không có từ mới'), `Unexpected count label: ${previewCnt.textContent}`);
        confirmExcelImport();
        assert(state.cards.length === 2, 'confirmExcelImport must not import when all rows are duplicates');

        // Case 2: Mix of existing + new + in-batch duplicate -> imports only 1 new word
        processImportMatrix([
          ['汉字', 'PINYIN', '越南语'],
          ['清蒸', 'qīngzhēng', 'hấp'],
          ['香茅蒸', 'xiāngmáo zhēng', 'hấp sả'],
          ['香茅蒸 ', 'xiāngmáo zhēng', 'hấp sả (trùng trong batch)']
        ], 'TestMixed');
        assert(confirmBtn.disabled === false, 'Confirm button must enable when new words exist');
        assert(previewCnt.textContent.includes('1 từ mới') && previewCnt.textContent.includes('Bỏ qua 2'), `Unexpected mixed count: ${previewCnt.textContent}`);
        assert(previewBody.textContent.includes('Đã có trong kho') && previewBody.textContent.includes('Trùng trong file'), 'Preview must flag both existing and in-batch duplicates');

        // Case 2b: Updating existing cards' formatted Vietnamese meaning preserves 100% SRS progress
        baseCard.interval = 14;
        baseCard.repetitions = 4;
        baseCard.fsrsS = 14.5;
        const updateBtn = document.getElementById('btnUpdateExistingExcel');
        processImportMatrix([
          ['汉字', 'PINYIN', '越南语'],
          ['清蒸', 'qīngzhēng', '1. Hấp thanh đạm (ví dụ: 清蒸鲈鱼 - cá vược hấp)']
        ], 'TestUpdateMeaning');
        assert(updateBtn && updateBtn.style.display !== 'none', 'Update existing meaning button must show when meaning differs');
        updateExistingCardsFromExcel();
        assert(state.cards.length === 2, 'Updating existing meanings must not create duplicate cards');
        assert(baseCard.meaning.startsWith('1. Hấp thanh đạm'), 'Existing card meaning must be updated');
        assert(baseCard.interval === 14 && baseCard.repetitions === 4 && baseCard.fsrsS === 14.5, 'SRS progress must stay 100% intact');
        clearExcelPreview();

        // Case 2c: Pasting a single data row whose meaning contains "chữ Hán" / "tiếng Trung" must NOT be mistaken for a header row
        processImportMatrix([
          ['竖', 'shù', '1. Dựng thẳng (ví dụ: 把旗杆竖起来 - dựng thẳng cột cờ)\n3. Nét sổ trong chữ Hán (ví dụ: 先写一竖 - viết một nét sổ trước)', '这张证书模板记得调成横版，不要用竖版打印。', 'Zhè zhāng...\n\nMẫu bằng khen...', '日常动作 · Hành động & Thao tác', 'Cấu tạo từ: Bộ 立']
        ], 'TestHeaderFalsePositive');
        assert(pendingExcelRows.length === 1 && pendingExcelRows[0].hanzi === '竖', `Row containing "chữ Hán" in meaning must parse as data row, got ${pendingExcelRows.length}`);
        assert(confirmBtn.disabled === false, 'New word 竖 must be importable');
        clearExcelPreview();

        // Re-run Case 2 for mixed confirm test
        processImportMatrix([
          ['汉字', 'PINYIN', '越南语'],
          ['清蒸', 'qīngzhēng', 'hấp'],
          ['香茅蒸', 'xiāngmáo zhēng', 'hấp sả'],
          ['香茅蒸 ', 'xiāngmáo zhēng', 'hấp sả (trùng trong batch)']
        ], 'TestMixed');

        // Unchecking skipDuplicatesCheck updates preview live
        skipChk.checked = false;
        skipChk.dispatchEvent(new Event('change', { bubbles: true }));
        assert(confirmBtn.textContent.includes('(3)'), `Unchecking skipDuplicatesCheck must refresh count live: ${confirmBtn.textContent}`);
        skipChk.checked = true;
        skipChk.dispatchEvent(new Event('change', { bubbles: true }));
        assert(confirmBtn.textContent.includes('1 từ mới'), `Re-checking skipDuplicatesCheck must re-filter live: ${confirmBtn.textContent}`);

        confirmExcelImport();
        assert(state.cards.length === 3, `Expected 3 cards after importing 1 new & skipping 2 dups, got ${state.cards.length}`);
        assert(state.cards[0].hanzi === '香茅蒸', 'Only the new word 香茅蒸 should be added');

        // B. Manual Add/Edit Modal strictly blocks duplicate Hanzi
        const submitBtn = document.querySelector('#cardForm button[type="submit"]');
        openCardModal();
        document.getElementById('inHanzi').value = '清蒸 ';
        document.getElementById('inPinyin').value = 'qīngzhēng';
        document.getElementById('inMeaning').value = 'trùng';
        checkModalHanziDuplicate();
        assert(submitBtn.disabled === true, 'Modal submit button must disable on duplicate Hanzi');
        saveCardFromModal({ preventDefault() {} });
        assert(state.cards.length === 3, 'saveCardFromModal must block adding duplicate Hanzi');

        // Editing an existing card without changing its Hanzi still succeeds
        openCardModal(baseCard.id);
        document.getElementById('inMeaning').value = 'hấp cách thủy';
        saveCardFromModal({ preventDefault() {} });
        assert(state.cards.find(c => c.id === baseCard.id).meaning === 'hấp cách thủy', 'Editing own card meaning must still work');

        // Editing an existing card to collide with ANOTHER card is blocked
        openCardModal(baseCard.id);
        document.getElementById('inHanzi').value = '白灼';
        checkModalHanziDuplicate();
        assert(submitBtn.disabled === true, 'Editing card Hanzi to collide with another card must disable submit');
        saveCardFromModal({ preventDefault() {} });
        assert(state.cards.find(c => c.id === baseCard.id).hanzi === '清蒸', 'Colliding Hanzi rename must be blocked');
        closeCardModal();
      });

      // 29. 10-minute relearning cards always go strictly to the END of sessionQueue
      run('29. Relearning (10-min repeat) cards stay strictly at the end of sessionQueue', () => {
        const now = Date.now();
        const r1 = createCardObject('普通一', 'pǔtōng yī', 'thường 1', '', DEFAULT_TAG);
        const r2 = createCardObject('普通二', 'pǔtōng èr', 'thường 2', '', DEFAULT_TAG);
        const r3 = createCardObject('普通三', 'pǔtōng sān', 'thường 3', '', DEFAULT_TAG);
        const l1 = createCardObject('重学一', 'chóngxué yī', 'lặp 1', '', DEFAULT_TAG);
        l1.interval = 0; l1.repetitions = 0; l1.lapses = 1; l1.lastReviewedAt = now - 660000; l1.nextReviewDate = now - 60000;
        const l2 = createCardObject('重学二', 'chóngxué èr', 'lặp 2', '', DEFAULT_TAG);
        l2.interval = 0; l2.repetitions = 0; l2.lapses = 1; l2.lastReviewedAt = now - 630000; l2.nextReviewDate = now - 30000;
        state.cards = [l2, r1, l1, r2, r3];
        reviewMode = 'typing';
        reviewTagFilter = 'all';
        customSessionLabel = '';
        currentCard = null;
        sessionCompletedIds.clear();
        prepareReviewSession();
        assert(sessionQueue.length === 5, `Expected 5 queued cards, got ${sessionQueue.length}`);
        const lastTwo = sessionQueue.slice(-2);
        assert(lastTwo[0] === l1.id && lastTwo[1] === l2.id, `Relearning cards must be strictly last in order [l1,l2], got ${JSON.stringify(sessionQueue)}`);
        // After advancing to nextReviewCard, relearning cards must STILL stay strictly last
        sessionQueue.shift();
        nextReviewCard();
        const lastTwoAfter = sessionQueue.slice(-2);
        assert(lastTwoAfter[0] === l1.id && lastTwoAfter[1] === l2.id, `nextReviewCard must keep relearning cards strictly last, got ${JSON.stringify(sessionQueue)}`);
      });

      // 30. Mode 3 (3. Nghe -> Go Han / dictation) removed cleanly
      run('30. Dictation mode button removed and setReviewMode rejects dictation', () => {
        assert(!document.querySelector('.mode-btn[data-mode="dictation"]'), 'Dictation mode button must be removed');
        assert(document.querySelectorAll('.mode-btn').length === 2, 'Mode switcher must have exactly 2 buttons');
        reviewMode = 'typing';
        setReviewMode('dictation');
        assert(reviewMode === 'typing', `setReviewMode('dictation') must not activate dictation, got ${reviewMode}`);
      });

      // Restore exact user state & localStorage cleanly
      Object.assign(state, JSON.parse(backupStateJson));
      localStorage.clear();
      Object.entries(backupLs).forEach(([k, v]) => localStorage.setItem(k, v));
      if (typeof refreshAllViews === 'function') refreshAllViews();

      const msg = `SELFTEST:PASS — ${passed.length}/30 assertions passed.`;
      document.title = 'SELFTEST:PASS';
      showBanner(true, msg);
      console.info('[v30 SelfTest]', msg, passed);
    } catch (err) {
      // Restore even on failure
      try {
        Object.assign(state, JSON.parse(backupStateJson));
        localStorage.clear();
        Object.entries(backupLs).forEach(([k, v]) => localStorage.setItem(k, v));
        if (typeof refreshAllViews === 'function') refreshAllViews();
      } catch (_) {}
      const msg = `SELFTEST:FAIL: ${err.message} (passed ${passed.length}/30)`;
      document.title = `SELFTEST:FAIL:${err.message}`;
      showBanner(false, msg);
      console.error('[v30 SelfTest]', err);
    }
  }

  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    setTimeout(executeSuite, 220);
  } else {
    window.addEventListener('DOMContentLoaded', () => setTimeout(executeSuite, 220));
  }
})();
